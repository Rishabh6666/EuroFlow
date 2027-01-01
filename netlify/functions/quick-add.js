import { createClient } from '@supabase/supabase-js';

const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-shortcut-token, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
};

function jsonResponse(statusCode, body) {
    return {
        statusCode,
        headers: CORS_HEADERS,
        body: JSON.stringify(body)
    };
}

function normalizeTransactionType(rawType) {
    const t = String(rawType || 'debited').trim().toLowerCase();
    if (['credited', 'credit', 'income', 'in', '+'].includes(t)) {
        return 'credited';
    }
    return 'debited';
}

export async function handler(event) {
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: CORS_HEADERS, body: '' };
    }

    if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
        return jsonResponse(405, { error: 'Method not allowed. Use POST or GET.' });
    }

    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
        return jsonResponse(500, {
            error: 'Server misconfigured: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing.'
        });
    }

    let payload = {};
    if (event.httpMethod === 'POST') {
        try {
            payload = event.body ? JSON.parse(event.body) : {};
        } catch {
            return jsonResponse(400, { error: 'Invalid JSON request body.' });
        }
    } else {
        payload = event.queryStringParameters || {};
    }

    const headers = event.headers || {};
    const authHeader = headers.authorization || headers.Authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = (
        headers['x-shortcut-token'] ||
        headers['X-Shortcut-Token'] ||
        bearerToken ||
        payload.token ||
        ''
    ).trim();

    if (!token) {
        return jsonResponse(401, { error: 'Missing shortcut token.' });
    }

    const amount = parseFloat(payload.amount);
    if (isNaN(amount) || amount <= 0) {
        return jsonResponse(400, { error: 'Amount must be a valid number greater than 0.' });
    }

    const txType = normalizeTransactionType(payload.type);
    const note = typeof payload.note === 'string' ? payload.note.trim() : '';
    const requestedCategory = typeof payload.category === 'string' ? payload.category.trim() : '';
    const requestedSource = typeof payload.source === 'string' ? payload.source.trim() : '';
    const requestedBank = String(payload.bank || payload.bank_name || payload.bank_id || '').trim();

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const date = (typeof payload.date === 'string' && dateRegex.test(payload.date.trim()))
        ? payload.date.trim()
        : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const month = date.substring(0, 7);

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false }
    });

    // 1. Resolve user_id from personal shortcut token
    const { data: tokenRow, error: tokenErr } = await supabase
        .from('shortcut_tokens')
        .select('user_id')
        .eq('token', token)
        .maybeSingle();

    if (tokenErr) {
        return jsonResponse(500, { error: 'Failed to verify token.' });
    }
    if (!tokenRow) {
        return jsonResponse(401, { error: 'Invalid or revoked shortcut token.' });
    }

    const userId = tokenRow.user_id;

    // 2. Resolve optional bank account & user's default currency
    let matchedBank = null;
    if (requestedBank) {
        const { data: banks } = await supabase
            .from('bank_accounts')
            .select('id, bank_name, currency, current_balance')
            .eq('user_id', userId);

        if (banks && banks.length > 0) {
            const lowerBank = requestedBank.toLowerCase();
            matchedBank =
                banks.find(b => b.id === requestedBank) ||
                banks.find(b => b.bank_name.toLowerCase() === lowerBank) ||
                banks.find(b => b.bank_name.toLowerCase().includes(lowerBank)) ||
                null;
        }
    }

    let entryCurrency = (typeof payload.currency === 'string' && payload.currency.trim())
        ? payload.currency.trim().toUpperCase()
        : (matchedBank?.currency ? matchedBank.currency.toUpperCase() : '');

    if (!entryCurrency) {
        const { data: prof } = await supabase
            .from('profiles')
            .select('default_currency')
            .eq('id', userId)
            .maybeSingle();
        entryCurrency = (prof?.default_currency || 'EUR').toUpperCase();
    }

    let insertedEntry = null;
    let labelName = '';

    // 3. Insert into income_entries (credited) or expense_entries (debited)
    if (txType === 'credited') {
        const { data: sources, error: srcErr } = await supabase
            .from('income_sources')
            .select('id, name')
            .eq('user_id', userId)
            .order('name', { ascending: true });

        if (srcErr || !sources || sources.length === 0) {
            return jsonResponse(400, { error: 'No income sources found for this user.' });
        }

        const targetName = requestedSource || requestedCategory;
        let matchedSource = null;
        if (targetName) {
            const lower = targetName.toLowerCase();
            matchedSource =
                sources.find(s => s.name.toLowerCase() === lower) ||
                sources.find(s => s.name.toLowerCase().includes(lower));
        }
        if (!matchedSource) {
            matchedSource =
                sources.find(s => s.name.toLowerCase() === 'other') ||
                sources[0];
        }

        const { data: inserted, error: insertErr } = await supabase
            .from('income_entries')
            .insert({
                user_id: userId,
                source_id: matchedSource.id,
                bank_id: matchedBank ? matchedBank.id : null,
                amount,
                currency: entryCurrency,
                date_credited: date,
                note,
                month
            })
            .select('id, amount, currency, date_credited, note, month')
            .single();

        if (insertErr) {
            return jsonResponse(500, { error: 'Failed to save credited entry: ' + insertErr.message });
        }
        insertedEntry = inserted;
        labelName = matchedSource.name;
    } else {
        const { data: categories, error: catErr } = await supabase
            .from('expense_categories')
            .select('id, name')
            .eq('user_id', userId)
            .order('name', { ascending: true });

        if (catErr || !categories || categories.length === 0) {
            return jsonResponse(400, { error: 'No expense categories found for this user.' });
        }

        let matchedCategory = null;
        if (requestedCategory) {
            const lower = requestedCategory.toLowerCase();
            matchedCategory =
                categories.find(c => c.name.toLowerCase() === lower) ||
                categories.find(c => c.name.toLowerCase().includes(lower));
        }
        if (!matchedCategory) {
            matchedCategory =
                categories.find(c => c.name.toLowerCase() === 'miscellaneous') ||
                categories[0];
        }

        const { data: inserted, error: insertErr } = await supabase
            .from('expense_entries')
            .insert({
                user_id: userId,
                category_id: matchedCategory.id,
                bank_id: matchedBank ? matchedBank.id : null,
                amount,
                currency: entryCurrency,
                date,
                note,
                month
            })
            .select('id, amount, currency, date, note, month')
            .single();

        if (insertErr) {
            return jsonResponse(500, { error: 'Failed to save debited entry: ' + insertErr.message });
        }
        insertedEntry = inserted;
        labelName = matchedCategory.name;
    }

    // 4. Update the matched bank's current_balance directly
    let balanceUpdated = false;
    if (matchedBank) {
        const currentBal = parseFloat(matchedBank.current_balance || 0);
        const nextBal = txType === 'credited' ? currentBal + amount : currentBal - amount;

        const { error: balErr } = await supabase
            .from('bank_accounts')
            .update({ current_balance: nextBal })
            .eq('id', matchedBank.id);

        if (!balErr) balanceUpdated = true;
    }

    return jsonResponse(200, {
        ok: true,
        type: txType,
        bank: matchedBank ? matchedBank.bank_name : null,
        bank_balance_updated: balanceUpdated,
        entry: {
            ...insertedEntry,
            category_or_source: labelName
        }
    });
}
