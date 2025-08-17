// ---------- helpers ----------
const uniq = arr => [...new Set((arr || []).filter(Boolean))];
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 31 }, (_, i) => currentYear - 20 + i);
const industries = [
  "Agriculture","Automotive","Aviation","Cement","Chemicals","Construction","Consumer Goods","Education",
  "Energy & Utilities","Financial Services","Food & Beverage","Government","Healthcare","Hospitality",
  "IT & Telecom","Logistics","Manufacturing","Metals & Mining","Oil & Gas","Pharmaceuticals","Real Estate",
  "Retail & E-commerce","Textiles","Transportation","Waste Management","Other"
];
function optionize(list, selected=""){
  return (list || []).map(v=>`<option value="${String(v)}" ${String(v)===String(selected)?"selected":""}>${v}</option>`).join("");
}

// ---------- row lock / actions ----------
function setRowLocked(tr, locked){
  tr.classList.toggle("locked", !!locked);
  tr.querySelectorAll("select, input, textarea").forEach(el => el.disabled = !!locked);
  const editBtn = tr.querySelector(".edit-row");
  if(editBtn){ editBtn.textContent = locked ? "Edit" : "Save"; editBtn.title = locked ? "Edit" : "Save changes"; }
}
function wireRowActions(tr){
  tr.querySelector(".delete-row")?.addEventListener("click", () => {
    const scope = tr.dataset.scope;
    tr.remove();
    updateScopeSubtotal(scope);
  });
  tr.querySelector(".edit-row")?.addEventListener("click", () => {
    const locked = tr.classList.contains("locked");
    setRowLocked(tr, !locked);
  });
}

// ---------- per-row emission + per-scope subtotal ----------
function rowFactor(tr){ const v = Number(tr.querySelector(".factor-cell")?.textContent || 0); return isFinite(v) ? v : 0; }
function rowQuantity(tr){ const v = Number(tr.querySelector(".quantity")?.value || 0); return isFinite(v) ? v : 0; }
function updateRowEmission(tr){
  const emission = rowFactor(tr) * rowQuantity(tr);
  const cell = tr.querySelector(".emission-cell");
  if(cell) cell.textContent = emission.toFixed(6);
  return emission;
}
function updateScopeSubtotal(scope){
  const tb = tbodyForScope(scope); if(!tb) return;
  let sum = 0;
  tb.querySelectorAll("tr").forEach(tr => { sum += updateRowEmission(tr); });
  const id = `subtotal-${scope.toLowerCase().replace(/\s+/g,"")}`;
  const el = document.getElementById(id);
  if(el) el.textContent = sum.toFixed(6);
}

// ---------- Scope 1 ----------
function unitsForActivityS1(title){ return uniq((factorsS1 || []).filter(f=>f.Title===title).map(f=>f.Unit)); }
function factorForS1(title, unit){ const h=(factorsS1 || []).find(f=>f.Title===title && f.Unit===unit); return h ? Number(h.Factor) : 0; }
function createRowS1(){
  const tr = document.createElement("tr");
  const acts = activitiesS1 || [];
  const activity = acts[0] || "";
  const units = unitsForActivityS1(activity);
  const unit = units[0] || "";
  const factor = factorForS1(activity, unit);

  tr.innerHTML = `
    <td><select class="country">${optionize(countries,"India")}</select></td>
    <td><select class="year">${optionize(years,currentYear)}</select></td>
    <td><select class="industry">${optionize(industries,"Manufacturing")}</select></td>
    <td><select class="activity">${optionize(acts, activity)}</select></td>
    <td><input type="number" class="quantity" min="0" step="any" placeholder="0.00"></td>
    <td><select class="unit">${optionize(units, unit)}</select></td>
    <td class="factor-cell">${factor || 0}</td>
    <td class="emission-cell">0.000000</td>
    <td><textarea class="description" maxlength="1024" placeholder="Add details (max 1024 chars)"></textarea></td>
    <td>
      <div class="row-actions">
        <button type="button" class="btn-ghost edit-row" title="Edit">Edit</button>
        <button type="button" class="btn-icon btn-danger delete-row" title="Delete" aria-label="Delete">🗑️</button>
      </div>
    </td>
  `;
  const act = tr.querySelector(".activity");
  const uni = tr.querySelector(".unit");
  const qty = tr.querySelector(".quantity");
  const cell = tr.querySelector(".factor-cell");

  const refresh = () => {
    const u = unitsForActivityS1(act.value);
    uni.innerHTML = optionize(u, u[0]);
    cell.textContent = factorForS1(act.value, uni.value) || 0;
    updateRowEmission(tr); updateScopeSubtotal("Scope 1");
  };
  act.onchange = refresh; uni.onchange = refresh;
  qty.addEventListener("input", () => { updateRowEmission(tr); updateScopeSubtotal("Scope 1"); });

  tr.dataset.scope = "Scope 1";
  wireRowActions(tr);
  setRowLocked(tr, false);
  updateRowEmission(tr);
  return tr;
}

