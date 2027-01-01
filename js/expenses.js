import { supabase } from './supabase.js';
import { currentUser, userDefaultCurrency, reFetchAndRenderCurrentView, showModal, closeModal, showActionSpinner } from './app.js';
import { formatCurrency, sumByCurrency, formatMultiCurrency, escapeHTML } from './utils.js';
import { NaiveBayesClassifier } from './classifier.js';

export async function render(container, selectedMonth) {
    if (!currentUser) return;

    try {
        const [
            { data: categories, error: cErr },
            { data: entries, error: eErr },
            { data: trainingData },
            { data: banks }
        ] = await Promise.all([
            supabase.from('expense_categories').select('*').eq('user_id', currentUser.id).order('name', { ascending: true }),
            supabase.from('expense_entries')
                .select('id, amount, currency, date, note, category_id, bank_id, expense_categories(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .eq('month', selectedMonth)
                .order('date', { ascending: false }),
            supabase.from('expense_entries').select('note, category_id, amount').eq('user_id', currentUser.id).order('date', { ascending: false }).limit(200),
            supabase.from('bank_accounts').select('id, bank_name, currency, current_balance').eq('user_id', currentUser.id).order('bank_name', { ascending: true })
        ]);
        if (cErr) throw cErr;
        if (eErr) throw eErr;

        const primaryCur = userDefaultCurrency || 'EUR';
        const expenseTotals = sumByCurrency(entries, 'amount', primaryCur);

        const classifier = new NaiveBayesClassifier();
        if (trainingData) {
            trainingData.forEach(e => {
                if (e.note && e.category_id) classifier.train(e.note, e.category_id);
            });
        }

        container.innerHTML = `
            <div class="space-y-4">
                <!-- Header -->
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <h2 class="text-xl font-extrabold tracking-tight text-slate-900">Expenses</h2>
                        <p class="text-[11px] text-slate-400">${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} this month</p>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button id="btn-manage-exp-categories" class="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 cursor-pointer tap-scale" title="Categories">
                            <i data-lucide="tag" class="w-4 h-4"></i>
                        </button>
                        <button id="btn-import-csv" class="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 cursor-pointer tap-scale" title="Import CSV">
                            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i>
                        </button>
                        <button id="btn-add-expense" class="px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer tap-scale">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add
                        </button>
                    </div>
                </div>

                <!-- Monthly Spent Card -->
                <div class="bg-gradient-to-r from-rose-600 to-rose-500 rounded-3xl p-4 text-white shadow-md flex items-center justify-between">
                    <div>
                        <span class="text-[10px] uppercase font-bold tracking-widest text-rose-100">Total Spent</span>
                        <div class="text-2xl font-mono font-extrabold mt-0.5">${formatMultiCurrency(expenseTotals, primaryCur)}</div>
                    </div>
                    <div class="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                        <i data-lucide="receipt" class="w-5 h-5"></i>
                    </div>
                </div>

                <!-- Search & Category Filter -->
                <div class="grid grid-cols-5 gap-2">
                    <div class="relative col-span-3">
                        <input type="text" id="expense-search" placeholder="Search note or amount..." class="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 outline-none rounded-2xl focus:border-emerald-500 text-xs" />
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <i data-lucide="search" class="w-4 h-4"></i>
                        </div>
                    </div>
                    <select id="expense-filter-cat" class="col-span-2 px-3 py-2.5 bg-white border border-slate-200 outline-none rounded-2xl focus:border-emerald-500 text-xs font-semibold text-slate-700">
                        <option value="ALL">All</option>
                        ${categories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('')}
                    </select>
                </div>

                <!-- Mobile-Friendly Expense List -->
                <div class="bento-card divide-y divide-slate-100 overflow-hidden" id="expense-main-list">
                    ${entries.length === 0 ? `
                        <div class="p-8 text-center text-slate-400">
                            <i data-lucide="inbox" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                            <p class="font-semibold text-slate-600 text-xs">No expenses logged this month</p>
                            <p class="text-[11px] text-slate-400 mt-1">Tap <b>+ Add</b> above or use your phone shortcut.</p>
                        </div>
                    ` : entries.map(entry => {
                        const cur = (entry.currency || primaryCur).toUpperCase();
                        return `
                            <div class="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-all expense-row-element"
                                 data-cat-id="${entry.category_id}"
                                 data-text-note="${escapeHTML((entry.note || '').toLowerCase())}"
                                 data-text-amount="${entry.amount}">
                                <div class="min-w-0">
                                    <div class="text-xs font-bold text-slate-900 truncate">
                                        ${escapeHTML(entry.note || entry.expense_categories?.name || 'Expense')}
                                    </div>
                                    <div class="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                                        <span class="font-semibold text-slate-500">${escapeHTML(entry.expense_categories?.name || 'Uncategorized')}</span>
                                        ${entry.bank_accounts?.bank_name ? `<span>•</span><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-semibold">${escapeHTML(entry.bank_accounts.bank_name)}</span>` : ''}
                                        <span>•</span><span>${entry.date}</span>
                                    </div>
                                </div>
                                <div class="flex items-center gap-2 shrink-0">
                                    <span class="text-sm font-mono font-extrabold text-rose-600">-${formatCurrency(entry.amount, cur)}</span>
                                    <button data-edit-expense-id="${entry.id}" class="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
                                        <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                    <button data-delete-expense-id="${entry.id}" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer">
                                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        setupExpensesListeners(categories, entries, selectedMonth, classifier, trainingData, banks || []);

        if (window.prefilledVoiceTransaction && window.prefilledVoiceTransaction.type === 'expense') {
            const voiceData = window.prefilledVoiceTransaction;
            window.prefilledVoiceTransaction = null;

            const matchingCat = categories.find(c => c.name.toLowerCase().includes(voiceData.category_name?.toLowerCase() || '')) || categories[0];
            const matchingBank = (banks || []).find(b => voiceData.bank_name && b.bank_name.toLowerCase().includes(voiceData.bank_name.toLowerCase()));
            const prefilledEntry = {
                amount: voiceData.amount,
                note: voiceData.note,
                date: voiceData.date,
                category_id: matchingCat ? matchingCat.id : null,
                bank_id: matchingBank ? matchingBank.id : null,
                currency: matchingBank ? matchingBank.currency : primaryCur
            };
            setTimeout(() => openExpenseModal(prefilledEntry, categories, selectedMonth, classifier, trainingData, banks || []), 100);
        }
    } catch (e) {
        console.error('Expenses view render failure:', e);
        container.innerHTML = `<p class="p-6 text-rose-500 text-xs">Failed to load expenses: ${escapeHTML(e.message)}</p>`;
    }
}

function setupExpensesListeners(categories, entries, selectedMonth, classifier, trainingData, banks = []) {
    document.getElementById('btn-add-expense').addEventListener('click', () => {
        openExpenseModal(null, categories, selectedMonth, classifier, trainingData, banks);
    });
    document.getElementById('btn-manage-exp-categories').addEventListener('click', () => {
        openCategoriesModal(categories);
    });
    document.getElementById('btn-import-csv').addEventListener('click', () => {
        openCsvImportModal(categories, selectedMonth);
    });

    const search = document.getElementById('expense-search');
    const filterSelect = document.getElementById('expense-filter-cat');
    const handleSearchFilter = () => {
        const query = search.value.trim().toLowerCase();
        const catTarget = filterSelect.value;
        document.querySelectorAll('.expense-row-element').forEach(row => {
            const catId = row.getAttribute('data-cat-id');
            const noteText = row.getAttribute('data-text-note');
            const amtText = row.getAttribute('data-text-amount');
            const matchesSearch = !query || noteText.includes(query) || amtText.includes(query);
            const matchesCat = catTarget === 'ALL' || catId === catTarget;
            row.classList.toggle('hidden', !(matchesSearch && matchesCat));
        });
    };
    search.addEventListener('input', handleSearchFilter);
    filterSelect.addEventListener('change', handleSearchFilter);

    document.querySelectorAll('[data-edit-expense-id]').forEach(btn => {
        btn.addEventListener('click', () => {
            const entry = entries.find(e => e.id === btn.getAttribute('data-edit-expense-id'));
            openExpenseModal(entry, categories, selectedMonth, classifier, trainingData, banks);
        });
    });

    document.querySelectorAll('[data-delete-expense-id]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-delete-expense-id');
            if (!confirm('Delete this expense?')) return;
            showActionSpinner(true);
            try {
                const { error } = await supabase.from('expense_entries').delete().eq('id', id);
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

function openExpenseModal(entry, categories, selectedMonth, classifier, trainingData, banks = []) {
    const isEdit = !!(entry && entry.id);
    const defaultCur = (entry?.currency || userDefaultCurrency || 'EUR').toUpperCase();

    const catOptionsHTML = categories.map(c => {
        const sel = entry && entry.category_id === c.id ? 'selected' : '';
        return `<option value="${c.id}" ${sel}>${escapeHTML(c.name)}</option>`;
    }).join('');

    const bankOptionsHTML = `<option value="" data-cur="${escapeHTML(defaultCur)}">Cash / No Bank</option>` + banks.map(b => {
        const sel = entry && entry.bank_id === b.id ? 'selected' : '';
        const bCur = (b.currency || 'EUR').toUpperCase();
        return `<option value="${b.id}" data-cur="${escapeHTML(bCur)}" ${sel}>${escapeHTML(b.bank_name)} (${escapeHTML(bCur)})</option>`;
    }).join('');

    const defaultDate = entry?.date || new Date().toLocaleDateString('en-CA');

    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">${isEdit ? 'Edit Expense' : 'New Expense'}</h3>
            <p class="text-slate-500 text-xs mb-4">Log money spent (debited).</p>

            <form id="expense-entry-form" class="space-y-3.5">
                <div class="grid grid-cols-3 gap-2">
                    <div class="col-span-2">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Amount</label>
                        <input type="number" id="exp-amount" required value="${entry ? entry.amount : ''}" min="0.01" step="0.01" placeholder="0.00" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 font-mono text-base font-bold" />
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Currency</label>
                        <select id="exp-currency" class="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 text-xs font-bold h-[46px]">
                            <option value="EUR" ${defaultCur === 'EUR' ? 'selected' : ''}>€ EUR</option>
                            <option value="INR" ${defaultCur === 'INR' ? 'selected' : ''}>₹ INR</option>
                            <option value="USD" ${defaultCur === 'USD' ? 'selected' : ''}>$ USD</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Note (Where did you spend?)</label>
                    <input type="text" id="exp-note" value="${entry ? escapeHTML(entry.note || '') : ''}" placeholder="e.g. Groceries, Coffee, Metro" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Bank Account</label>
                        <select id="exp-bank-id" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 text-xs font-semibold">
                            ${bankOptionsHTML}
                        </select>
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Category</label>
                        <select id="exp-cat-id" required class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 text-xs font-semibold">
                            ${catOptionsHTML}
                        </select>
                    </div>
                </div>

                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Date</label>
                    <input type="date" id="exp-date" required value="${defaultDate}" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-rose-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-2.5 pt-2">
                    <button type="button" id="btn-cancel-modal" class="py-2.5 border border-slate-200 text-slate-600 font-semibold rounded-xl text-xs cursor-pointer">Cancel</button>
                    <button type="submit" class="py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold cursor-pointer">Save Expense</button>
                </div>
            </form>
        </div>
    `;

    showModal(html, () => {
        document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);

        const bankSelect = document.getElementById('exp-bank-id');
        const curSelect = document.getElementById('exp-currency');
        bankSelect.addEventListener('change', () => {
            const opt = bankSelect.selectedOptions[0];
            const bCur = opt?.getAttribute('data-cur');
            if (bCur && bankSelect.value) {
                curSelect.value = bCur;
            }
        });

        document.getElementById('expense-entry-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const categoryId = document.getElementById('exp-cat-id').value;
            const bankId = bankSelect.value || null;
            const currency = curSelect.value || 'EUR';
            const date = document.getElementById('exp-date').value;
            const amount = parseFloat(document.getElementById('exp-amount').value);
            const note = document.getElementById('exp-note').value;

            if (isNaN(amount) || amount <= 0) {
                alert('Please enter a valid amount greater than zero.');
                return;
            }

            const entryMonth = date.substring(0, 7);

            // Anomaly check (2.5σ)
            if (trainingData && trainingData.length > 0) {
                const categoryData = trainingData.filter(d => d.category_id === categoryId && d.amount);
                if (categoryData.length >= 3) {
                    const amounts = categoryData.map(d => parseFloat(d.amount));
                    const mean = amounts.reduce((s, v) => s + v, 0) / amounts.length;
                    const stdDev = Math.sqrt(amounts.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / amounts.length);
                    if (stdDev > 0 && amount > mean + 2.5 * stdDev) {
                        if (!confirm(`Unusual amount (${formatCurrency(amount, currency)}) vs your average (${formatCurrency(mean, currency)}). Save anyway?`)) return;
                    }
                }
            }

            showActionSpinner(true);
            try {
                if (isEdit) {
                    const { error } = await supabase
                        .from('expense_entries')
                        .update({ category_id: categoryId, bank_id: bankId, currency, amount, date, note, month: entryMonth })
                        .eq('id', entry.id);
                    if (error) throw error;
                } else {
                    const { error } = await supabase
                        .from('expense_entries')
                        .insert({ user_id: currentUser.id, category_id: categoryId, bank_id: bankId, currency, amount, date, note, month: entryMonth });
                    if (error) throw error;

                    // Deduct from selected bank's current_balance
                    if (bankId) {
                        const targetBank = banks.find(b => b.id === bankId);
                        if (targetBank) {
                            const nextBal = parseFloat(targetBank.current_balance || 0) - amount;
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

        const expNoteInput = document.getElementById('exp-note');
        const expCatSelect = document.getElementById('exp-cat-id');
        let userManuallyChangedCategory = false;
        expCatSelect.addEventListener('change', () => { userManuallyChangedCategory = true; });
        if (classifier && !isEdit) {
            expNoteInput.addEventListener('input', () => {
                if (userManuallyChangedCategory) return;
                const predictedCat = classifier.predict(expNoteInput.value);
                if (predictedCat) expCatSelect.value = predictedCat;
            });
        }
    });
}

function openCsvImportModal(categories, selectedMonth) {
    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">Import CSV</h3>
            <p class="text-slate-500 text-xs mb-4">Upload a bank statement CSV and map columns.</p>
            <div id="csv-stage-1" class="space-y-4">
                <div class="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-8 text-center bg-slate-50 cursor-pointer relative">
                    <input type="file" id="csv-file-selector" accept=".csv" class="absolute inset-0 opacity-0 cursor-pointer h-full w-full" />
                    <p class="text-xs font-semibold text-slate-700">Tap to choose CSV file</p>
                </div>
            </div>
            <div id="csv-stage-2" class="hidden space-y-4">
                <div class="grid grid-cols-3 gap-2">
                    <div><label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Date</label><select id="map-date" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Amount</label><select id="map-amount" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select></div>
                    <div><label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Note</label><select id="map-desc" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select></div>
                </div>
                <button type="button" id="btn-process-mapped" class="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold">Next</button>
            </div>
            <div id="csv-stage-3" class="hidden space-y-4">
                <div class="max-h-[240px] overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100 bg-white">
                    <div id="csv-allocation-sheets-rows"></div>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <button type="button" id="btn-cancel-import" class="py-2.5 border border-slate-200 text-slate-600 font-semibold rounded-xl text-xs">Cancel</button>
                    <button id="btn-publish-imported" class="py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold">Import</button>
                </div>
            </div>
        </div>
    `;

    showModal(html, () => {
        let parsedRows = [];
        let headers = [];
        document.getElementById('csv-file-selector').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
                const rows = evt.target.result.split(/\r?\n/).filter(l => l.trim().length > 0).map(line => {
                    const res = []; let cur = ''; let q = false;
                    for (let i = 0; i < line.length; i++) {
                        if (line[i] === '"') q = !q;
                        else if (line[i] === ',' && !q) { res.push(cur.trim()); cur = ''; }
                        else cur += line[i];
                    }
                    res.push(cur.trim());
                    return res;
                });
                if (rows.length < 2) { alert('CSV needs at least 1 header and 1 data row.'); return; }
                document.getElementById('csv-stage-1').classList.add('hidden');
                document.getElementById('csv-stage-2').classList.remove('hidden');
                headers = rows[0];
                parsedRows = rows.slice(1);
                const dropHTML = headers.map((h, i) => `<option value="${i}">${escapeHTML(h || `Col ${i}`)}</option>`).join('');
                ['map-date', 'map-amount', 'map-desc'].forEach(id => { document.getElementById(id).innerHTML = dropHTML; });
            };
            reader.readAsText(file);
        });

        document.getElementById('btn-process-mapped').addEventListener('click', () => {
            const dateIdx = parseInt(document.getElementById('map-date').value);
            const amtIdx = parseInt(document.getElementById('map-amount').value);
            const descIdx = parseInt(document.getElementById('map-desc').value);
            document.getElementById('csv-stage-2').classList.add('hidden');
            document.getElementById('csv-stage-3').classList.remove('hidden');
            const rowsContainer = document.getElementById('csv-allocation-sheets-rows');
            rowsContainer.innerHTML = '';
            const mappedData = parsedRows.map((r, rowIdx) => {
                const rowDate = r[dateIdx] || `${selectedMonth}-01`;
                const rawAmt = parseFloat(r[amtIdx] || 0);
                const desc = r[descIdx] || 'Imported Entry';
                if (isNaN(rawAmt) || rawAmt <= 0) return null;
                const categoryDrop = categories.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('');
                const item = document.createElement('div');
                item.className = 'p-3 flex items-center justify-between gap-2 text-xs';
                item.innerHTML = `
                    <div class="min-w-0 grow">
                        <span class="text-[10px] text-slate-400 font-mono block">${escapeHTML(rowDate)}</span>
                        <input type="text" value="${escapeHTML(desc)}" class="font-semibold text-slate-800 bg-transparent outline-none w-full" id="row-desc-${rowIdx}" />
                        <span class="font-mono text-xs font-bold text-rose-600">${formatCurrency(rawAmt, userDefaultCurrency)}</span>
                    </div>
                    <select id="row-cat-${rowIdx}" class="bg-white border border-slate-200 rounded-lg p-1.5 text-[11px]">${categoryDrop}</select>
                `;
                rowsContainer.appendChild(item);
                return { rowIdx, date: rowDate, amount: rawAmt };
            }).filter(Boolean);

            const compileBtn = document.getElementById('btn-publish-imported');
            compileBtn.textContent = `Import (${mappedData.length})`;
            document.getElementById('btn-cancel-import').addEventListener('click', closeModal);
            compileBtn.onclick = async () => {
                showActionSpinner(true);
                try {
                    const inserts = mappedData.map(d => {
                        const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : `${selectedMonth}-01`;
                        return {
                            user_id: currentUser.id,
                            category_id: document.getElementById(`row-cat-${d.rowIdx}`).value,
                            currency: userDefaultCurrency || 'EUR',
                            amount: d.amount,
                            date: isoDate,
                            note: document.getElementById(`row-desc-${d.rowIdx}`).value,
                            month: isoDate.substring(0, 7)
                        };
                    });
                    const { error } = await supabase.from('expense_entries').insert(inserts);
                    if (error) throw error;
                    closeModal();
                    await reFetchAndRenderCurrentView();
                } catch (err) {
                    alert('Import failed: ' + err.message);
                } finally {
                    showActionSpinner(false);
                }
            };
        });
    });
}

