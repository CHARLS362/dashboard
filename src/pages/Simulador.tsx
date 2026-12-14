import { motion } from "framer-motion";
import { Download, Info, RotateCcw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../App";
import { PunoMap } from "../components/PunoMap";
import { Card, ChartTip, Counter, Delta, EmploymentSlider, HowTo } from "../components/ui";
import { DATA, SCENARIOS } from "../lib/data";
import { C, downloadCSV, pct, pp, signed } from "../lib/format";
import { provRate, regionRate } from "../lib/stats";

export function Simulador() {
  const { emp, setEmp, prov, setProv } = useStore();
  const values = Object.fromEntries(DATA.provinces.map(p => [p.code, provRate(p, emp)]));
  const base = Object.fromEntries(DATA.provinces.map(p => [p.code, provRate(p, 0)]));
  const reg = regionRate(emp), regBase = regionRate(0);
  const deltas = DATA.provinces.map(p => ({ code: p.code, name: p.name, d: +(values[p.code] - base[p.code]).toFixed(3), v: values[p.code] }))
    .sort((a, b) => b.d - a.d);
  const most = deltas[0], least = deltas[deltas.length - 1];
  const lim = Math.max(1, Math.ceil(Math.max(...deltas.map(d => Math.abs(d.d))) * 1.25));
  const above40 = DATA.provinces.filter(p => values[p.code] >= 40).length;

  const story = emp === 0
    ? "Está viendo el escenario base: el empleo se mantiene igual que en 2025. Mueva el control para simular una caída o una mejora."
    : emp < 0
      ? `Si el empleo cae ${Math.abs(emp)}%, la pobreza regional subiría a ${pct(reg)} (${pp(reg - regBase)} frente al escenario base). La provincia más afectada sería ${most.name} (${pp(most.d, 2)}).`
      : `Si el empleo crece ${emp}%, la pobreza regional bajaría a ${pct(reg)} (${pp(reg - regBase)}). La provincia que más mejoraría sería ${least.name} (${pp(least.d, 2)}).`;

  return (
    <div className="stack">
      <HowTo items={[
        "El control simula cómo cambiaría la pobreza si el empleo en 2025 subiera o bajara, entre −25% y +10%.",
        "Los puntos marcados (Shock, Pesimista, Base, Optimista) son los escenarios calculados por el modelo; los valores intermedios se interpolan entre ellos.",
        "Rojo = la pobreza aumenta respecto al escenario base. Azul = disminuye.",
        "El efecto del empleo es moderado porque la pobreza también depende de vivienda, educación y acceso a servicios.",
      ]} />

      <div className="grid">
        <Card className="c8">
          <EmploymentSlider value={emp} onChange={setEmp} />
          <motion.div key={Math.sign(emp)} className="callout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 6 }}>
            <Info size={16} /><span>{story}</span>
          </motion.div>
        </Card>
        <Card className="c4">
          <div className="kpi-label">Pobreza regional estimada</div>
          <div className="kpi-value" style={{ fontSize: "2.6rem" }}><Counter value={reg} decimals={1} suffix="%" /></div>
          <div className="row"><Delta value={reg - regBase} /><span className="muted" style={{ fontSize: ".8rem" }}>vs. escenario base ({pct(regBase)})</span></div>
          <div className="row" style={{ marginTop: 12, gap: 20 }}>
            <div><div className="kpi-label">Provincias ≥ 40%</div><b style={{ fontSize: "1.3rem" }}>{above40} de 13</b></div>
            <div><div className="kpi-label">Más afectada</div><b style={{ fontSize: "1.05rem" }}>{emp === 0 ? "—" : emp < 0 ? most.name : least.name}</b></div>
          </div>
          <button className="btn" style={{ marginTop: 14 }} onClick={() => setEmp(0)} disabled={emp === 0}><RotateCcw />Volver al escenario base</button>
        </Card>
      </div>

      <div className="grid">
        <Card className="c5" title="Mapa del escenario simulado" sub="Los colores cambian al mover el control">
          <PunoMap values={values} selected={prov} onSelect={setProv} />
        </Card>
        <Card className="c7" title="Cambio por provincia frente al escenario base" sub="Puntos porcentuales (pp). Pase el cursor para ver la tasa resultante."
          actions={<button className="btn btn-ghost" onClick={() => downloadCSV("simulacion_empleo.csv", ["provincia", "empleo_pct", "tasa_base", "tasa_simulada", "cambio_pp"], deltas.map(d => [d.name, emp, base[d.code].toFixed(2), d.v.toFixed(2), d.d.toFixed(2)]))}><Download />CSV</button>}>
          <div className="legend"><span><i className="key" style={{ background: C.pos }} />Aumenta la pobreza</span><span><i className="key" style={{ background: C.neg }} />Disminuye la pobreza</span></div>
          <ResponsiveContainer width="100%" height={430}>
            <BarChart data={deltas} layout="vertical" margin={{ top: 4, right: 72, left: 10, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} horizontal={false} />
              <XAxis type="number" domain={[-lim, lim]} ticks={Array.from({ length: 2 * lim + 1 }, (_, i) => i - lim)} tickFormatter={x => signed(x, 1)} tick={{ fill: C.text3, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={150} interval={0} tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} />
              <ReferenceLine x={0} stroke={C.border} />
              <Tooltip cursor={{ fill: "rgba(17,24,39,.04)" }} content={({ active, payload }) => active && payload?.length ? <ChartTip title={payload[0].payload.name} rows={[{ color: payload[0].payload.d > 0 ? C.pos : C.neg, label: "cambio vs. base", value: pp(payload[0].payload.d, 2), kind: "dot" }, { color: C.text3, label: "pobreza estimada", value: pct(payload[0].payload.v, 2) }]} /> : null} />
              <Bar dataKey="d" barSize={16} radius={4} animationDuration={500} onClick={(d: { code: string }) => setProv(d.code)} style={{ cursor: "pointer" }}>
                {deltas.map(d => <Cell key={d.code} fill={d.d > 0 ? C.pos : C.neg} opacity={!prov || prov === d.code ? 1 : .4} />)}
                <LabelList dataKey="d" position="right" formatter={(x: number) => emp === 0 ? "" : pp(x, 2)} style={{ fill: C.text2, fontSize: 11 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Tabla de escenarios del modelo" sub="Tasa estimada por provincia en cada escenario calculado">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Provincia</th><th className="n">Observada 2025</th>{SCENARIOS.map(s => <th key={s.key} className="n">{s.label}</th>)}<th className="n">Sensibilidad</th></tr></thead>
            <tbody>
              {[...DATA.provinces].sort((a, b) => b.real - a.real).map(p => (
                <tr key={p.code} style={{ cursor: "pointer" }} onClick={() => setProv(p.code)}>
                  <td><b>{p.name}</b></td><td className="n">{pct(p.real, 2)}</td>
                  {SCENARIOS.map(s => <td key={s.key} className="n">{pct(p.scen[s.key], 2)}</td>)}
                  <td className="n">{pp(p.scen.shock - p.scen.opt, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">Sensibilidad = diferencia entre el escenario Shock (−25% empleo) y el Optimista (+10%). Valores mayores indican provincias más vulnerables a la pérdida de empleo.</p>
      </Card>
    </div>
  );
}
