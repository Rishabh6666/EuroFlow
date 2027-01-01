import{a as g,h as u,f as w,e as x,s as l,r as h,d as E,c as b}from"./index-CmemBGI6.js";async function I(o,i){if(g)try{const[{data:e,error:a},{data:t,error:r}]=await Promise.all([u.from("income_sources").select("*").eq("user_id",g.id).order("name",{ascending:!0}),u.from("income_entries").select(`
                id,
                amount,
                date_credited,
                note,
                source_id,
                income_sources (name)
            `).eq("user_id",g.id).eq("month",i).order("date_credited",{ascending:!1})]);if(a)throw a;if(r)throw r;const n=t.reduce((s,d)=>s+parseFloat(d.amount),0);if(o.innerHTML=`
            <div class="space-y-6">
                <!-- Header Actions -->
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span class="text-xs uppercase font-semibold text-emerald-600 tracking-wider">MONTHLY CREDIT TRACKING</span>
                        <h2 class="text-2xl font-bold tracking-tight text-slate-900">Income Log</h2>
                    </div>
                    <div class="flex items-center gap-2">
                        <button id="btn-manage-sources" class="px-3.5 py-2 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer">
                            <i data-lucide="settings" class="w-3.5 h-3.5"></i> Manage Sources
                        </button>
                        <button id="btn-add-income" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-500/15 cursor-pointer">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add Entry
                        </button>
                    </div>
                </div>

                <!-- Monthly Total banner -->
                <div class="bento-card p-5 bg-gradient-to-r from-emerald-50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-emerald-500 select-none">
                    <div class="flex items-center gap-3">
                        <div class="bg-emerald-100/80 p-2.5 rounded-xl text-emerald-600">
                            <i data-lucide="arrow-up-right" class="w-5 h-5"></i>
                        </div>
                        <div>
                            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Monthly Income Aggregation</span>
                            <div class="text-xs text-slate-650">Total credited funds in base currency (INR)</div>
                        </div>
                    </div>
                    <div class="text-left sm:text-right">
                        <span class="text-[10px] text-slate-405 font-medium leading-none block">Total Recorded</span>
                        <span class="text-xl font-mono font-bold text-slate-950">${w(n)}</span>
                    </div>
                </div>

                <!-- Entries List -->
                <div class="bento-card overflow-hidden">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-450 uppercase tracking-wider">
                                <th class="p-4">Source</th>
                                <th class="p-4">Amount</th>
                                <th class="p-4 hidden sm:table-cell">Date Credited</th>
                                <th class="p-4 hidden md:table-cell">Note</th>
                                <th class="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-xs">
                             ${t.length===0?`
                                 <tr>
                                     <td colspan="5" class="p-8 text-center text-slate-400">
                                         <i data-lucide="inbox" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                                         <p class="font-medium text-slate-500 text-xs">No income records entered for this month.</p>
                                         <p class="text-[10px] text-slate-400 mt-1">Get started by clicking <b>'Add Entry'</b> above to log your first income payout.</p>
                                     </td>
                                 </tr>
                            `:t.map(s=>{var d;return`
                                <tr class="hover:bg-slate-50/50 transition-all">
                                    <td class="p-4 font-semibold text-slate-800">
                                        ${x(((d=s.income_sources)==null?void 0:d.name)||"Unassigned Source")}
                                        <span class="block sm:hidden text-[10px] font-mono text-slate-400 leading-none mt-1">${s.date_credited}</span>
                                    </td>
                                    <td class="p-4 font-mono font-bold text-emerald-600">${w(s.amount)}</td>
                                    <td class="p-4 font-mono text-slate-500 hidden sm:table-cell">${s.date_credited}</td>
                                    <td class="p-4 text-slate-400 hidden md:table-cell max-w-[200px] truncate" title="${x(s.note||"")}">${x(s.note||"—")}</td>
                                    <td class="p-4 text-right">
                                        <div class="inline-flex items-center gap-1">
                                            <button data-edit-id="${s.id}" class="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100 cursor-pointer">
                                                <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
                                            </button>
                                            <button data-delete-id="${s.id}" class="p-1 text-slate-400 hover:text-red-500 rounded hover:bg-slate-100 cursor-pointer">
                                                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `}).join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        `,$(e,t,i),window.prefilledVoiceTransaction&&window.prefilledVoiceTransaction.type==="income"){const s=window.prefilledVoiceTransaction;window.prefilledVoiceTransaction=null;const d=e.find(p=>{var f;return p.name.toLowerCase().includes(((f=s.category_name)==null?void 0:f.toLowerCase())||"")})||e[0],m={amount:s.amount,note:s.note,date_credited:s.date,source_id:d?d.id:null};setTimeout(()=>y(m,e,i),100)}}catch(e){console.error("Income view render error:",e),o.innerHTML=`<p class="p-6 text-red-500">Failed to render income view: ${e.message}</p>`}}function $(o,i,e){document.getElementById("btn-add-income").addEventListener("click",()=>{y(null,o,e)}),document.getElementById("btn-manage-sources").addEventListener("click",()=>{k(o)}),document.querySelectorAll("[data-edit-id]").forEach(a=>{a.addEventListener("click",()=>{const t=a.getAttribute("data-edit-id"),r=i.find(n=>n.id===t);r&&y(r,o,e)})}),document.querySelectorAll("[data-delete-id]").forEach(a=>{a.addEventListener("click",async()=>{const t=a.getAttribute("data-delete-id");if(confirm("Are you sure you want to permanently delete this income entry?")){l(!0);try{const{error:r}=await u.from("income_entries").delete().eq("id",t);if(r)throw r;await h()}catch(r){alert("Delete failed: "+r.message)}finally{l(!1)}}})})}function y(o,i,e){const a=!!o,t=i.map(s=>{const d=a&&o.source_id===s.id?"selected":"";return`<option value="${s.id}" ${d}>${x(s.name)}</option>`}).join(""),r=a?o.date_credited:`${e}-01`,n=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="${a?"edit-3":"plus-circle"}" class="text-emerald-600"></i> ${a?"Modify":"Log"} Income
            </h3>
            <p class="text-slate-500 text-xs mb-5">Ensure values match your bank statement credits.</p>

            <form id="income-entry-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Source</label>
                    <select id="entry-source-id" required class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs font-medium">
                        ${t}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Credited Date</label>
                    <input type="date" id="entry-date" required value="${r}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount (₹)</label>
                    <input type="number" id="entry-amount" required value="${a?o.amount:""}" min="0.01" step="0.01" placeholder="Enter amount" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Note (Optional)</label>
                    <input type="text" id="entry-note" value="${a?x(o.note||""):""}" placeholder="E.g., Client payout, side job salary" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>
                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-modal" class="py-2 border border-slate-200 text-slate-605 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-emerald-500/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Save Document
                    </button>
                </div>
            </form>
        </div>
    `;E(n,()=>{document.getElementById("btn-cancel-modal").addEventListener("click",b),document.getElementById("income-entry-form").addEventListener("submit",async s=>{s.preventDefault();const d=document.getElementById("entry-source-id").value,m=document.getElementById("entry-date").value,p=parseFloat(document.getElementById("entry-amount").value),f=document.getElementById("entry-note").value;if(isNaN(p)||p<=0){alert("Please enter a valid amount greater than zero.");return}const v=m.substring(0,7);if(!(v!==e&&!confirm(`The date entered (${m}) is in a different month than the active view (${e}). Do you wish to save it anyway?`))){l(!0);try{if(a){const{error:c}=await u.from("income_entries").update({source_id:d,amount:p,date_credited:m,note:f,month:v}).eq("id",o.id);if(c)throw c}else{const{error:c}=await u.from("income_entries").insert({user_id:g.id,source_id:d,amount:p,date_credited:m,note:f,month:v});if(c)throw c}b(),await h()}catch(c){alert("Operation failed: "+c.message)}finally{l(!1)}}}),window.lucide&&window.lucide.createIcons()})}function k(o){const i=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="settings" class="text-emerald-600"></i> Income Sources
            </h3>
            <p class="text-slate-500 text-xs mb-5">Define or modify categories used in your monthly logging.</p>

            <!-- Inline source creator -->
            <form id="add-source-inline-form" class="flex gap-2 mb-4">
                <input type="text" id="new-source-name" required placeholder="Add source (e.g. Consulting, Freelance)" class="grow px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                <button type="submit" class="bg-slate-950 hover:bg-slate-800 text-white rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer">Add</button>
            </form>

            <div class="max-h-[250px] overflow-y-auto mb-5 border border-slate-100 rounded-lg divide-y divide-slate-100">
                ${o.length===0?`
                    <p class="p-4 text-center text-slate-400 text-xs">No custom sources available.</p>
                `:o.map(e=>`
                    <div class="flex items-center justify-between p-3 bg-white hover:bg-slate-50 transition-all text-xs">
                        <input type="text" value="${x(e.name)}" data-source-id="${e.id}" class="font-medium text-slate-800 bg-transparent border-b border-transparent focus:border-emerald-500 outline-none pb-0.5" />
                        <div class="flex items-center gap-1.5">
                            <button data-save-source-id="${e.id}" class="text-emerald-600 hover:text-emerald-700 font-semibold text-[11px] h-6 px-1 cursor-pointer hide">Save</button>
                            <button data-del-source-id="${e.id}" class="text-slate-400 hover:text-red-500 p-1 cursor-pointer">
                                <i data-lucide="trash" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div class="flex justify-end">
                <button type="button" id="btn-close-sources-modal" class="px-4 py-2 bg-slate-100 hover:bg-slate-250 text-slate-700 font-medium rounded-lg text-xs cursor-pointer transition-all">Close Panel</button>
            </div>
        </div>
    `;E(i,()=>{document.getElementById("btn-close-sources-modal").addEventListener("click",b),document.getElementById("add-source-inline-form").addEventListener("submit",async e=>{e.preventDefault();const a=document.getElementById("new-source-name").value;l(!0);try{const{error:t}=await u.from("income_sources").insert({user_id:g.id,name:a});if(t)throw t;b(),await h()}catch(t){alert("Failed to add source: "+t.message)}finally{l(!1)}}),document.querySelectorAll("input[data-source-id]").forEach(e=>{const a=e.getAttribute("data-source-id"),t=document.querySelector(`[data-save-source-id="${a}"]`);t.style.display="none",e.addEventListener("input",()=>{t.style.display="inline-block"}),t.addEventListener("click",async()=>{const r=e.value;l(!0);try{const{error:n}=await u.from("income_sources").update({name:r}).eq("id",a);if(n)throw n;b(),await h()}catch(n){alert("Update failed: "+n.message)}finally{l(!1)}})}),document.querySelectorAll("[data-del-source-id]").forEach(e=>{e.addEventListener("click",async()=>{const a=e.getAttribute("data-del-source-id");if(confirm("Deleting this source will automatically delete all income entries logged under it. Continue?")){l(!0);try{const{error:t}=await u.from("income_sources").delete().eq("id",a);if(t)throw t;b(),await h()}catch(t){alert("Delete failed: "+t.message)}finally{l(!1)}}})})})}export{I as render};
