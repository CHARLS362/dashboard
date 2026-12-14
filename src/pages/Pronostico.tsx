import { AlertTriangle, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../App";
import { Card, ChartTip, EmploymentSlider, HowTo, Kpi, Segmented, Term } from "../components/ui";
import { DATA } from "../lib/data";
import { C, dec, downloadCSV, pct, pp, signed } from "../lib/format";
import { backtestMAE, forecast, regionRate, type Method } from "../lib/stats";

const METHOD_INFO: Record<Method, { label: string; plain: string }> = {
  lineal: { label: "Tendencia lineal", plain: "Prolonga la línea recta que mejor resume 2017–2025." },
  holt: { label: "Tendencia suavizada", plain: "Da más peso a los años recientes y asume que la tendencia se va frenando (método de Holt amortiguado)." },
  promedio: { label: "Promedio reciente", plain: "Supone que la pobreza se mantendrá en el promedio de los últimos 3 años." },
};

export function Pronostico() {
  const { emp, setEmp } = useStore();
  const [method, setMethod] = useState<Method>("holt");
  const [serie, setSerie] = useState<"ponderada" | "muestra">("ponderada");
  const [useEmp, setUseEmp] = useState(false);
  const [horizon, setHorizon] = useState(2030);

  const s = DATA.series, xs = s.map(x => x.year), ys = s.map(x => x[serie]);
  const shift = useEmp ? regionRate(emp) - regionRate(0) : 0;
  const years = Array.from({ length: horizon - 2025 }, (_, i) => 2026 + i);
  const fc = useMemo(() => forecast(method, xs, ys, years).map(f => ({ ...f, mean: f.mean + shift, lo80: f.lo80 + shift, hi80: f.hi80 + shift, lo95: f.lo95 + shift, hi95: f.hi95 + shift })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [method, serie, shift, horizon]);
  const mae = useMemo(() => Object.fromEntries((["lineal", "holt", "promedio"] as Method[]).map(m => [m, backtestMAE(m, xs, ys)])) as Record<Method, number>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serie]);
  const bestMethod = (Object.keys(mae) as Method[]).sort((a, b) => mae[a] - mae[b])[0];

  const last = ys[ys.length - 1];
  const data = [
    ...s.map((x, i) => ({ year: x.year, hist: ys[i], ...(i === s.length - 1 ? { mean: ys[i], b80: [ys[i], ys[i]], b95: [ys[i], ys[i]] } : {}) })),
    ...fc.map(f => ({ year: f.year, mean: f.mean, b80: [f.lo80, f.hi80], b95: [f.lo95, f.hi95] })),
  ];
  const end = fc[fc.length - 1];
  const f26 = fc[0];
  const dir = end.mean - last;

  return (
    <div className="stack">
      <HowTo items={[
        "La línea gris muestra lo que ya ocurrió (2017–2025). La línea azul es el pronóstico.",
        "Las bandas azules indican el rango probable: la banda oscura cubre el 80% de los casos y la clara el 95%. Cuanto más lejos en el tiempo, más ancha.",
        "Puede elegir el método. El «error histórico» indica cuánto se equivocó cada método al pronosticar 2021–2025 con los datos disponibles en su momento: menor es mejor.",
        "Active «Incluir efecto del empleo» para sumar el impacto del escenario de empleo elegido.",
      ]} />

      <Card>
        <div className="row" style={{ gap: 20, alignItems: "flex-end" }}>
          <div><div className="kpi-label" style={{ marginBottom: 6 }}>Método de pronóstico</div>
            <Segmented label="Método" value={method} onChange={setMethod} options={(Object.keys(METHOD_INFO) as Method[]).map(m => ({ value: m, label: METHOD_INFO[m].label }))} /></div>
          <div><div className="kpi-label" style={{ marginBottom: 6 }}>Serie</div>
            <Segmented label="Serie" value={serie} onChange={setSerie} options={[{ value: "ponderada", label: "Ponderada (oficial)" }, { value: "muestra", label: "Muestra del modelo" }]} /></div>
          <div><div className="kpi-label" style={{ marginBottom: 6 }}>Horizonte</div>
            <Segmented label="Horizonte" value={String(horizon) as "2027" | "2028" | "2030"} onChange={v => setHorizon(Number(v))} options={[{ value: "2027", label: "2027" }, { value: "2028", label: "2028" }, { value: "2030", label: "2030" }]} /></div>
          <label className="row" style={{ gap: 8, cursor: "pointer", fontSize: ".86rem" }}>
            <input type="checkbox" checked={useEmp} onChange={e => setUseEmp(e.target.checked)} style={{ width: 18, height: 18 }} />
            Incluir efecto del empleo
          </label>
        </div>
        <p className="note" style={{ marginTop: 10 }}><b>{METHOD_INFO[method].label}:</b> {METHOD_INFO[method].plain} Error histórico: <b>{dec(mae[method])} pp</b>
          {method === bestMethod ? " (el más preciso de los tres)" : ` (el más preciso es «${METHOD_INFO[bestMethod].label}» con ${dec(mae[bestMethod])} pp)`}.</p>
        {useEmp && <div style={{ marginTop: 10 }}><EmploymentSlider value={emp} onChange={setEmp} compact /></div>}
      </Card>

      <div className="kpis">
        <Kpi label="Pronóstico 2026" value={f26.mean} suffix="%" foot={<>Rango 80%: {pct(f26.lo80)} – {pct(f26.hi80)}</>} />
        <Kpi label={`Pronóstico ${end.year}`} value={end.mean} suffix="%" foot={<>Rango 80%: {pct(end.lo80)} – {pct(end.hi80)}</>} />
        <Kpi label={`Cambio 2025 → ${end.year}`} value={dir} suffix="pp" decimals={1}
          foot={<span className={`pill ${dir > 0.3 ? "crit" : dir < -0.3 ? "good" : "info"}`}>{dir > 0.3 ? "Tendencia al alza" : dir < -0.3 ? "Tendencia a la baja" : "Estable"}</span>} />
        <Kpi label="Error histórico del método" tip="Error absoluto medio al pronosticar un año hacia adelante (2021–2025), en puntos porcentuales." value={mae[method]} suffix="pp" decimals={2}
          foot={<>Ajuste por empleo: {useEmp ? pp(shift, 2) : "no incluido"}</>} />
      </div>

      <Card title="Pobreza monetaria: histórico y pronóstico" sub={`Región Puno · serie ${serie === "ponderada" ? "ponderada (FACTOR07)" : "de la muestra del modelo"}`}
        actions={<button className="btn btn-ghost" onClick={() => downloadCSV(`pronostico_${method}.csv`, ["anio", "pronostico", "min_80", "max_80", "min_95", "max_95"], fc.map(f => [f.year, f.mean.toFixed(2), f.lo80.toFixed(2), f.hi80.toFixed(2), f.lo95.toFixed(2), f.hi95.toFixed(2)]))}><Download />CSV</button>}>
        <div className="legend">
          <span><i className="key line" style={{ background: C.ref }} />Observado</span>
          <span><i className="key line" style={{ background: C.blue }} />Pronóstico</span>
          <span><i className="key" style={{ background: "rgba(0,128,158,.28)" }} />Rango 80%</span>
          <span><i className="key" style={{ background: "rgba(0,128,158,.12)" }} />Rango 95%</span>
        </div>
        <ResponsiveContainer width="100%" height={400}>
          <ComposedChart data={data} margin={{ top: 10, right: 30, left: -6, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="year" tick={{ fill: C.text3, fontSize: 12 }} axisLine={{ stroke: C.border }} tickLine={false} />
            <YAxis domain={[20, 46]} ticks={[20, 25, 30, 35, 40, 45]} tickFormatter={v => `${v}%`} tick={{ fill: C.text3, fontSize: 12 }} axisLine={false} tickLine={false} />
            <ReferenceLine x={2025} stroke={C.border} label={{ value: "Hoy", position: "insideTopRight", fill: C.text3, fontSize: 11 }} />
            <Tooltip content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as { year: number; hist?: number; mean?: number; b80?: number[]; b95?: number[] };
              const rows = [];
              if (d.hist !== undefined) rows.push({ color: C.ref, label: "observado", value: pct(d.hist) });
              if (d.mean !== undefined && d.year > 2025) {
                rows.push({ color: C.blue, label: "pronóstico", value: pct(d.mean) });
                rows.push({ color: "rgba(0,128,158,.4)", label: "rango 80%", value: `${pct(d.b80![0])} – ${pct(d.b80![1])}`, kind: "dot" as const });
                rows.push({ color: "rgba(0,128,158,.2)", label: "rango 95%", value: `${pct(d.b95![0])} – ${pct(d.b95![1])}`, kind: "dot" as const });
              }
              return <ChartTip title={d.year} rows={rows} />;
            }} />
            <Area dataKey="b95" stroke="none" fill={C.blue} fillOpacity={.12} animationDuration={900} isAnimationActive />
            <Area dataKey="b80" stroke="none" fill={C.blue} fillOpacity={.22} animationDuration={900} />
            <Line dataKey="hist" stroke={C.ref} strokeWidth={2.5} dot={{ r: 4, fill: C.ref, stroke: "#fff", strokeWidth: 2 }} animationDuration={900} />
            <Line dataKey="mean" stroke={C.blue} strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4, fill: C.blue, stroke: "#fff", strokeWidth: 2 }} animationDuration={900} />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid">
        <Card className="c7" title="Valores pronosticados" sub="Puntos porcentuales de hogares en pobreza">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Año</th><th className="n">Pronóstico</th><th className="n">Rango 80%</th><th className="n">Rango 95%</th><th className="n">vs. 2025</th></tr></thead>
              <tbody>{fc.map(f => <tr key={f.year}><td><b>{f.year}</b></td><td className="n"><b>{pct(f.mean)}</b></td><td className="n">{pct(f.lo80)} – {pct(f.hi80)}</td><td className="n">{pct(f.lo95)} – {pct(f.hi95)}</td><td className="n">{signed(f.mean - last, 1, " pp")}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
        <Card className="c5" title="Cómo usar este pronóstico">
          <div className="callout warn"><AlertTriangle size={16} /><span>
            Se basa en solo 9 años de datos e incluye la pandemia de 2020. Úselo como <b>referencia de tendencia</b>, no como cifra exacta. Las decisiones deben considerar el <Term def="Rango dentro del cual es probable que esté el valor real. Con 80% de confianza, 8 de cada 10 veces el valor real cae dentro de la banda oscura.">rango probable</Term>, no solo la línea central.
          </span></div>
          <ul className="plain-list" style={{ marginTop: 14 }}>
            <li><span className="ic">1</span><span>Si el rango incluye valores mayores al actual ({pct(last)}), conviene preparar medidas de contingencia.</span></li>
            <li><span className="ic">2</span><span>Compare los tres métodos: si todos coinciden en la dirección, la señal es más sólida.</span></li>
            <li><span className="ic">3</span><span>Active el efecto del empleo para ver cómo un shock económico desplazaría toda la proyección.</span></li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
