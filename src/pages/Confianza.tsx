import { motion } from "framer-motion";
import { useState } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ChartTip, HowTo, Segmented, Term } from "../components/ui";
import { DATA } from "../lib/data";
import { C, dec, pct, signed } from "../lib/format";

type EqG = "Todos" | "Área" | "Jefatura" | "Provincia";
const groupOf = (g: string): EqG => g.startsWith("Área") ? "Área" : g.startsWith("Jef") ? "Jefatura" : g.startsWith("Provincia") ? "Provincia" : "Todos";

export function Confianza() {
  const m = DATA.metrics;
  const auc = Number(m["AUC-ROC"]), recall = Number(m["Recall"]), prec = Number(m["Precision"]);
  const [eqG, setEqG] = useState<EqG>("Todos");
  const eq = DATA.equidad.filter(e => !e.group.startsWith("Dominio") && (eqG === "Todos" || groupOf(e.group) === eqG));
  const wf = [...DATA.walkforward].sort((a, b) => b.auc - a.auc);
  const shap = DATA.shap.slice(0, 10);
  const fnRel = DATA.fn.map(r => ({ ...r, rel: (r.fn - r.tp) / r.tp * 100 })).sort((a, b) => b.rel - a.rel);

  return (
    <div className="stack">
      <HowTo items={[
        "Esta página responde: ¿podemos confiar en las cifras del modelo?",
        "El modelo se evaluó con hogares de 2025 que nunca vio durante su entrenamiento, simulando su uso real.",
        "También se revisa que no favorezca ni perjudique a grupos específicos (zona urbana/rural, jefatura femenina/masculina, provincias).",
      ]} />

      <div className="grid">
        <Card className="c4" title="Detecta a los hogares pobres">
          <div className="metric-big">{Math.round(recall * 10)} de cada 10</div>
          <p style={{ marginTop: 6, fontSize: ".88rem" }}>hogares realmente pobres son identificados por el modelo (<Term def="Sensibilidad o recall: proporción de hogares pobres que el modelo identifica correctamente.">recall</Term> {pct(recall * 100, 0)}).</p>
          <Dots on={Math.round(recall * 10)} color={C.blue} />
        </Card>
        <Card className="c4" title="Acierta cuando alerta">
          <div className="metric-big">{Math.round(prec * 10)} de cada 10</div>
          <p style={{ marginTop: 6, fontSize: ".88rem" }}>hogares que el modelo marca como pobres realmente lo son (<Term def="Precisión: de los hogares que el modelo clasifica como pobres, cuántos lo son de verdad.">precisión</Term> {pct(prec * 100, 0)}).</p>
          <Dots on={Math.round(prec * 10)} color={C.orange} />
        </Card>
        <Card className="c4" title="Distingue pobres de no pobres">
          <div className="metric-big">{dec(auc, 2)}</div>
          <p style={{ marginTop: 6, fontSize: ".88rem" }}>en la escala <Term def="AUC-ROC: probabilidad de que el modelo asigne más riesgo a un hogar pobre que a uno no pobre elegidos al azar. 0,5 = azar; 1 = perfecto.">AUC</Term> de 0,5 (azar) a 1 (perfecto). Sobre 0,8 se considera <b>bueno</b>.</p>
          <div style={{ position: "relative", height: 10, borderRadius: 5, background: "linear-gradient(90deg,#efe9e2,#62b8c9,#005f78)", marginTop: 14 }}>
            <motion.span initial={{ left: "0%" }} animate={{ left: `${(auc - .5) / .5 * 100}%` }} transition={{ duration: 1 }} style={{ position: "absolute", top: -5, width: 4, height: 20, borderRadius: 2, background: C.text, transform: "translateX(-2px)" }} />
          </div>
          <div className="row" style={{ justifyContent: "space-between", fontSize: ".72rem", color: C.text3, marginTop: 4 }}><span>0,5 azar</span><span>0,75</span><span>1 perfecto</span></div>
        </Card>
      </div>

      <div className="grid">
        <Card className="c6" title="Comparación con otros modelos" sub="AUC promedio en validación año a año (2018–2025). Más alto = mejor.">
          {(() => {
            const lo = Math.floor(Math.min(...wf.map(w => w.auc)) * 100) / 100 - 0.005, hi = 0.88;
            const x = (v: number) => `${(v - lo) / (hi - lo) * 100}%`;
            return (
              <div style={{ display: "grid", gap: 6 }}>
                {wf.map((w, i) => (
                  <div key={w.model} style={{ display: "grid", gridTemplateColumns: "140px 1fr 56px", gap: 10, alignItems: "center", fontSize: ".84rem" }}
                    title={`AUC-ROC ${dec(w.auc, 4)} · AUC-PR ${dec(w.aucpr, 4)} · Brier ${dec(w.brier, 4)}`}>
                    <span style={{ fontWeight: w.model === "Ensemble" ? 700 : 500 }}>{w.model}</span>
                    <span style={{ position: "relative", height: 26, borderBottom: `1px solid ${C.grid}` }}>
                      <motion.span initial={{ width: 0 }} animate={{ width: x(w.auc) }} transition={{ duration: .8, delay: i * .06 }}
                        style={{ position: "absolute", left: 0, top: 12, height: 2, background: w.model === "Ensemble" ? C.blue : "#ddd5ca" }} />
                      <motion.span initial={{ left: "0%" }} animate={{ left: x(w.auc) }} transition={{ duration: .8, delay: i * .06 }}
                        style={{ position: "absolute", top: 6, width: 14, height: 14, marginLeft: -7, borderRadius: "50%", background: w.model === "Ensemble" ? C.blue : C.gray, border: "2px solid #fff", boxShadow: "0 0 0 1px rgba(0,0,0,.06)" }} />
                    </span>
                    <b style={{ textAlign: "right", color: w.model === "Ensemble" ? C.blue : C.text2 }}>{dec(w.auc, 3)}</b>
                  </div>
                ))}
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 56px", gap: 10, fontSize: ".72rem", color: C.text3 }}>
                  <span /><span className="row" style={{ justifyContent: "space-between" }}><span>{dec(lo, 3)}</span><span>{dec((lo + hi) / 2, 3)}</span><span>{dec(hi, 2)}</span></span><span />
                </div>
              </div>
            );
          })()}
          <p className="note">La escala está ampliada (no empieza en 0) para que se aprecien las diferencias; pase el cursor para ver más métricas. El modelo elegido (Ensemble, resaltado en color) combina CatBoost, XGBoost y LightGBM.</p>
        </Card>

        <Card className="c6" title="¿Qué características pesan más?" sub="Top 10 factores que el modelo usa para estimar la pobreza (importancia SHAP)">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={shap} layout="vertical" margin={{ top: 0, right: 46, left: 0, bottom: 0 }}>
              <XAxis type="number" hide domain={[0, "dataMax"]} />
              <YAxis type="category" dataKey="label" width={250} tick={{ fill: C.text, fontSize: 11.5 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "rgba(17,24,39,.04)" }} content={({ active, payload }) => active && payload?.length ? <ChartTip title={payload[0].payload.label} rows={[{ color: C.blue, label: `variable ${payload[0].payload.feature}`, value: dec(payload[0].payload.value, 3), kind: "dot" }]} /> : null} />
              <Bar dataKey="value" fill={C.blue} barSize={14} radius={[0, 4, 4, 0]} animationDuration={900}>
                <LabelList dataKey="value" position="right" formatter={(v: number) => dec(v, 2)} style={{ fill: C.text2, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="note">Vivienda (tenencia, piso), acceso a tecnología, alimentación y educación son los factores más asociados a la pobreza en Puno.</p>
        </Card>
      </div>

      <div className="grid">
        <Card className="c7" title="¿Es justo con todos los grupos?" sub="Sesgo de la tasa estimada antes y después de calibrar. Cerca de 0 = estimación justa.">
          <div style={{ marginBottom: 10 }}><Segmented label="Grupo" value={eqG} onChange={setEqG} options={["Todos", "Área", "Jefatura", "Provincia"].map(v => ({ value: v as EqG, label: v }))} /></div>
          <div className="legend"><span><i className="key dot" style={{ background: "#fff", border: `2px solid ${C.ref}` }} />Antes de calibrar</span><span><i className="key dot" style={{ background: C.blue }} />Después</span><span><i className="key" style={{ background: "rgba(11,122,11,.15)" }} />Zona justa (±2%)</span></div>
          <div style={{ display: "grid", gap: 4 }}>
            {eq.map(e => {
              const x = (v: number) => `${(v + 40) / 80 * 100}%`;
              return (
                <motion.div layout key={e.group} style={{ display: "grid", gridTemplateColumns: "170px 1fr 70px", gap: 10, alignItems: "center", fontSize: ".82rem" }}>
                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.group.replace("Provincia: ", "").replace("Área: ", "Área ")}</span>
                  <span style={{ position: "relative", height: 20 }}>
                    <span style={{ position: "absolute", left: x(-2), width: `${4 / 80 * 100}%`, top: 0, bottom: 0, background: "rgba(11,122,11,.12)" }} />
                    <span style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, background: C.border }} />
                    <motion.span initial={{ left: x(e.antes), width: 0 }} animate={{ left: x(Math.min(e.antes, e.post)), width: `${Math.abs(e.antes - e.post) / 80 * 100}%` }} transition={{ duration: .8 }} style={{ position: "absolute", top: 9, height: 2, background: "#cfc6ba" }} />
                    <span title={`Antes: ${signed(e.antes, 1, "%")}`} style={{ position: "absolute", left: x(e.antes), top: 5, width: 10, height: 10, marginLeft: -5, borderRadius: "50%", background: "#fff", border: `2px solid ${C.ref}` }} />
                    <motion.span initial={{ left: x(e.antes) }} animate={{ left: x(e.post) }} transition={{ duration: .8, delay: .2 }} title={`Después: ${signed(e.post, 1, "%")}`} style={{ position: "absolute", top: 5, width: 10, height: 10, marginLeft: -5, borderRadius: "50%", background: C.blue }} />
                  </span>
                  <span className={`pill ${Math.abs(e.post) <= 2 ? "good" : "warn"}`}>{Math.abs(e.post) <= 2 ? "✓ Justo" : "Revisar"}</span>
                </motion.div>
              );
            })}
            <div style={{ display: "grid", gridTemplateColumns: "170px 1fr 70px", gap: 10, fontSize: ".72rem", color: C.text3 }}><span /><span className="row" style={{ justifyContent: "space-between" }}><span>−40%</span><span>0</span><span>+40%</span></span><span /></div>
          </div>
        </Card>

        <Card className="c5" title="¿A quién no detecta el modelo?" sub="Hogares pobres no identificados vs. pobres sí identificados">
          <ul className="plain-list">
            {fnRel.slice(0, 3).map(r => <li key={r.feature}><span className="ic" style={{ background: "#fdebdc", color: C.orange }}>▲</span><span><b>{r.label}:</b> {signed(r.rel, 0, "%")} más alto en los no detectados.</span></li>)}
            {fnRel.slice(-3).reverse().map(r => <li key={r.feature}><span className="ic">▼</span><span><b>{r.label}:</b> {signed(r.rel, 0, "%")} en los no detectados.</span></li>)}
          </ul>
          <div className="callout" style={{ marginTop: 14 }}><span>
            <b>Conclusión:</b> los hogares pobres que el modelo no detecta suelen ser <b>pequeños, con producción agropecuaria</b> y más variedad de alimentos (por autoconsumo). Se recomienda complementar la focalización con información agrícola local.
          </span></div>
        </Card>
      </div>
    </div>
  );
}

function Dots({ on, color }: { on: number; color: string }) {
  return (
    <div style={{ display: "flex", gap: 6, marginTop: 12 }} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <motion.svg key={i} width="22" height="26" viewBox="0 0 22 26" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .05 }}>
          <circle cx="11" cy="6" r="5" fill={i < on ? color : "#ece5dc"} />
          <path d="M2 25c0-6 4-10 9-10s9 4 9 10z" fill={i < on ? color : "#ece5dc"} />
        </motion.svg>
      ))}
    </div>
  );
}
