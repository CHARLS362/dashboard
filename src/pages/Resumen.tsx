import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, LineChart, Map, SlidersHorizontal, Target, TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../App";
import { ChartTip, HowTo, Kpi, Term } from "../components/ui";
import { DATA, REAL_REGION } from "../lib/data";
import { C, level, pct, pp } from "../lib/format";
import { backtestMAE, forecast, targeting, type Method } from "../lib/stats";

export function Resumen() {
  const { go, setProv } = useStore();
  const s = DATA.series, first = s[0], last = s[s.length - 1];
  const sorted = [...DATA.provinces].sort((a, b) => b.real - a.real);
  const top3 = sorted.slice(0, 3);
  const sens = [...DATA.provinces].map(p => ({ p, d: p.scen.shock - p.scen.opt })).sort((a, b) => b.d - a.d).slice(0, 3);
  const xs = s.map(x => x.year), ys = s.map(x => x.ponderada);
  const best = (["lineal", "holt", "promedio"] as Method[]).sort((a, b) => backtestMAE(a, xs, ys) - backtestMAE(b, xs, ys))[0];
  const f26 = forecast(best, xs, ys, [2026])[0];
  const ofTen = Math.round(REAL_REGION / 10);
  const t30 = targeting(DATA.households, 30);
  const peak = [...s].sort((a, b) => b.ponderada - a.ponderada)[0];

  return (
    <div className="stack">
      <section className="hero">
        <svg className="hero-andes" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ffd77a" /><stop offset="55%" stopColor="#f2b134" stopOpacity=".55" /><stop offset="100%" stopColor="#f2b134" stopOpacity="0" /></radialGradient>
            <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00809e" stopOpacity=".55" /><stop offset="100%" stopColor="#1d1630" stopOpacity=".9" /></linearGradient>
          </defs>
          <circle className="sun" cx="930" cy="150" r="120" fill="url(#sun)" />
          <path className="far" fill="#5a2f6a" opacity=".55" d="M0 210 L80 170 L150 190 L240 120 L310 160 L390 110 L470 150 L560 90 L640 140 L720 100 L800 150 L880 80 L960 135 L1040 105 L1120 150 L1200 120 L1200 300 L0 300Z" />
          <path className="near" fill="#2a1d45" d="M0 240 L110 200 L200 225 L300 180 L400 215 L520 175 L630 220 L740 190 L850 225 L960 195 L1080 228 L1200 200 L1200 300 L0 300Z" />
          <path className="lake" fill="url(#lake)" d="M0 262 Q300 250 600 258 T1200 254 L1200 300 L0 300Z" />
          <g className="lake" stroke="#f2b134" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round">
            <path d="M860 272h70M890 282h40M820 290h50" />
          </g>
        </svg>
        <div>
          <span className="hero-tag"><i />Situación 2025</span>
          <h2 style={{ marginTop: 12 }}>En Puno, aproximadamente <em>{ofTen} de cada 10 hogares</em> viven en pobreza monetaria.</h2>
          <p>
            La tasa bajó de {pct(peak.ponderada)} en {peak.year} a {pct(last.ponderada)} en {last.year} (ponderada), pero la brecha entre provincias es grande:
            {" "}{top3[0].name} casi duplica a las provincias con menor pobreza. Use este tablero para ver dónde, por qué y qué podría pasar.
          </p>
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" onClick={() => go("territorio")}><Map />Ver el mapa</button>
            <button className="btn ghost" onClick={() => go("simulador")}><SlidersHorizontal />Probar un escenario</button>
          </div>
        </div>
        <div className="hero-stat">
          <span>Hogares pobres en la muestra 2025</span>
          <b>{pct(REAL_REGION)}</b>
          <div className="people" aria-hidden="true">
            {Array.from({ length: 100 }, (_, i) => <motion.i key={i} className={i < Math.round(REAL_REGION) ? "on" : ""} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * .006 }} />)}
          </div>
          <span style={{ display: "block", marginTop: 8 }}>Cada punto = 1 de cada 100 hogares</span>
        </div>
      </section>

      <div className="kpis">
        <Kpi label="Pobreza 2025 (ponderada)" tip="Porcentaje de hogares cuyo gasto no alcanza para cubrir la canasta básica, usando el factor de expansión de la ENAHO para representar a toda la región." value={last.ponderada} suffix="%"
          foot={<><span className={`delta ${last.ponderada < first.ponderada ? "down" : "up"}`}>{pp(last.ponderada - first.ponderada)}</span> desde {first.year}</>} />
        <Kpi label="Provincia con más pobreza" value={top3[0].name} foot={<><b>{pct(top3[0].real)}</b> de sus hogares · <span className="pill crit">{level(top3[0].real).label}</span></>} />
        <Kpi label="Brecha entre provincias" tip="Diferencia entre la provincia con mayor y la de menor pobreza, en puntos porcentuales (pp)." value={sorted[0].real - sorted[sorted.length - 1].real} suffix="pp"
          foot={<>{sorted[0].name} vs. {sorted[sorted.length - 1].name}</>} />
        <Kpi label="Pronóstico 2026" tip="Proyección con el método de menor error histórico (ver página Pronóstico). Rango con 80% de confianza." value={f26.mean} suffix="%"
          foot={<>Rango probable {pct(f26.lo80)} – {pct(f26.hi80)}</>} />
      </div>

      <div className="grid">
        <section className="card c7">
          <header className="card-head"><div><h3 className="card-title">Evolución de la pobreza 2017–2025</h3><p className="card-sub">Porcentaje de hogares pobres en la región (ponderado)</p></div>
            <button className="btn btn-ghost" onClick={() => go("pronostico")}>Ver pronóstico <ArrowRight /></button></header>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={s} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.blue} stopOpacity={.32} /><stop offset="100%" stopColor={C.blue} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="year" tick={{ fill: C.text3, fontSize: 12 }} axisLine={{ stroke: C.border }} tickLine={false} />
                <YAxis domain={[25, 40]} ticks={[25, 30, 35, 40]} tickFormatter={v => `${v}%`} tick={{ fill: C.text3, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={({ active, payload }) => active && payload?.length ? <ChartTip title={payload[0].payload.year} rows={[{ color: C.blue, label: "hogares pobres", value: pct(payload[0].payload.ponderada) }]} /> : null} />
                <Area type="monotone" dataKey="ponderada" stroke={C.blue} strokeWidth={2.5} fill="url(#gA)" dot={{ r: 4, fill: C.blue, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 7, fill: C.wine, stroke: "#fff", strokeWidth: 2 }} animationDuration={1600} animationEasing="ease-out" />
              </AreaChart>
            </ResponsiveContainer>
            <p className="note">El año 2020 (pandemia) marcó un salto; desde entonces la tasa se mantuvo cerca del 35% hasta bajar en 2025.</p>
          </div>
        </section>

        <section className="card c5">
          <header className="card-head"><div><h3 className="card-title">Alertas para la toma de decisiones</h3><p className="card-sub">Generadas automáticamente a partir de los datos</p></div></header>
          <div className="card-body">
            <ul className="plain-list">
              <li><span className="ic" style={{ background: "var(--crit-bg)", color: "var(--crit)" }}><AlertTriangle size={16} /></span>
                <div><b>Mayor pobreza:</b> {top3.map((p, i) => <span key={p.code}>{i ? ", " : ""}<a href="#" onClick={e => { e.preventDefault(); setProv(p.code); go("territorio"); }}>{p.name}</a> ({pct(p.real)})</span>)}.</div></li>
              <li><span className="ic" style={{ background: "var(--warn-bg)", color: "var(--warn)" }}><TrendingUp size={16} /></span>
                <div><b>Más sensibles al empleo:</b> {sens.map((x, i) => <span key={x.p.code}>{i ? ", " : ""}{x.p.name} ({pp(x.d, 2)})</span>)} entre el escenario optimista y el shock.</div></li>
              <li><span className="ic"><TrendingDown size={16} /></span>
                <div><b>Tendencia:</b> la pobreza regional bajó {pp(last.ponderada - s[s.length - 2].ponderada)} en el último año.</div></li>
              <li><span className="ic"><Target size={16} /></span>
                <div><b>Focalización:</b> atendiendo al 30% de hogares con mayor riesgo según el modelo se alcanza a {Math.round(t30.coverage * 10)} de cada 10 hogares pobres ({pct(t30.coverage * 100, 0)}). <a href="#" onClick={e => { e.preventDefault(); go("focalizacion"); }}>Simular</a></div></li>
            </ul>
          </div>
        </section>
      </div>

      <div className="grid">
        {[
          { k: "territorio" as const, a: "var(--pollera)", i: <Map />, t: "¿Dónde está la pobreza?", d: "Mapa interactivo, ranking y comparación de provincias." },
          { k: "simulador" as const, a: "var(--achiote)", i: <SlidersHorizontal />, t: "¿Qué pasa si cae el empleo?", d: "Simule cambios de −25% a +10% en el empleo." },
          { k: "pronostico" as const, a: "#7a5bc7", i: <LineChart />, t: "¿Hacia dónde vamos?", d: "Pronóstico 2026–2030 con margen de error." },
          { k: "focalizacion" as const, a: "#2f8f5b", i: <Target />, t: "¿A quién priorizar?", d: "Cobertura de programas sociales según su tamaño." },
        ].map(x => (
          <motion.button key={x.k} className="card c3 quick" whileHover={{ y: -4 }} whileTap={{ scale: .98 }} onClick={() => go(x.k)} style={{ ["--accent" as string]: x.a }}>
            <span className="ic">{x.i}</span>
            <b>{x.t}</b><span className="muted" style={{ fontSize: ".85rem" }}>{x.d}</span>
            <ArrowRight className="go" size={18} />
          </motion.button>
        ))}
      </div>

      <HowTo title="¿Qué es la pobreza monetaria?" items={[
        <>Un hogar es <Term def="Su gasto mensual por persona es menor al costo de una canasta básica de alimentos y servicios (línea de pobreza definida por el INEI).">pobre monetario</Term> cuando su gasto no alcanza para cubrir la canasta básica.</>,
        <>Los datos vienen de la <Term def="Encuesta Nacional de Hogares, aplicada cada año por el INEI.">ENAHO</Term> 2017–2025 para la Región Puno.</>,
        <>Las cifras por provincia y los escenarios provienen de un <Term def="Programa que aprendió, con datos de años anteriores, qué características de un hogar se asocian con la pobreza.">modelo de aprendizaje automático</Term> validado con datos de 2025 que no usó para entrenar.</>,
      ]} />
    </div>
  );
}
