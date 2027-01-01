import { supabase } from './supabase.js';
import { currentUser, selectedMonth, userDefaultCurrency, setUserDefaultCurrency, navigateTo, openShortcutsModal, showModal, closeModal, showActionSpinner, reFetchAndRenderCurrentView, isBiometricSupported, isBiometricEnabled, enableBiometricLock, disableBiometricLock } from './app.js';
import { escapeHTML, getMonthName } from './utils.js';

export async function render(container) {
    if (!currentUser) return;

    let username = currentUser.user_metadata?.username || currentUser.email.split('@')[0];
    let defaultCurrency = userDefaultCurrency || 'EUR';

    try {
        const { data: prof } = await supabase
            .from('profiles')
            .select('username, default_currency')
            .eq('id', currentUser.id)
            .maybeSingle();

        if (prof) {
            username = prof.username || username;
            defaultCurrency = prof.default_currency || defaultCurrency;
            setUserDefaultCurrency(defaultCurrency);
        }
    } catch (e) {
        console.warn('Profile fetch warning:', e);
    }

    const initials = (username.slice(0, 2) || 'EF').toUpperCase();
    const isDark = document.documentElement.classList.contains('dark');
    const bioEnabled = isBiometricEnabled();
    const bioSupported = await isBiometricSupported();

    container.innerHTML = `
        <div class="space-y-4">
            <!-- Profile Hero Card -->
            <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-5 text-white shadow-lg relative overflow-hidden">
                <svg class="absolute -right-6 -bottom-6 w-36 h-36 text-emerald-400/10 pointer-events-none" viewBox="0 0 100 100" fill="none">
                    <circle cx="50" cy="50" r="44" stroke="currentColor" stroke-width="6" />
                    <text x="50" y="66" text-anchor="middle" fill="currentColor" font-size="48" font-weight="900">€</text>
                </svg>

                <div class="flex items-center gap-4 relative z-10">
                    <div class="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center font-extrabold text-lg tracking-wide shrink-0">
                        ${escapeHTML(initials)}
                    </div>
                    <div class="min-w-0">
                        <div class="text-lg font-extrabold tracking-tight truncate">@${escapeHTML(username)}</div>
                        <div class="text-xs text-slate-300 truncate">${escapeHTML(currentUser.email)}</div>
                        <span class="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-emerald-300">
                            <i data-lucide="shield-check" class="w-3 h-3"></i> Personal Ledger Active
                        </span>
                    </div>
                </div>
            </div>

            <!-- Default Currency Preference -->
            <div class="bento-card p-4 space-y-3">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-xs font-bold text-slate-900">Default Currency</h3>
                        <p class="text-[11px] text-slate-400">Used when logging cash entries without a bank</p>
                    </div>
                    <span class="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">${escapeHTML(defaultCurrency)}</span>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-cur-eur" class="py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer tap-scale ${defaultCurrency === 'EUR' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                        € Euro (EUR)
                    </button>
                    <button id="btn-cur-inr" class="py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer tap-scale ${defaultCurrency === 'INR' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}">
                        ₹ Rupee (INR)
                    </button>
                </div>
            </div>

            <!-- Appearance (Dark / Light Theme) -->
            <div class="bento-card p-4 space-y-3">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-xs font-bold text-slate-900">Appearance</h3>
                        <p class="text-[11px] text-slate-400">OLED Dark mode or crisp Light mode</p>
                    </div>
                    <i data-lucide="${isDark ? 'moon' : 'sun'}" class="w-4 h-4 text-emerald-500"></i>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-theme-dark" class="py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer tap-scale ${isDark ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'}">
                        Dark Theme
                    </button>
                    <button id="btn-theme-light" class="py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer tap-scale ${!isDark ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200'}">
                        Light Theme
                    </button>
                </div>
            </div>

            <!-- App Lock (Face ID / Fingerprint) -->
            <div class="bento-card p-4 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <i data-lucide="fingerprint" class="w-5 h-5"></i>
                    </div>
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-900">Biometric App Lock</div>
                        <div class="text-[11px] text-slate-400 truncate">
                            ${bioSupported ? 'Require Face ID or Fingerprint on open' : 'Available on HTTPS mobile devices'}
                        </div>
                    </div>
                </div>
                <button id="profile-btn-biometric" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer tap-scale shrink-0 ${bioEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}">
                    ${bioEnabled ? 'Enabled' : 'Enable'}
                </button>
            </div>

            <!-- Phone Shortcuts Card -->
            <button id="profile-btn-shortcuts" class="w-full bento-card p-4 flex items-center justify-between hover:border-emerald-300 transition-all cursor-pointer tap-scale text-left">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <i data-lucide="smartphone" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <div class="text-xs font-bold text-slate-900">Phone Shortcuts (iOS & Android)</div>
                        <div class="text-[11px] text-slate-400">1-tap expense & income logging from your phone</div>
                    </div>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
            </button>

            <!-- Export CSV Backup -->
            <button id="profile-btn-export" class="w-full bento-card p-4 flex items-center justify-between hover:border-emerald-300 transition-all cursor-pointer tap-scale text-left">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <i data-lucide="download" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <div class="text-xs font-bold text-slate-900">Download Statements (Excel)</div>
                        <div class="text-[11px] text-slate-400">Styled table for any month or all history</div>
                    </div>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
            </button>

            <!-- Tools & Insights Menu -->
            <div class="bento-card divide-y divide-slate-100 overflow-hidden">
                <button data-nav-tool="reports" class="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer text-left">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <i data-lucide="bar-chart-3" class="w-4 h-4"></i>
                        </div>
                        <div>
                            <div class="text-xs font-bold text-slate-800">Monthly Reports</div>
                            <div class="text-[10px] text-slate-400">Breakdown & spending insights</div>
                        </div>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i>
                </button>

                <button data-nav-tool="investments" class="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer text-left">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <i data-lucide="piggy-bank" class="w-4 h-4"></i>
                        </div>
                        <div>
                            <div class="text-xs font-bold text-slate-800">Investments & SIPs</div>
                            <div class="text-[10px] text-slate-400">Track funds, stocks, FDs & gold</div>
                        </div>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i>
                </button>

                <button data-nav-tool="future-wealth" class="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer text-left">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <i data-lucide="calculator" class="w-4 h-4"></i>
                        </div>
                        <div>
                            <div class="text-xs font-bold text-slate-800">Wealth Calculators</div>
                            <div class="text-[10px] text-slate-400">SIP, FD & compound growth simulators</div>
                        </div>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i>
                </button>
            </div>

            <!-- Sign Out -->
            <button id="profile-btn-logout" class="w-full py-3.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer tap-scale">
                <i data-lucide="log-out" class="w-4 h-4"></i> Sign Out
            </button>
        </div>
    `;

    // Bind currency buttons
    const updateCurrency = async (newCur) => {
        showActionSpinner(true);
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ default_currency: newCur })
                .eq('id', currentUser.id);
            if (error) throw error;
            setUserDefaultCurrency(newCur);
            await reFetchAndRenderCurrentView();
        } catch (err) {
            alert('Could not update currency: ' + err.message);
        } finally {
            showActionSpinner(false);
        }
    };

    document.getElementById('btn-cur-eur').addEventListener('click', () => updateCurrency('EUR'));
    document.getElementById('btn-cur-inr').addEventListener('click', () => updateCurrency('INR'));

    const applyTheme = async (mode) => {
        const dark = mode === 'dark';
        localStorage.setItem('EUROFLOW_THEME', mode);
        document.documentElement.classList.toggle('dark', dark);
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', dark ? '#090d16' : '#f1f5f9');
        const headerBtn = document.getElementById('btn-theme-toggle');
        if (headerBtn) {
            headerBtn.innerHTML = `<i data-lucide="${dark ? 'sun' : 'moon'}" class="w-4 h-4"></i>`;
        }
        await reFetchAndRenderCurrentView();
    };
    document.getElementById('btn-theme-dark').addEventListener('click', () => applyTheme('dark'));
    document.getElementById('btn-theme-light').addEventListener('click', () => applyTheme('light'));

    document.getElementById('profile-btn-shortcuts').addEventListener('click', () => openShortcutsModal());

    document.getElementById('profile-btn-biometric').addEventListener('click', async () => {
        if (isBiometricEnabled()) {
            disableBiometricLock();
            await reFetchAndRenderCurrentView();
        } else {
            showActionSpinner(true);
            try {
                await enableBiometricLock(currentUser);
                await reFetchAndRenderCurrentView();
            } catch (err) {
                alert(err.message || 'Could not enable biometric lock.');
            } finally {
                showActionSpinner(false);
            }
        }
    });

    document.getElementById('profile-btn-export').addEventListener('click', () => {
        openExportStatementsModal();
    });

    document.querySelectorAll('[data-nav-tool]').forEach(btn => {
        btn.addEventListener('click', () => {
            navigateTo(btn.getAttribute('data-nav-tool'));
        });
    });

    document.getElementById('profile-btn-logout').addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.reload();
    });
}