// ---------- Scope 2 ----------
function unitsForActivityS2(title){ return uniq((factorsS2 || []).filter(f=>f.Title===title).map(f=>f.Unit)); }
function factorForS2(title, unit){ const h=(factorsS2 || []).find(f=>f.Title===title && f.Unit===unit); return h ? Number(h.Factor) : 0; }
function createRowS2(){
  const tr = document.createElement("tr");
  const acts = activitiesS2 || [];
  const activity = acts[0] || "";
  const units = unitsForActivityS2(activity);
  const unit = units[0] || "";
  const factor = factorForS2(activity, unit);

  tr.innerHTML = `
    <td><select class="country">${optionize(countries,"India")}</select></td>
    <td><select class="year">${optionize(years,currentYear)}</select></td>
    <td><select class="industry">${optionize(industries,"Manufacturing")}</select></td>
    <td><select class="activity">${optionize(acts, activity)}</select></td>
    <td><input type="number" class="quantity" min="0" step="any" placeholder="0.00"></td>
    <td><select class="unit">${optionize(units, unit)}</select></td>
    <td class="factor-cell">${factor || 0}</td>
    <td class="emission-cell">0.000000</td>
    <td><textarea class="description" maxlength="1024" placeholder="Add details (max 1024 chars)"></textarea></td>
    <td>
      <div class="row-actions">
        <button type="button" class="btn-ghost edit-row" title="Edit">Edit</button>
        <button type="button" class="btn-icon btn-danger delete-row" title="Delete" aria-label="Delete">🗑️</button>
      </div>
    </td>
  `;
  const act = tr.querySelector(".activity");
  const uni = tr.querySelector(".unit");
  const qty = tr.querySelector(".quantity");
  const cell = tr.querySelector(".factor-cell");

  const refresh = () => {
    const u = unitsForActivityS2(act.value);
    uni.innerHTML = optionize(u, u[0]);
    cell.textContent = factorForS2(act.value, uni.value) || 0;
    updateRowEmission(tr); updateScopeSubtotal("Scope 2");
  };
  act.onchange = refresh; uni.onchange = refresh;
  qty.addEventListener("input", () => { updateRowEmission(tr); updateScopeSubtotal("Scope 2"); });

  tr.dataset.scope = "Scope 2";
  wireRowActions(tr);
  setRowLocked(tr, false);
  updateRowEmission(tr);
  return tr;
}

