import { supabase } from './supabase.js';
import { currentUser, userDefaultCurrency, reFetchAndRenderCurrentView, showModal, closeModal, showActionSpinner } from './app.js';
import { formatCurrency, sumByCurrency, escapeHTML } from './utils.js';

export async function render(container) {
    if (!currentUser) return;

    try {
        const [
            { data: accounts, error },
            { data: transfers }
        ] = await Promise.all([
            supabase
                .from('bank_accounts')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('bank_name', { ascending: true }),
            supabase
                .from('bank_transfers')
                .select('id, amount, currency, date, note, from_bank_id, to_bank_id')
                .eq('user_id', currentUser.id)
                .order('date', { ascending: false })
                .limit(8)
        ]);

        if (error) throw error;

        const totals = sumByCurrency(accounts, 'current_balance', userDefaultCurrency);
        const primaryCur = userDefaultCurrency || 'EUR';
        const secondaryEntries = Object.entries(totals).filter(([c, v]) => c !== primaryCur && Math.abs(v) > 0.001);

        container.innerHTML = `
            <div class="space-y-4">
                <!-- Header -->
                <div class="flex items-center justify-between">
                    <div>
                        <h2 class="text-xl font-extrabold tracking-tight text-slate-900">Bank Accounts</h2>
                        <p class="text-[11px] text-slate-400">Tap any account to update its current balance</p>
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${accounts.length >= 2 ? `
                            <button id="btn-transfer-bank" class="px-3 py-2 bg-white border border-slate-200 text-slate-700 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer tap-scale">
                                <i data-lucide="arrow-left-right" class="w-3.5 h-3.5"></i> Transfer
                            </button>
                        ` : ''}
                        <button id="btn-add-bank" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer tap-scale">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add Bank
                        </button>
                    </div>
                </div>

                <!-- Total Cash Hero Card with Euro/Banknote Graphic -->
                <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
                    <svg class="absolute -right-4 -bottom-4 w-36 h-36 text-emerald-400/10 pointer-events-none" viewBox="0 0 120 120" fill="none">
                        <rect x="12" y="30" width="96" height="60" rx="12" stroke="currentColor" stroke-width="5"/>
                        <circle cx="60" cy="60" r="16" stroke="currentColor" stroke-width="5"/>
                        <text x="60" y="66" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800">€</text>
                    </svg>

                    <div class="relative z-10">
                        <span class="text-[10px] uppercase font-bold tracking-widest text-emerald-300">Total Cash Across Banks</span>
                        <div class="text-3xl font-mono font-extrabold tracking-tight mt-1">
                            ${formatCurrency(totals[primaryCur] || 0, primaryCur)}
                        </div>
                        ${secondaryEntries.length > 0 ? `
                            <div class="flex flex-wrap gap-2 mt-2">
                                ${secondaryEntries.map(([cur, val]) => `
                                    <span class="px-2.5 py-1 rounded-full bg-white/10 text-xs font-mono font-bold text-amber-300">
                                        + ${formatCurrency(val, cur)}
                                    </span>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                </div>

                <!-- Bank Accounts List -->
                <div class="space-y-3">
                    ${accounts.length === 0 ? `
                        <div class="bento-card p-8 text-center text-slate-400">
                            <i data-lucide="landmark" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                            <p class="font-semibold text-slate-600 text-xs">No bank accounts yet</p>
                            <p class="text-[11px] text-slate-400 mt-1">Tap <b>Add Bank</b> above to add your EUR or INR accounts.</p>
                        </div>
                    ` : accounts.map(acc => {
                        const cur = (acc.currency || 'EUR').toUpperCase();
                        const badgeClass = cur === 'INR'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                        const symbol = cur === 'INR' ? '₹' : cur === 'USD' ? '$' : '€';

                        return `
                            <div class="bento-card p-4 flex items-center justify-between gap-3">
                                <div class="flex items-center gap-3 min-w-0">
                                    <div class="w-11 h-11 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center font-black text-base shrink-0">
                                        ${symbol}
                                    </div>
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-2">
                                            <span class="font-bold text-slate-900 text-sm truncate">${escapeHTML(acc.bank_name)}</span>
                                            <span class="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded-md border ${badgeClass}">${escapeHTML(cur)}</span>
                                        </div>
                                        <span class="text-[11px] font-mono text-slate-400 block truncate">
                                            ${acc.account_number ? `A/C ${escapeHTML(acc.account_number)}` : 'Current Balance'}
                                        </span>
                                    </div>
                                </div>

                                <div class="flex items-center gap-2 shrink-0">
                                    <div class="text-right">
                                        <div class="text-base font-mono font-extrabold text-slate-900">
                                            ${formatCurrency(acc.current_balance || 0, cur)}
                                        </div>
                                        <button data-update-bal-id="${acc.id}" class="text-[10px] font-bold text-emerald-600 hover:underline cursor-pointer">
                                            Update Balance
                                        </button>
                                    </div>
                                    <button data-edit-bank-id="${acc.id}" class="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer" title="Edit Bank">
                                        <i data-lucide="more-vertical" class="w-4 h-4"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>

                ${transfers && transfers.length > 0 ? `
                    <div class="space-y-2 pt-1">
                        <span class="text-xs font-extrabold text-slate-800 px-1 block">Recent Transfers</span>
                        <div class="bento-card divide-y divide-slate-100 overflow-hidden">
                            ${transfers.map(t => {
                                const fromName = accounts.find(a => a.id === t.from_bank_id)?.bank_name || 'Account';
                                const toName = accounts.find(a => a.id === t.to_bank_id)?.bank_name || 'Account';
                                return `
                                    <div class="p-3.5 flex items-center justify-between gap-3">
                                        <div class="flex items-center gap-3 min-w-0">
                                            <div class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                                <i data-lucide="arrow-left-right" class="w-4 h-4"></i>
                                            </div>
                                            <div class="min-w-0">
                                                <div class="text-xs font-bold text-slate-900 truncate">${escapeHTML(fromName)} → ${escapeHTML(toName)}</div>
                                                <div class="text-[10px] text-slate-400 truncate">${t.note ? `${escapeHTML(t.note)} • ` : ''}${t.date}</div>
                                            </div>
                                        </div>
                                        <span class="text-xs font-mono font-extrabold text-blue-500 shrink-0">${formatCurrency(t.amount, t.currency)}</span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        document.getElementById('btn-add-bank').addEventListener('click', () => openBankModal(null));
        const transferBtn = document.getElementById('btn-transfer-bank');
        if (transferBtn) {
            transferBtn.addEventListener('click', () => openTransferModal(accounts));
        }

        document.querySelectorAll('[data-update-bal-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const acc = accounts.find(a => a.id === btn.getAttribute('data-update-bal-id'));
                if (acc) openQuickBalanceModal(acc);
            });
        });

        document.querySelectorAll('[data-edit-bank-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const acc = accounts.find(a => a.id === btn.getAttribute('data-edit-bank-id'));
                if (acc) openBankModal(acc);
            });
        });
    } catch (e) {
        console.error('Banks view render error:', e);
        container.innerHTML = `<p class="p-6 text-rose-500 text-xs">Failed to load banks: ${escapeHTML(e.message)}</p>`;
    }
}

