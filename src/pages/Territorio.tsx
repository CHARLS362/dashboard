import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Download, GitCompare, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../App";
import { PunoMap } from "../components/PunoMap";
import { Rank } from "../components/Rank";
import { Card, ChartTip, Delta, EmploymentSlider, HowTo, Term } from "../components/ui";
import { DATA, PROV_BY_CODE, SCENARIOS, type Province } from "../lib/data";
import { C, dec, downloadCSV, level, pct, pp, signed } from "../lib/format";
import { provRate } from "../lib/stats";

export function Territorio() {
  const { emp, setEmp, prov, setProv, compare, toggleCompare } = useStore();
  const values = Object.fromEntries(DATA.provinces.map(p => [p.code, provRate(p, emp)]));
  const sel = prov ? PROV_BY_CODE[prov] : null;

  return (
    <div className="stack">
      <HowTo items={[
        "Cada provincia está coloreada según su porcentaje de hogares pobres: más oscuro = más pobreza.",
        "Haga clic en el mapa o en el ranking para ver la ficha de una provincia. Use «Comparar» para ponerlas lado a lado.",
        "La marca negra en el ranking es la tasa observada en la encuesta 2025; la barra azul es la estimación del escenario elegido.",
        "Mueva el control de empleo para ver cómo cambiaría el mapa (escenario «Base» = sin cambios).",
      ]} />
      <Card><EmploymentSlider value={emp} onChange={setEmp} compact /></Card>

      <div className="grid">
        <Card className="c7" title="Mapa de pobreza por provincia" sub="Haga clic en una provincia para ver su detalle">
          <div style={{ maxWidth: 520, margin: "0 auto" }}><PunoMap values={values} selected={prov} onSelect={setProv} compare={compare} /></div>
        </Card>
        <Card className="c5" title="Ranking de provincias" sub="De mayor a menor pobreza estimada"
          actions={<button className="btn btn-ghost" onClick={() => downloadCSV(`provincias_empleo_${emp}.csv`, ["codigo", "provincia", "observada_2025", "estimada_escenario"], DATA.provinces.map(p => [p.code, p.name, p.real, values[p.code].toFixed(2)]))}><Download />CSV</button>}>
          <div className="legend"><span><i className="key" style={{ background: C.blue }} />Estimada</span><span><i className="key" style={{ width: 3, background: C.text }} />Observada 2025</span></div>
          <Rank values={values} selected={prov} onSelect={setProv} />
        </Card>
      </div>

      <AnimatePresence mode="wait">
        {sel && <motion.div key={sel.code} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Ficha p={sel} emp={emp} values={values} /></motion.div>}
      </AnimatePresence>

      <Card title={<><GitCompare size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />Comparar provincias</>} sub="Agregue hasta 4 provincias desde su ficha o con los botones de abajo">
        <div className="row" style={{ marginBottom: 12 }}>
          {DATA.provinces.map(p => (
            <button key={p.code} className={`pill ${compare.includes(p.code) ? "info" : ""}`} style={{ border: "1px solid var(--border)", cursor: "pointer", background: compare.includes(p.code) ? undefined : "var(--surface)" }}
              aria-pressed={compare.includes(p.code)} onClick={() => toggleCompare(p.code)}>{compare.includes(p.code) ? "✓ " : "+ "}{p.name}</button>
          ))}
        </div>
        {compare.length === 0 ? <p className="muted">Seleccione provincias para compararlas.</p> : (
          <div className="compare">
            <AnimatePresence>
              {compare.map(c => {
                const p = PROV_BY_CODE[c];
                return (
                  <motion.div layout key={c} className="compare-card" initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .95 }}>
                    <button className="btn btn-ghost x" onClick={() => toggleCompare(c)} aria-label={`Quitar ${p.name}`}><X /></button>
                    <h4>{p.name}</h4>
                    <div className="metric-big" style={{ fontSize: "1.8rem", margin: "6px 0" }}>{pct(values[c])}</div>
                    <span className={`pill ${level(values[c]).tone}`}>{level(values[c]).label}</span>
                    <dl style={{ margin: "10px 0 0", fontSize: ".8rem", display: "grid", gridTemplateColumns: "1fr auto", gap: "4px 8px" }}>
                      <dt className="muted">Observada 2025</dt><dd style={{ margin: 0, fontWeight: 600 }}>{pct(p.real)}</dd>
                      <dt className="muted">Rango de escenarios</dt><dd style={{ margin: 0, fontWeight: 600 }}>{pct(p.scen.opt)}–{pct(p.scen.shock)}</dd>
                      <dt className="muted">Hogares en muestra</dt><dd style={{ margin: 0, fontWeight: 600 }}>{p.n ?? "–"}</dd>
                      <dt className="muted">Acierto del modelo (AUC)</dt><dd style={{ margin: 0, fontWeight: 600 }}>{p.auc !== undefined ? dec(p.auc, 2) : "–"}</dd>
                    </dl>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </Card>
    </div>
  );
}

function Ficha({ p, emp, values }: { p: Province; emp: number; values: Record<string, number> }) {
  const { setProv, compare, toggleCompare } = useStore();
  const v = values[p.code];
  const rank = [...DATA.provinces].sort((a, b) => values[b.code] - values[a.code]).findIndex(x => x.code === p.code) + 1;
  const regionAvg = DATA.provinces.reduce((a, x) => a + values[x.code], 0) / DATA.provinces.length;
  const scen = SCENARIOS.map(s => ({ name: s.short, emp: s.emp, delta: +(p.scen[s.key] - p.real).toFixed(2), val: p.scen[s.key] }));
  const lv = level(v);
  return (
    <Card title={`Ficha: ${p.name}`} sub={`Código ${p.code} · puesto ${rank} de 13 en el escenario actual`}
      actions={<>
        <button className="btn" onClick={() => toggleCompare(p.code)}><GitCompare />{compare.includes(p.code) ? "Quitar de comparación" : "Comparar"}</button>
        <button className="btn btn-ghost" onClick={() => setProv(null)} aria-label="Cerrar ficha"><X /></button>
      </>}>
      <div className="grid">
        <div className="c4">
          <div className="kpi-label">Pobreza estimada (empleo {signed(emp, 0, "%")})</div>
          <div className="metric-big">{pct(v)}</div>
          <div className="row" style={{ marginTop: 6 }}><span className={`pill ${lv.tone}`}>{lv.label}</span><Delta value={v - p.real} d={2} /><span className="muted" style={{ fontSize: ".78rem" }}>vs. observada</span></div>
          <p style={{ marginTop: 12, fontSize: ".9rem" }}>
            En {p.name}, aproximadamente <b>{Math.round(v / 10)} de cada 10 hogares</b> estarían en pobreza monetaria.
            Está <b>{v > regionAvg ? "por encima" : "por debajo"}</b> del promedio provincial ({pct(regionAvg)}) por {pp(v - regionAvg)}.
          </p>
          {p.n !== undefined && p.n < 50 && (
            <div className="callout warn" style={{ marginTop: 12 }}><AlertTriangle size={16} />
              <span>La muestra de esta provincia es pequeña ({p.n} hogares). Interprete las cifras con cautela.</span></div>
          )}
        </div>
        <div className="c5">
          <div className="kpi-label" style={{ marginBottom: 4 }}>Cambio frente a la tasa observada según el empleo</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={scen} margin={{ top: 22, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: C.text2, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={x => signed(x, 1)} tick={{ fill: C.text3, fontSize: 11 }} axisLine={false} tickLine={false} />
              <ReferenceLine y={0} stroke={C.border} />
              <Tooltip cursor={{ fill: "rgba(17,24,39,.04)" }} content={({ active, payload }) => active && payload?.length ? <ChartTip title={`Escenario ${payload[0].payload.name}`} rows={[{ color: payload[0].payload.delta > 0 ? C.pos : C.neg, label: "pobreza estimada", value: pct(payload[0].payload.val, 2), kind: "dot" }, { color: C.text3, label: "vs. observada", value: pp(payload[0].payload.delta, 2) }]} /> : null} />
              <Bar dataKey="delta" radius={[4, 4, 4, 4]} animationDuration={700}>
                {scen.map(s => <Cell key={s.name} fill={s.delta > 0 ? C.pos : C.neg} opacity={s.emp === emp ? 1 : .55} />)}
                <LabelList dataKey="delta" position="top" formatter={(x: number) => pp(x, 2)} style={{ fill: C.text2, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="c3">
          <div className="kpi-label">Confiabilidad en esta provincia</div>
          <dl style={{ margin: "8px 0 0", fontSize: ".84rem", display: "grid", gridTemplateColumns: "1fr auto", gap: "8px" }}>
            <dt><Term def="Mide qué tan bien el modelo distingue hogares pobres de no pobres. 1 = perfecto, 0,5 = al azar. Sobre 0,8 se considera bueno.">Capacidad de distinguir (AUC)</Term></dt><dd style={{ margin: 0, fontWeight: 700 }}>{p.auc !== undefined ? dec(p.auc, 3) : "–"}</dd>
            <dt><Term def="De cada 100 hogares realmente pobres, cuántos identifica el modelo.">Hogares pobres detectados</Term></dt><dd style={{ margin: 0, fontWeight: 700 }}>{p.recall !== undefined ? pct(p.recall * 100, 0) : "–"}</dd>
            <dt><Term def="Diferencia entre la tasa que predice el modelo y la real, antes y después de ajustar el umbral para esta provincia.">Sesgo antes → después</Term></dt><dd style={{ margin: 0, fontWeight: 700 }}>{signed(p.sesgoAntes ?? 0, 1, "%")} → {signed(p.sesgoPost ?? 0, 1, "%")}</dd>
            <dt>Hogares encuestados</dt><dd style={{ margin: 0, fontWeight: 700 }}>{p.n}</dd>
          </dl>
        </div>
      </div>
    </Card>
  );
}
