import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, ChartTip, Counter, HowTo, Segmented, Term } from "../components/ui";
import { DATA, PROV_BY_CODE } from "../lib/data";
import { C, num, pct } from "../lib/format";
import { targeting, targetingCurve } from "../lib/stats";

type AreaF = "todos" | "urbano" | "rural";

export function Focalizacion() {
  const [share, setShare] = useState(30);
  const [area, setArea] = useState<AreaF>("todos");
  const [prov, setProv] = useState("ALL");

  const hh = useMemo(() => DATA.households.filter(h =>
    (prov === "ALL" || h[0] === prov) && (area === "todos" || (area === "urbano" ? h[1] === 1 : h[1] === 0))), [prov, area]);
  const t = targeting(hh, share);
  const curve = useMemo(() => targetingCurve(hh), [hh]);
  const randomReach = Math.round(t.poorTotal * share / 100);

  // Waffle: 100 hogares atendidos
  const per100Poor = Math.round(t.precision * 100);
  // Distribución por provincia de los hogares seleccionados (sobre toda la región)
  const byProv = useMemo(() => {
    const sorted = [...DATA.households].filter(h => area === "todos" || (area === "urbano" ? h[1] === 1 : h[1] === 0)).sort((a, b) => b[3] - a[3]);
    const k = Math.round(sorted.length * share / 100), top = sorted.slice(0, k);
    return DATA.provinces.map(p => {
      const all = sorted.filter(h => h[0] === p.code), sel = top.filter(h => h[0] === p.code);
      const poor = all.filter(h => h[2] === 1).length, reached = sel.filter(h => h[2] === 1).length;
      return { p, total: all.length, sel: sel.length, selShare: all.length ? sel.length / all.length : 0, coverage: poor ? reached / poor : 0, poor };
    }).sort((a, b) => b.selShare - a.selShare);
  }, [share, area]);

  return (
    <div className="stack">
      <HowTo items={[
        "Imagine un programa social que solo puede atender a una parte de los hogares. El modelo ordena a los hogares del más al menos probable de ser pobre.",
        "Elija qué porcentaje de hogares puede atender el programa. El tablero indica cuántos de los hogares realmente pobres serían alcanzados y cuántos recursos irían a hogares que no lo son.",
        "Se usa la muestra de prueba 2025 (hogares que el modelo nunca vio al entrenar), por eso los resultados reflejan su desempeño real.",
        "Comparar con «al azar» muestra cuánto mejora la focalización usando el modelo frente a elegir hogares sin criterio.",
      ]} />

      <Card>
        <div className="row" style={{ gap: 20, alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 320px" }}>
            <div className="slider-head"><div><div className="kpi-label">Cobertura del programa</div><div className="slider-value">{share}% de los hogares</div></div>
              <span className="muted" style={{ fontSize: ".82rem" }}>{num(t.attended)} de {num(t.total)} hogares de la muestra</span></div>
            <input type="range" min={5} max={80} step={1} value={share} onChange={e => setShare(Number(e.target.value))} aria-label="Porcentaje de hogares atendidos"
              style={{ ["--zero" as string]: "0%", background: `linear-gradient(90deg, ${C.blue} ${(share - 5) / 75 * 100}%, #e7e0d6 ${(share - 5) / 75 * 100}%)` }} />
          </div>
          <div><div className="kpi-label" style={{ marginBottom: 6 }}>Zona</div>
            <Segmented label="Zona" value={area} onChange={setArea} options={[{ value: "todos", label: "Todas" }, { value: "urbano", label: "Urbana" }, { value: "rural", label: "Rural" }]} /></div>
          <div><label className="kpi-label" htmlFor="f-prov" style={{ display: "block", marginBottom: 6 }}>Provincia</label>
            <select id="f-prov" className="select" value={prov} onChange={e => setProv(e.target.value)}>
              <option value="ALL">Toda la región</option>
              {DATA.provinces.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select></div>
        </div>
      </Card>

      <div className="grid">
        <Card className="c5" title="De cada 100 hogares atendidos…" sub="Cada cuadro representa un hogar que recibe el programa">
          <div className="waffle" aria-label={`${per100Poor} de cada 100 hogares atendidos son pobres`}>
            {Array.from({ length: 100 }, (_, i) => (
              <motion.i key={i} initial={false} animate={{ backgroundColor: i < per100Poor ? C.blue : C.orange, scale: [0.85, 1] }} transition={{ duration: .35, delay: i * .003 }} />
            ))}
          </div>
          <div className="legend" style={{ marginTop: 12 }}>
            <span><i className="key" style={{ background: C.blue }} /><b>{per100Poor}</b> son realmente pobres</span>
            <span><i className="key" style={{ background: C.orange }} /><b>{100 - per100Poor}</b> no son pobres (<Term def="Recursos que llegan a hogares que no son pobres. En programas sociales se conoce como error de inclusión o filtración.">filtración</Term>)</span>
          </div>
        </Card>

        <Card className="c7" title="Resultado de la focalización">
          <div className="metric-row">
            <div className="metric-box"><span><Term def="Porcentaje de todos los hogares pobres que el programa logra atender. También llamado cobertura o sensibilidad.">Hogares pobres alcanzados</Term></span>
              <b><Counter value={t.coverage * 100} decimals={0} suffix="%" /></b><p>{t.poorReached} de {t.poorTotal} hogares pobres</p></div>
            <div className="metric-box"><span><Term def="De los hogares atendidos, qué porcentaje es realmente pobre. También llamado precisión.">Atendidos que son pobres</Term></span>
              <b><Counter value={t.precision * 100} decimals={0} suffix="%" /></b><p>{t.nonPoorAttended} hogares atendidos no son pobres</p></div>
            <div className="metric-box"><span><Term def="Hogares pobres que quedan fuera del programa. En programas sociales se conoce como error de exclusión.">Pobres que quedan fuera</Term></span>
              <b style={{ color: "var(--crit)" }}><Counter value={t.poorMissed} decimals={0} /></b><p>{pct((1 - t.coverage) * 100, 0)} de los hogares pobres</p></div>
          </div>
          <div className="callout" style={{ marginTop: 14 }}><Info size={16} /><span>
            Con el modelo, atender al {share}% de los hogares alcanza a <b>{t.poorReached}</b> hogares pobres. Eligiendo al azar se alcanzarían unos <b>{randomReach}</b>:
            el modelo llega a <b>{randomReach ? (t.poorReached / randomReach).toFixed(1).replace(".", ",") : "–"} veces más</b> hogares pobres con el mismo presupuesto.
          </span></div>
        </Card>
      </div>

      <div className="grid">
        <Card className="c7" title="Cobertura según el tamaño del programa" sub="% de hogares pobres alcanzados según el % de hogares atendidos">
          <div className="legend"><span><i className="key line" style={{ background: C.blue }} />Con el modelo</span><span><i className="key line" style={{ background: C.gray }} />Al azar</span><span><i className="key line" style={{ background: C.orange }} />Atendidos que son pobres</span></div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={curve} margin={{ top: 10, right: 20, left: -10, bottom: 0 }} onClick={(e: { activeLabel?: string | number }) => e?.activeLabel !== undefined && setShare(Math.max(5, Math.min(80, Number(e.activeLabel))))}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="share" type="number" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={v => `${v}%`} tick={{ fill: C.text3, fontSize: 12 }} axisLine={{ stroke: C.border }} tickLine={false} />
              <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fill: C.text3, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={({ active, payload }) => active && payload?.length ? <ChartTip title={`Atendiendo al ${payload[0].payload.share}%`} rows={[
                { color: C.blue, label: "pobres alcanzados", value: pct(payload[0].payload.coverage, 0) },
                { color: C.orange, label: "atendidos que son pobres", value: pct(payload[0].payload.precision, 0) },
                { color: C.gray, label: "al azar", value: pct(payload[0].payload.random, 0) }]} /> : null} />
              <ReferenceLine x={share} stroke={C.text3} />
              <Line dataKey="random" stroke={C.gray} strokeWidth={2} dot={false} />
              <Line dataKey="precision" stroke={C.orange} strokeWidth={2} dot={false} animationDuration={800} />
              <Line dataKey="coverage" stroke={C.blue} strokeWidth={2.5} dot={false} animationDuration={800} />
              <ReferenceDot x={share} y={t.coverage * 100} r={6} fill={C.blue} stroke="#fff" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
          <p className="note">Haga clic en el gráfico para fijar la cobertura en ese punto.</p>
        </Card>

        <Card className="c5" title="¿Dónde se concentrarían los hogares atendidos?" sub={`Con cobertura del ${share}% en toda la región${area !== "todos" ? ` (zona ${area})` : ""}`}>
          <div className="table-wrap" style={{ maxHeight: 360 }}>
            <table>
              <thead><tr><th>Provincia</th><th className="n">% atendido</th><th className="n">Pobres alcanzados</th></tr></thead>
              <tbody>
                {byProv.map(r => (
                  <tr key={r.p.code}>
                    <td><b>{r.p.name}</b>{r.total < 40 && <span className="muted" title="Muestra pequeña"> · n={r.total}</span>}</td>
                    <td className="n"><div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>{pct(r.selShare * 100, 0)}
                      <span style={{ width: 60, height: 6, background: "var(--sunken)", borderRadius: 3, display: "inline-block" }}>
                        <motion.span style={{ display: "block", height: 6, borderRadius: 3, background: C.blue }} animate={{ width: `${r.selShare * 100}%` }} /></span></div></td>
                    <td className="n">{r.poor ? pct(r.coverage * 100, 0) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">Provincias con mayor % atendido concentran hogares de mayor riesgo. {prov !== "ALL" && `Filtro de provincia activo arriba: ${PROV_BY_CODE[prov].name}.`}</p>
        </Card>
      </div>
    </div>
  );
}