function openExportStatementsModal() {
    const html = `
        <div>
            <h3 class="text-lg font-extrabold text-slate-900 mb-1">Download Statements</h3>
            <p class="text-xs text-slate-500 mb-4">Choose any month or download your entire transaction history.</p>

            <div class="space-y-3.5">
                <div>
                    <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Select Month</label>
                    <input type="month" id="export-month-picker" value="${escapeHTML(selectedMonth)}" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold outline-none focus:border-emerald-500" />
                </div>

                <div class="grid grid-cols-2 gap-2.5 pt-1">
                    <button type="button" id="btn-export-selected-month" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer tap-scale">
                        Download Month
                    </button>
                    <button type="button" id="btn-export-all-months" class="py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer tap-scale">
                        All History
                    </button>
                </div>

                <button type="button" id="btn-export-cancel" class="w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">
                    Cancel
                </button>
            </div>
        </div>
    `;

    const runExport = async (targetMonth) => {
        showActionSpinner(true);
        try {
            let expQuery = supabase.from('expense_entries')
                .select('date, amount, currency, note, expense_categories(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .order('date', { ascending: false });

            let incQuery = supabase.from('income_entries')
                .select('date_credited, amount, currency, note, income_sources(name), bank_accounts(bank_name)')
                .eq('user_id', currentUser.id)
                .order('date_credited', { ascending: false });

            if (targetMonth) {
                expQuery = expQuery.eq('month', targetMonth);
                incQuery = incQuery.eq('month', targetMonth);
            }

            const [{ data: exps, error: eErr }, { data: incs, error: iErr }] = await Promise.all([expQuery, incQuery]);
            if (eErr) throw eErr;
            if (iErr) throw iErr;

            const titleLabel = targetMonth ? `EuroFlow Statement — ${getMonthName(targetMonth)}` : 'EuroFlow Statement — All History';
            const allRows = [
                ...(exps || []).map(e => ({
                    type: 'Debited',
                    date: e.date,
                    cat: e.expense_categories?.name || 'Uncategorized',
                    bank: e.bank_accounts?.bank_name || 'Cash',
                    amount: parseFloat(e.amount || 0),
                    currency: e.currency || 'EUR',
                    note: e.note || ''
                })),
                ...(incs || []).map(i => ({
                    type: 'Credited',
                    date: i.date_credited,
                    cat: i.income_sources?.name || 'Income',
                    bank: i.bank_accounts?.bank_name || 'Unspecified',
                    amount: parseFloat(i.amount || 0),
                    currency: i.currency || 'EUR',
                    note: i.note || ''
                }))
            ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

            const tableRowsHTML = allRows.map((r, idx) => {
                const rowBg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
                const isCredit = r.type === 'Credited';
                const typeBg = isCredit ? '#d1fae5' : '#ffe4e6';
                const typeColor = isCredit ? '#065f46' : '#9f1239';
                return `
                    <tr style="background:${rowBg};">
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;font-weight:bold;background:${typeBg};color:${typeColor};text-align:center;">${r.type}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${escapeHTML(r.date)}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;">${escapeHTML(r.cat)}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;">${escapeHTML(r.bank)}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:right;font-weight:bold;">${r.amount.toFixed(2)}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;font-weight:bold;">${escapeHTML(r.currency)}</td>
                        <td style="border:1px solid #cbd5e1;padding:6px 10px;">${escapeHTML(r.note)}</td>
                    </tr>
                `;
            }).join('');

            const excelHTML = `
                <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
                <head><meta charset="UTF-8" /></head>
                <body style="font-family:Arial,sans-serif;font-size:12px;">
                    <table style="border-collapse:collapse;width:100%;">
                        <tr>
                            <td colspan="7" style="background:#064e3b;color:#ffffff;font-size:15px;font-weight:bold;padding:10px 12px;border:1px solid #064e3b;">
                                ${escapeHTML(titleLabel)}
                            </td>
                        </tr>
                        <tr style="background:#0f172a;color:#ffffff;font-weight:bold;text-align:center;">
                            <th style="border:1px solid #334155;padding:8px 10px;">Type</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Date</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Category / Source</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Bank Account</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Amount</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Currency</th>
                            <th style="border:1px solid #334155;padding:8px 10px;">Note</th>
                        </tr>
                        ${tableRowsHTML || `<tr><td colspan="7" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">No transactions found.</td></tr>`}
                    </table>
                </body>
                </html>
            `;

            const blob = new Blob(['\ufeff', excelHTML], { type: 'application/vnd.ms-excel;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = targetMonth ? `euroflow-${targetMonth}.xls` : 'euroflow-all-history.xls';
            a.click();
            URL.revokeObjectURL(url);
            closeModal();
        } catch (err) {
            alert('Export failed: ' + err.message);
        } finally {
            showActionSpinner(false);
        }
    };

    showModal(html, () => {
        document.getElementById('btn-export-cancel').addEventListener('click', closeModal);
        document.getElementById('btn-export-selected-month').addEventListener('click', () => {
            const m = document.getElementById('export-month-picker').value;
            if (!m) { alert('Please pick a month.'); return; }
            runExport(m);
        });
        document.getElementById('btn-export-all-months').addEventListener('click', () => runExport(null));
    });
}