// ---------- Scope 3 ----------
const s3Categories = uniq((scope3 || []).map(r=>r.Category)).sort();
function s3Types(category){ return uniq((scope3||[]).filter(r=>r.Category===category).map(r=>r.Type)).sort(); }
function s3Groups(category, type){ return uniq((scope3||[]).filter(r=>r.Category===category && r.Type===type).map(r=>r.Group)).sort(); }
function s3Subtypes(category, type, group){ return uniq((scope3||[]).filter(r=>r.Category===category && r.Type===type && r.Group===group).map(r=>r.Subtype)); }
function s3Units(category, type, group, subtype){ return uniq((scope3||[]).filter(r=>r.Category===category && r.Type===type && r.Group===group && r.Subtype===subtype).map(r=>r.Unit)); }
function s3Factor(category, type, group, subtype, unit){
  const r = (scope3||[]).find(r=>r.Category===category && r.Type===type && r.Group===group && r.Subtype===subtype && r.Unit===unit);
  return r?Number(r.Factor):0;
}
function createRowS3(){
  const tr = document.createElement("tr");
  const cat = s3Categories[0] || "";
  const flowType = s3Types(cat)[0] || "";
  const group = s3Groups(cat, flowType)[0] || "";
  const sub = s3Subtypes(cat, flowType, group)[0] || "";
  const units = s3Units(cat, flowType, group, sub);
  const unit = units[0] || "";
  const factor = s3Factor(cat, flowType, group, sub, unit);

  tr.innerHTML = `
    <td><select class="country">${optionize(countries,"India")}</select></td>
    <td><select class="year">${optionize(years,currentYear)}</select></td>
    <td><select class="industry">${optionize(industries,"Manufacturing")}</select></td>
    <td>
      <select class="flowDirection">
        <option value="Upstream">Upstream</option>
        <option value="Downstream">Downstream</option>
      </select>
    </td>
    <td><select class="category">${optionize(s3Categories, cat)}</select></td>
    <td><select class="flowType">${optionize(s3Types(cat), flowType)}</select></td>
    <td><select class="group">${optionize(s3Groups(cat, flowType), group)}</select></td>
    <td><select class="subtype">${optionize(s3Subtypes(cat, flowType, group), sub)}</select></td>

    <!-- Quantity moved BEFORE unit/factor/emission -->
    <td><input type="number" class="quantity" min="0" step="any" placeholder="0.00"></td>
    <td><select class="unit">${optionize(units, unit)}</select></td>
    <td class="factor-cell">${factor || 0}</td>
    <td class="emission-cell">0.000000</td>

    <td><textarea class="description" maxlength="1024" placeholder="Add details (max 1024 chars)"></textarea></td>
    <td>
      <div class="row-actions">
        <button type="button" class="btn-ghost edit-row" title="Edit">Edit</button>
        <button type="button" class="btn-icon btn-danger delete-row" title="Delete" aria-label="Delete">🗑️</button>
      </div>
    </td>
  `;

  const selCat = tr.querySelector(".category");
  const selType = tr.querySelector(".flowType");
  const selGroup = tr.querySelector(".group");
  const selSub = tr.querySelector(".subtype");
  const selUnit = tr.querySelector(".unit");
  const qty = tr.querySelector(".quantity");
  const cell = tr.querySelector(".factor-cell");

  const refreshAll = () => {
    const u = s3Units(selCat.value, selType.value, selGroup.value, selSub.value);
    selUnit.innerHTML = optionize(u, u[0]);
    cell.textContent = s3Factor(selCat.value, selType.value, selGroup.value, selSub.value, selUnit.value) || 0;
    updateRowEmission(tr); updateScopeSubtotal("Scope 3");
  };

  selCat.onchange  = () => { selType.innerHTML = optionize(s3Types(selCat.value)); selType.value = s3Types(selCat.value)[0] || ""; selGroup.innerHTML = optionize(s3Groups(selCat.value, selType.value)); selGroup.value = s3Groups(selCat.value, selType.value)[0] || ""; selSub.innerHTML = optionize(s3Subtypes(selCat.value, selType.value, selGroup.value)); selSub.value = s3Subtypes(selCat.value, selType.value, selGroup.value)[0] || ""; refreshAll(); };
  selType.onchange = () => { selGroup.innerHTML = optionize(s3Groups(selCat.value, selType.value)); selGroup.value = s3Groups(selCat.value, selType.value)[0] || ""; selSub.innerHTML = optionize(s3Subtypes(selCat.value, selType.value, selGroup.value)); selSub.value = s3Subtypes(selCat.value, selType.value, selGroup.value)[0] || ""; refreshAll(); };
  selGroup.onchange= () => { selSub.innerHTML = optionize(s3Subtypes(selCat.value, selType.value, selGroup.value)); selSub.value = s3Subtypes(selCat.value, selType.value, selGroup.value)[0] || ""; refreshAll(); };
  selSub.onchange  = refreshAll;
  selUnit.onchange = refreshAll;
  qty.addEventListener("input", () => { updateRowEmission(tr); updateScopeSubtotal("Scope 3"); });

  tr.dataset.scope = "Scope 3";
  wireRowActions(tr);
  setRowLocked(tr, false);
  updateRowEmission(tr);
  return tr;
}

