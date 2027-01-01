import { supabase } from './supabase.js';
import { currentUser, userDefaultCurrency, reFetchAndRenderCurrentView, showModal, closeModal, showActionSpinner } from './app.js';
import { formatCurrency, sumByCurrency, formatMultiCurrency, escapeHTML } from './utils.js';

export async function render(container, selectedMonth) {
    if (!currentUser) return;

    try {
        const [
            { data: sources, error: sErr },
            { data: entries, error: eErr },
            { data: banks }
        ] = await Promise.all([
            supabase.from('income_sources').select('*').eq('user_id', currentUser.id).order('name', { ascending: true }),
            supabase.from('income_entries')
                .select('id, amount, currency, date_credited, note, source_id, bank_id, income_sources(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .eq('month', selectedMonth)
                .order('date_credited', { ascending: false }),
            supabase.from('bank_accounts').select('id, bank_name, currency, current_balance').eq('user_id', currentUser.id).order('bank_name', { ascending: true })
        ]);

        if (sErr) throw sErr;
        if (eErr) throw eErr;

        const primaryCur = userDefaultCurrency || 'EUR';
        const incomeTotals = sumByCurrency(entries, 'amount', primaryCur);

        container.innerHTML = `
            <div class="space-y-4">
                <!-- Header -->
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <h2 class="text-xl font-extrabold tracking-tight text-slate-900">Income</h2>
                        <p class="text-[11px] text-slate-400">${entries.length} ${entries.length === 1 ? 'credit' : 'credits'} this month</p>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button id="btn-manage-sources" class="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 cursor-pointer tap-scale" title="Income Sources">
                            <i data-lucide="settings" class="w-4 h-4"></i>
                        </button>
                        <button id="btn-add-income" class="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer tap-scale">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add
                        </button>
                    </div>
                </div>

                <!-- Monthly Income Card -->
                <div class="bg-gradient-to-r from-emerald-600 to-emerald-500 rounded-3xl p-4 text-white shadow-md flex items-center justify-between">
                    <div>
                        <span class="text-[10px] uppercase font-bold tracking-widest text-emerald-100">Total Credited</span>
                        <div class="text-2xl font-mono font-extrabold mt-0.5">${formatMultiCurrency(incomeTotals, primaryCur)}</div>
                    </div>
                    <div class="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                        <i data-lucide="coins" class="w-5 h-5"></i>
                    </div>
                </div>

                <!-- Mobile-Friendly Income List -->
                <div class="bento-card divide-y divide-slate-100 overflow-hidden">
                    ${entries.length === 0 ? `
                        <div class="p-8 text-center text-slate-400">
                            <i data-lucide="inbox" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                            <p class="font-semibold text-slate-600 text-xs">No income logged this month</p>
                            <p class="text-[11px] text-slate-400 mt-1">Tap <b>+ Add</b> above to log salary or credits.</p>
                        </div>
                    ` : entries.map(entry => {
                        const cur = (entry.currency || primaryCur).toUpperCase();
                        return `
                            <div class="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-all">
                                <div class="min-w-0">
                                    <div class="text-xs font-bold text-slate-900 truncate">
                                        ${escapeHTML(entry.note || entry.income_sources?.name || 'Income')}
                                    </div>
                                    <div class="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                                        <span class="font-semibold text-slate-500">${escapeHTML(entry.income_sources?.name || 'Other')}</span>
                                        ${entry.bank_accounts?.bank_name ? `<span>•</span><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-semibold">${escapeHTML(entry.bank_accounts.bank_name)}</span>` : ''}
                                        <span>•</span><span>${entry.date_credited}</span>
                                    </div>
                                </div>
                                <div class="flex items-center gap-2 shrink-0">
                                    <span class="text-sm font-mono font-extrabold text-emerald-600">+${formatCurrency(entry.amount, cur)}</span>
                                    <button data-edit-id="${entry.id}" class="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
                                        <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                    <button data-delete-id="${entry.id}" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer">
                                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        setupIncomeListeners(sources, entries, selectedMonth, banks || []);

        if (window.prefilledVoiceTransaction && window.prefilledVoiceTransaction.type === 'income') {
            const voiceData = window.prefilledVoiceTransaction;
            window.prefilledVoiceTransaction = null;

            const matchingSrc = sources.find(s => s.name.toLowerCase().includes(voiceData.category_name?.toLowerCase() || '')) || sources[0];
            const matchingBank = (banks || []).find(b => voiceData.bank_name && b.bank_name.toLowerCase().includes(voiceData.bank_name.toLowerCase()));
            const prefilledEntry = {
                amount: voiceData.amount,
                note: voiceData.note,
                date_credited: voiceData.date,
                source_id: matchingSrc ? matchingSrc.id : null,
                bank_id: matchingBank ? matchingBank.id : null,
                currency: matchingBank ? matchingBank.currency : primaryCur
            };
            setTimeout(() => openEntryModal(prefilledEntry, sources, selectedMonth, banks || []), 100);
        }
    } catch (e) {
        console.error('Income view render error:', e);
        container.innerHTML = `<p class="p-6 text-rose-500 text-xs">Failed to load income: ${escapeHTML(e.message)}</p>`;
    }
}

function setupIncomeListeners(sources, entries, selectedMonth, banks = []) {
    document.getElementById('btn-add-income').addEventListener('click', () => {
        openEntryModal(null, sources, selectedMonth, banks);
    });
    document.getElementById('btn-manage-sources').addEventListener('click', () => {
        openSourcesModal(sources);
    });
    document.querySelectorAll('[data-edit-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            const entry = entries.find(e => e.id === btn.getAttribute('data-edit-id'));
            if (entry) openEntryModal(entry, sources, selectedMonth, banks);
        });
    });
    document.querySelectorAll('[data-delete-id]').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Delete this income entry?')) return;
            showActionSpinner(true);
            try {
                const { error } = await supabase.from('income_entries').delete().eq('id', btn.getAttribute('data-delete-id'));
                if (error) throw error;
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Delete failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
    });
}

