import{a as _,h as w,f,g as q,e as I,d as C,c as v,s as g,r as B}from"./index-CmemBGI6.js";async function Q(e,a){if(_)try{const[{data:n,error:l},{data:o,error:d}]=await Promise.all([w.from("investment_categories").select("*").eq("user_id",_.id).order("name",{ascending:!0}),w.from("holdings").select(`
                *,
                investment_categories (name, is_recurring),
                investment_contributions (amount, month, notes),
                investment_withdrawals (id, amount, date, note)
            `).eq("user_id",_.id).order("name",{ascending:!0})]);if(l)throw l;if(d)throw d;let r=0,p=0;const u=[],m=[];o.forEach(t=>{let i=0;t.is_recurring?i=(t.investment_contributions||[]).reduce((h,b)=>h+parseFloat(b.amount||0),0):i=parseFloat(t.invested_amount||0);const s=(t.investment_withdrawals||[]).reduce((h,b)=>h+parseFloat(b.amount||0),0);i=Math.max(0,i-s),t.computedInvested=i,t.computedWithdrawals=s,t.is_closed?m.push(t):(u.push(t),r+=i,p+=parseFloat(t.current_value||0))});const c=p-r,k=r>0?c/r*100:0,x=[];u.forEach(t=>{t.is_recurring&&((t.investment_contributions||[]).some(s=>s.month===a)||x.push(t))});const y={};u.forEach(t=>{var s;const i=((s=t.investment_categories)==null?void 0:s.name)||"Uncategorized";y[i]=(y[i]||0)+parseFloat(t.current_value||0)}),e.innerHTML=`
            <div class="space-y-6">
                <!-- Header Actions -->
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span class="text-xs uppercase font-semibold text-emerald-600 tracking-wider">ALL-TIME PORTFOLIO</span>
                        <h2 class="text-2xl font-bold tracking-tight text-slate-900">Investments Portfolio</h2>
                    </div>
                    <div class="flex items-center gap-2">
                        <button id="btn-manage-inv-categories" class="px-3.5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer">
                            <i data-lucide="settings" class="w-3.5 h-3.5"></i> Categories
                        </button>
                        <button id="btn-add-holding" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-500/15 cursor-pointer">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add Investment
                        </button>
                    </div>
                </div>

                <!-- Investment Overview Metrics Card -->
                <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div class="bento-card p-5">
                        <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Total Invested</span>
                        <div class="text-lg font-mono font-bold text-slate-900 mt-1">${f(r)}</div>
                    </div>
                    <div class="bento-card p-5">
                        <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Current Value</span>
                        <div class="text-lg font-mono font-bold text-slate-950 mt-1">${f(p)}</div>
                    </div>
                    <div class="bento-card p-5 ${c>=0?"bg-emerald-50/20":"bg-rose-50/20"}">
                        <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Total Gain / Loss</span>
                        <div class="text-lg font-mono font-bold mt-1 ${c>=0?"text-emerald-700":"text-rose-700"}">
                            ${c>=0?"+":""}${f(c)}
                        </div>
                    </div>
                    <div class="bento-card p-5">
                        <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Absolute Returns</span>
                        <div class="text-lg font-mono font-bold mt-1 ${c>=0?"text-emerald-700":"text-rose-700"}">
                            ${c>=0?"+":""}${k.toFixed(1)}%
                        </div>
                    </div>
                </div>

                <!-- Allocation Donut & Pending SIPs Block -->
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    <!-- Allocation Breakdown Chart -->
                    <div class="bento-card p-5 space-y-4">
                        <h3 class="font-bold text-slate-900 text-sm">Asset Classes Allocation</h3>
                        <div class="flex flex-col items-center justify-center pt-2">
                            <div class="relative w-36 h-36 flex items-center justify-center">
                                <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                    ${G(y,p)}
                                </svg>
                                <div class="absolute inset-0 flex flex-col items-center justify-center text-center p-3 select-none">
                                    <span class="text-[8px] text-slate-400 uppercase font-bold tracking-widest">Wedges</span>
                                    <span class="text-[10px] font-mono font-bold text-slate-800">Class</span>
                                </div>
                            </div>
                            <!-- Category legend list-->
                            <div class="w-full space-y-1.5 mt-4">
                                ${Object.keys(y).length===0?`
                                    <p class="text-center text-slate-400 text-xs">No active asset allocations.</p>
                                `:Object.entries(y).map(([t,i],s)=>{const h=p>0?i/p*100:0,b=["bg-emerald-500","bg-indigo-500","bg-amber-500","bg-rose-500","bg-sky-500","bg-violet-500"];return`
                                        <div class="flex justify-between items-center text-[10px] border-b border-slate-50 pb-1 font-mono">
                                            <div class="flex items-center gap-1.5">
                                                <div class="w-2 h-2 rounded-full ${b[s%b.length]}"></div>
                                                <span class="font-sans font-medium text-slate-650">${t}</span>
                                            </div>
                                            <div class="font-bold text-slate-800">${f(i)} (${h.toFixed(0)}%)</div>
                                        </div>
                                    `}).join("")}
                            </div>
                        </div>
                    </div>

                    <!-- Pending SIP confirming Ribbon (Strictly manual confirm before monthly writing!) -->
                    <div class="bento-card p-5 lg:col-span-2 space-y-4 select-none">
                        <div class="border-b border-slate-100 pb-2">
                            <h3 class="font-bold text-slate-900 text-sm">SIP Approvals for ${q(a)}</h3>
                            <p class="text-[10px] text-slate-400">Monthly recurring payments requiring confirmation. Never auto-saved.</p>
                        </div>                        <div class="space-y-2.5 max-h-[280px] overflow-y-auto">
                            ${x.length===0?`
                                <div class="py-10 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
                                    <i data-lucide="check-circle-2" class="w-6 h-6 text-emerald-500 mb-2"></i>
                                    All recurring investments and SIP contributions logged for this month!
                                </div>
                            `:x.map(t=>`
                                <div class="p-3 bg-amber-50/50 border border-amber-250/50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fade-in">
                                    <div>
                                        <div class="font-bold text-slate-800 text-xs">${I(t.name)}</div>
                                        <div class="text-[10px] font-mono text-amber-700 font-semibold mt-0.5">
                                            Amt: ${f(t.monthly_contribution,t.currency)}
                                        </div>
                                    </div>
                                    <button data-confirm-sip-id="${t.id}" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold tracking-tight transition-all shadow-md shadow-amber-600/10 cursor-pointer w-full sm:w-auto text-center">
                                        Confirm
                                    </button>
                                </div>
                            `).join("")}
                        </div>
                    </div>

                </div>

                <!-- Active Holdings Classified by Type -->
                <div class="space-y-4">
                    <h3 class="font-bold text-slate-900 text-base">Active Assets Ledger</h3>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        ${u.length===0?`
                            <div class="bento-card p-8 text-center text-slate-400 md:col-span-2">
                                <i data-lucide="piggy-bank" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                                <p class="font-medium text-slate-500 text-xs">No active asset holdings.</p>
                                <p class="text-[10px] text-slate-400 mt-1">Get started by clicking <b>'Add Investment'</b> above to log your first Mutual Fund, Stock, FD, SGB, or other assets.</p>
                            </div>
                        `:n.map(t=>{const i=u.filter(s=>s.category_id===t.id);return i.length===0?"":`
                                <div class="bento-card p-5 space-y-3">
                                    <div class="flex justify-between items-center border-b border-slate-50 pb-2 select-none">
                                        <h4 class="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                            <i data-lucide="folder-open" class="w-3.5 h-3.5 text-emerald-600"></i> ${I(t.name)}
                                        </h4>
                                        <span class="text-[9px] uppercase tracking-wider font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                            ${i.length} ${i.length===1?"holding":"holdings"}
                                        </span>
                                    </div>

                                    <div class="divide-y divide-slate-100">
                                        ${i.map(s=>{const h=s.current_value-s.computedInvested,b=s.computedInvested>0?h/s.computedInvested*100:0;return`
                                                <div class="py-3.5 first:pt-0 last:pb-0 space-y-2">
                                                    <!-- Title & Value summary -->
                                                    <div class="flex justify-between items-start gap-2">
                                                        <div>
                                                            <div class="font-semibold text-slate-800 text-xs leading-none">${I(s.name)}</div>
                                                            ${s.is_recurring?`
                                                                <span class="text-[9px] text-indigo-600 font-medium font-sans block mt-1">
                                                                    SIP: ${f(s.monthly_contribution,s.currency)} / mo
                                                                </span>
                                                            `:`
                                                                <span class="text-[9px] text-slate-400 block mt-1 font-sans">One-time Principal: ${f(s.computedInvested,s.currency)}</span>
                                                            `}
                                                        </div>
                                                        <div class="text-right">
                                                            <div class="text-xs font-mono font-bold text-slate-900">${f(s.current_value,s.currency)}</div>
                                                            <span class="text-[10px] font-mono font-bold flex items-center gap-0.5 justify-end mt-0.5 ${h>=0?"text-emerald-600":"text-rose-500"}">
                                                                ${h>=0?"▲":"▼"} ${b.toFixed(0)}%
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <!-- Expand details like Dates or Interest -->
                                                    ${!s.is_recurring&&(s.interest_rate||s.maturity_date)?`
                                                        <div class="bg-slate-50 p-2 rounded-lg grid grid-cols-2 text-[9px] font-mono text-slate-500 gap-1 select-none">
                                                            ${s.interest_rate?`<span>Rate: <b>${s.interest_rate}%</b></span>`:""}
                                                            ${s.maturity_date?`<span>Matures: <b>${s.maturity_date}</b></span>`:""}
                                                        </div>
                                                    `:""}

                                                    <!-- Notes if available -->
                                                    ${s.notes?`
                                                        <p class="text-[10px] text-slate-400 font-medium italic select-none">"${I(s.notes)}"</p>
                                                    `:""}

                                                    <!-- Operations Bar -->
                                                    <div class="flex items-center gap-1 justify-end pt-1 bg-white select-none">
                                                        <button data-update-val-id="${s.id}" class="px-2.5 py-1 text-slate-705 hover:text-emerald-700 bg-slate-50 hover:bg-slate-100 rounded text-[10px] font-bold block transition-all cursor-pointer">
                                                            Update Value
                                                        </button>
                                                        <button data-withdraw-id="${s.id}" class="px-2.5 py-1 text-slate-705 hover:text-orange-700 bg-slate-50 hover:bg-slate-100 rounded text-[10px] font-bold block transition-all cursor-pointer">
                                                            Withdraw
                                                        </button>
                                                        <button data-close-holding-id="${s.id}" class="px-2.5 py-1 text-red-650 hover:text-red-700 bg-slate-50 hover:bg-slate-100 rounded text-[10px] font-bold block transition-all cursor-pointer">
                                                            Close Holding
                                                        </button>
                                                    </div>
                                                </div>
                                            `}).join("")}
                                    </div>
                                </div>
                            `}).join("")}
                    </div>
                </div>

                <!-- Closed Holdings Ledger (Exclude in sums, but view historical returns) -->
                ${m.length===0?"":`
                    <div class="bento-card p-5 space-y-3 border-l-4 border-l-slate-400 select-none">
                        <div>
                            <h4 class="font-bold text-slate-900 text-sm">Closed Entries History</h4>
                            <p class="text-[10px] text-slate-400">All historical asset accounts permanently closed. Excluded from dynamic summation totals.</p>
                        </div>
                        
                        <div class="divide-y divide-slate-100">
                            ${m.map(t=>{const i=parseFloat(t.closure_value||0)-t.computedInvested;return`
                                    <div class="py-3 flex justify-between items-center text-xs">
                                        <div>
                                            <span class="font-bold text-slate-800">${I(t.name)}</span>
                                            <span class="text-[10px] text-slate-400 block mt-0.5">Closed on ${t.closure_date||""}</span>
                                        </div>
                                        <div class="text-right font-mono">
                                            <div class="font-bold text-slate-800">Closed value: ${f(t.closure_value,t.currency)}</div>
                                            <span class="text-[10px] font-bold ${i>=0?"text-emerald-600":"text-red-500"}">
                                                Yield: ${i>=0?"+":""}${f(i,t.currency)}
                                            </span>
                                        </div>
                                    </div>
                                `}).join("")}
                        </div>
                    </div>
                `}

            </div>
        `,O(n,o,a)}catch(n){console.error("Investments view failure:",n),e.innerHTML=`<p class="p-6 text-red-500">Failed to render investments view: ${n.message}</p>`}}function O(e,a,n){document.getElementById("btn-add-holding").addEventListener("click",()=>{T(e)}),document.getElementById("btn-manage-inv-categories").addEventListener("click",()=>{U(e)}),document.querySelectorAll("[data-confirm-sip-id]").forEach(l=>{l.addEventListener("click",()=>{const o=l.getAttribute("data-confirm-sip-id"),d=a.find(r=>r.id===o);H(d,n)})}),document.querySelectorAll("[data-update-val-id]").forEach(l=>{l.addEventListener("click",()=>{const o=l.getAttribute("data-update-val-id"),d=a.find(r=>r.id===o);M(d)})}),document.querySelectorAll("[data-withdraw-id]").forEach(l=>{l.addEventListener("click",()=>{const o=l.getAttribute("data-withdraw-id"),d=a.find(r=>r.id===o);R(d)})}),document.querySelectorAll("[data-close-holding-id]").forEach(l=>{l.addEventListener("click",()=>{const o=l.getAttribute("data-close-holding-id"),d=a.find(r=>r.id===o);V(d)})})}function j(e){const a=e.toLowerCase();return a.includes("fixed deposit")||a.includes("fd")?"fd":a.includes("stock")?"stock":a.includes("gold")||a.includes("sgb")?"gold":a.includes("us fund")||a.includes("us ")?"us_fund":a.includes("mutual")?"mutual_fund":a.includes("liquid")?"liquid_fund":a.includes("pf")||a.includes("provident")?"pf":(a.includes("other")||a.includes("custom"),"custom")}function T(e){if(e.length===0){alert("Please define an investment category first!");return}const a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="piggy-bank" class="text-emerald-600"></i> New Investment Asset
            </h3>
            <p class="text-slate-500 text-xs mb-5">Fields adjust automatically based on the category you select.</p>

            <form id="new-holding-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Asset Category</label>
                    <select id="hold-cat-id" required class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs font-medium">
                        ${e.map(n=>`<option value="${n.id}" data-is-recurring="${n.is_recurring}" data-name="${n.name}">${n.name}</option>`).join("")}
                    </select>
                </div>

                <!-- === FD FIELDS (Fixed Deposits) === -->
                <div id="wrapper-fd-fields" class="space-y-4 hidden">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">FD Bank Name</label>
                        <input type="text" id="hold-fd-bank" placeholder="E.g., HDFC Bank, SBI, IDFC" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Principal Invested (₹)</label>
                            <input type="number" id="hold-principal" value="0" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Interest Rate % (Optional)</label>
                            <input type="number" id="hold-rate" placeholder="E.g. 7.1" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Start / Issue Date</label>
                            <input type="date" id="hold-start" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Maturity Date (Optional)</label>
                            <input type="date" id="hold-end" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                        </div>
                    </div>
                </div>

                <!-- === STOCK FIELDS === -->
                <div id="wrapper-stock-fields" class="space-y-4 hidden">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Stock / Company Name</label>
                        <input type="text" id="hold-stock-name" placeholder="E.g., Infosys, HDFC Bank, Reliance" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Qty Held <span class="text-slate-350 font-normal">(Optional)</span></label>
                            <input type="number" id="hold-stock-qty" placeholder="No. of shares" min="0" step="1" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Avg Buy Price (₹) <span class="text-slate-350 font-normal">(Optional)</span></label>
                            <input type="number" id="hold-stock-price" placeholder="Per share price" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Invested (₹) <span class="text-slate-400 font-normal normal-case">(auto-fills from Qty × Price)</span></label>
                        <input type="number" id="hold-stock-invested" placeholder="Or enter manually" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                    </div>
                </div>

                <!-- === GOLD/SGB FIELDS === -->
                <div id="wrapper-gold-fields" class="space-y-4 hidden">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">SGB Series / Gold Asset Name</label>
                        <input type="text" id="hold-gold-name" placeholder="E.g., SGB 2026 Series I, Physical Gold" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Initial Principal (₹)</label>
                        <input type="number" id="hold-gold-principal" value="0" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Issue Date</label>
                            <input type="date" id="hold-gold-start" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                        </div>
                        <div>
                            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Maturity Date (Optional)</label>
                            <input type="date" id="hold-gold-end" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                        </div>
                    </div>
                </div>

                <!-- === RECURRING SIP FIELDS (Mutual Funds, Liquid, PF, US Funds) === -->
                <div id="wrapper-recurring-fields" class="space-y-4 hidden">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" id="label-hold-name">Fund / Holding Name</label>
                        <input type="text" id="hold-name" placeholder="E.g., Parag Parikh Flexi Cap, HDFC Top 100" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1" id="label-hold-sip">Monthly SIP Amount</label>
                        <input type="number" id="hold-sip" min="0" step="1" value="0" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                    </div>
                </div>

                <!-- === CUSTOM / OTHER ASSETS === -->
                <div id="wrapper-custom-fields" class="space-y-4 hidden">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Asset Name</label>
                        <input type="text" id="hold-custom-name" placeholder="E.g., Silver, Real Estate, Crypto" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount Invested (₹)</label>
                        <input type="number" id="hold-custom-invested" value="0" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                    </div>
                </div>

                <!-- === SHARED: Current Value (always shown) === -->
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Current Value / Valuation Estimate</label>
                    <input type="number" id="hold-current" required min="0" step="0.01" placeholder="Current market value" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Observational Notes (Optional)</label>
                    <input type="text" id="hold-notes" placeholder="Any extra details about this holding" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>

                <!-- USD Badge for US Funds -->
                <div id="usd-flag-wrapper" class="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex items-center justify-between hidden">
                    <span class="text-xs font-semibold text-indigo-900">US Asset — values stored and displayed in USD ($)</span>
                    <span class="text-[9px] uppercase tracking-wider font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full inline-block">USD</span>
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-hold" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-emerald-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Save Asset Holding
                    </button>
                </div>
            </form>
        </div>
    `;C(a,()=>{document.getElementById("btn-cancel-hold").addEventListener("click",v);const n=document.getElementById("hold-cat-id"),l={fd:document.getElementById("wrapper-fd-fields"),stock:document.getElementById("wrapper-stock-fields"),gold:document.getElementById("wrapper-gold-fields"),recurring:document.getElementById("wrapper-recurring-fields"),custom:document.getElementById("wrapper-custom-fields")},o=()=>{const m=n.selectedOptions[0],c=m.getAttribute("data-is-recurring")==="true",k=m.getAttribute("data-name"),x=j(k);Object.values(l).forEach(y=>y.classList.add("hidden")),document.getElementById("usd-flag-wrapper").classList.add("hidden"),x==="fd"?l.fd.classList.remove("hidden"):x==="stock"?l.stock.classList.remove("hidden"):x==="gold"?l.gold.classList.remove("hidden"):x==="us_fund"?(l.recurring.classList.remove("hidden"),document.getElementById("label-hold-name").textContent="US Fund Name",document.getElementById("label-hold-sip").textContent="Monthly SIP Amount ($)",document.getElementById("usd-flag-wrapper").classList.remove("hidden")):c?(l.recurring.classList.remove("hidden"),document.getElementById("label-hold-name").textContent="Fund / Holding Name",document.getElementById("label-hold-sip").textContent="Monthly SIP Amount (₹)"):l.custom.classList.remove("hidden")},d=document.getElementById("hold-stock-qty"),r=document.getElementById("hold-stock-price"),p=document.getElementById("hold-stock-invested"),u=()=>{const m=parseFloat(d.value),c=parseFloat(r.value);!isNaN(m)&&!isNaN(c)&&m>0&&c>0&&(p.value=(m*c).toFixed(2))};d.addEventListener("input",u),r.addEventListener("input",u),n.addEventListener("change",o),o(),document.getElementById("new-holding-form").addEventListener("submit",async m=>{m.preventDefault();const c=n.selectedOptions[0],k=n.value,x=c.getAttribute("data-is-recurring")==="true",y=c.getAttribute("data-name"),t=j(y),i=t==="us_fund"?"USD":"INR",s=parseFloat(document.getElementById("hold-current").value),h=document.getElementById("hold-notes").value;if(isNaN(s)||s<0){alert("Current value must be a valid non-negative number.");return}let b="",$=0,F=0,P=null,S=null,L=null,D=null;if(t==="fd"){D=document.getElementById("hold-fd-bank").value||"Unknown Bank",b=D+" FD",$=parseFloat(document.getElementById("hold-principal").value)||0;const E=document.getElementById("hold-rate").value;E&&(P=parseFloat(E));const A=document.getElementById("hold-start").value;A&&(S=A);const N=document.getElementById("hold-end").value;N&&(L=N)}else if(t==="stock")b=document.getElementById("hold-stock-name").value,$=parseFloat(document.getElementById("hold-stock-invested").value)||0;else if(t==="gold"){b=document.getElementById("hold-gold-name").value,$=parseFloat(document.getElementById("hold-gold-principal").value)||0;const E=document.getElementById("hold-gold-start").value;E&&(S=E);const A=document.getElementById("hold-gold-end").value;A&&(L=A)}else t==="custom"?(b=document.getElementById("hold-custom-name").value,$=parseFloat(document.getElementById("hold-custom-invested").value)||0):(b=document.getElementById("hold-name").value,F=parseFloat(document.getElementById("hold-sip").value)||0);if(isNaN($)||$<0){alert("Invested amount must be a valid non-negative number.");return}if(isNaN(F)||F<0){alert("SIP contribution amount must be a valid non-negative number.");return}if(!b.trim()){alert("Please enter an asset name.");return}g(!0);try{const{error:E}=await w.from("holdings").insert({user_id:_.id,category_id:k,name:b,asset_type:t,is_recurring:x,monthly_contribution:F,current_value:s,notes:h,invested_amount:$,interest_rate:P,start_date:S,maturity_date:L,fd_bank_name:D,currency:i});if(E)throw E;v(),await B()}catch(E){alert("Insertion failed: "+E.message)}finally{g(!1)}})})}function H(e,a){const n=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="check-square" class="text-amber-600"></i> Record SIP Payment
            </h3>
            <p class="text-slate-500 text-xs mb-5">Confirming monthly recurring contribution of <b>${f(e.monthly_contribution,e.currency)}</b> to holding <b>${I(e.name)}</b> for ${q(a)}.</p>

            <form id="sip-confirm-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Confirm/Adjust Contribution Amount (${e.currency})</label>
                    <input type="number" id="sip-confirm-amount" required value="${e.monthly_contribution}" min="0.01" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Transaction notes / Observational reference</label>
                    <input type="text" id="sip-confirm-note" placeholder="E.g., Logged automatically, salary direct debit" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-sip-modal" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-amber-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Confirm Contribution
                    </button>
                </div>
            </form>
        </div>
    `;C(n,()=>{document.getElementById("btn-cancel-sip-modal").addEventListener("click",v),document.getElementById("sip-confirm-form").addEventListener("submit",async l=>{l.preventDefault();const o=parseFloat(document.getElementById("sip-confirm-amount").value),d=document.getElementById("sip-confirm-note").value;g(!0);try{const{error:r}=await w.from("investment_contributions").insert({user_id:_.id,holding_id:e.id,month:a,amount:o,notes:d});if(r)throw r;const p=parseFloat(e.current_value)+o,{error:u}=await w.from("holdings").update({current_value:p}).eq("id",e.id);if(u)throw u;v(),await B()}catch(r){alert("Failed to write contribution: "+r.message)}finally{g(!1)}})})}function M(e){const a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="edit-3" class="text-emerald-600"></i> Appraise Valuation
            </h3>
            <p class="text-slate-500 text-xs mb-5">Update current market value equivalent for <b>${I(e.name)}</b>.</p>

            <form id="evaluation-update-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Current Invested Capital (${e.currency})</label>
                    <input type="text" disabled value="${f(e.computedInvested,e.currency)}" class="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-mono text-xs cursor-not-allowed" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">New Valuation Estimate (${e.currency})</label>
                    <input type="number" id="eval-up-value" required value="${e.current_value}" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-eval" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-emerald-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Update Appraised Value
                    </button>
                </div>
            </form>
        </div>
    `;C(a,()=>{document.getElementById("btn-cancel-eval").addEventListener("click",v),document.getElementById("evaluation-update-form").addEventListener("submit",async n=>{n.preventDefault();const l=parseFloat(document.getElementById("eval-up-value").value);g(!0);try{const{error:o}=await w.from("holdings").update({current_value:l}).eq("id",e.id);if(o)throw o;v(),await B()}catch(o){alert("Appraisal update failed: "+o.message)}finally{g(!1)}})})}function R(e){const a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="dollar-sign" class="text-orange-600"></i> Log Withdrawal
            </h3>
            <p class="text-slate-500 text-xs mb-5">Withdraw active funds from <b>${I(e.name)}</b>. This proportionally reduces invested principal and appraisal values altogether.</p>

            <form id="withdrawer-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Current Valuation Availability (${e.currency})</label>
                    <input type="text" disabled value="${f(e.current_value,e.currency)}" class="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-mono text-xs cursor-not-allowed" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Withdrawal Amount (${e.currency})</label>
                    <input type="number" id="with-amount" required min="0.01" step="0.01" max="${e.current_value}" placeholder="Enter amount to liquidate" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Withdrawal Date</label>
                    <input type="date" id="with-date" required value="${new Date().toISOString().split("T")[0]}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Transaction observation note</label>
                    <input type="text" id="with-note" placeholder="E.g., Redeemed mutual funds for vacation, etc." class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-with" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-orange-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Liquidate Funds
                    </button>
                </div>
            </form>
        </div>
    `;C(a,()=>{document.getElementById("btn-cancel-with").addEventListener("click",v),document.getElementById("withdrawer-form").addEventListener("submit",async n=>{n.preventDefault();const l=parseFloat(document.getElementById("with-amount").value),o=document.getElementById("with-date").value,d=document.getElementById("with-note").value;g(!0);try{const{error:r}=await w.from("investment_withdrawals").insert({user_id:_.id,holding_id:e.id,amount:l,date:o,note:d});if(r)throw r;const p=parseFloat(e.current_value),u=parseFloat(e.computedInvested),m=Math.max(0,p-l);let c=u;if(p>0){const x=l/p;c=Math.max(0,u-x*u)}const{error:k}=await w.from("holdings").update({current_value:m,invested_amount:c}).eq("id",e.id);if(k)throw k;v(),await B()}catch(r){alert("Withdrawal execution failed: "+r.message)}finally{g(!1)}})})}function V(e){const a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="archive" class="text-red-600"></i> Close Holding Account
            </h3>
            <p class="text-slate-500 text-xs mb-5">Permanently closing <b>${I(e.name)}</b> moving it to history tracker.</p>

            <form id="closing-acc-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Total Invested Cost Basis (${e.currency})</label>
                    <input type="text" disabled value="${f(e.computedInvested,e.currency)}" class="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 font-mono text-xs cursor-not-allowed" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Actual Closure Value / Payout Amount (${e.currency})</label>
                    <input type="number" id="close-payout" required value="${e.current_value}" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Closure Date</label>
                    <input type="date" id="close-date" required value="${new Date().toISOString().split("T")[0]}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Closure Narrative / Close Note</label>
                    <input type="text" id="close-note" placeholder="E.g., SGB mature payout, FD term complete, etc." class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-close" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-red-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="archive" class="w-3.5 h-3.5"></i> Close Account
                    </button>
                </div>
            </form>
        </div>
    `;C(a,()=>{document.getElementById("btn-cancel-close").addEventListener("click",v),document.getElementById("closing-acc-form").addEventListener("submit",async n=>{n.preventDefault();const l=parseFloat(document.getElementById("close-payout").value),o=document.getElementById("close-date").value,d=document.getElementById("close-note").value;g(!0);try{const{error:r}=await w.from("holdings").update({is_closed:!0,closure_value:l,closure_date:o,closure_note:d,current_value:0}).eq("id",e.id);if(r)throw r;v(),await B()}catch(r){alert("Account closure execution failed: "+r.message)}finally{g(!1)}})})}function U(e){const a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="tag" class="text-emerald-600"></i> Investment Classes
            </h3>
            <p class="text-slate-500 text-xs mb-5">Track custom sub-classes used in your global portfolio allocations.</p>

            <form id="add-inv-cat-form" class="space-y-3 mb-4 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Category Name</label>
                        <input type="text" id="new-cat-name" required placeholder="E.g., Real Estate" class="w-full px-2.5 py-1.5 bg-white border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Recurring (SIP)?</label>
                        <select id="new-cat-recur" class="w-full px-2.5 py-1.5 bg-white border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs">
                            <option value="false">One-Time (FD/SGB)</option>
                            <option value="true">Recurring (SIP)</option>
                        </select>
                    </div>
                </div>
                <button type="submit" class="w-full py-1.5 bg-slate-950 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold">Define Category</button>
            </form>

            <div class="max-h-[180px] overflow-y-auto mb-5 border border-slate-100 rounded-lg divide-y divide-slate-100">
                ${e.map(n=>`
                    <div class="flex items-center justify-between p-3 bg-white hover:bg-slate-50 transition-all text-xs">
                        <div>
                            <span class="font-bold text-slate-800">${I(n.name)}</span>
                            <span class="text-[9px] text-slate-400 block">${n.is_recurring?"Recurring SIP schedule":"One-time manual purchase"}</span>
                        </div>
                        <button data-del-inv-cat-id="${n.id}" class="text-slate-400 hover:text-red-500 p-1 cursor-pointer">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                `).join("")}
            </div>

            <div class="flex justify-end">
                <button type="button" id="btn-close-inv-cats" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer transition-all">Close Panel</button>
            </div>
        </div>
    `;C(a,()=>{document.getElementById("btn-close-inv-cats").addEventListener("click",v),document.getElementById("add-inv-cat-form").addEventListener("submit",async n=>{n.preventDefault();const l=document.getElementById("new-cat-name").value,o=document.getElementById("new-cat-recur").value==="true";g(!0);try{const{error:d}=await w.from("investment_categories").insert({user_id:_.id,name:l,is_recurring:o});if(d)throw d;v(),await B()}catch(d){alert("Creation failed: "+d.message)}finally{g(!1)}}),document.querySelectorAll("[data-del-inv-cat-id]").forEach(n=>{n.addEventListener("click",async()=>{const l=n.getAttribute("data-del-inv-cat-id");if(confirm("Deleting this category cascades and deletes all manual holdings registered inside it. Continue?")){g(!0);try{const{error:o}=await w.from("investment_categories").delete().eq("id",l);if(o)throw o;v(),await B()}catch(o){alert("Delete failed: "+o.message)}finally{g(!1)}}})})})}function G(e,a){if(a===0)return'<circle cx="50" cy="50" r="35" fill="none" stroke="#e2e8f0" stroke-width="12" />';const n=Object.entries(e);let l=0;const o=[],d=["#10b981","#6366f1","#f59e0b","#f43f5e","#0ea5e9","#8b5cf6"];return n.forEach(([r,p],u)=>{const m=parseFloat(p);if(m<=0)return;const c=m/a*100,k=`${c} ${100-c}`,x=100-l,y=d[u%d.length];o.push(`
            <circle cx="50" cy="50" r="35" fill="none" 
                    stroke="${y}" 
                    stroke-width="12" 
                    stroke-dasharray="${k}" 
                    stroke-dashoffset="${x}" 
                    stroke-linecap="round"
                    class="transition-all origin-center hover:scale-[1.03]" />
        `),l+=c}),o.join("")}export{Q as render};
