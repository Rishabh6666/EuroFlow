import { supabase, isSupabaseConfigured, saveSupabaseConfig, isConfiguredViaEnv } from './supabase.js';
import { getMonthName, getShortMonthName, getPrevMonth, getNextMonth, escapeHTML } from './utils.js';

// App state
export let currentUser = null;
export let userDefaultCurrency = 'EUR';
export let selectedMonth = ''; // Format: YYYY-MM
export let currentView = 'dashboard';

export function setUserDefaultCurrency(cur) {
    userDefaultCurrency = (cur || 'EUR').toUpperCase();
}

// Dynamic modules dictionary to load content
const views = {};

// Capture deep-link quick-add params (e.g. ?quickAdd=debited&amount=150&note=Coffee&bank=HDFC)
function captureQuickAddParams() {
    const params = new URLSearchParams(window.location.search);
    const rawType = (params.get('quickAdd') || '').toLowerCase();
    const isIncome = ['credited', 'credit', 'income'].includes(rawType);
    const isExpense = ['debited', 'debit', 'expense'].includes(rawType);

    if (isIncome || isExpense) {
        const today = new Date().toLocaleDateString('en-CA');
        window.prefilledVoiceTransaction = {
            type: isIncome ? 'income' : 'expense',
            amount: params.get('amount') || '',
            note: params.get('note') || '',
            category_name: params.get('category') || params.get('source') || '',
            bank_name: params.get('bank') || '',
            date: params.get('date') || today
        };
        // Clean URL so refresh doesn't re-open modal
        window.history.replaceState({}, document.title, window.location.pathname);
        return isIncome ? 'income' : 'expenses';
    }
    return null;
}

// On startup setup
document.addEventListener('DOMContentLoaded', async () => {
    // Register PWA Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
            console.warn('Service worker registration skipped:', err);
        });
    }

    const deepLinkView = captureQuickAddParams();
    if (deepLinkView) {
        currentView = deepLinkView;
    }

    // 0. Biometric Lock Gate (Face ID / Fingerprint) if enabled on this device
    initBiometricGate();

    // 1. Initialize Month to Current Month
    const now = new Date();
    selectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    // 2. Setup database overlay if not established
    setupCredentialsOverlay();

    // 3. Connect UI Controls
    setupUIControls();

    // 4. Listen to Auth Session
    if (isSupabaseConfigured()) {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            handleAuthChange(session?.user || null);

            // Listen to live auth changes
            supabase.auth.onAuthStateChange((_event, session) => {
                handleAuthChange(session?.user || null);
            });
        } catch (err) {
            console.error("Supabase Auth error:", err);
            renderAuthScreen("Invalid database setup or client error. Check details.");
        }
    } else {
        showSetupOverlay(true);
    }
});

/**
 * Renders the state once Auth is updated
 */
async function handleAuthChange(user) {
    currentUser = user;
    if (user) {
        showSetupOverlay(false);
        document.getElementById('month-navigation-ribbon').classList.remove('hidden');

        // Load user profile (username & default_currency)
        try {
            const { data: prof } = await supabase
                .from('profiles')
                .select('username, default_currency')
                .eq('id', user.id)
                .maybeSingle();
            if (prof?.default_currency) {
                userDefaultCurrency = prof.default_currency;
            }
        } catch (e) {
            console.warn('Profile load fallback:', e);
        }

        document.getElementById('bottom-navigation-bar').classList.remove('hidden');
        
        // Update selection banner month
        updateMonthRibbon();

        // Check and seed fallback client-side if DB triggers are not run
        await ensureSeedData(user.id);

        // Render current view
        await navigateTo(currentView);
    } else {
        document.getElementById('month-navigation-ribbon').classList.add('hidden');
        document.getElementById('bottom-navigation-bar').classList.add('hidden');
        document.getElementById('biometric-lock-overlay').classList.add('hidden');
        document.getElementById('global-banners').classList.add('hidden');
        
        renderAuthScreen();
    }
    
    setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 100);
}

/**
 * Checks if seeded rows exist in table, otherwise triggers client side seed
 */
