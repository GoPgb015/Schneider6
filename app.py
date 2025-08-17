from flask import (
    Flask, render_template, request, jsonify, url_for,
    redirect, session, flash
)
from pathlib import Path
import pandas as pd
from functools import wraps

app = Flask(__name__)
app.secret_key = "change-me-in-production-please"

# ---------------- AUTH ----------------
USERS = {
    "kanishk.negi@se.com": "kanishk@1",
    "amresh.pradhan@se.com": "amresh@2",
    "ritesh.singh@se.com": "ritesh@3",
    "gourab.chatterjee@se.com": "gourab@6",
    "guest": "guest@4",
    "guestelite": "guestelite@5",
}

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "user" not in session:
            nxt = request.path
            return redirect(url_for("login", next=nxt))
        return fn(*args, **kwargs)
    return wrapper

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = (request.form.get("username") or "").strip()
        password = request.form.get("password") or ""
        if USERS.get(username) == password:
            session["user"] = username
            dest = request.args.get("next") or url_for("calculator")
            return redirect(dest)
        flash("Invalid username or password.", "error")
    return render_template("login.html")

@app.route("/signup", methods=["GET", "POST"])
def signup():
    # runtime-only signup (in-memory)
    if request.method == "POST":
        username = (request.form.get("username") or "").strip()
        password = request.form.get("password") or ""
        confirm  = request.form.get("confirm") or ""
        if not username or not password:
            flash("Please fill all fields.", "error")
        elif password != confirm:
            flash("Passwords do not match.", "error")
        elif username in USERS:
            flash("User already exists.", "error")
        else:
            USERS[username] = password
            session["user"] = username
            flash("Account created. You're logged in.", "success")
            return redirect(url_for("calculator"))
    return render_template("signup.html")

@app.route("/logout")
def logout():
    session.pop("user", None)
    return redirect(url_for("landing"))

# ------------- EXISTING APP (data + pages) -------------
S1_PATH = Path("Scope1.xlsx")
ENERGY_WATER_PATH = Path("Energy_Water_Emissions.xlsx")
S3_PATHS = [Path("Scope3_All_Categories_UNIFIED_with_PG.xlsx")]

SCOPES = ["Scope 1", "Scope 2", "Scope 3"]

# UN members (shortened here for brevity; keep your full list)
UN_MEMBERS = [
    "India","United States of America","United Kingdom of Great Britain and Northern Ireland",
    "France","Germany","Japan","China","Brazil","Canada","Australia","Italy","Spain",
    "South Africa","United Arab Emirates","Saudi Arabia","Mexico","Netherlands","Sweden",
    "Norway","Switzerland","Singapore","Indonesia","Türkiye","Argentina","Chile","Vietnam"
]
# If you want the full 193 list, keep your previous UN_MEMBERS array.

def _first_existing(paths):
    for p in paths:
        if Path(p).exists():
            return Path(p)
    return None

def _clean(x):
    s = "" if x is None else str(x).strip()
    return "" if s.lower() in ("nan", "none", "nat") else s

def _fnum(x, default=0.0):
    try:
        v = float(x)
        return v if pd.notna(v) else default
    except Exception:
        return default

def load_scope1_library():
    if not S1_PATH.exists():
        return []
    xls = pd.ExcelFile(S1_PATH)
    rows = []
    for sheet in xls.sheet_names:
        df = pd.read_excel(S1_PATH, sheet_name=sheet)
        df.columns = [str(c).strip() for c in df.columns]
        sh_low = sheet.lower().strip()

        if sh_low in ("biofuels", "biomass", "biogas"):
            for _, r in df.iterrows():
                fuel = _clean(r.get("Fuel"))
                factor = _fnum(r.get("kgCO2e"))
                if not fuel or not factor:
                    continue
                title = f"{sheet} – {fuel}"
                unit = ""
                if "(" in fuel and ")" in fuel and fuel.rfind("(") < fuel.rfind(")"):
                    name, unit_part = fuel.rsplit("(", 1)
                    title = f"{sheet} – {name.strip()}"
                    unit = unit_part.strip(") ").strip()
                rows.append({"Title": title, "Unit": unit, "Factor": factor})

        elif sh_low == "vehicles":
            for _, r in df.iterrows():
                vehicle = _clean(r.get("Vehicle"))
                factor = _fnum(r.get("kgCO2e_per_km"))
                if not vehicle or not factor:
                    continue
                rows.append({"Title": f"Vehicles – {vehicle}", "Unit": "km", "Factor": factor})

    if not rows:
        return []
    df_all = pd.DataFrame(rows).drop_duplicates(subset=["Title", "Unit"], keep="last")
    return df_all.to_dict("records")

