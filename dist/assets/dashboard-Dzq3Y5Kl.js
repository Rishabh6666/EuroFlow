import{a as v,b as P,h as m,g as $,f as l,n as b}from"./index-CmemBGI6.js";async function G(w,a){if(v)try{const r=P(a),[{data:p,error:x},{data:f,error:u},{data:c,error:o},{data:n,error:d},{data:C,error:L},{data:q},{data:M}]=await Promise.all([m.from("income_entries").select("amount").eq("user_id",v.id).eq("month",a),m.from("expense_entries").select("amount").eq("user_id",v.id).eq("month",a),m.from("investment_contributions").select("amount").eq("user_id",v.id).eq("month",a),m.from("holdings").select(`
                id, invested_amount, current_value, is_recurring, monthly_contribution,
                investment_contributions (amount),
                investment_withdrawals (amount)
            `).eq("user_id",v.id).eq("is_closed",!1),m.from("bank_balances").select("closing_balance").eq("user_id",v.id).eq("month",a),m.from("income_entries").select("amount").eq("user_id",v.id).eq("month",r),m.from("expense_entries").select("amount").eq("user_id",v.id).eq("month",r)]);if(x)throw x;if(u)throw u;if(o)throw o;if(d)throw d;if(L)throw L;const e=p.reduce((t,s)=>t+parseFloat(s.amount),0),i=f.reduce((t,s)=>t+parseFloat(s.amount),0),y=c.reduce((t,s)=>t+parseFloat(s.amount),0),B=C.reduce((t,s)=>t+parseFloat(s.closing_balance),0),E=(q||[]).reduce((t,s)=>t+parseFloat(s.amount),0),I=(M||[]).reduce((t,s)=>t+parseFloat(s.amount),0);let _=0,T=0;n.forEach(t=>{let s=t.is_recurring?(t.investment_contributions||[]).reduce((j,F)=>j+parseFloat(F.amount),0):parseFloat(t.invested_amount||0);const A=(t.investment_withdrawals||[]).reduce((j,F)=>j+parseFloat(F.amount),0);s=Math.max(0,s-A),_+=s,T+=parseFloat(t.current_value||0)});const k=e-i-y,D=e>0?(e-i)/e*100:0,S=B+T,g=E>0?(e-E)/E*100:0,h=I>0?(i-I)/I*100:0;w.innerHTML=`
            <div class="space-y-6">
                <!-- Welcome Title and Net Worth Geometric Banner -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                    <div class="md:col-span-2 flex flex-col justify-center space-y-1.5 py-2">
                        <span class="text-[10px] uppercase font-black text-blue-600 tracking-widest block">MONTHLY LEDGER DIGEST</span>
                        <h2 class="text-3xl font-black tracking-tight text-slate-900 leading-none">Financial Overview</h2>
                        <p class="text-xs text-slate-500">Real-time balances and active holdings for ${$(a)}.</p>
                    </div>
                    <!-- Net Worth Card in Geometric Design -->
                    <div class="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
                        <div class="absolute -right-8 -top-8 w-24 h-24 bg-blue-500/10 rounded-full blur-xl"></div>
                        <div class="flex justify-between items-start z-10 select-none">
                            <span class="text-[9px] uppercase font-bold text-slate-400 tracking-widest">Live Net Worth</span>
                            <div class="bg-white/10 p-1.5 rounded-lg text-blue-400">
                                <i data-lucide="line-chart" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="mt-4 z-10 select-none">
                            <div class="text-2xl font-mono font-bold text-white tracking-tight">${l(S)}</div>
                            <p class="text-[9px] text-slate-450 mt-1">Aggregate banking and active assets value</p>
                        </div>
                    </div>
                </div>

                ${e===0&&i===0&&_===0?`
                    <div class="bg-blue-50 border border-blue-200/60 rounded-2xl p-5 space-y-3.5 animate-fade-in select-none">
                        <div class="flex items-center gap-2">
                            <div class="bg-blue-100 p-1.5 rounded-lg text-blue-600">
                                <i data-lucide="compass" class="w-4 h-4"></i>
                            </div>
                            <h3 class="text-sm font-bold text-blue-900">Welcome to Niva Personal Ledger!</h3>
                        </div>
                        <p class="text-xs text-slate-600 leading-relaxed">Here is a quick checklist to configure your ledger profile and activate your live financial dashboard:</p>
                        <ul class="space-y-2 text-[11px] text-slate-700 font-semibold">
                            <li class="flex items-center gap-2">
                                <i data-lucide="check-square" class="w-3.5 h-3.5 text-blue-500"></i>
                                <span>Define your cash accounts in the <button id="welcome-btn-banks" class="text-blue-600 font-bold hover:underline cursor-pointer">Banks</button> workspace.</span>
                            </li>
                            <li class="flex items-center gap-2">
                                <i data-lucide="check-square" class="w-3.5 h-3.5 text-blue-500"></i>
                                <span>Log your starting monthly payout in the <button id="welcome-btn-income" class="text-blue-600 font-bold hover:underline cursor-pointer">Income</button> log.</span>
                            </li>
                            <li class="flex items-center gap-2">
                                <i data-lucide="check-square" class="w-3.5 h-3.5 text-blue-500"></i>
                                <span>Record your active assets and portfolios in <button id="welcome-btn-investments" class="text-blue-600 font-bold hover:underline cursor-pointer">Investments</button>.</span>
                            </li>
                        </ul>
                    </div>
                `:""}

                <!-- Card Orders - EXACTLY AS SPECIFIED -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    
                    <!-- 1. Total Investments -->
                    <div id="card-total-investments" class="bento-card p-5 cursor-pointer border-l-4 border-l-indigo-500 hover:shadow-lg transition-all">
                        <div class="flex justify-between items-start mb-2">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Investments</span>
                            <div class="bg-indigo-50 p-1.5 rounded-lg text-indigo-600">
                                <i data-lucide="piggy-bank" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="space-y-1">
                            <span class="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Current Value:</span>
                            <div class="text-lg font-mono font-bold text-slate-900 leading-tight">${l(T)}</div>
                            <div class="flex justify-between text-[11px] text-slate-400 font-mono mt-2 pt-1.5 border-t border-slate-100">
                                <span>Invested:</span>
                                <span>${l(_)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- 2. Total Monthly Income -->
                    <div id="card-monthly-income" class="bento-card p-5 cursor-pointer border-l-4 border-l-emerald-500 hover:shadow-lg transition-all">
                        <div class="flex justify-between items-start mb-2">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Monthly Income</span>
                            <div class="bg-emerald-50 p-1.5 rounded-lg text-emerald-600">
                                <i data-lucide="trending-up" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="space-y-1">
                            <span class="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">${$(a)} credit:</span>
                            <div class="text-lg font-mono font-bold text-slate-900 leading-tight">${l(e)}</div>
                            <div class="text-[10px] text-emerald-600 font-medium flex items-center gap-0.5 mt-2 pt-1.5 border-t border-slate-100">
                                <i data-lucide="${g>=0?"arrow-up-right":"arrow-down-left"}" class="w-3 h-3"></i>
                                <span>${g.toFixed(0)}% vs last month</span>
                            </div>
                        </div>
                    </div>

                    <!-- 3. Unallocated Cash -->
                    <div id="card-monthly-savings" class="bento-card p-5 cursor-pointer border-l-4 border-l-amber-500 hover:shadow-lg transition-all">
                        <div class="flex justify-between items-start mb-2">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unallocated Cash</span>
                            <div class="bg-amber-50 p-1.5 rounded-lg text-amber-600">
                                <i data-lucide="shield" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="space-y-1">
                            <span class="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Cash left after investments:</span>
                            <div class="text-lg font-mono font-bold text-slate-900 leading-tight">${l(k)}</div>
                            <div class="text-[10px] text-amber-700 font-medium flex items-center gap-0.5 mt-2 pt-1.5 border-t border-slate-100">
                                <span>Savings Rate:</span>
                                <span>${D.toFixed(0)}%</span>
                            </div>
                        </div>
                    </div>

                    <!-- 4. Total Monthly Expenses -->
                    <div id="card-monthly-expenses" class="bento-card p-5 cursor-pointer border-l-4 border-l-rose-500 hover:shadow-lg transition-all">
                        <div class="flex justify-between items-start mb-2">
                            <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Monthly Expenses</span>
                            <div class="bg-rose-50 p-1.5 rounded-lg text-rose-600">
                                <i data-lucide="trending-down" class="w-4 h-4"></i>
                            </div>
                        </div>
                        <div class="space-y-1">
                            <span class="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">Outflow for ${$(a)}:</span>
                            <div class="text-lg font-mono font-bold text-slate-900 leading-tight">${l(i)}</div>
                            <div class="text-[10px] text-rose-600 font-medium flex items-center gap-0.5 mt-2 pt-1.5 border-t border-slate-100">
                                <i data-lucide="${h<=0?"arrow-down-right":"arrow-up-left"}" class="w-3 h-3"></i>
                                <span>${h.toFixed(0)}% vs last month</span>
                            </div>
                        </div>
                    </div>

                </div>

                <!-- Donut Chart & Month Comparison Grid -->
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    <!-- Interactive Donut Card -->
                    <div class="bento-card p-6 lg:col-span-2 space-y-4">
                        <div class="flex justify-between items-center pb-2 border-b border-slate-100">
                            <div>
                                <h3 class="font-bold text-slate-900 text-sm">Monthly Allocation Breakdown</h3>
                                <p class="text-[10px] text-slate-400">Interactive overview of allocations for ${$(a)}</p>
                            </div>
                            <span class="text-xs font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-mono">
                                Total: ${l(e)}
                            </span>
                        </div>

                        <div class="flex flex-col sm:flex-row items-center justify-center p-3 gap-6">
                            <!-- SVG Donut Chart -->
                            <div class="relative w-44 h-44 shrink-0 flex items-center justify-center">
                                <div id="donut-center-legend" class="absolute inset-0 flex flex-col items-center justify-center text-center p-4 rounded-full select-none">
                                    <span class="text-[9px] text-slate-450 uppercase font-bold tracking-wider" id="donut-lbl">Hover/Tap</span>
                                    <span class="text-xs font-mono font-bold text-slate-800" id="donut-val">Slice</span>
                                </div>
                                <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                    ${O(e,i,y,k)}
                                </svg>
                            </div>

                            <!-- Legend/Details -->
                            <div class="grow space-y-3 w-full">
                                <div class="p-2.5 rounded-xl border border-slate-50 bg-slate-50 flex items-center justify-between hover:bg-slate-100/50 cursor-pointer transition-all border-l-4 border-l-emerald-500 group" data-slice="Income">
                                    <div class="flex items-center gap-2">
                                        <div class="w-2.5 h-2.5 bg-emerald-500 rounded-full"></div>
                                        <span class="text-xs font-semibold text-slate-650 group-hover:text-emerald-700">Salary & Incomes</span>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-xs font-mono font-bold text-slate-800 group-hover:text-emerald-700">${l(e)}</div>
                                        <span class="text-[9px] font-mono text-slate-405">${e>0?"100%":"0%"}</span>
                                    </div>
                                </div>

                                <div class="p-2.5 rounded-xl border border-slate-50 bg-slate-50 flex items-center justify-between hover:bg-slate-100/50 cursor-pointer transition-all border-l-4 border-l-rose-500 group" data-slice="Expenses">
                                    <div class="flex items-center gap-2">
                                        <div class="w-2.5 h-2.5 bg-rose-500 rounded-full"></div>
                                        <span class="text-xs font-semibold text-slate-650 group-hover:text-rose-700">Expenses Outflow</span>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-xs font-mono font-bold text-slate-800 group-hover:text-rose-700">${l(i)}</div>
                                        <span class="text-[9px] font-mono text-slate-405">${e>0?(i/e*100).toFixed(0):"0"}%</span>
                                    </div>
                                </div>

                                <div class="p-2.5 rounded-xl border border-slate-50 bg-slate-50 flex items-center justify-between hover:bg-slate-100/50 cursor-pointer transition-all border-l-4 border-l-indigo-500 group" data-slice="Investments">
                                    <div class="flex items-center gap-2">
                                        <div class="w-2.5 h-2.5 bg-indigo-500 rounded-full"></div>
                                        <span class="text-xs font-semibold text-slate-650 group-hover:text-indigo-700">SIP Contributions</span>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-xs font-mono font-bold text-slate-800 group-hover:text-indigo-700">${l(y)}</div>
                                        <span class="text-[9px] font-mono text-slate-405">${e>0?(y/e*100).toFixed(0):"0"}%</span>
                                    </div>
                                </div>

                                <div class="p-2.5 rounded-xl border border-slate-50 bg-slate-50 flex items-center justify-between hover:bg-slate-100/50 cursor-pointer transition-all border-l-4 border-l-amber-500 group" data-slice="Savings">
                                    <div class="flex items-center gap-2">
                                        <div class="w-2.5 h-2.5 bg-amber-500 rounded-full"></div>
                                        <span class="text-xs font-semibold text-slate-650 group-hover:text-amber-750">Unallocated Cash</span>
                                    </div>
                                    <div class="text-right">
                                        <div class="text-xs font-mono font-bold text-slate-800 group-hover:text-amber-750">${l(k)}</div>
                                        <span class="text-[9px] font-mono text-slate-405">${e>0?(k/e*100).toFixed(0):"0"}% of Income</span>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>

                    <!-- MoM Trend Analysis Card -->
                    <div class="bento-card p-6 space-y-4">
                        <div>
                            <h3 class="font-bold text-slate-900 text-sm">Trend Tracker</h3>
                            <p class="text-[10px] text-slate-400">Comparing current month vs ${$(r)}</p>
                        </div>
                        
                        <div class="space-y-4">
                            <!-- Income Comparison Column -->
                            <div class="space-y-1.5 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
                                <span class="text-xs font-semibold text-slate-500">MoM Income</span>
                                <div class="flex items-center gap-2 justify-between">
                                    <div class="text-xs font-mono font-bold text-slate-800">${l(e)}</div>
                                    <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full font-mono flex items-center gap-0.5 ${g>=0?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}">
                                        <i data-lucide="${g>=0?"trending-up":"trending-down"}" class="w-3 h-3"></i>
                                        ${g>=0?"+":""}${g.toFixed(0)}%
                                    </span>
                                </div>
                                <div class="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1 select-none">
                                    <div class="bg-emerald-600 h-full rounded-full transition-all" style="width: ${Math.min(100,Math.max(10,e>0?e/(e+E||1)*100:0))}%"></div>
                                </div>
                            </div>

                            <!-- Expenses Comparison Column -->
                            <div class="space-y-1.5 p-3 rounded-xl border border-slate-100 flex flex-col justify-between">
                                <span class="text-xs font-semibold text-slate-500">MoM Expenses</span>
                                <div class="flex items-center gap-2 justify-between">
                                    <div class="text-xs font-mono font-bold text-slate-800">${l(i)}</div>
                                    <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full font-mono flex items-center gap-0.5 ${h<=0?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}">
                                        <i data-lucide="${h>=0?"arrow-up-right":"arrow-down-left"}" class="w-3 h-3"></i>
                                        ${h>=0?"+":""}${h.toFixed(0)}%
                                    </span>
                                </div>
                                <div class="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1 select-none">
                                    <div class="bg-rose-500 h-full rounded-full transition-all" style="width: ${Math.min(100,Math.max(10,i>0?i/(i+I||1)*100:0))}%"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        `,H(e,i,y,k)}catch(r){console.error("Dashboard error:",r),w.innerHTML=`<p class="p-6 text-red-500">Failed to render dashboard: ${r.message}</p>`}}function H(w,a,r,p){document.getElementById("card-total-investments").addEventListener("click",()=>b("investments")),document.getElementById("card-monthly-income").addEventListener("click",()=>b("income")),document.getElementById("card-monthly-savings").addEventListener("click",()=>b("reports")),document.getElementById("card-monthly-expenses").addEventListener("click",()=>b("expenses"));const x=document.getElementById("welcome-btn-banks");x&&x.addEventListener("click",()=>b("banks"));const f=document.getElementById("welcome-btn-income");f&&f.addEventListener("click",()=>b("income"));const u=document.getElementById("welcome-btn-investments");u&&u.addEventListener("click",()=>b("investments"));const c=(o,n)=>{document.getElementById("donut-lbl").textContent=o,document.getElementById("donut-val").textContent=l(n)};c("Unallocated Cash",p),document.querySelectorAll("[data-slice]").forEach(o=>{o.addEventListener("mouseenter",()=>{const n=o.getAttribute("data-slice");let d=0;n==="Income"?d=w:n==="Expenses"?d=a:n==="Investments"?d=r:n==="Savings"&&(d=p),c(n==="Savings"?"Unallocated Cash":n,d)}),o.addEventListener("mouseleave",()=>{c("Unallocated Cash",p)})})}function O(w,a,r,p){const x=a+r+Math.max(0,p);if(x===0)return'<circle cx="50" cy="50" r="35" fill="none" stroke="#e2e8f0" stroke-width="12" />';const f=[{label:"Expenses",value:a,color:"#f43f5e"},{label:"Investments",value:r,color:"#6366f1"},{label:"Savings",value:Math.max(0,p),color:"#f59e0b"}];let u=0;const c=[];return c.push('<circle cx="50" cy="50" r="35" fill="none" stroke="#34d399" stroke-width="12" class="opacity-15" />'),f.forEach(o=>{if(o.value<=0)return;const n=o.value/x*100,d=`${n} ${100-n}`,C=100-u;c.push(`
            <circle cx="50" cy="50" r="35" fill="none" 
                    stroke="${o.color}" 
                    stroke-width="12" 
                    stroke-dasharray="${d}" 
                    stroke-dashoffset="${C}" 
                    stroke-linecap="round"
                    class="transition-all hover:scale-105 cursor-pointer origin-center"
                    data-slice="${o.label}" />
        `),u+=n}),c.join("")}export{G as render};