function openQuickBalanceModal(acc) {
    const cur = (acc.currency || 'EUR').toUpperCase();
    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">${escapeHTML(acc.bank_name)}</h3>
            <p class="text-xs text-slate-500 mb-4">Set your current available balance (${escapeHTML(cur)}).</p>
            <form id="quick-bal-form" class="space-y-4">
                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Current Balance (${escapeHTML(cur)})</label>
                    <input type="number" id="qb-amount" required step="0.01" value="${acc.current_balance || 0}" class="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-base font-bold text-slate-900 outline-none focus:border-emerald-500" />
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <button type="button" id="qb-cancel" class="py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">Cancel</button>
                    <button type="submit" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer">Save Balance</button>
                </div>
            </form>
        </div>
    `;

    showModal(html, () => {
        document.getElementById('qb-cancel').addEventListener('click', closeModal);
        document.getElementById('quick-bal-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const val = parseFloat(document.getElementById('qb-amount').value);
            if (isNaN(val)) return;

            showActionSpinner(true);
            try {
                const { error } = await supabase
                    .from('bank_accounts')
                    .update({ current_balance: val })
                    .eq('id', acc.id);
                if (error) throw error;
                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Update failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
    });
}

function openBankModal(acc) {
    const isEdit = !!acc;
    const cur = (acc?.currency || userDefaultCurrency || 'EUR').toUpperCase();

    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">${isEdit ? 'Edit Bank Account' : 'Add Bank Account'}</h3>
            <p class="text-xs text-slate-500 mb-4">Choose the currency for this account (e.g. EUR or INR).</p>
            <form id="bank-crud-form" class="space-y-3.5">
                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Bank Name</label>
                    <input type="text" id="bk-name" required value="${isEdit ? escapeHTML(acc.bank_name) : ''}" placeholder="e.g. Revolut, N26, HDFC" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-emerald-500" />
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Currency</label>
                        <select id="bk-currency" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-emerald-500">
                            <option value="EUR" ${cur === 'EUR' ? 'selected' : ''}>€ EUR (Euro)</option>
                            <option value="INR" ${cur === 'INR' ? 'selected' : ''}>₹ INR (Rupee)</option>
                            <option value="USD" ${cur === 'USD' ? 'selected' : ''}>$ USD (Dollar)</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Current Balance</label>
                        <input type="number" id="bk-balance" required step="0.01" value="${isEdit ? (acc.current_balance || 0) : 0}" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold outline-none focus:border-emerald-500" />
                    </div>
                </div>
                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Account No. (Optional)</label>
                    <input type="text" id="bk-num" value="${isEdit ? escapeHTML(acc.account_number || '') : ''}" placeholder="e.g. **** 4821" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs outline-none focus:border-emerald-500" />
                </div>
                <div class="flex gap-2.5 pt-2">
                    ${isEdit ? `<button type="button" id="bk-delete" class="px-3.5 py-2.5 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold cursor-pointer">Delete</button>` : ''}
                    <button type="button" id="bk-cancel" class="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">Cancel</button>
                    <button type="submit" class="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer">Save</button>
                </div>
            </form>
        </div>
    `;

    showModal(html, () => {
        document.getElementById('bk-cancel').addEventListener('click', closeModal);

        const delBtn = document.getElementById('bk-delete');
        if (delBtn) {
            delBtn.addEventListener('click', async () => {
                if (!confirm(`Delete ${acc.bank_name}?`)) return;
                showActionSpinner(true);
                try {
                    const { error } = await supabase.from('bank_accounts').delete().eq('id', acc.id);
                    if (error) throw error;
                    closeModal();
                    await reFetchAndRenderCurrentView();
                } catch (err) {
                    alert('Delete failed: ' + err.message);
                } finally {
                    showActionSpinner(false);
                }
            });
        }

        document.getElementById('bank-crud-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const bank_name = document.getElementById('bk-name').value.trim();
            const currency = document.getElementById('bk-currency').value;
            const current_balance = parseFloat(document.getElementById('bk-balance').value || 0);
            const account_number = document.getElementById('bk-num').value.trim();

            if (!bank_name) return;

            showActionSpinner(true);
            try {
                if (isEdit) {
                    const { error } = await supabase
                        .from('bank_accounts')
                        .update({ bank_name, currency, current_balance, account_number })
                        .eq('id', acc.id);
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('bank_accounts')
                        .insert({ user_id: currentUser.id, bank_name, currency, current_balance, account_number });
                    if (error) throw error;
                }
                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Save failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
    });
}

function openTransferModal(accounts) {
    const bankOpts = accounts.map((a, idx) =>
        `<option value="${a.id}" data-cur="${escapeHTML(a.currency || 'EUR')}" ${idx === 1 ? '' : ''}>${escapeHTML(a.bank_name)} (${formatCurrency(a.current_balance || 0, a.currency || 'EUR')})</option>`
    ).join('');
    const today = new Date().toLocaleDateString('en-CA');

    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">Bank Transfer</h3>
            <p class="text-xs text-slate-500 mb-4">Move money between accounts without counting as spending.</p>
            <form id="bank-transfer-form" class="space-y-3.5">
                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">From</label>
                        <select id="tr-from" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">${bankOpts}</select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">To</label>
                        <select id="tr-to" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold">${bankOpts}</select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" id="tr-amt-lbl">Amount Sent</label>
                        <input type="number" id="tr-amount" required min="0.01" step="0.01" placeholder="0.00" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold" />
                    </div>
                    <div id="tr-recv-wrap" class="hidden">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1" id="tr-recv-lbl">Amount Received</label>
                        <input type="number" id="tr-recv-amount" min="0.01" step="0.01" placeholder="Converted" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm font-bold" />
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Date</label>
                        <input type="date" id="tr-date" required value="${today}" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Note</label>
                        <input type="text" id="tr-note" placeholder="Optional" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2.5 pt-2">
                    <button type="button" id="tr-cancel" class="py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">Cancel</button>
                    <button type="submit" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer">Transfer</button>
                </div>
            </form>
        </div>
    `;

    showModal(html, () => {
        const fromSel = document.getElementById('tr-from');
        const toSel = document.getElementById('tr-to');
        if (accounts.length > 1) toSel.selectedIndex = 1;

        const recvWrap = document.getElementById('tr-recv-wrap');
        const recvInput = document.getElementById('tr-recv-amount');
        const syncCurLabels = () => {
            const fromCur = fromSel.selectedOptions[0]?.getAttribute('data-cur') || 'EUR';
            const toCur = toSel.selectedOptions[0]?.getAttribute('data-cur') || 'EUR';
            document.getElementById('tr-amt-lbl').textContent = `Amount (${fromCur})`;
            document.getElementById('tr-recv-lbl').textContent = `Received (${toCur})`;
            const diff = fromCur !== toCur;
            recvWrap.classList.toggle('hidden', !diff);
            recvInput.required = diff;
        };
        fromSel.addEventListener('change', syncCurLabels);
        toSel.addEventListener('change', syncCurLabels);
        syncCurLabels();

        document.getElementById('tr-cancel').addEventListener('click', closeModal);
        document.getElementById('bank-transfer-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fromId = fromSel.value;
            const toId = toSel.value;
            if (fromId === toId) {
                alert('Please choose two different bank accounts.');
                return;
            }
            const amt = parseFloat(document.getElementById('tr-amount').value);
            const fromBank = accounts.find(a => a.id === fromId);
            const toBank = accounts.find(a => a.id === toId);
            const diffCur = (fromBank.currency || 'EUR') !== (toBank.currency || 'EUR');
            const recvAmt = diffCur ? parseFloat(recvInput.value) : amt;
            const date = document.getElementById('tr-date').value;
            const note = document.getElementById('tr-note').value.trim();

            if (isNaN(amt) || amt <= 0 || isNaN(recvAmt) || recvAmt <= 0) return;

            showActionSpinner(true);
            try {
                const { error: trErr } = await supabase.from('bank_transfers').insert({
                    user_id: currentUser.id,
                    from_bank_id: fromId,
                    to_bank_id: toId,
                    amount: amt,
                    currency: fromBank.currency || 'EUR',
                    date,
                    note,
                    month: date.substring(0, 7)
                });
                if (trErr) throw trErr;

                await Promise.all([
                    supabase.from('bank_accounts').update({ current_balance: parseFloat(fromBank.current_balance || 0) - amt }).eq('id', fromId),
                    supabase.from('bank_accounts').update({ current_balance: parseFloat(toBank.current_balance || 0) + recvAmt }).eq('id', toId)
                ]);

                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Transfer failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
    });
}
