import{a as k,h as $,f as B,e as E,s as y,r as S,d as D,c as C}from"./index-CmemBGI6.js";class M{constructor(){this.categories=new Set,this.tokenCount={},this.categoryCount={},this.totalDocs=0}tokenize(u){return u?String(u).toLowerCase().replace(/[^\w\s]/g," ").split(/\s+/).filter(t=>t.trim().length>1):[]}train(u,t){if(!u||!t)return;const r=this.tokenize(u);r.length!==0&&(this.categoryCount[t]||(this.categoryCount[t]=0,this.tokenCount[t]={}),this.categoryCount[t]++,this.totalDocs++,this.categories.add(t),r.forEach(a=>{this.tokenCount[t][a]=(this.tokenCount[t][a]||0)+1}))}predict(u){if(this.totalDocs===0||this.categories.size===0)return null;const t=this.tokenize(u);if(t.length===0)return null;let r=null,a=-1/0;return this.categories.forEach(n=>{let f=Math.log(this.categoryCount[n]/this.totalDocs);const v=this.tokenCount[n],l=Object.values(v).reduce((e,s)=>e+s,0);t.forEach(e=>{const d=((v[e]||0)+1)/(l+1e3);f+=Math.log(d)}),f>a&&(a=f,r=n)}),r}}async function H(p,u){if(k)try{const[{data:t,error:r},{data:a,error:n},{data:f}]=await Promise.all([$.from("expense_categories").select("*").eq("user_id",k.id).order("name",{ascending:!0}),$.from("expense_entries").select(`
                    id,
                    amount,
                    date,
                    note,
                    category_id,
                    expense_categories (name)
                `).eq("user_id",k.id).eq("month",u).order("date",{ascending:!1}),$.from("expense_entries").select("note, category_id, amount").eq("user_id",k.id).order("date",{ascending:!1}).limit(200)]);if(r)throw r;if(n)throw n;const v=a.reduce((e,s)=>e+parseFloat(s.amount),0),l=new M;if(f&&f.forEach(e=>{e.note&&e.category_id&&l.train(e.note,e.category_id)}),p.innerHTML=`
            <div class="space-y-6">
                <!-- Header Actions -->
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span class="text-xs uppercase font-semibold text-emerald-600 tracking-wider">MONTHLY EXPENSES LOG</span>
                        <h2 class="text-2xl font-bold tracking-tight text-slate-900">Expenses</h2>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button id="btn-manage-exp-categories" class="px-3 py-2 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer">
                            <i data-lucide="settings" class="w-3.5 h-3.5"></i> Categories
                        </button>
                        <button id="btn-import-csv" class="px-3 py-2 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer">
                            <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Import CSV
                        </button>
                        <button id="btn-add-expense" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-emerald-500/15 cursor-pointer">
                            <i data-lucide="plus" class="w-4 h-4"></i> Add Entry
                        </button>
                    </div>
                </div>

                <!-- Monthly Total banner -->
                <div class="bento-card p-5 bg-gradient-to-r from-emerald-50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-emerald-500 select-none">
                    <div class="flex items-center gap-3">
                        <div class="bg-emerald-100/80 p-2.5 rounded-xl text-emerald-600">
                            <i data-lucide="arrow-down-left" class="w-5 h-5"></i>
                        </div>
                        <div>
                            <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Monthly Expenditure</span>
                            <div class="text-xs text-slate-650">Sum of cash outflows in selected month</div>
                        </div>
                    </div>
                    <div class="text-left sm:text-right">
                        <span class="text-[10px] text-slate-405 font-medium leading-none block">Aggregate Expenses</span>
                        <span class="text-xl font-mono font-bold text-slate-950">${B(v)}</span>
                    </div>
                </div>

                <!-- Live Search & Filtering bar -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div class="relative sm:col-span-2">
                        <input type="text" id="expense-search" placeholder="Search keywords..." class="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs text-slate-800" />
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <i data-lucide="search" class="w-4 h-4"></i>
                        </div>
                    </div>
                    <div>
                        <select id="expense-filter-cat" class="w-full px-3 py-2 bg-white border border-slate-200 outline-none rounded-xl focus:border-emerald-500 text-xs text-slate-700 font-medium font-sans">
                            <option value="ALL">All Categories</option>
                            ${t.map(e=>`<option value="${e.id}">${E(e.name)}</option>`).join("")}
                        </select>
                    </div>
                </div>

                <!-- Collapsible Categories Summary Breakdown (Requested) -->
                <div class="space-y-3 select-none">
                    <h3 class="font-bold text-slate-900 text-base">Collapsible Category Breakdowns</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${t.map(e=>{const s=a.filter(i=>i.category_id===e.id),d=s.reduce((i,m)=>i+parseFloat(m.amount),0);return`
                                <div class="bento-card p-4 space-y-1 hover:border-slate-300 transition-all cursor-pointer" data-collapse-trigger="${e.id}">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-2">
                                            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 transition-all transform shrink-0" data-arrow-id="${e.id}"></i>
                                            <span class="font-bold text-slate-800 text-xs">${E(e.name)}</span>
                                        </div>
                                        <div class="text-right">
                                            <div class="font-mono font-bold text-slate-905 text-xs">${B(d)}</div>
                                            <span class="text-[9px] text-slate-400">${s.length} entries</span>
                                        </div>
                                    </div>
                                    
                                    <!-- Collapsed entries log drawer elements -->
                                    <div id="drawer-${e.id}" class="hidden space-y-1.5 mt-3 pt-2.5 border-t border-slate-150 text-[11px] max-h-[140px] overflow-y-auto">
                                        ${s.length===0?`
                                            <p class="text-slate-400 italic py-1">No items logged in this category.</p>
                                        `:s.map(i=>`
                                            <div class="flex justify-between items-center text-slate-650 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                <div>
                                                    <span class="font-medium text-slate-800">${E(i.note||"No note")}</span>
                                                    <span class="block text-[9px] font-mono text-slate-400">${i.date}</span>
                                                </div>
                                                <div class="font-mono font-bold text-slate-800">${B(i.amount)}</div>
                                            </div>
                                        `).join("")}
                                    </div>
                                </div>
                            `}).join("")}
                    </div>
                </div>

                <!-- Primary Newest-First Expense Table List -->
                <div class="bento-card overflow-hidden">
                    <div class="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                        <span class="text-xs font-bold text-slate-705 uppercase tracking-wider">Historical Debit Entries</span>
                        <span class="text-[10px] font-mono text-slate-405">Listed Newest First</span>
                    </div>
                    <table class="w-full text-left border-collapse" id="expense-main-table">
                        <thead>
                            <tr class="bg-slate-50/20 border-b border-slate-100 text-[10px] font-bold text-slate-450 uppercase tracking-wider">
                                <th class="p-4">Category</th>
                                <th class="p-4">Amount</th>
                                <th class="p-4 hidden sm:table-cell">Date</th>
                                <th class="p-4 hidden md:table-cell">Memo/Note</th>
                                <th class="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100 text-xs">
                             ${a.length===0?`
                                 <tr>
                                     <td colspan="5" class="p-8 text-center text-slate-400">
                                         <i data-lucide="inbox" class="w-8 h-8 opacity-40 mx-auto mb-2"></i>
                                         <p class="font-medium text-slate-500 text-xs">No expense entries logged for this month.</p>
                                         <p class="text-[10px] text-slate-400 mt-1">Click <b>'Add Entry'</b> to record your first expense or <b>'Import CSV'</b> to upload bank statements.</p>
                                     </td>
                                 </tr>
                            `:a.map(e=>{var s;return`
                                <tr class="hover:bg-slate-50/50 transition-all expense-row-element" data-cat-id="${e.category_id}" data-text-note="${E((e.note||"").toLowerCase())}" data-text-amount="${e.amount}">
                                    <td class="p-4 font-semibold text-slate-800">
                                        ${E(((s=e.expense_categories)==null?void 0:s.name)||"Uncategorized")}
                                        <span class="block sm:hidden text-[10px] font-mono text-slate-400 leading-none mt-1">${e.date}</span>
                                    </td>
                                    <td class="p-4 font-mono font-bold text-rose-600">${B(e.amount)}</td>
                                    <td class="p-4 font-mono text-slate-505 hidden sm:table-cell">${e.date}</td>
                                    <td class="p-4 text-slate-400 hidden md:table-cell max-w-[220px] truncate" title="${E(e.note||"")}">${E(e.note||"—")}</td>
                                    <td class="p-4 text-right">
                                        <div class="inline-flex items-center gap-1">
                                            <button data-edit-expense-id="${e.id}" class="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100 cursor-pointer">
                                                <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
                                            </button>
                                            <button data-delete-expense-id="${e.id}" class="p-1 text-slate-400 hover:text-red-500 rounded hover:bg-slate-100 cursor-pointer">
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
        `,q(t,a,u,l,f),window.prefilledVoiceTransaction&&window.prefilledVoiceTransaction.type==="expense"){const e=window.prefilledVoiceTransaction;window.prefilledVoiceTransaction=null;const s=t.find(i=>{var m;return i.name.toLowerCase().includes(((m=e.category_name)==null?void 0:m.toLowerCase())||"")})||t[0],d={amount:e.amount,note:e.note,date:e.date,category_id:s?s.id:null};setTimeout(()=>_(d,t,u,l,f),100)}}catch(t){console.error("Expenses view render failure:",t),p.innerHTML=`<p class="p-6 text-red-500">Failed to render expenses content: ${t.message}</p>`}}function q(p,u,t,r,a){document.getElementById("btn-add-expense").addEventListener("click",()=>{_(null,p,t,r,a)}),document.getElementById("btn-manage-exp-categories").addEventListener("click",()=>{N(p)}),document.getElementById("btn-import-csv").addEventListener("click",()=>{j(p,t)}),document.querySelectorAll("[data-collapse-trigger]").forEach(l=>{l.addEventListener("click",e=>{if(e.target.closest("button"))return;const s=l.getAttribute("data-collapse-trigger"),d=document.getElementById(`drawer-${s}`),i=document.querySelector(`[data-arrow-id="${s}"]`);d.classList.contains("hidden")?(d.classList.remove("hidden"),i.classList.add("rotate-90")):(d.classList.add("hidden"),i.classList.remove("rotate-90"))})});const n=document.getElementById("expense-search"),f=document.getElementById("expense-filter-cat"),v=()=>{const l=n.value.trim().toLowerCase(),e=f.value;document.querySelectorAll(".expense-row-element").forEach(s=>{const d=s.getAttribute("data-cat-id"),i=s.getAttribute("data-text-note"),m=s.getAttribute("data-text-amount");(!l||i.includes(l)||m.includes(l))&&(e==="ALL"||d===e)?s.classList.remove("hidden"):s.classList.add("hidden")})};n.addEventListener("input",v),f.addEventListener("change",v),document.querySelectorAll("[data-edit-expense-id]").forEach(l=>{l.addEventListener("click",()=>{const e=l.getAttribute("data-edit-expense-id"),s=u.find(d=>d.id===e);_(s,p,t,r,a)})}),document.querySelectorAll("[data-delete-expense-id]").forEach(l=>{l.addEventListener("click",async()=>{const e=l.getAttribute("data-delete-expense-id");if(confirm("Are you sure you want to permanently delete this expense log?")){y(!0);try{const{error:s}=await $.from("expense_entries").delete().eq("id",e);if(s)throw s;await S()}catch(s){alert("Delete failed: "+s.message)}finally{y(!1)}}})})}function _(p,u,t,r,a){const n=!!p,f=u.map(e=>{const s=n&&p.category_id===e.id?"selected":"";return`<option value="${e.id}" ${s}>${E(e.name)}</option>`}).join(""),v=n?p.date:`${t}-01`,l=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="${n?"edit-3":"plus-circle"}" class="text-rose-600"></i> ${n?"Alter":"Record"} Expense
            </h3>
            <p class="text-slate-500 text-xs mb-5">Ensure appropriate categories are tagged to keep financial indicators accurate.</p>

            <form id="expense-entry-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Category</label>
                    <select id="exp-cat-id" required class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs font-medium font-sans">
                        ${f}
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Expense Date</label>
                    <input type="date" id="exp-date" required value="${v}" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount Spend (₹)</label>
                    <input type="number" id="exp-amount" required value="${n?p.amount:""}" min="0.01" step="0.01" placeholder="Enter Spent Amount" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 font-mono text-xs" />
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Observation Memo / Note</label>
                    <input type="text" id="exp-note" value="${n?E(p.note||""):""}" placeholder="E.g., Groceries purchases, uber ride to station" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-modal" class="py-2 border border-slate-200 text-slate-600 font-medium rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button type="submit" class="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shadow-lg shadow-emerald-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="check" class="w-3.5 h-3.5"></i> Save Expense Record
                    </button>
                </div>
            </form>
        </div>
    `;D(l,()=>{document.getElementById("btn-cancel-modal").addEventListener("click",C),document.getElementById("expense-entry-form").addEventListener("submit",async i=>{i.preventDefault();const m=document.getElementById("exp-cat-id").value,h=document.getElementById("exp-date").value,c=parseFloat(document.getElementById("exp-amount").value),b=document.getElementById("exp-note").value;if(isNaN(c)||c<=0){alert("Please enter a valid amount greater than zero.");return}const g=h.substring(0,7);if(!(g!==t&&!confirm(`The date entered (${h}) is in a different month than the active view (${t}). Do you wish to save it anyway?`))){if(a&&a.length>0){const o=a.filter(x=>x.category_id===m&&x.amount);if(o.length>=3){const x=o.map(L=>parseFloat(L.amount)),w=x.reduce((L,T)=>L+T,0)/x.length,I=x.reduce((L,T)=>L+Math.pow(T-w,2),0)/x.length,A=Math.sqrt(I);if(A>0&&c>w+2.5*A&&!confirm(`Warning: The amount logged (₹${c}) deviates significantly from your category average (Mean: ₹${w.toFixed(0)}, StdDev: ₹${A.toFixed(0)}). Is this correct?`))return}}y(!0);try{if(n){const{error:o}=await $.from("expense_entries").update({category_id:m,amount:c,date:h,note:b,month:g}).eq("id",p.id);if(o)throw o}else{const{error:o}=await $.from("expense_entries").insert({user_id:k.id,category_id:m,amount:c,date:h,note:b,month:g});if(o)throw o}C(),await S()}catch(o){alert("Operation failed: "+o.message)}finally{y(!1)}}});const e=document.getElementById("exp-note"),s=document.getElementById("exp-cat-id");let d=!1;s.addEventListener("change",()=>{d=!0}),r&&!n&&e.addEventListener("input",()=>{if(d)return;const i=r.predict(e.value);i&&(s.value=i)}),window.lucide&&window.lucide.createIcons()})}function j(p,u){D(`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="file-spreadsheet" class="text-emerald-600"></i> Import Account CSV
            </h3>
            <p class="text-slate-500 text-xs mb-5">Select a valid CSV file containing transaction statements. Map the primary columns below manually.</p>

            <!-- File uploading screen (Stage 1) -->
            <div id="csv-stage-1" class="space-y-4">
                <div class="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-8 text-center bg-slate-50 cursor-pointer group transition-all relative">
                    <input type="file" id="csv-file-selector" accept=".csv" class="absolute inset-0 opacity-0 cursor-pointer h-full w-full" />
                    <div class="space-y-2">
                        <div class="bg-white w-10 h-10 rounded-xl text-slate-400 group-hover:text-emerald-600 shadow-sm flex items-center justify-center mx-auto transition-all">
                            <i data-lucide="upload-cloud" class="w-6 h-6"></i>
                        </div>
                        <p class="text-xs font-semibold text-slate-700">Choose CSV file or Drag here</p>
                        <p class="text-[9px] text-slate-400">Values must be standard comma separated</p>
                    </div>
                </div>
            </div>

            <!-- Mapping Screen (Stage 2) -->
            <div id="csv-stage-2" class="hidden space-y-4">
                <div class="p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                    <p class="text-[10px] text-emerald-800 font-semibold flex items-center gap-1">
                        <i data-lucide="check-circle" class="w-3.5 h-3.5"></i> Statement Loaded successfully! Map columns below.
                    </p>
                </div>

                <div class="space-y-3">
                    <div class="grid grid-cols-3 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Date Column</label>
                            <select id="map-date" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Amount Spend</label>
                            <select id="map-amount" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Description Note</label>
                            <select id="map-desc" class="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"></select>
                        </div>
                    </div>
                </div>

                <button type="button" id="btn-process-mapped" class="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-md transition-all">
                    Compile Mapping List
                </button>
            </div>

            <!-- Categories Allocation Grid (Stage 3) -->
            <div id="csv-stage-3" class="hidden space-y-4">
                <div class="border-b border-slate-50 pb-2">
                    <h4 class="font-bold text-slate-800 text-xs">Assign Categories Manually</h4>
                    <p class="text-[9px] text-slate-400">Tag each spreadsheet record before final database upload. No auto-allocation of categories matches standard limits.</p>
                </div>

                <!-- Scrollable spreadsheet editor -->
                <div class="max-h-[260px] overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100 bg-white">
                    <div id="csv-allocation-sheets-rows"></div>
                </div>

                <div class="grid grid-cols-2 gap-3 pt-2">
                    <button type="button" id="btn-cancel-import" class="py-2 border border-slate-200 text-slate-600 font-semibold rounded-lg text-xs hover:bg-slate-50 transition-all">Cancel</button>
                    <button id="btn-publish-imported" class="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-lg shadow-emerald-600/10 transition-all flex items-center justify-center gap-1">
                        <i data-lucide="cloud-lightning" class="w-3.5 h-3.5"></i> Publish statement (0 entries)
                    </button>
                </div>
            </div>
        </div>
    `,()=>{const r=document.getElementById("csv-file-selector");let a=[],n=[];r.addEventListener("change",f=>{const v=f.target.files[0];if(!v)return;const l=new FileReader;l.onload=function(e){const d=e.target.result.split(/\r?\n/).filter(b=>b.trim().length>0).map(b=>{const g=[];let o="",x=!1;for(let w=0;w<b.length;w++){const I=b[w];I==='"'?x=!x:I===","&&!x?(g.push(o.trim()),o=""):o+=I}return g.push(o.trim()),g});if(d.length<2){alert("A database statement sheet must contain at least 1 headers line and 1 record line.");return}document.getElementById("csv-stage-1").classList.add("hidden"),document.getElementById("csv-stage-2").classList.remove("hidden"),n=d[0],a=d.slice(1);const i=document.getElementById("map-date"),m=document.getElementById("map-amount"),h=document.getElementById("map-desc"),c=n.map((b,g)=>`<option value="${g}">${b||`Col ${g}`}</option>`).join("");i.innerHTML=c,m.innerHTML=c,h.innerHTML=c,n.forEach((b,g)=>{const o=b.toLowerCase();o.includes("date")?i.value=g:o.includes("amount")||o.includes("spent")||o.includes("debit")?m.value=g:(o.includes("desc")||o.includes("note")||o.includes("particular"))&&(h.value=g)})},l.readAsText(v)}),document.getElementById("btn-process-mapped").addEventListener("click",()=>{const f=parseInt(document.getElementById("map-date").value),v=parseInt(document.getElementById("map-amount").value),l=parseInt(document.getElementById("map-desc").value);document.getElementById("csv-stage-2").classList.add("hidden"),document.getElementById("csv-stage-3").classList.remove("hidden");const s=document.getElementById("csv-allocation-sheets-rows");s.innerHTML="";const d=a.map((m,h)=>{const c=m[f]||`${u}-01`,b=parseFloat(m[v]||0),g=m[l]||"Imported Entry";if(isNaN(b)||b<=0)return null;const o=p.map(w=>`<option value="${w.id}">${w.name}</option>`).join(""),x=document.createElement("div");return x.className="p-3 bg-slate-50/50 hover:bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs",x.innerHTML=`
                    <div class="space-y-0.5 grow">
                        <span class="text-[10px] text-slate-400 font-mono font-bold leading-none block">${c}</span>
                        <input type="text" value="${g}" class="font-semibold text-slate-800 bg-transparent outline-none w-full border-b border-transparent focus:border-slate-300" id="row-desc-${h}" />
                        <span class="font-mono text-xs font-semibold text-rose-600 block">₹${b}</span>
                    </div>
                    <div class="sm:w-1/3 shrink-0">
                        <label class="block text-[8px] uppercase tracking-wider font-bold text-slate-450 mb-0.5">Tag Category</label>
                        <select id="row-cat-${h}" class="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-[11px] font-sans font-medium">
                            ${o}
                        </select>
                    </div>
                `,s.appendChild(x),{rowIdx:h,date:c,amount:b}}).filter(Boolean),i=document.getElementById("btn-publish-imported");i.textContent=`Publish statements (${d.length} entries)`,document.getElementById("btn-cancel-import").addEventListener("click",C),i.onclick=async()=>{y(!0);try{const m=d.map(c=>{const b=document.getElementById(`row-desc-${c.rowIdx}`).value,g=document.getElementById(`row-cat-${c.rowIdx}`).value;let o=u;c.date&&c.date.length>=7&&(o=c.date.substring(0,7));let x=c.date;return/^\d{4}-\d{2}-\d{2}$/.test(x)||(x=`${u}-01`),{user_id:k.id,category_id:g,amount:c.amount,date:x,note:b,month:o}}),{error:h}=await $.from("expense_entries").insert(m);if(h)throw h;C(),await S()}catch(m){alert("Batch write failure: "+m.message)}finally{y(!1)}}})})}function N(p){const u=`
        <div>
            <h3 class="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 mb-1">
                <i data-lucide="tag" class="text-rose-600"></i> Expense Categories
            </h3>
            <p class="text-slate-500 text-xs mb-5">Define or modify categories used in your monthly logging.</p>

            <form id="add-exp-cat-form" class="flex gap-2 mb-4">
                <input type="text" id="new-cat-name" required placeholder="Add Category (E.g., Medical, Subscriptions)" class="grow px-3 py-2 bg-slate-50 border border-slate-200 outline-none rounded-lg focus:border-emerald-500 text-xs" />
                <button type="submit" class="bg-slate-950 hover:bg-slate-800 text-white rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer">Add</button>
            </form>

            <div class="max-h-[220px] overflow-y-auto mb-5 border border-slate-100 rounded-lg divide-y divide-slate-100">
                ${p.length===0?`
                    <p class="p-4 text-center text-slate-400 text-xs">No custom categories established yet.</p>
                `:p.map(t=>`
                    <div class="flex items-center justify-between p-3 bg-white hover:bg-slate-50 transition-all text-xs">
                        <input type="text" value="${E(t.name)}" data-item-cat-id="${t.id}" class="font-bold text-slate-800 bg-transparent border-b border-transparent focus:border-rose-500 outline-none pb-0.5" />
                        <div class="flex items-center gap-1.5">
                            <button data-save-exp-cat="${t.id}" class="text-emerald-600 hover:text-emerald-700 font-semibold text-[11px] h-6 px-1 cursor-pointer">Save</button>
                            <button data-del-exp-cat="${t.id}" class="text-slate-400 hover:text-red-500 p-1 cursor-pointer">
                                <i data-lucide="trash" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                `).join("")}
            </div>

            <div class="flex justify-end">
                <button type="button" id="btn-close-cat-modal" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer transition-all">Close Panel</button>
            </div>
        </div>
    `;D(u,()=>{document.getElementById("btn-close-cat-modal").addEventListener("click",C),document.getElementById("add-exp-cat-form").addEventListener("submit",async t=>{t.preventDefault();const r=document.getElementById("new-cat-name").value;y(!0);try{const{error:a}=await $.from("expense_categories").insert({user_id:k.id,name:r});if(a)throw a;C(),await S()}catch(a){alert("Creation failed: "+a.message)}finally{y(!1)}}),p.forEach(t=>{const r=document.querySelector(`[data-save-exp-cat="${t.id}"]`);r.style.display="none";const a=document.querySelector(`input[data-item-cat-id="${t.id}"]`);a.addEventListener("input",()=>{r.style.display="inline-block"}),r.addEventListener("click",async()=>{y(!0);try{const{error:n}=await $.from("expense_categories").update({name:a.value}).eq("id",t.id);if(n)throw n;C(),await S()}catch(n){alert("Update failed: "+n.message)}finally{y(!1)}})}),document.querySelectorAll("[data-del-exp-cat]").forEach(t=>{t.addEventListener("click",async()=>{const r=t.getAttribute("data-del-exp-cat");if(confirm("Deleting this category cascades and deletes all historical expense records logged in it. Continue?")){y(!0);try{const{error:a}=await $.from("expense_categories").delete().eq("id",r);if(a)throw a;C(),await S()}catch(a){alert("Delete failed: "+a.message)}finally{y(!1)}}})})})}export{H as render};