// ---------- wiring ----------
function tbodyForScope(scope){ return document.getElementById(`rows-${scope.toLowerCase().replace(/\s+/g,"")}`); }
function addRow(scope){
  const tb = tbodyForScope(scope); if(!tb) return;
  tb.querySelectorAll("tr").forEach(tr => setRowLocked(tr, true)); // freeze existing
  let tr; if(scope==="Scope 1") tr = createRowS1(); else if(scope==="Scope 2") tr = createRowS2(); else tr = createRowS3();
  tb.appendChild(tr);
  updateScopeSubtotal(scope);
}
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".add-row").forEach(b=>b.addEventListener("click",()=>addRow(b.dataset.scope)));
  ["Scope 1","Scope 2","Scope 3"].forEach(addRow); // seed one row each
});

// ---------- totals (button) ----------
function collectRows(){
  const rows = [];
  ["Scope 1","Scope 2"].forEach(scope=>{
    const tb = tbodyForScope(scope); if(!tb) return;
    [...tb.querySelectorAll("tr")].forEach(tr=>{
      rows.push({
        scope,
        year: tr.querySelector(".year")?.value || "",
        activity: tr.querySelector(".activity")?.value || "",
        unit: tr.querySelector(".unit")?.value || "",
        quantity: Number(tr.querySelector(".quantity")?.value || 0),
        factor: Number(tr.querySelector(".factor-cell")?.textContent || 0)
      });
    });
  });
  { const scope="Scope 3", tb=tbodyForScope(scope); if(tb){
      [...tb.querySelectorAll("tr")].forEach(tr=>{
        rows.push({
          scope,
          year: tr.querySelector(".year")?.value || "",
          flowDirection: tr.querySelector(".flowDirection")?.value || "",
          category: tr.querySelector(".category")?.value || "",
          flowType: tr.querySelector(".flowType")?.value || "",
          group: tr.querySelector(".group")?.value || "",
          subtype: tr.querySelector(".subtype")?.value || "",
          unit: tr.querySelector(".unit")?.value || "",
          quantity: Number(tr.querySelector(".quantity")?.value || 0),
          factor: Number(tr.querySelector(".factor-cell")?.textContent || 0)
        });
      });
    }
  }
  return rows;
}

document.getElementById("calculate").onclick = () => {
  const rows = collectRows();
  fetch("/calculate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({rows})})
    .then(r=>r.json()).then(res=>{
      document.getElementById("total").textContent  = res.total.toFixed(4);
      document.getElementById("scope1").textContent = res["Scope 1"].toFixed(4);
      document.getElementById("scope2").textContent = res["Scope 2"].toFixed(4);
      document.getElementById("scope3").textContent = res["Scope 3"].toFixed(4);
    })
    .catch(()=>{
      ["total","scope1","scope2","scope3"].forEach(id=>document.getElementById(id).textContent="0.00");
    });
};

document.getElementById("clear-all").onclick = () => {
  ["Scope 1","Scope 2","Scope 3"].forEach(s=>{ const tb=tbodyForScope(s); if(tb) tb.innerHTML=""; addRow(s); });
  ["total","scope1","scope2","scope3"].forEach(id=>document.getElementById(id).textContent="0.00");
  ["Scope 1","Scope 2","Scope 3"].forEach(s => updateScopeSubtotal(s));
};
