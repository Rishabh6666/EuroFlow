import { supabase } from './supabase.js';
import { currentUser, userDefaultCurrency, navigateTo } from './app.js';
import { formatCurrency, sumByCurrency, formatMultiCurrency, getMonthName, escapeHTML } from './utils.js';

export async function render(container, selectedMonth) {
    if (!currentUser) return;

    try {
        const [
            { data: incomeEntries, error: incErr },
            { data: expenseEntries, error: expErr },
            { data: bankAccounts, error: bankErr }
        ] = await Promise.all([
            supabase.from('income_entries')
                .select('id, amount, currency, date_credited, note, income_sources(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .eq('month', selectedMonth)
                .order('date_credited', { ascending: false }),
            supabase.from('expense_entries')
                .select('id, amount, currency, date, note, expense_categories(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .eq('month', selectedMonth)
                .order('date', { ascending: false }),
            supabase.from('bank_accounts')
                .select('id, bank_name, currency, current_balance')
                .eq('user_id', currentUser.id)
                .order('bank_name', { ascending: true })
        ]);

        if (incErr) throw incErr;
        if (expErr) throw expErr;
        if (bankErr) throw bankErr;

        const primaryCur = userDefaultCurrency || 'EUR';
        const bankTotals = sumByCurrency(bankAccounts, 'current_balance', primaryCur);
        const incomeTotals = sumByCurrency(incomeEntries, 'amount', primaryCur);
        const expenseTotals = sumByCurrency(expenseEntries, 'amount', primaryCur);

        const secondaryBankEntries = Object.entries(bankTotals).filter(([c, v]) => c !== primaryCur && Math.abs(v) > 0.001);

        // Fetch live EUR <-> INR / USD rates (cached in sessionStorage) when user has multiple currencies
        let combinedEstimateHTML = '';
        if (secondaryBankEntries.length > 0) {
            const rates = await getLiveEurRates();
            if (rates) {
                let totalInPrimary = 0;
                Object.entries(bankTotals).forEach(([cur, val]) => {
                    if (cur === 'EUR') totalInPrimary += val;
                    else if (rates[cur]) totalInPrimary += val / rates[cur];
                });
                const displayTotal = primaryCur === 'EUR'
                    ? totalInPrimary
                    : (rates[primaryCur] ? totalInPrimary * rates[primaryCur] : totalInPrimary);
                const rateNote = rates.INR ? `1 EUR = ₹${rates.INR.toFixed(2)}` : '';
                combinedEstimateHTML = `
                    <div class="mt-2.5 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
                        <span>Combined Est.: <b class="text-white font-mono">${formatCurrency(displayTotal, primaryCur)}</b></span>
                        ${rateNote ? `<span class="text-[10px] font-mono text-emerald-300/90">${rateNote}</span>` : ''}
                    </div>
                `;
            }
        }

        // Merge recent activity (top 6)
        const recent = [
            ...(expenseEntries || []).map(e => ({
                kind: 'debited',
                title: e.note || e.expense_categories?.name || 'Expense',
                sub: e.expense_categories?.name || 'Expense',
                bank: e.bank_accounts?.bank_name || '',
                amount: parseFloat(e.amount),
                currency: e.currency || primaryCur,
                date: e.date
            })),
            ...(incomeEntries || []).map(i => ({
                kind: 'credited',
                title: i.note || i.income_sources?.name || 'Income',
                sub: i.income_sources?.name || 'Income',
                bank: i.bank_accounts?.bank_name || '',
                amount: parseFloat(i.amount),
                currency: i.currency || primaryCur,
                date: i.date_credited
            }))
        ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6);

        container.innerHTML = `
            <div class="space-y-4">
                <!-- Hero Balance Card with Euro Graphics -->
                <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-5 text-white shadow-xl relative overflow-hidden">
                    <!-- Decorative Euro Coin & Flow SVG -->
                    <svg class="absolute -right-6 -bottom-6 w-44 h-44 text-emerald-400/10 pointer-events-none" viewBox="0 0 160 160" fill="none">
                        <circle cx="95" cy="95" r="56" stroke="currentColor" stroke-width="8"/>
                        <circle cx="95" cy="95" r="40" stroke="currentColor" stroke-width="3" stroke-dasharray="6 6"/>
                        <text x="95" y="114" text-anchor="middle" fill="currentColor" font-size="56" font-weight="900">€</text>
                    </svg>

                    <div class="relative z-10 space-y-3">
                        <div class="flex items-center justify-between">
                            <span class="text-[10px] uppercase font-bold tracking-widest text-emerald-300">Total Cash Balance</span>
                            <button id="home-btn-banks" class="text-[11px] font-semibold text-white/80 hover:text-white flex items-center gap-1 cursor-pointer">
                                ${bankAccounts.length} ${bankAccounts.length === 1 ? 'Bank' : 'Banks'} <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>

                        <div>
                            <div class="text-3xl sm:text-4xl font-mono font-extrabold tracking-tight">
                                ${formatCurrency(bankTotals[primaryCur] || 0, primaryCur)}
                            </div>
                            ${secondaryBankEntries.length > 0 ? `
                                <div class="flex flex-wrap gap-2 mt-2">
                                    ${secondaryBankEntries.map(([cur, val]) => `
                                        <span class="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-mono font-bold text-amber-300">
                                            + ${formatCurrency(val, cur)}
                                        </span>
                                    `).join('')}
                                </div>
                                ${combinedEstimateHTML}
                            ` : ''}
                        </div>
                    </div>
                </div>

                <!-- 2-Tap Quick Actions -->
                <div class="grid grid-cols-2 gap-3">
                    <button id="quick-add-expense" class="bento-card p-3.5 flex items-center justify-center gap-2 bg-white hover:border-rose-300 cursor-pointer tap-scale">
                        <div class="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                            <i data-lucide="minus" class="w-4 h-4"></i>
                        </div>
                        <span class="text-xs font-extrabold text-slate-800">Add Expense</span>
                    </button>
                    <button id="quick-add-income" class="bento-card p-3.5 flex items-center justify-center gap-2 bg-white hover:border-emerald-300 cursor-pointer tap-scale">
                        <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <i data-lucide="plus" class="w-4 h-4"></i>
                        </div>
                        <span class="text-xs font-extrabold text-slate-800">Add Income</span>
                    </button>
                </div>

                <!-- Month Summary (Spent vs Credited) -->
                <div class="grid grid-cols-2 gap-3">
                    <div id="card-monthly-expenses" class="bento-card p-4 cursor-pointer tap-scale">
                        <div class="flex items-center justify-between mb-1.5">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Spent</span>
                            <span class="w-2 h-2 rounded-full bg-rose-500"></span>
                        </div>
                        <div class="text-base sm:text-lg font-mono font-extrabold text-slate-900 leading-snug">
                            ${formatMultiCurrency(expenseTotals, primaryCur)}
                        </div>
                        <span class="text-[10px] text-slate-400 block mt-1">${getMonthName(selectedMonth)}</span>
                    </div>

                    <div id="card-monthly-income" class="bento-card p-4 cursor-pointer tap-scale">
                        <div class="flex items-center justify-between mb-1.5">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Income</span>
                            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                        </div>
                        <div class="text-base sm:text-lg font-mono font-extrabold text-slate-900 leading-snug">
                            ${formatMultiCurrency(incomeTotals, primaryCur)}
                        </div>
                        <span class="text-[10px] text-slate-400 block mt-1">${getMonthName(selectedMonth)}</span>
                    </div>
                </div>

                <!-- Horizontal Bank Accounts Strip -->
                ${bankAccounts.length > 0 ? `
                    <div class="space-y-2">
                        <div class="flex items-center justify-between px-1">
                            <span class="text-xs font-extrabold text-slate-800">Accounts</span>
                            <button id="home-see-banks" class="text-[11px] font-bold text-emerald-600 cursor-pointer">Manage</button>
                        </div>
                        <div class="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                            ${bankAccounts.map(b => {
                                const cur = (b.currency || 'EUR').toUpperCase();
                                return `
                                    <div class="bento-card px-4 py-3 min-w-[140px] shrink-0">
                                        <div class="flex items-center justify-between gap-2 mb-1">
                                            <span class="text-xs font-bold text-slate-700 truncate">${escapeHTML(b.bank_name)}</span>
                                            <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">${escapeHTML(cur)}</span>
                                        </div>
                                        <div class="text-sm font-mono font-extrabold text-slate-900">${formatCurrency(b.current_balance || 0, cur)}</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- Recent Activity -->
                <div class="space-y-2">
                    <div class="flex items-center justify-between px-1">
                        <span class="text-xs font-extrabold text-slate-800">Recent Activity</span>
                        <button id="home-see-expenses" class="text-[11px] font-bold text-emerald-600 cursor-pointer">See all</button>
                    </div>

                    <div class="bento-card divide-y divide-slate-100 overflow-hidden">
                        ${recent.length === 0 ? `
                            <div class="p-6 text-center text-slate-400">
                                <p class="text-xs font-semibold text-slate-500">No transactions yet in ${getMonthName(selectedMonth)}</p>
                                <p class="text-[11px] text-slate-400 mt-1">Tap <b>Add Expense</b> or use your <b>Phone Shortcut</b> to log your first entry.</p>
                            </div>
                        ` : recent.map(item => {
                            const isCredit = item.kind === 'credited';
                            return `
                                <div class="p-3.5 flex items-center justify-between gap-3">
                                    <div class="flex items-center gap-3 min-w-0">
                                        <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}">
                                            <i data-lucide="${isCredit ? 'arrow-down-left' : 'arrow-up-right'}" class="w-4 h-4"></i>
                                        </div>
                                        <div class="min-w-0">
                                            <div class="text-xs font-bold text-slate-900 truncate">${escapeHTML(item.title)}</div>
                                            <div class="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                                                <span>${escapeHTML(item.sub)}</span>
                                                ${item.bank ? `<span>•</span><span class="font-mono font-semibold text-slate-500">${escapeHTML(item.bank)}</span>` : ''}
                                                <span>•</span><span>${item.date}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="text-xs font-mono font-extrabold shrink-0 ${isCredit ? 'text-emerald-600' : 'text-slate-900'}">
                                        ${isCredit ? '+' : '-'}${formatCurrency(item.amount, item.currency)}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('home-btn-banks').addEventListener('click', () => navigateTo('banks'));
        document.getElementById('card-monthly-expenses').addEventListener('click', () => navigateTo('expenses'));
        document.getElementById('card-monthly-income').addEventListener('click', () => navigateTo('income'));
        document.getElementById('home-see-expenses').addEventListener('click', () => navigateTo('expenses'));

        const seeBanks = document.getElementById('home-see-banks');
        if (seeBanks) seeBanks.addEventListener('click', () => navigateTo('banks'));

        document.getElementById('quick-add-expense').addEventListener('click', () => {
            window.prefilledVoiceTransaction = { type: 'expense', amount: '', note: '', date: new Date().toLocaleDateString('en-CA') };
            navigateTo('expenses');
        });
        document.getElementById('quick-add-income').addEventListener('click', () => {
            window.prefilledVoiceTransaction = { type: 'income', amount: '', note: '', date: new Date().toLocaleDateString('en-CA') };
            navigateTo('income');
        });
    } catch (e) {
        console.error('Dashboard error:', e);
        container.innerHTML = `<p class="p-6 text-rose-500 text-xs">Failed to load home: ${escapeHTML(e.message)}</p>`;
    }
}

async function getLiveEurRates() {
    try {
        const cached = sessionStorage.getItem('EUROFLOW_FX_RATES');
        if (cached) return JSON.parse(cached);
        const res = await fetch('https://api.frankfurter.app/latest?from=EUR&to=INR,USD');
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.rates) {
            sessionStorage.setItem('EUROFLOW_FX_RATES', JSON.stringify(data.rates));
            return data.rates;
        }
    } catch {
        // Offline or blocked: fail silently without blocking dashboard
    }
    return null;
}
