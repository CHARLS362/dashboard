"""Genera src/data/data.json a partir de los CSV del proyecto.

Uso:  python3 scripts/build_data.py
Lee ../05_Dataset_y_Modelo (entregable) y ../04_Notebooks/config (umbrales).
"""
import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent
BASE = APP.parent / "05_Dataset_y_Modelo"
REP = BASE / "reports_csv"
CFG = APP.parent / "04_Notebooks" / "config"
OUT = APP / "src" / "data" / "data.json"


def rows(path):
    with open(path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


# Nombres comprensibles para usuarios no expertos (variables SHAP / perfil FN)
FRIENDLY = {
    "P106": "Tenencia y título de la vivienda",
    "indice_tic": "Acceso a tecnología (internet, celular, TV, PC)",
    "items_comprados_pc": "Variedad de alimentos comprados por persona",
    "items_alim_pc": "Variedad de alimentos consumidos por persona",
    "hacinamiento_pct": "Hacinamiento (personas por habitación)",
    "items_comprados_pc_pct": "Variedad de compras (comparado con la región)",
    "educ_prom_pct": "Años de estudio promedio de los adultos",
    "P103": "Material del piso de la vivienda",
    "n_items_alim_pct_area": "Variedad de alimentos (comparado con su zona)",
    "n_items_alim_pct": "Variedad de alimentos (comparado con la región)",
    "asalariados_ratio": "Proporción de trabajadores con sueldo fijo",
    "MIEPERHO": "Número de miembros del hogar",
    "capital_humano_pct": "Capital humano (educación y edad productiva)",
    "P113A": "Combustible usado para cocinar",
    "n_items_donados": "Alimentos recibidos por donación o programas",
    "n_miembros_pct": "Tamaño del hogar (comparado con la región)",
    "educ_max_pct": "Educación más alta del hogar (comparado)",
    "indice_privacion_pct": "Índice de privaciones básicas",
    "ratio_dep_pct": "Dependientes por cada persona en edad de trabajar",
    "n_ocupados_pct": "Personas que trabajan (comparado)",
    "n_miembros": "Número de miembros del hogar",
    "es_prod_agro": "Es productor agropecuario",
    "n_parcelas": "Número de parcelas agrícolas",
    "n_cultivos": "Número de cultivos",
    "n_especies_pec": "Especies de ganado que cría",
    "n_items_comprados": "Alimentos distintos comprados",
    "n_items_autoconsumo": "Alimentos de producción propia",
}

SCEN = {
    "Optimista +10pct empleo": "opt",
    "Base sin cambio": "base",
    "Pesimista -10pct empleo": "pes",
    "Shock -25pct empleo": "shock",
}
GLOB = {
    "Optimista (+10% empleo)": "opt",
    "Base (sin cambio)": "base",
    "Pesimista (-10% empleo)": "pes",
    "Shock (-25% empleo)": "shock",
}


def main():
    umb = json.loads((CFG / "umbrales_notasv1.json").read_text(encoding="utf-8"))
    eq = rows(REP / "equidad_notasv1.csv")

    def norm(s):
        import unicodedata
        return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()

    eq_by_name = {norm(r["subgrupo"].replace("Provincia: ", "")): r for r in eq if r["subgrupo"].startswith("Provincia:")}

    provs = {}
    for r in rows(REP / "proyecciones_2025_por_region_notasv1.csv"):
        code = str(int(float(r["region"])))
        name = re.sub(r"^\d+\s*-\s*", "", r["provincia_nombre"])
        p = provs.setdefault(code, {"code": code, "name": name, "real": num(r["tasa_real"]), "scen": {}})
        p["scen"][SCEN[r["escenario"]]] = num(r["tasa_proyectada"])
    for code, p in provs.items():
        e = eq_by_name.get(norm(p["name"]))
        if e:
            p.update(n=int(float(e["n"])), auc=num(e["AUC"]), f1=num(e["F1"]), precision=num(e["Precision"]),
                     recall=num(e["Recall"]), sesgoAntes=num(e["sesgo_antes_pct"]), sesgoPost=num(e["sesgo_pct"]))
        p["umbral"] = umb.get("umbrales_por_provincia", {}).get(code)

    glob = {GLOB[r["escenario"]]: num(r["tasa_proyectada"]) for r in rows(REP / "proyecciones_2025_notasv1.csv")}

    evol = {int(r["anio"]): r for r in rows(REP / "evolucion_notasv1.csv")}
    series = []
    for b in rows(BASE / "balance_clases.csv"):
        y = int(b["anio"])
        e = evol.get(y, {})
        series.append({
            "year": y, "n": int(b["n_hogares"]), "pobres": int(b["n_pobres"]),
            "muestra": num(b["pct_muestra"]), "ponderada": num(b["pct_ponderado"]),
            "prob": num(e.get("prob_media")), "errRel": num(e.get("error_rel")),
        })

    hh = []
    for r in rows(BASE / "predicciones_test_notasv1.csv"):
        hh.append([str(int(float(r["PROVINCIA"]))), 1 if num(r["AREA"]) == 1 else 0, int(r["pobreBin"]),
                   round(float(r["prob_pobre"]), 4)])

    shap = [{"feature": r["feature"], "value": num(r["shap_mean"]), "desc": r.get("desc") or "",
             "label": FRIENDLY.get(r["feature"], r.get("desc") or r["feature"])}
            for r in rows(REP / "shap_importancias.csv")][:15]

    fn = [{"feature": r["Feature"], "label": FRIENDLY.get(r["Feature"], r["Feature"]),
           "fn": num(r["FN (no detectados)"]), "tp": num(r["TP (detectados)"])}
          for r in rows(REP / "perfil_fn_notasv1.csv")]

    wf = [{"model": r["Modelo"], "auc": num(r["AUC-ROC Promedio"]), "aucpr": num(r["AUC-PR Promedio"]),
           "brier": num(r["Brier Score Promedio"])} for r in rows(REP / "comparativa_modelos_walkforward.csv")]

    met = {r["Metrica"]: r["notasv1"] for r in rows(REP / "metricas_notasv1.csv")}

    equidad = [{"group": r["subgrupo"], "n": int(float(r["n"])), "real": num(r["tasa_real"]), "pred": num(r["tasa_pred"]),
                "antes": num(r["sesgo_antes_pct"]), "post": num(r["sesgo_pct"]), "auc": num(r["AUC"]), "f1": num(r["F1"]),
                "precision": num(r["Precision"]), "recall": num(r["Recall"])} for r in eq]

    gj = json.loads((BASE / "puno_provincial.geojson").read_text(encoding="utf-8"))

    def rnd(c):
        return [rnd(x) for x in c] if isinstance(c[0], list) else [round(c[0], 4), round(c[1], 4)]

    geo = {"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {"code": str(f["properties"]["FIRST_IDPR"]), "ha": f["properties"].get("ha")},
         "geometry": {"type": f["geometry"]["type"], "coordinates": rnd(f["geometry"]["coordinates"])}}
        for f in gj["features"]]}

    data = {
        "provinces": sorted(provs.values(), key=lambda p: p["name"]),
        "global": glob, "series": series, "households": hh, "shap": shap, "fn": fn,
        "walkforward": wf, "metrics": met, "equidad": equidad, "geo": geo,
        "umbralGlobal": umb.get("umbral_global"),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"OK -> {OUT} ({OUT.stat().st_size / 1024:.0f} KB) · {len(provs)} provincias · {len(hh)} hogares")


if __name__ == "__main__":
    main()
