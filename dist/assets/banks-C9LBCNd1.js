import{a as x,h as m,g as h,f as k,e as f,b as w,s as b,d as y,c as g,r as v}from"./index-CmemBGI6.js";async function A(o,c){if(x)try{const[{data:e,error:s},{data:t,error:l}]=await Promise.all([m.from("bank_accounts").select("*").eq("user_id",x.id).order("bank_name",{ascending:!0}),m.from("bank_balances").select("*").eq("user_id",x.id).eq("month",c)]);if(s)throw s;if(l)throw l;const i=t.reduce((a,r)=>a+parseFloat(r.closing_balance||0),0);o.innerHTML=`
            <div class="space-y-6">
                <!-- Header Actions -->
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span class="text-[10px] uppercase font-black text-blue-650 tracking-widest block">BALANCE LEDGERS</span>
                        <h2 class="text-2xl font-black tracking-tight text-slate-900 leading-none">Banks & Cash</h2>
                    </div>
                    <div class="flex items-center gap-2">
                        <button id="btn-manage-bank-accounts" class="px-3.5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer">
                            <i data-lucide="piggy-bank" class="w-3.5 h-3.5"></i> Manage Accounts
                        </button>
                    </div>
                </div>

                <!-- Total Cash Aggregator (Sum of all closing balances for selected month) -->
                <div class="bento-card p-5 bg-gradient-to-r from-blue-50/50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-blue-600 select-none">
                    <div class="flex items-center gap-3">
                        <div class="bg-blue-100 p-2.5 rounded-xl text-blue-600">
                            <i data-lucide="coins" class="w-5 h-5"></i>
                        </div>
                        <div>
                            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Cash Reserve</span>
                            <div class="text-xs text-slate-650">Sum of bank closing balances in ${h(c)}</div>
                        </div>
                    </div>
                    <div class="text-left sm:text-right">
                        <span class="text-[10px] text-slate-405 font-medium leading-none block">Aggregate Balance</span>
                        <span class="text-xl font-mono font-bold text-slate-950">${k(i)}</span>
                    </div>
                </div>

                <!-- Core Accounts Cards Grid -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    ${e.length===0?`
                        <div class="bento-card p-8 text-center text-slate-400 md:col-span-3">
                            <i data-lucide="landmark" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                            <p class="font-medium text-slate-500 text-xs">No banking accounts structured yet.</p>
                            <p class="text-[10px] text-slate-400 mt-1">Get started by clicking <b>'Manage Accounts'</b> above to set up your bank accounts.</p>
                        </div>
                    `:e.map(a=>{const r=t.find(p=>p.bank_id===a.id),n=!!r;return`
                            <div class="bento-card p-5 space-y-4 flex flex-col justify-between hover:shadow-md transition-all">
                                <div class="flex justify-between items-start">
                                    <div class="space-y-0.5">
                                        <h3 class="font-bold text-slate-900 text-base leading-none">${f(a.bank_name)}</h3>
                                        <span class="text-[10px] font-mono text-slate-400 tracking-wider block">
                                            A/C: ${f(a.account_number||"Not provided")}
                                        </span>
                                    </div>
                                    <div class="p-1 px-2 rounded-full text-[9px] font-bold uppercase tracking-wider font-mono ${n?"bg-emerald-100 text-emerald-800":"bg-amber-100 text-amber-800"}">
                                        ${n?"Active Log":"Pending"}
                                    </div>
                                </div>

                                <div class="space-y-2 select-none">
                                    <div class="grid grid-cols-2 gap-2 text-xs border-y border-slate-100 py-3.5">
                                        <div>
                                            <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block mb-0.5">Opening</span>
                                            <span class="font-mono font-bold text-slate-700">${n?k(r.opening_balance):"—"}</span>
                                        </div>
                                        <div class="border-l border-slate-100 pl-3">
                                            <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block mb-0.5">Closing</span>
                                            <span class="font-mono font-bold ${n?"text-emerald-600":"text-slate-400"}">${n?k(r.closing_balance):"—"}</span>
                                        </div>
                                    </div>

                                    ${n&&r.note?`
                                        <div class="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                            <span class="text-[8px] uppercase tracking-wider font-bold text-slate-400">Note:</span>
                                            <p class="text-[10px] text-slate-650 font-medium leading-tight mt-0.5">${f(r.note)}</p>
                                        </div>
                                    `:""}
                                </div>

                                <button data-balance-bank-id="${a.id}" class="w-full py-2 bg-slate-950 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1">
                                    <i data-lucide="${n?"edit-2":"plus"}" class="w-3.5 h-3.5"></i>
                                    ${n?"Edit Balances":"Log Balances"}
                                </button>
                            </div>
                        `}).join("")}
                </div>
            </div>
        `,_(e,t,c)}catch(e){console.error("Banks view render error:",e),o.innerHTML=`<p class="p-6 text-red-500">Failed to render banks: ${e.message}</p>`}}function _(o,c,e){document.getElementById("btn-manage-bank-accounts").addEventListener("click",()=>{B(o)}),document.querySelectorAll("[data-balance-bank-id]").forEach(s=>{s.addEventListener("click",async()=>{const t=s.getAttribute("data-balance-bank-id"),l=o.find(d=>d.id===t),i=c.find(d=>d.bank_id===t);let a=0,r="",n="";const p=w(e);if(i)a=i.opening_balance,n=i.closing_balance,r=i.note||"";else{b(!0);try{const{data:d,error:u}=await m.from("bank_balances").select("closing_balance").eq("user_id",x.id).eq("bank_id",t).eq("month",p).maybeSingle();!u&&d&&(a=d.closing_balance)}catch(d){console.log("No previous month bank records found to prefill opening balance.",d)}finally{b(!1)}}E(l,i,e,a,n,r)})})}function E(o,c,e,s,t,l){const i=!!c,a=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="credit-card" class="text-blue-600"></i> ${o.bank_name} Balances
            </h3>
            <p class="text-slate-500 text-xs mb-5">Updating balances for the month of ${h(e)}.</p>

            <form id="bank-balance-form" class="space-y-4">
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Opening Balance (₹)</label>
                        <input type="number" id="bal-opening" required value="${s}" min="0" step="0.01" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 font-mono text-xs" />
                    </div>
                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Closing Balance (₹)</label>
                        <input type="number" id="bal-closing" required value="${t}" min="0" step="0.01" placeholder="End of month" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 font-mono text-xs" />
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Balance Observation / Note</label>
                    <input type="text" id="bal-note" value="${l}" placeholder="E.g., High transaction fees, interest payment credited" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-blue-500 text-xs" />
                </div>
                
                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-balance" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-blue-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Save Ledger Balance
                    </button>
                </div>
            </form>
        </div>
    `;y(a,()=>{document.getElementById("btn-cancel-balance").addEventListener("click",g),document.getElementById("bank-balance-form").addEventListener("submit",async r=>{r.preventDefault();const n=parseFloat(document.getElementById("bal-opening").value),p=parseFloat(document.getElementById("bal-closing").value),d=document.getElementById("bal-note").value;if(isNaN(n)||n<0||isNaN(p)||p<0){alert("Balances must be valid non-negative numbers.");return}b(!0);try{if(i){const{error:u}=await m.from("bank_balances").update({opening_balance:n,closing_balance:p,note:d}).eq("id",c.id);if(u)throw u}else{const{error:u}=await m.from("bank_balances").insert({user_id:x.id,bank_id:o.id,month:e,opening_balance:n,closing_balance:p,note:d});if(u)throw u}g(),await v()}catch(u){alert("Operation failed: "+u.message)}finally{b(!1)}})})}function B(o){const c=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="landmark" class="text-blue-600"></i> Manage Accounts
            </h3>
            <p class="text-slate-500 text-xs mb-5">Create or configure accounts to track your monthly cash liquid indices.</p>

            <!-- Add new bank account -->
            <form id="add-bank-inline-form" class="space-y-3 mb-5 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Bank Name</label>
                        <input type="text" id="new-bank-name" required placeholder="E.g., ICICI" class="w-full px-2.5 py-1.5 bg-white border border-slate-200 outline-none rounded-lg focus:border-blue-500 text-xs" />
                    </div>
                    <div>
                        <label class="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Account No. (Optional)</label>
                        <input type="text" id="new-bank-num" placeholder="E.g., xxxx 9102" class="w-full px-2.5 py-1.5 bg-white border border-slate-200 outline-none rounded-lg focus:border-blue-500 text-xs font-mono" />
                    </div>
                </div>
                <button type="submit" class="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer">Register Bank Account</button>
            </form>

            <div class="max-h-[220px] overflow-y-auto mb-5 border border-slate-100 rounded-lg divide-y divide-slate-100">
                ${o.length===0?`
                    <p class="p-4 text-center text-slate-450 text-xs">No active banks.</p>
                `:o.map(e=>`
                    <div class="flex items-center justify-between p-3 bg-white hover:bg-slate-50 transition-all text-xs">
                        <div>
                            <input type="text" id="edit-bname-${e.id}" value="${f(e.bank_name)}" class="font-bold text-slate-800 bg-transparent border-b border-transparent focus:border-blue-500 outline-none" />
                            <input type="text" id="edit-bnum-${e.id}" value="${f(e.account_number||"")}" placeholder="No A/C number" class="block text-[10px] text-slate-400 font-mono mt-0.5 bg-transparent border-b border-transparent focus:border-blue-500 outline-none" />
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button data-save-bank-id="${e.id}" class="text-blue-600 hover:text-blue-700 font-semibold text-[11px] px-1 cursor-pointer">Save</button>
                            <button data-del-bank-id="${e.id}" class="text-slate-400 hover:text-red-500 p-1 cursor-pointer">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div class="flex justify-end">
                <button type="button" id="btn-close-banks" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer transition-all">Close Panel</button>
            </div>
        </div>
    `;y(c,()=>{document.getElementById("btn-close-banks").addEventListener("click",g),document.getElementById("add-bank-inline-form").addEventListener("submit",async e=>{e.preventDefault();const s=document.getElementById("new-bank-name").value,t=document.getElementById("new-bank-num").value;b(!0);try{const{error:l}=await m.from("bank_accounts").insert({user_id:x.id,bank_name:s,account_number:t});if(l)throw l;g(),await v()}catch(l){alert("Failed to insert: "+l.message)}finally{b(!1)}}),o.forEach(e=>{const s=document.querySelector(`[data-save-bank-id="${e.id}"]`);s.style.display="none";const t=document.getElementById(`edit-bname-${e.id}`),l=document.getElementById(`edit-bnum-${e.id}`),i=()=>{s.style.display="inline-block"};t.addEventListener("input",i),l.addEventListener("input",i),s.addEventListener("click",async()=>{b(!0);try{const{error:a}=await m.from("bank_accounts").update({bank_name:t.value,account_number:l.value}).eq("id",e.id);if(a)throw a;g(),await v()}catch(a){alert("Update failed: "+a.message)}finally{b(!1)}})}),document.querySelectorAll("[data-del-bank-id]").forEach(e=>{e.addEventListener("click",async()=>{const s=e.getAttribute("data-del-bank-id");if(confirm("Deleting this bank account will cascade delete all monthly balance logs associated with it. Continue?")){b(!0);try{const{error:t}=await m.from("bank_accounts").delete().eq("id",s);if(t)throw t;g(),await v()}catch(t){alert("Delete failed: "+t.message)}finally{b(!1)}}})})})}export{A as render};