function openEntryModal(entry, sources, selectedMonth, banks = []) {
    const isEdit = !!(entry && entry.id);
    const defaultCur = (entry?.currency || userDefaultCurrency || 'EUR').toUpperCase();

    const sourceSelectHTML = sources.map(src => {
        const sel = entry && entry.source_id === src.id ? 'selected' : '';
        return `<option value="${src.id}" ${sel}>${escapeHTML(src.name)}</option>`;
    }).join('');

    const bankOptionsHTML = `<option value="" data-cur="${escapeHTML(defaultCur)}">Cash / Unspecified</option>` + banks.map(b => {
        const sel = entry && entry.bank_id === b.id ? 'selected' : '';
        const bCur = (b.currency || 'EUR').toUpperCase();
        return `<option value="${b.id}" data-cur="${escapeHTML(bCur)}" ${sel}>${escapeHTML(b.bank_name)} (${escapeHTML(bCur)})</option>`;
    }).join('');

    const defaultDate = entry?.date_credited || new Date().toLocaleDateString('en-CA');

    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">${isEdit ? 'Edit Income' : 'New Income'}</h3>
            <p class="text-slate-500 text-xs mb-4">Log money received (credited).</p>

            <form id="income-entry-form" class="space-y-3.5">
                <div class="grid grid-cols-3 gap-2">
                    <div class="col-span-2">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Amount</label>
                        <input type="number" id="entry-amount" required value="${entry ? entry.amount : ''}" min="0.01" step="0.01" placeholder="0.00" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 font-mono text-base font-bold" />
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Currency</label>
                        <select id="entry-currency" class="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs font-bold h-[46px]">
                            <option value="EUR" ${defaultCur === 'EUR' ? 'selected' : ''}>€ EUR</option>
                            <option value="INR" ${defaultCur === 'INR' ? 'selected' : ''}>₹ INR</option>
                            <option value="USD" ${defaultCur === 'USD' ? 'selected' : ''}>$ USD</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Note (Optional)</label>
                    <input type="text" id="entry-note" value="${entry ? escapeHTML(entry.note || '') : ''}" placeholder="e.g. Monthly salary, Refund" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Bank Account</label>
                        <select id="entry-bank-id" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs font-semibold">
                            ${bankOptionsHTML}
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Source</label>
                        <select id="entry-source-id" required class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs font-semibold">
                            ${sourceSelectHTML}
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Date Credited</label>
                    <input type="date" id="entry-date" required value="${defaultDate}" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-2.5 pt-2">
                    <button type="button" id="btn-cancel-modal" class="py-2.5 border border-slate-200 text-slate-600 font-semibold rounded-xl text-xs cursor-pointer">Cancel</button>
                    <button type="submit" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer">Save Income</button>
                </div>
            </form>
        </div>
    `;

    showModal(html, () => {
        document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

        const bankSelect = document.getElementById('entry-bank-id');
        const curSelect = document.getElementById('entry-currency');
        bankSelect.addEventListener('change', () => {
            const opt = bankSelect.selectedOptions[0];
            const bCur = opt?.getAttribute('data-cur');
            if (bCur && bankSelect.value) {
                curSelect.value = bCur;
            }
        });

        document.getElementById('income-entry-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const sourceId = document.getElementById('entry-source-id').value;
            const bankId = bankSelect.value || null;
            const currency = curSelect.value || 'EUR';
            const date = document.getElementById('entry-date').value;
            const amount = parseFloat(document.getElementById('entry-amount').value);
            const note = document.getElementById('entry-note').value;

            if (isNaN(amount) || amount <= 0) {
                alert('Please enter a valid amount greater than zero.');
                return;
            }

            const entryMonth = date.substring(0, 7);

            showActionSpinner(true);
            try {
                if (isEdit) {
                    const { error } = await supabase
                        .from('income_entries')
                        .update({ source_id: sourceId, bank_id: bankId, currency, amount, date_credited: date, note, month: entryMonth })
                        .eq('id', entry.id);
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('income_entries')
                        .insert({ user_id: currentUser.id, source_id: sourceId, bank_id: bankId, currency, amount, date_credited: date, note, month: entryMonth });
                    if (error) throw error;

                    // Add to selected bank's current_balance
                    if (bankId) {
                        const targetBank = banks.find(b => b.id === bankId);
                        if (targetBank) {
                            const nextBal = parseFloat(targetBank.current_balance || 0) + amount;
                            await supabase.from('bank_accounts').update({ current_balance: nextBal }).eq('id', bankId);
                        }
                    }
                }

                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Operation failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
    });
}

function openSourcesModal(sources) {
    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">Income Sources</h3>
            <p class="text-slate-500 text-xs mb-4">Add or remove income sources.</p>
            <form id="add-source-inline-form" class="flex gap-2 mb-4">
                <input type="text" id="new-source-name" required placeholder="e.g. Salary, Freelance" class="grow px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-xl text-xs" />
                <button type="submit" class="bg-slate-900 text-white rounded-xl px-4 py-2 text-xs font-bold cursor-pointer">Add</button>
            </form>
            <div class="max-h-[220px] overflow-y-auto mb-4 border border-slate-100 rounded-xl divide-y divide-slate-100">
                ${sources.map(src => `
                    <div class="flex items-center justify-between p-3 bg-white text-xs">
                        <span class="font-semibold text-slate-800">${escapeHTML(src.name)}</span>
                        <button data-del-source-id="${src.id}" class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                `).join('')}
            </div>
            <button type="button" id="btn-close-sources-modal" class="w-full py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer">Done</button>
        </div>
    `;
    showModal(html, () => {
        document.getElementById('btn-close-sources-modal').addEventListener('click', closeModal);
        document.getElementById('add-source-inline-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('new-source-name').value.trim();
            if (!name) return;
            showActionSpinner(true);
            try {
                const { error } = await supabase.from('income_sources').insert({ user_id: currentUser.id, name });
                if (error) throw error;
                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
        document.querySelectorAll('[data-del-source-id]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Delete this source and its entries?')) return;
                showActionSpinner(true);
                try {
                    const { error } = await supabase.from('income_sources').delete().eq('id', btn.getAttribute('data-del-source-id'));
                    if (error) throw error;
                    closeModal();
                    await reFetchAndRenderCurrentView();
                } catch (err) {
                    alert('Failed: ' + err.message);
                } finally {
                    showActionSpinner(false);
                }
            });
        });
    });
}