def load_scope2_library():
    if not ENERGY_WATER_PATH.exists():
        return []
    xls = pd.ExcelFile(ENERGY_WATER_PATH)
    rows = []

    if "Electricity" in xls.sheet_names:
        d = pd.read_excel(ENERGY_WATER_PATH, sheet_name="Electricity")
        for _, r in d.iterrows():
            country = _clean(r.get("Country"))
            year = _clean(r.get("Year"))
            unit = _clean(r.get("Unit"))
            factor = _fnum(r.get("kg CO2e"))
            if unit and factor:
                rows.append({"Title": f"Electricity ({country}, {year})", "Unit": unit, "Factor": factor})

    if "Electricity for EVs" in xls.sheet_names:
        d = pd.read_excel(ENERGY_WATER_PATH, sheet_name="Electricity for EVs")
        for _, r in d.iterrows():
            activity = _clean(r.get("Activity"))
            typ      = _clean(r.get("Type"))
            unit     = _clean(r.get("Unit"))
            phev     = _fnum(r.get("kg CO2e (PHEV)"))
            bev      = _fnum(r.get("kg CO2e (BEV)"))
            if phev and unit:
                rows.append({"Title": f"EV electricity – {activity} – {typ} – PHEV", "Unit": unit, "Factor": phev})
            if bev and unit:
                rows.append({"Title": f"EV electricity – {activity} – {typ} – BEV", "Unit": unit, "Factor": bev})

    if "Heat and Steam" in xls.sheet_names:
        d = pd.read_excel(ENERGY_WATER_PATH, sheet_name="Heat and Steam")
        for _, r in d.iterrows():
            typ   = _clean(r.get("Type"))
            year  = _clean(r.get("Year"))
            unit  = _clean(r.get("Unit"))
            factor= _fnum(r.get("kg CO2e"))
            if unit and factor:
                rows.append({"Title": f"Heat & steam ({typ}, {year})", "Unit": unit, "Factor": factor})

    if "Water" in xls.sheet_names:
        d = pd.read_excel(ENERGY_WATER_PATH, sheet_name="Water")
        for _, r in d.iterrows():
            unit   = _clean(r.get("Unit"))
            factor = _fnum(r.get("kg CO2e"))
            if unit and factor:
                rows.append({"Title": f"Water supply ({unit})", "Unit": unit, "Factor": factor})

    df = pd.DataFrame(rows).drop_duplicates(subset=["Title", "Unit"], keep="last")
    return df.to_dict("records")

def load_scope3_library():
    path = _first_existing(S3_PATHS)
    if not path:
        return []
    xls = pd.ExcelFile(path)
    out = []
    for sheet in xls.sheet_names:
        df = pd.read_excel(path, sheet_name=sheet)
        df.columns = [str(c).strip() for c in df.columns]
        factor_col = next((c for c in ("Factor_kgCO2e", "kg CO2e", "Factor") if c in df.columns), None)
        if not factor_col:
            continue
        group_series = df["Group"] if "Group" in df.columns else df.get("Type", "")
        norm = pd.DataFrame({
            "Sheet":   sheet,
            "Stream":  df.get("Stream", ""),
            "Category":df.get("Domain", ""),
            "Type":    df.get("Activity", ""),
            "Group":   group_series,
            "Subtype": df.get("Subtype", ""),
            "Unit":    df.get("Unit", ""),
            "Factor":  pd.to_numeric(df[factor_col], errors="coerce").fillna(0.0),
        })
        for c in ("Sheet","Stream","Category","Type","Group","Subtype","Unit"):
            norm[c] = norm[c].map(_clean)
        out += norm.to_dict("records")
    return out

# ---------- Routes ----------

@app.route("/")
def landing():
    return render_template("landing.html")

@app.route("/calculator")
@login_required
def calculator():
    s1 = load_scope1_library()
    s2 = load_scope2_library()
    s3 = load_scope3_library()

    activities_s1 = sorted({r["Title"] for r in s1})
    activities_s2 = sorted({r["Title"] for r in s2})

    return render_template(
        "index.html",
        scopes=SCOPES,
        activities_s1=activities_s1,
        activities_s2=activities_s2,
        factors_s1=s1,
        factors_s2=s2,
        scope3=s3,
        countries=UN_MEMBERS
    )

@app.route("/calculate", methods=["POST"])
@login_required
def calculate():
    s1 = load_scope1_library()
    s2 = load_scope2_library()
    s3 = load_scope3_library()

    map1 = {(r["Title"], r["Unit"]): float(r["Factor"]) for r in s1}
    map2 = {(r["Title"], r["Unit"]): float(r["Factor"]) for r in s2}
    map3 = {(r["Stream"], r["Category"], r["Type"], r["Group"], r["Subtype"], r["Unit"]): float(r["Factor"]) for r in s3}

    totals = {s: 0.0 for s in SCOPES}
    grand = 0.0

    rows = request.json.get("rows", [])
    for r in rows:
        scope = r.get("scope")
        qty = float(r.get("quantity") or 0)

        if scope == "Scope 3":
            key = (
                _clean(r.get("flowDirection") or ""),
                _clean(r.get("category") or ""),
                _clean(r.get("flowType") or ""),
                _clean(r.get("group") or ""),
                _clean(r.get("subtype") or ""),
                _clean(r.get("unit") or ""),
            )
            factor = map3.get(key, 0.0)
        elif scope == "Scope 1":
            key = (_clean(r.get("activity") or ""), _clean(r.get("unit") or ""))
            factor = map1.get(key, 0.0)
        else:  # Scope 2
            key = (_clean(r.get("activity") or ""), _clean(r.get("unit") or ""))
            factor = map2.get(key, 0.0)

        emission = qty * factor
        if scope in totals:
            totals[scope] += emission
        grand += emission

    return jsonify({
        "total": round(grand, 4),
        "Scope 1": round(totals["Scope 1"], 4),
        "Scope 2": round(totals["Scope 2"], 4),
        "Scope 3": round(totals["Scope 3"], 4),
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
