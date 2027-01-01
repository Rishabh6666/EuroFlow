import{a as r,b as W,h as i,e as g,f as s,g as w}from"./index-CmemBGI6.js";async function G(M,l){if(r)try{const c=W(l),[{data:k,error:T},{data:A,error:I},{data:q,error:S},{data:j,error:B},{data:R,error:N},{data:O},{data:U},{data:V}]=await Promise.all([i.from("income_entries").select("amount, date_credited, note, income_sources (name)").eq("user_id",r.id).eq("month",l),i.from("expense_entries").select("amount, category_id, date, note, expense_categories (name)").eq("user_id",r.id).eq("month",l),i.from("investment_contributions").select("amount, holding_id, holdings (name, is_recurring)").eq("user_id",r.id).eq("month",l),i.from("bank_balances").select("opening_balance, closing_balance, note, bank_accounts (bank_name, account_number)").eq("user_id",r.id).eq("month",l),i.from("holdings").select("id, invested_amount, current_value, is_recurring, investment_contributions (amount), investment_withdrawals (amount)").eq("user_id",r.id).eq("is_closed",!1),i.from("income_entries").select("amount").eq("user_id",r.id).eq("month",c),i.from("expense_entries").select("amount").eq("user_id",r.id).eq("month",c),i.from("investment_contributions").select("amount").eq("user_id",r.id).eq("month",c)]);if(T)throw T;if(I)throw I;if(S)throw S;if(B)throw B;if(N)throw N;const o=k.reduce((t,e)=>t+parseFloat(e.amount),0),d=A.reduce((t,e)=>t+parseFloat(e.amount),0),P=q.reduce((t,e)=>t+parseFloat(e.amount),0);let n=0,p=0;R.forEach(t=>{let e=t.is_recurring?(t.investment_contributions||[]).reduce((b,E)=>b+parseFloat(E.amount),0):parseFloat(t.invested_amount||0);const a=(t.investment_withdrawals||[]).reduce((b,E)=>b+parseFloat(E.amount),0);e=Math.max(0,e-a),n+=e,p+=parseFloat(t.current_value||0)});const u=(O||[]).reduce((t,e)=>t+parseFloat(e.amount),0),f=(U||[]).reduce((t,e)=>t+parseFloat(e.amount),0),Y=(V||[]).reduce((t,e)=>t+parseFloat(e.amount),0),$=o-d-P,h=o>0?(o-d)/o*100:0,_=u-f-Y,y=u>0?(o-u)/u*100:0,C=f>0?(d-f)/f*100:0,F=_!==0?($-_)/Math.abs(_)*100:0,m={};A.forEach(t=>{var a;const e=((a=t.expense_categories)==null?void 0:a.name)||"Uncategorized";m[e]=(m[e]||0)+parseFloat(t.amount)});const x=[];d>o&&o>0&&x.push({type:"warning",text:"Expenses exceeded income this month. Keep track of discretionary credit lines.",icon:"alert-triangle"}),h>30?x.push({type:"success",text:`Strong savings rate of <b>${h.toFixed(0)}%</b>! You are outperforming standard models.`,icon:"thumbs-up"}):o>0&&h<10&&x.push({type:"neutral",text:"Savings rate is below 10% this month. Try tracking discretionary expenditure items.",icon:"activity"});let H="",v=0;Object.entries(m).forEach(([t,e])=>{e>v&&(v=e,H=t)}),v>0&&x.push({type:"neutral",text:`Highest expense category: <b>${g(H)}</b> with a total spend of <b>${s(v)}</b>.`,icon:"arrow-right-circle"});const L=R.filter(t=>t.is_recurring).length,D=q.filter(t=>{var e;return(e=t.holdings)==null?void 0:e.is_recurring}).length;L>0&&D>=L&&x.push({type:"success",text:"All recurring investments logged this month.",icon:"check-check"}),M.innerHTML=`
            <div class="space-y-6">
                <!-- Header Titles -->
                <div>
                    <span class="text-xs uppercase font-semibold text-emerald-600 tracking-wider">MONTHLY LEDGER STATS</span>
                    <h2 class="text-2xl font-bold tracking-tight text-slate-900">Reports Analysis</h2>
                    <p class="text-[10px] text-slate-400 mt-0.5">Aggregated finance snapshot scoped to ${w(l)}</p>
                </div>

                <!-- Reports Month Summary Metrics List -->
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                    <div class="bento-card p-4">
                        <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-0.5">Total Income</span>
                        <span class="font-mono font-bold text-slate-805 text-base">${s(o)}</span>
                    </div>
                    <div class="bento-card p-4">
                        <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-0.5">Total Expenses</span>
                        <span class="font-mono font-bold text-rose-500 text-base">${s(d)}</span>
                    </div>
                    <div class="bento-card p-4">
                        <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-0.5">SIP Contributions</span>
                        <span class="font-mono font-bold text-indigo-600 text-base">${s(P)}</span>
                    </div>
                    <div class="bento-card p-4 bg-emerald-500/[0.03]">
                        <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-0.5">Unallocated Cash</span>
                        <span class="font-mono font-bold text-slate-900 text-base">${s($)}</span>
                    </div>
                    <div class="bento-card p-4 bg-emerald-500/[0.03]">
                        <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider block mb-0.5">Savings Rate</span>
                        <span class="font-mono font-bold text-emerald-600 text-base">${h.toFixed(0)}%</span>
                    </div>
                </div>

                <!-- Simple Rule-Based Insights Box (No AI) -->
                ${x.length===0?"":`
                    <div class="bento-card p-5 space-y-3.5 border-l-4 border-l-emerald-500 bg-white select-none">
                        <h4 class="font-bold text-slate-900 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                            <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i> Rules-Based Audit Insights
                        </h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                            ${x.map(t=>{const e=t.type==="warning",a=t.type==="success";return`
                                    <div class="flex items-start gap-2.5 p-3 rounded-xl border border-dotted border-slate-100">
                                        <div class="p-1 px-1.5 rounded-lg ${e?"bg-rose-50 text-rose-700":a?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-700"} shrink-0">
                                            <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i>
                                        </div>
                                        <p class="text-[11px] text-slate-650 leading-relaxed font-sans">${t.text}</p>
                                    </div>
                                `}).join("")}
                        </div>
                    </div>
                `}

                <!-- Table grids: Income & Expenses side-by-side -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    <!-- Month Income Breakdowns Table -->
                    <div class="bento-card overflow-hidden">
                        <div class="p-4 border-b border-slate-50 bg-slate-50/50">
                            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Incomes Ledger</h4>
                        </div>
                        <table class="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr class="bg-slate-50/20 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    <th class="p-3">Source Name</th>
                                    <th class="p-3">Date</th>
                                    <th class="p-3 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-150">
                                 ${k.length===0?`
                                     <tr>
                                         <td colspan="3" class="p-6 text-center text-slate-400">
                                             <p class="font-medium text-slate-500 text-xs">No income entries logged this month.</p>
                                             <p class="text-[10px] text-slate-400 mt-1">Log credits in the Income workspace to view reports here.</p>
                                         </td>
                                     </tr>
                                `:k.map(t=>{var e;return`
                                    <tr class="hover:bg-slate-50/30 transition-all">
                                        <td class="p-3 font-semibold text-slate-800">${g(((e=t.income_sources)==null?void 0:e.name)||"Unassigned")}</td>
                                        <td class="p-3 font-mono text-slate-450">${t.date_credited}</td>
                                        <td class="p-3 font-mono text-right font-bold text-emerald-600">${s(t.amount)}</td>
                                    </tr>
                                `}).join("")}
                            </tbody>
                        </table>
                    </div>

                    <!-- Month Expenses Breakdowns Percentage Table -->
                    <div class="bento-card overflow-hidden">
                        <div class="p-4 border-b border-slate-50 bg-slate-50/50">
                            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Expense Classes Breakdown</h4>
                        </div>
                        <table class="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr class="bg-slate-50/20 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    <th class="p-3">Category Class</th>
                                    <th class="p-3">Relative Weight %</th>
                                    <th class="p-3 text-right">Amount Outlay</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-150">
                                 ${Object.keys(m).length===0?`
                                     <tr>
                                         <td colspan="3" class="p-6 text-center text-slate-400">
                                             <p class="font-medium text-slate-500 text-xs">No expense entries logged this month.</p>
                                             <p class="text-[10px] text-slate-400 mt-1">Record outflows in the Expenses workspace to view breakdowns.</p>
                                         </td>
                                     </tr>
                                `:Object.entries(m).map(([t,e])=>{const a=d>0?e/d*100:0;return`
                                        <tr class="hover:bg-slate-50/30 transition-all font-mono">
                                            <td class="p-3 font-sans font-semibold text-slate-800">${g(t)}</td>
                                            <td class="p-3 text-slate-500 font-bold">${a.toFixed(0)}%</td>
                                            <td class="p-3 text-right font-bold text-rose-500">${s(e)}</td>
                                        </tr>
                                    `}).join("")}
                            </tbody>
                        </table>
                    </div>

                </div>

                <!-- Table grids: Bank ledgers & Investment snapshot -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    <!-- Bank state balances snapshot -->
                    <div class="bento-card overflow-hidden">
                        <div class="p-4 border-b border-slate-50 bg-slate-50/50">
                            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider">Active Banks Snapshot</h4>
                        </div>
                        <table class="w-full text-left border-collapse text-xs font-mono">
                            <thead>
                                <tr class="bg-slate-50/20 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    <th class="p-3 font-sans">Bank Account</th>
                                    <th class="p-3">Opening</th>
                                    <th class="p-3">Closing</th>
                                    <th class="p-3 text-right">Net Change</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-150">
                                 ${j.length===0?`
                                     <tr>
                                         <td colspan="4" class="p-6 text-center text-slate-400 font-sans">
                                             <p class="font-medium text-slate-500 text-xs">No balance ledgers logged for ${w(l)} yet.</p>
                                             <p class="text-[10px] text-slate-400 mt-1">Update closing cash levels in the Banks tab to compile ledger shifts.</p>
                                         </td>
                                     </tr>
                                `:j.map(t=>{var a,b;const e=parseFloat(t.closing_balance||0)-parseFloat(t.opening_balance||0);return`
                                        <tr class="hover:bg-slate-50/30 transition-all">
                                            <td class="p-3 font-sans font-semibold text-slate-800">
                                                ${g(((a=t.bank_accounts)==null?void 0:a.bank_name)||"Unlinked Bank")}
                                                <span class="block font-mono text-[9px] text-slate-400 font-normal mt-0.5">No: ${g(((b=t.bank_accounts)==null?void 0:b.account_number)||"—")}</span>
                                            </td>
                                            <td class="p-3 text-slate-650">${s(t.opening_balance)}</td>
                                            <td class="p-3 font-bold text-slate-900">${s(t.closing_balance)}</td>
                                            <td class="p-3 text-right font-bold ${e>=0?"text-emerald-600":"text-rose-500"}">
                                                ${e>=0?"+":""}${s(e)}
                                            </td>
                                        </tr>
                                    `}).join("")}
                            </tbody>
                        </table>
                    </div>

                    <!-- Investment summary snapshots -->
                    <div class="bento-card p-5 space-y-4 flex flex-col justify-between">
                        <div>
                            <h4 class="font-bold text-slate-900 text-xs uppercase tracking-wider pb-2 border-b border-slate-50 select-none">Portfolio Summary Snapshot</h4>
                            <p class="text-[10px] text-slate-400 pt-1 leading-snug">Continuous appraisal indicators across all active holdings (all-time portfolio state metrics reflected).</p>
                        </div>

                        <div class="grid grid-cols-3 gap-3.5 py-4 border-y border-dashed border-slate-100 font-mono select-none">
                            <div>
                                <span class="text-[8px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Principal Invested</span>
                                <span class="text-xs font-bold text-slate-700 block">${s(n)}</span>
                            </div>
                            <div class="border-l border-slate-100 pl-3">
                                <span class="text-[8px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Current Value</span>
                                <span class="text-xs font-bold text-slate-950 block">${s(p)}</span>
                            </div>
                            <div class="border-l border-slate-100 pl-3">
                                <span class="text-[8px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Asset returns</span>
                                <span class="text-xs font-bold block ${p-n>=0?"text-emerald-600":"text-rose-500"}">
                                    ${p-n>=0?"+":""}${s(p-n)}
                                </span>
                            </div>
                        </div>

                        <div class="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between select-none">
                            <span class="text-xs font-semibold text-slate-655 flex items-center gap-1.5 font-sans">
                                <i data-lucide="info" class="w-4 h-4 text-emerald-600 shrink-0"></i> Agg returns metrics
                            </span>
                            <span class="text-xs font-mono font-bold ${p-n>=0?"text-emerald-700":"text-rose-700"}">
                                ${n>0?((p-n)/n*100).toFixed(1):"0"}% Absolute Yield
                            </span>
                        </div>
                    </div>

                </div>

                <!-- Future Comparing with Previous Month (MoM change matrix sheet) -->
                <div class="bento-card p-5 space-y-4 bg-gradient-to-br from-white to-slate-25 hover:border-slate-350 transition-all select-none">
                    <div>
                        <h4 class="font-bold text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wider">
                            <i data-lucide="bar-chart-3" class="w-4 h-4 text-emerald-600"></i> MoM Comparison Matrix
                        </h4>
                        <p class="text-[10px] text-slate-400 leading-tight">Variance review comparing ${w(l)} against ${w(c)}</p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        
                        <div class="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                            <div>
                                <span class="text-[10px] text-slate-405 uppercase font-bold tracking-wider">MoM Incomes change</span>
                                <div class="font-mono font-bold text-slate-800 text-sm mt-0.5">${s(o)}</div>
                            </div>
                            <span class="font-semibold text-xs px-2.5 py-1 rounded-full font-mono ${y>=0?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}">
                                ${y>=0?"▲ +":"▼ "}${y.toFixed(0)}%
                            </span>
                        </div>

                        <div class="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                            <div>
                                <span class="text-[10px] text-slate-405 uppercase font-bold tracking-wider">MoM Outflows change</span>
                                <div class="font-mono font-bold text-slate-800 text-sm mt-0.5">${s(d)}</div>
                            </div>
                            <span class="font-semibold text-xs px-2.5 py-1 rounded-full font-mono ${C<=0?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}">
                                ${C>=0?"▲ +":"▼ "}${C.toFixed(0)}%
                            </span>
                        </div>

                        <div class="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between">
                            <div>
                                <span class="text-[10px] text-slate-405 uppercase font-bold tracking-wider">MoM Unallocated Cash</span>
                                <div class="font-mono font-bold text-slate-800 text-sm mt-0.5">${s($)}</div>
                            </div>
                            <span class="font-semibold text-xs px-2.5 py-1 rounded-full font-mono ${F>=0?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}">
                                ${F>=0?"▲ +":"▼ "}${F.toFixed(0)}%
                            </span>
                        </div>

                    </div>
                </div>

            </div>
        `}catch(c){console.error("Reports compile failure:",c),M.innerHTML=`<p class="p-6 text-red-500">Failed to render financial reports: ${c.message}</p>`}}export{G as render};