async function ensureSeedData(userId) {
    try {
        // Quick check on income sources
        const { data: sources, error } = await supabase
            .from('income_sources')
            .select('id')
            .eq('user_id', userId)
            .limit(1);
        
        if (error) throw error;

        if (!sources || sources.length === 0) {
            // Seed database client side as a robust fallback
            await supabase.from('income_sources').insert([
                { user_id: userId, name: 'Salary' },
                { user_id: userId, name: 'Bonus' },
                { user_id: userId, name: 'Other' }
            ]);

            await supabase.from('expense_categories').insert([
                { user_id: userId, name: 'Groceries' },
                { user_id: userId, name: 'Food / Drinks' },
                { user_id: userId, name: 'Miscellaneous' },
                { user_id: userId, name: 'Shopping' },
                { user_id: userId, name: 'Travel' },
                { user_id: userId, name: 'Trips/Outings' },
                { user_id: userId, name: 'Others' }
            ]);

            await supabase.from('investment_categories').insert([
                { user_id: userId, name: 'Mutual Funds', is_recurring: true },
                { user_id: userId, name: 'US Funds', is_recurring: true },
                { user_id: userId, name: 'Liquid Funds', is_recurring: true },
                { user_id: userId, name: 'PF', is_recurring: true },
                { user_id: userId, name: 'Gold (SGB)', is_recurring: false },
                { user_id: userId, name: 'Fixed Deposits', is_recurring: false },
                { user_id: userId, name: 'Stocks', is_recurring: false },
                { user_id: userId, name: 'Other Assets', is_recurring: false }
            ]);
        }
    } catch (e) {
        console.warn("Seeding verify message (ignoring if loaded):", e);
    }
}

/**
 * Month Ribbon controls
 */
function updateMonthRibbon() {
    const el = document.getElementById('display-current-month');
    if (el) {
        el.textContent = getShortMonthName(selectedMonth);
    }
}

/**
 * Navigation Router
 */