function openCategoriesModal(categories) {
    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">Expense Categories</h3>
            <p class="text-slate-500 text-xs mb-4">Add or remove spending categories.</p>
            <form id="add-exp-cat-form" class="flex gap-2 mb-4">
                <input type="text" id="new-cat-name" required placeholder="e.g. Groceries, Rent" class="grow px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-xl text-xs" />
                <button type="submit" class="bg-slate-900 text-white rounded-xl px-4 py-2 text-xs font-bold cursor-pointer">Add</button>
            </form>
            <div class="max-h-[220px] overflow-y-auto mb-4 border border-slate-100 rounded-xl divide-y divide-slate-100">
                ${categories.map(c => `
                    <div class="flex items-center justify-between p-3 bg-white text-xs">
                        <span class="font-semibold text-slate-800">${escapeHTML(c.name)}</span>
                        <button data-del-exp-cat="${c.id}" class="text-slate-400 hover:text-rose-500 p-1 cursor-pointer">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                `).join('')}
            </div>
            <button type="button" id="btn-close-cat-modal" class="w-full py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer">Done</button>
        </div>
    `;
    showModal(html, () => {
        document.getElementById('btn-close-cat-modal').addEventListener('click', closeModal);
        document.getElementById('add-exp-cat-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('new-cat-name').value.trim();
            if (!name) return;
            showActionSpinner(true);
            try {
                const { error } = await supabase.from('expense_categories').insert({ user_id: currentUser.id, name });
                if (error) throw error;
                closeModal();
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert('Creation failed: ' + err.message);
            } finally {
                showActionSpinner(false);
            }
        });
        document.querySelectorAll('[data-del-exp-cat]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Delete this category and its entries?')) return;
                showActionSpinner(true);
                try {
                    const { error } = await supabase.from('expense_categories').delete().eq('id', btn.getAttribute('data-del-exp-cat'));
                    if (error) throw error;
                    closeModal();
                    await reFetchAndRenderCurrentView();
                } catch (err) {
                    alert('Delete failed: ' + err.message);
                } finally {
                    showActionSpinner(false);
                }
            });
        });
    });
}