export async function navigateTo(viewName) {
    if (!currentUser) return;
    
    currentView = viewName;

    // Toggle Month Ribbon visibility based on tab scoping
    const monthRibbon = document.getElementById('month-navigation-ribbon');
    if (monthRibbon) {
        if (['investments', 'future-wealth', 'banks', 'profile'].includes(viewName)) {
            monthRibbon.classList.add('hidden');
        } else {
            monthRibbon.classList.remove('hidden');
        }
    }
    
    // Highlight Active Bottom Nav Button (map sub-views like reports/investments/future-wealth to profile)
    const activeTab = ['reports', 'investments', 'future-wealth'].includes(viewName) ? 'profile' : viewName;
    document.querySelectorAll('#bottom-navigation-bar button').forEach(btn => {
        if (btn.getAttribute('data-target') === activeTab) {
            btn.classList.add('text-emerald-700', 'bg-emerald-50');
            btn.classList.remove('text-slate-400');
        } else {
            btn.classList.remove('text-emerald-700', 'bg-emerald-50');
            btn.classList.add('text-slate-400');
        }
    });

    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <div class="flex flex-col items-center justify-center py-20">
            <div class="w-8 h-8 border-4 border-blue-500/10 border-t-blue-600 rounded-full animate-spin"></div>
            <p class="text-[11px] text-slate-400 mt-3 font-mono">Syncing records...</p>
        </div>
    `;

    // Dynamic import to cache modular renders
    try {
            let module;
            switch (viewName) {
                case 'dashboard':
                    module = await import('./dashboard.js');
                    break;
                case 'income':
                    module = await import('./income.js');
                    break;
                case 'banks':
                    module = await import('./banks.js');
                    break;
                case 'investments':
                    module = await import('./investments.js');
                    break;
                case 'expenses':
                    module = await import('./expenses.js');
                    break;
                case 'reports':
                    module = await import('./reports.js');
                    break;
                case 'future-wealth':
                    module = await import('./future-wealth.js');
                    break;
                case 'profile':
                    module = await import('./profile.js');
                    break;
                default:
                    throw new Error(`Unknown view: ${viewName}`);
            }
            views[viewName] = module;
        
        await views[viewName].render(appContent, selectedMonth);
        
        // Post render: check for salary banner ONLY on dashboard tab
        if (viewName === 'dashboard') {
            await checkSalaryBanner();
        }
        
    } catch (e) {
        console.error("Navigation routing failure:", e);
        appContent.innerHTML = `
            <div class="bg-red-50 border border-red-100 rounded-2xl p-6 text-center max-w-md mx-auto my-10">
                <i data-lucide="alert-octagon" class="w-10 h-10 text-red-500 mx-auto mb-3"></i>
                <h3 class="font-bold text-red-800 text-base">Module Failed to Load</h3>
                <p class="text-xs text-red-650 mt-1">${e.message}</p>
                <button onclick="window.location.reload()" class="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold">Retry Refresh</button>
            </div>
        `;
    }

    setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 50);
}

/**
 * Triggers re-render for current active view
 */
export async function reFetchAndRenderCurrentView() {
    await navigateTo(currentView);
}

/**
 * Credentials Setup Panel triggers
 */
function setupCredentialsOverlay() {
    const isConfig = isSupabaseConfigured();
    showSetupOverlay(!isConfig);

    if (isConfiguredViaEnv) {
        const reconnectBtn = document.getElementById('btn-reconnect-db');
        if (reconnectBtn) {
            reconnectBtn.classList.add('hidden');
        }
    }

    document.getElementById('setup-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const url = document.getElementById('setup-url').value;
        const key = document.getElementById('setup-key').value;
        
        if (saveSupabaseConfig(url, key)) {
            window.location.reload();
        }
    });

    document.getElementById('btn-reconnect-db').addEventListener('click', () => {
        showSetupOverlay(true);
        // Pre-fill from sessionStorage
        document.getElementById('setup-url').value = sessionStorage.getItem('FIN_SUPABASE_URL') || '';
        document.getElementById('setup-key').value = sessionStorage.getItem('FIN_SUPABASE_ANON_KEY') || '';
    });
}

function showSetupOverlay(show) {
    const el = document.getElementById('setup-overlay');
    if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}

/**
 * Configure standard bindings
 */
function setupUIControls() {
    // Month navigation
    document.getElementById('btn-prev-month').addEventListener('click', () => {
        selectedMonth = getPrevMonth(selectedMonth);
        updateMonthRibbon();
        reFetchAndRenderCurrentView();
    });

    document.getElementById('btn-next-month').addEventListener('click', () => {
        selectedMonth = getNextMonth(selectedMonth);
        updateMonthRibbon();
        reFetchAndRenderCurrentView();
    });

    // Header Dark / Light Mode toggle
    const themeBtn = document.getElementById('btn-theme-toggle');
    const syncThemeIcon = () => {
        const isDark = document.documentElement.classList.contains('dark');
        themeBtn.innerHTML = `<i data-lucide="${isDark ? 'sun' : 'moon'}" class="w-4 h-4"></i>`;
        if (window.lucide) window.lucide.createIcons();
    };
    syncThemeIcon();
    themeBtn.addEventListener('click', () => {
        const nextDark = !document.documentElement.classList.contains('dark');
        localStorage.setItem('EUROFLOW_THEME', nextDark ? 'dark' : 'light');
        document.documentElement.classList.toggle('dark', nextDark);
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', nextDark ? '#090d16' : '#f1f5f9');
        syncThemeIcon();
        if (currentView === 'profile') {
            reFetchAndRenderCurrentView();
        }
    });

    // Close modal when tapping backdrop
    document.getElementById('global-modal').addEventListener('click', (e) => {
        if (e.target.id === 'global-modal') {
            closeModal();
        }
    });

    // Bottom Navigation Module Switchers
    document.querySelectorAll('#bottom-navigation-bar button').forEach(button => {
        button.addEventListener('click', () => {
            const target = button.getAttribute('data-target');
            if (target) navigateTo(target);
        });
    });
}

/**
 * Check if salary isn't logged, offer the banner autofill prompt
 */
async function checkSalaryBanner() {
    const bannerContainer = document.getElementById('global-banners');
    bannerContainer.innerHTML = '';
    bannerContainer.classList.add('hidden');

    if (!currentUser) return;

    try {
        // 1. Check if the current month has salary logged
        // Fetch User Salary records
        const { data: salaryEntries, error } = await supabase
            .from('income_entries')
            .select(`
                id,
                amount,
                date_credited,
                note,
                source_id,
                income_sources (name)
            `)
            .eq('user_id', currentUser.id)
            .eq('month', selectedMonth);

        if (error) throw error;

        // Is there any entry logged under 'Salary' source (case-insensitive)?
        const hasSalary = salaryEntries.some(entry => entry.income_sources?.name?.toLowerCase().includes('salary'));

        if (!hasSalary) {
            // Find last month's salary entry
            const prevMonth = getPrevMonth(selectedMonth);
            const { data: prevSalaryEntries } = await supabase
                .from('income_entries')
                .select(`
                    id,
                    amount,
                    note,
                    source_id,
                    income_sources (name)
                `)
                .eq('user_id', currentUser.id)
                .eq('month', prevMonth);

            const lastMonthSalary = prevSalaryEntries?.find(entry => entry.income_sources?.name?.toLowerCase().includes('salary'));

            if (lastMonthSalary) {
                // Precompile draft click action
                const banner = document.createElement('div');
                banner.className = "bg-amber-50 border border-amber-200/60 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fade-in mb-4";
                banner.innerHTML = `
                    <div class="flex items-start gap-2.5">
                        <div class="bg-amber-100 p-1.5 rounded-lg text-amber-700 mt-0.5">
                            <i data-lucide="info" class="w-4 h-4"></i>
                        </div>
                        <div>
                            <p class="text-xs font-semibold text-amber-900">Salary Entry Missing</p>
                            <p class="text-[10px] text-amber-705">Salary is not logged for ${getMonthName(selectedMonth)}. Would you like to copy last month's salary input of <b>₹${escapeHTML(lastMonthSalary.amount.toLocaleString('en-IN'))}</b> as a draft?</p>
                        </div>
                    </div>
                    <button id="btn-copy-salary-banner" class="shrink-0 bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all shadow-md shadow-amber-600/10 cursor-pointer">
                        Copy Draft Salary
                    </button>
                `;
                bannerContainer.appendChild(banner);
                bannerContainer.classList.remove('hidden');

                document.getElementById('btn-copy-salary-banner').addEventListener('click', () => {
                    // Trigger dynamic drawer
                    triggerSalaryDraftCreator(lastMonthSalary);
                });

                if (window.lucide) window.lucide.createIcons();
            }
        }
    } catch (e) {
        console.error("Salary auto fill check warning:", e);
    }
}

/**
 * Creates dynamic Salary Draft Entry modal
 */
function triggerSalaryDraftCreator(lastMonthSalary) {
    // Target credited date (e.g., 1st day of current selectedMonth)
    const targetDateStr = `${selectedMonth}-01`;
       // Open dynamic Add Modal prefilled
    const modalContent = `
        <div class="p-1">
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="wallet" class="text-blue-600"></i> Review Draft Salary
            </h3>
            <p class="text-slate-500 text-xs mb-5">Review last month's salary parameters before posting to database.</p>
            
            <form id="draft-salary-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Income Source</label>
                    <input type="text" value="Salary" disabled class="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-600 outline-none font-medium text-xs cursor-not-allowed" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Credited Date</label>
                    <input type="date" id="draft-salary-date" required value="${targetDateStr}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount (₹)</label>
                    <input type="number" id="draft-salary-amount" required value="${lastMonthSalary.amount}" min="0.01" step="0.01" placeholder="Enter amount" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Note (Optional)</label>
                    <input type="text" id="draft-salary-note" placeholder="Write observation notes here" value="${escapeHTML(lastMonthSalary.note || '')}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 text-xs" />
                </div>
                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-draft-modal" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-blue-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Save Salary Record
                    </button>
                </div>
            </form>
        </div>
    `;
    
    showModal(modalContent);
    
    document.getElementById('btn-cancel-draft-modal').addEventListener('click', closeModal);
    
    document.getElementById('draft-salary-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const date = document.getElementById('draft-salary-date').value;
        const amount = parseFloat(document.getElementById('draft-salary-amount').value);
        const note = document.getElementById('draft-salary-note').value;
        
        showActionSpinner(true);
        try {
            const { error } = await supabase
                .from('income_entries')
                .insert({
                    user_id: currentUser.id,
                    source_id: lastMonthSalary.source_id,
                    amount,
                    date_credited: date,
                    note,
                    month: selectedMonth
                });
            if (error) throw error;
            
            closeModal();
            // Refetch and render
            await reFetchAndRenderCurrentView();
        } catch (err) {
            alert("Failed to write salary: " + err.message);
        } finally {
            showActionSpinner(false);
        }
    });
}

/**
 * Auth controller
 */
function renderAuthScreen(customErrorMsg = "") {
    const el = document.getElementById('app-content');
    el.innerHTML = `
        <div class="max-w-md mx-auto my-8 bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xl">
            <div class="text-center mb-6">
                <div class="bg-gradient-to-br from-emerald-500 to-teal-700 w-14 h-14 rounded-2xl text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-500/20">
                    <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17.5 7.5A6.5 6.5 0 0 0 7 12a6.5 6.5 0 0 0 10.5 4.5" />
                        <path d="M4 10.5h9" />
                        <path d="M4 13.5h8" />
                        <path d="M17 4l3 3-3 3" />
                    </svg>
                </div>
                <h2 class="text-2xl font-extrabold tracking-tight text-slate-900">EuroFlow</h2>
                <p class="text-slate-500 text-xs mt-1">Track your kharcha, banks & savings effortlessly.</p>
            </div>

            ${customErrorMsg ? `
                <div class="bg-red-50 border border-red-100 rounded-xl p-3 text-center mb-4">
                    <p class="text-xs text-red-600 font-semibold">${escapeHTML(customErrorMsg)}</p>
                </div>
            ` : ''}

            <form id="auth-main-form" class="space-y-4">
                <div id="username-field-container" class="hidden">
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Username</label>
                    <input type="text" id="auth-username" placeholder="Choose a username" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-blue-500 focus:bg-white text-xs font-medium transition-all" />
                </div>
                <div>
                    <label id="auth-identity-label" class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Email address or Username</label>
                    <input type="text" id="auth-email" required placeholder="Username or email" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-blue-500 focus:bg-white text-xs font-medium transition-all" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Password</label>
                    <div class="relative">
                        <input type="password" id="auth-password" required placeholder="Enter your password" minlength="6" class="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs font-medium transition-all" />
                        <button type="button" id="btn-toggle-password" class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-emerald-500 cursor-pointer" title="Show/Hide Password">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>

                <div class="pt-2">
                    <button type="submit" id="btn-auth-submit" class="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/25 transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer tap-scale">
                        <i data-lucide="log-in" class="w-4 h-4"></i> Sign In to Account
                    </button>
                </div>
            </form>

            <div class="text-center mt-6 pt-5 border-t border-slate-100 flex flex-col gap-2">
                <p class="text-xs text-slate-500">
                    Don't have an enterprise account? 
                    <button id="btn-auth-toggle" class="text-blue-600 hover:text-blue-700 font-bold transition-all ml-1 cursor-pointer">Create Account</button>
                </p>
            </div>
        </div>
    `;

    // Connect event interactions
    let mode = 'signin';
    const form = document.getElementById('auth-main-form');
    const authToggle = document.getElementById('btn-auth-toggle');
    const btnSubmit = document.getElementById('btn-auth-submit');
    const usernameContainer = document.getElementById('username-field-container');
    const authUsernameInput = document.getElementById('auth-username');
    const identityLabel = document.getElementById('auth-identity-label');
    const identityInput = document.getElementById('auth-email');
    const passwordInput = document.getElementById('auth-password');
    const togglePasswordBtn = document.getElementById('btn-toggle-password');

    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', () => {
            const isHidden = passwordInput.type === 'password';
            passwordInput.type = isHidden ? 'text' : 'password';
            togglePasswordBtn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
            if (window.lucide) window.lucide.createIcons();
        });
    }

    authToggle.addEventListener('click', () => {
        if (mode === 'signin') {
            mode = 'signup';
            btnSubmit.innerHTML = `<i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Register Account`;
            authToggle.textContent = 'Sign In';
            form.closest('div').querySelector('p').firstChild.textContent = 'Already have an account? ';
            
            usernameContainer.classList.remove('hidden');
            authUsernameInput.required = true;
            identityLabel.textContent = "Email address";
            identityInput.type = "email";
            identityInput.placeholder = "name@example.com";
        } else {
            mode = 'signin';
            btnSubmit.innerHTML = `<i data-lucide="log-in" class="w-3.5 h-3.5"></i> Sign In to Account`;
            authToggle.textContent = 'Create Account';
            form.closest('div').querySelector('p').firstChild.textContent = `Don't have an enterprise account? `;
            
            usernameContainer.classList.add('hidden');
            authUsernameInput.required = false;
            authUsernameInput.value = "";
            identityLabel.textContent = "Email address or Username";
            identityInput.type = "text";
            identityInput.placeholder = "Username or email";
        }
        if (window.lucide) window.lucide.createIcons();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const identity = identityInput.value.trim();
        const password = document.getElementById('auth-password').value;

        showActionSpinner(true);
        try {
            if (mode === 'signin') {
                let targetEmail = identity;
                
                // If it doesn't contain '@', treat it as username lookup
                if (!identity.includes('@')) {
                    const { data: profile, error: profileErr } = await supabase
                        .from('profiles')
                        .select('email')
                        .eq('username', identity.toLowerCase())
                        .maybeSingle();
                    
                    if (profileErr || !profile) {
                        throw new Error("Invalid email or username.");
                    }
                    targetEmail = profile.email;
                }

                const { error } = await supabase.auth.signInWithPassword({ email: targetEmail, password });
                if (error) throw error;
            } else {
                const username = authUsernameInput.value.trim().toLowerCase();
                const email = identity;

                // Username validations
                if (!username) {
                    throw new Error("Username is required.");
                }
                if (username.length < 3 || username.length > 25) {
                    throw new Error("Username must be 3–25 characters.");
                }
                if (username.includes(" ")) {
                    throw new Error("Username must not contain spaces.");
                }
                const usernameRegex = /^[a-zA-Z0-9_\.]+$/;
                if (!usernameRegex.test(username)) {
                    throw new Error('Username may only contain letters, numbers, "_" and ".".');
                }

                // Check username uniqueness before auth sign up
                const { data: existingProf, error: checkErr } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('username', username)
                    .maybeSingle();
                if (checkErr) throw checkErr;
                if (existingProf) {
                    throw new Error("Username already exists.");
                }

                const { error: signUpError, data } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            username: username
                        }
                    }
                });
                if (signUpError) throw signUpError;

                if (data && !data.session) {
                    alert("Registration successful! Check your email inbox to confirm registration.");
                }
            }
        } catch (err) {
            renderAuthScreen(err.message);
        } finally {
            showActionSpinner(false);
        }
    });

    if (window.lucide) window.lucide.createIcons();
}

/**
 * Central Modal controls
 */
export function showModal(htmlContent, onOpenCallback = null) {
    const overlay = document.getElementById('global-modal');
    const container = document.getElementById('global-modal-container');
    
    container.innerHTML = htmlContent;
    overlay.classList.remove('hidden');
    
    setTimeout(() => {
        container.classList.remove('scale-95', 'opacity-0');
        container.classList.add('scale-100', 'opacity-100');
        if (window.lucide) window.lucide.createIcons();
        if (onOpenCallback) onOpenCallback();
    }, 20);
}

export function closeModal() {
    const overlay = document.getElementById('global-modal');
    const container = document.getElementById('global-modal-container');
    
    container.classList.remove('scale-100', 'opacity-100');
    container.classList.add('scale-95', 'opacity-0');
    
    setTimeout(() => {
        overlay.classList.add('hidden');
    }, 150);
}

/**
 * Manage syncing overlays
 */
export function showActionSpinner(show) {
    const el = document.getElementById('action-spinner');
    if (show) {
        el.classList.remove('hidden');
    } else {
        el.classList.add('hidden');
    }
}

// =========================================================================
// BIOMETRIC APP LOCK (WebAuthn Platform Authenticator: Face ID / Fingerprint)
// =========================================================================
function bufToBase64Url(buf) {
    const bytes = new Uint8Array(buf);
    let str = '';
    bytes.forEach(b => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuf(b64url) {
    const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
}

export async function isBiometricSupported() {
    if (!window.PublicKeyCredential || !navigator.credentials) return false;
    try {
        return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
        return false;
    }
}

export function isBiometricEnabled() {
    return localStorage.getItem('EUROFLOW_BIOMETRIC_ENABLED') === 'true' &&
        !!localStorage.getItem('EUROFLOW_BIOMETRIC_CRED_ID');
}

export async function enableBiometricLock(user) {
    const supported = await isBiometricSupported();
    if (!supported) {
        throw new Error('Biometric authentication (Face ID / Fingerprint) is not available on this device or browser.');
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userIdBytes = new TextEncoder().encode(user.id);

    const cred = await navigator.credentials.create({
        publicKey: {
            challenge,
            rp: { name: 'EuroFlow', id: window.location.hostname },
            user: {
                id: userIdBytes,
                name: user.email || 'user@euroflow',
                displayName: user.user_metadata?.username || user.email || 'EuroFlow User'
            },
            pubKeyCredParams: [
                { type: 'public-key', alg: -7 },
                { type: 'public-key', alg: -257 }
            ],
            authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required'
            },
            timeout: 60000
        }
    });

    if (!cred) throw new Error('Biometric setup cancelled.');
    localStorage.setItem('EUROFLOW_BIOMETRIC_CRED_ID', bufToBase64Url(cred.rawId));
    localStorage.setItem('EUROFLOW_BIOMETRIC_ENABLED', 'true');
}

export function disableBiometricLock() {
    localStorage.removeItem('EUROFLOW_BIOMETRIC_ENABLED');
    localStorage.removeItem('EUROFLOW_BIOMETRIC_CRED_ID');
}

async function verifyBiometricUnlock() {
    const credId = localStorage.getItem('EUROFLOW_BIOMETRIC_CRED_ID');
    const overlay = document.getElementById('biometric-lock-overlay');
    const errEl = document.getElementById('biometric-lock-error');
    if (!credId) {
        overlay.classList.add('hidden');
        return;
    }

    errEl.classList.add('hidden');
    try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        await navigator.credentials.get({
            publicKey: {
                challenge,
                allowCredentials: [{ id: base64UrlToBuf(credId), type: 'public-key' }],
                userVerification: 'required',
                timeout: 60000
            }
        });
        overlay.classList.add('hidden');
    } catch (err) {
        errEl.textContent = 'Verification cancelled or failed. Tap Unlock App to try again.';
        errEl.classList.remove('hidden');
    }
}

function initBiometricGate() {
    if (!isBiometricEnabled()) return;
    const overlay = document.getElementById('biometric-lock-overlay');
    const unlockBtn = document.getElementById('btn-biometric-unlock');
    const fallbackBtn = document.getElementById('btn-biometric-fallback-logout');

    overlay.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();

    unlockBtn.addEventListener('click', () => verifyBiometricUnlock());
    fallbackBtn.addEventListener('click', async () => {
        disableBiometricLock();
        if (supabase) await supabase.auth.signOut();
        window.location.reload();
    });

    // Trigger native Face ID / Fingerprint prompt right away
    setTimeout(() => verifyBiometricUnlock(), 250);
}

/**
 * Personal Phone Shortcuts (iOS Shortcuts / Android HTTP Shortcuts) Modal
 */
export async function openShortcutsModal() {
    if (!currentUser) return;
    showActionSpinner(true);
    let tokenValue = '';
    let tokenError = '';
    let userBanks = [];

    try {
        const [
            { data: existing, error: fetchErr },
            { data: banksList }
        ] = await Promise.all([
            supabase
                .from('shortcut_tokens')
                .select('token')
                .eq('user_id', currentUser.id)
                .maybeSingle(),
            supabase
                .from('bank_accounts')
                .select('bank_name')
                .eq('user_id', currentUser.id)
                .order('bank_name', { ascending: true })
        ]);

        if (fetchErr) throw fetchErr;
        userBanks = (banksList || []).map(b => b.bank_name);

        if (existing?.token) {
            tokenValue = existing.token;
        } else {
            const { data: created, error: insertErr } = await supabase
                .from('shortcut_tokens')
                .insert({ user_id: currentUser.id })
                .select('token')
                .single();
            if (insertErr) throw insertErr;
            tokenValue = created.token;
        }
    } catch (err) {
        tokenError = err.message;
    } finally {
        showActionSpinner(false);
    }

    const origin = window.location.origin;
    const apiEndpoint = `${origin}/.netlify/functions/quick-add`;
    const sampleBank = userBanks[0] || 'HDFC';
    const deepLinkUrl = `${origin}/?quickAdd=debited&amount=100&note=Coffee&bank=${encodeURIComponent(sampleBank)}`;

    const html = `
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="smartphone" class="text-emerald-600"></i> Phone Shortcuts Setup
            </h3>
            <p class="text-slate-500 text-xs mb-4">Log expenses directly from iOS Shortcuts or Android HTTP Shortcuts into your personal account.</p>

            ${tokenError ? `
                <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 mb-4">
                    <b>Database table needed:</b> Run the <code>shortcut_tokens</code> SQL in Supabase first.<br/>
                    <span class="text-[10px] font-mono">${escapeHTML(tokenError)}</span>
                </div>
            ` : `
                <div class="space-y-3 mb-4">
                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">1. Background API Endpoint (POST JSON)</label>
                        <div class="flex items-center gap-2">
                            <input type="text" readonly value="${escapeHTML(apiEndpoint)}" id="sc-endpoint" class="grow bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-700 outline-none" />
                            <button type="button" data-copy-target="sc-endpoint" class="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-semibold cursor-pointer">Copy</button>
                        </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div class="flex items-center justify-between mb-1">
                            <label class="text-[10px] font-bold uppercase tracking-wider text-slate-500">2. Your Personal Secret Token</label>
                            <button type="button" id="btn-regen-token" class="text-[10px] font-semibold text-blue-600 hover:underline cursor-pointer">Regenerate</button>
                        </div>
                        <div class="flex items-center gap-2">
                            <input type="text" readonly value="${escapeHTML(tokenValue)}" id="sc-token" class="grow bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-700 outline-none" />
                            <button type="button" data-copy-target="sc-token" class="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-semibold cursor-pointer">Copy</button>
                        </div>
                        <p class="text-[10px] text-slate-400 mt-1.5">Keep this private. Send as header <code>x-shortcut-token</code> or in JSON body.</p>
                    </div>

                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">JSON Body Format</label>
                        <pre class="bg-slate-900 text-emerald-300 rounded-lg p-2.5 text-[10px] font-mono overflow-x-auto">{"type": "debited", "amount": 12.5, "category": "Food / Drinks", "note": "Lunch", "bank": "${escapeHTML(sampleBank)}"}</pre>
                        <p class="text-[10px] text-slate-500 mt-1.5">
                            <b>type:</b> <code>"debited"</code> or <code>"credited"</code> &nbsp;|&nbsp;
                            <b>Your banks:</b> ${userBanks.length ? userBanks.map(b => `<code>${escapeHTML(b)}</code>`).join(', ') : 'Add banks in Banks tab'}
                        </p>
                    </div>

                    <!-- Step-by-step iOS & Android Setup Guide -->
                    <div class="border border-slate-200 rounded-xl overflow-hidden">
                        <div class="flex border-b border-slate-200 bg-slate-50 text-[11px] font-bold">
                            <button type="button" id="tab-guide-ios" class="flex-1 py-2 px-3 bg-white text-slate-900 border-b-2 border-emerald-600 cursor-pointer">iOS (Apple Shortcuts)</button>
                            <button type="button" id="tab-guide-android" class="flex-1 py-2 px-3 text-slate-500 hover:text-slate-800 cursor-pointer">Android (HTTP Shortcuts)</button>
                        </div>
                        <div id="guide-panel-ios" class="p-3 bg-white text-[11px] text-slate-600 space-y-1.5 leading-relaxed">
                            <p>1. Open the built-in <b>Shortcuts</b> app → tap <b>+</b> to create a shortcut.</p>
                            <p>2. Add <b>Choose from List</b> with options: <code>debited</code>, <code>credited</code>.</p>
                            <p>3. Add <b>Ask for Input</b> (Number) for <code>Amount</code>, and <b>Ask for Input</b> (Text) for <code>Note</code>.</p>
                            <p>4. Add <b>Choose from List</b> for <code>Category</code> (<code>Groceries</code>, <code>Food / Drinks</code>, <code>Shopping</code>, <code>Travel</code>, <code>Trips/Outings</code>, <code>Miscellaneous</code>).</p>
                            <p>5. Add <b>Choose from List</b> with your bank names (${userBanks.length ? userBanks.map(b => `<code>${escapeHTML(b)}</code>`).join(', ') : '<code>Main Bank</code>, <code>India Bank</code>'}).</p>
                            <p>6. Add <b>Get Contents of URL</b> → paste the <b>API Endpoint</b> above, Method <b>POST</b>, Header <code>x-shortcut-token</code> = your token, and JSON body keys <code>type</code>, <code>amount</code>, <code>category</code>, <code>note</code>, <code>bank</code>.</p>
                        </div>
                        <div id="guide-panel-android" class="p-3 bg-white text-[11px] text-slate-600 space-y-1.5 leading-relaxed hidden">
                            <p>1. Install free <b>HTTP Shortcuts</b> (Play Store / F-Droid) → tap <b>+</b> → <b>Regular Shortcut</b>.</p>
                            <p>2. Create 5 variables: <code>{type}</code> (Selection: <code>debited</code>, <code>credited</code>), <code>{amount}</code> (Number), <code>{category}</code> (Selection: <code>Groceries</code>, <code>Food / Drinks</code>, <code>Shopping</code>, <code>Travel</code>, <code>Trips/Outings</code>, <code>Miscellaneous</code>), <code>{note}</code> (Text), <code>{bank}</code> (Selection: ${userBanks.length ? userBanks.map(b => `<code>${escapeHTML(b)}</code>`).join(', ') : '<code>Main Bank</code>, <code>India Bank</code>'}).</p>
                            <p>3. Set Method to <b>POST</b> and URL to the <b>API Endpoint</b> above.</p>
                            <p>4. Add Header <code>x-shortcut-token</code> = your token, and Request Body (<code>application/json</code>):</p>
                            <pre class="bg-slate-900 text-emerald-300 rounded-lg p-2 text-[10px] font-mono overflow-x-auto">{"type": "{type}", "amount": "{amount}", "category": "{category}", "note": "{note}", "bank": "{bank}"}</pre>
                            <p>5. Long-press the shortcut → <b>Place on Home screen</b>.</p>
                        </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Alternative: Quick-Add App Link (No API key)</label>
                        <div class="flex items-center gap-2">
                            <input type="text" readonly value="${escapeHTML(deepLinkUrl)}" id="sc-deeplink" class="grow bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-700 outline-none" />
                            <button type="button" data-copy-target="sc-deeplink" class="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-semibold cursor-pointer">Copy</button>
                        </div>
                    </div>
                </div>
            `}

            <div class="flex justify-end">
                <button type="button" id="btn-close-shortcuts" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer transition-all">Close</button>
            </div>
        </div>
    `;

    showModal(html, () => {
        document.getElementById('btn-close-shortcuts').addEventListener('click', closeModal);

        const tabIos = document.getElementById('tab-guide-ios');
        const tabAndroid = document.getElementById('tab-guide-android');
        const panelIos = document.getElementById('guide-panel-ios');
        const panelAndroid = document.getElementById('guide-panel-android');
        if (tabIos && tabAndroid && panelIos && panelAndroid) {
            tabIos.addEventListener('click', () => {
                panelIos.classList.remove('hidden');
                panelAndroid.classList.add('hidden');
                tabIos.className = 'flex-1 py-2 px-3 bg-white text-slate-900 border-b-2 border-emerald-600 cursor-pointer';
                tabAndroid.className = 'flex-1 py-2 px-3 text-slate-500 hover:text-slate-800 cursor-pointer';
            });
            tabAndroid.addEventListener('click', () => {
                panelAndroid.classList.remove('hidden');
                panelIos.classList.add('hidden');
                tabAndroid.className = 'flex-1 py-2 px-3 bg-white text-slate-900 border-b-2 border-emerald-600 cursor-pointer';
                tabIos.className = 'flex-1 py-2 px-3 text-slate-500 hover:text-slate-800 cursor-pointer';
            });
        }

        document.querySelectorAll('[data-copy-target]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const target = document.getElementById(btn.getAttribute('data-copy-target'));
                if (!target) return;
                await navigator.clipboard.writeText(target.value);
                const orig = btn.textContent;
                btn.textContent = 'Copied!';
                setTimeout(() => { btn.textContent = orig; }, 1200);
            });
        });

        const regenBtn = document.getElementById('btn-regen-token');
        if (regenBtn) {
            regenBtn.addEventListener('click', async () => {
                if (!confirm('Regenerating will invalidate your old phone shortcut token. Continue?')) return;
                showActionSpinner(true);
                try {
                    const newToken = crypto.randomUUID();
                    const { error } = await supabase
                        .from('shortcut_tokens')
                        .update({ token: newToken })
                        .eq('user_id', currentUser.id);
                    if (error) throw error;
                    document.getElementById('sc-token').value = newToken;
                } catch (err) {
                    alert('Failed to regenerate token: ' + err.message);
                } finally {
                    showActionSpinner(false);
                }
            });
        }
    });
}
