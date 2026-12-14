import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ChevronDown, Lightbulb } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { EMP_MAX, EMP_MIN, SCENARIOS } from "../lib/data";
import { pp, signed } from "../lib/format";

export function Card({ title, sub, actions, children, className = "", bodyClass = "" }: {
  title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string;
}) {
  return (
    <motion.section className={`card ${className}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35 }}>
      {(title || actions) && (
        <header className="card-head">
          <div>{title && <h3 className="card-title">{title}</h3>}{sub && <p className="card-sub">{sub}</p>}</div>
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      <div className={`card-body ${bodyClass}`}>{children}</div>
    </motion.section>
  );
}

/** Número que se anima al cambiar. */
export function Counter({ value, decimals = 1, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, v => v.toFixed(decimals).replace(".", ","));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: .7, ease: "easeOut" });
    return c.stop;
  }, [value, reduce, mv]);
  return <><motion.span>{text}</motion.span>{suffix && <small>{suffix}</small>}</>;
}

export function Kpi({ label, tip, value, decimals = 1, suffix, foot }: {
  label: string; tip?: string; value: number | string; decimals?: number; suffix?: string; foot?: ReactNode;
}) {
  return (
    <motion.article className="card kpi" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="kpi-label">{label}{tip && <InfoTip text={tip} />}</div>
      <div className="kpi-value">{typeof value === "number" ? <Counter value={value} decimals={decimals} suffix={suffix} /> : value}</div>
      {foot && <div className="kpi-foot">{foot}</div>}
    </motion.article>
  );
}

export function Delta({ value, d = 1, invert = false }: { value: number; d?: number; invert?: boolean }) {
  const flat = Math.abs(value) < 0.05;
  const bad = invert ? value < 0 : value > 0;
  return <span className={`delta ${flat ? "flat" : bad ? "up" : "down"}`}>{flat ? "→" : value > 0 ? "▲" : "▼"} {pp(value, d)}</span>;
}

export function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="tip-btn" aria-describedby={id} aria-label="Más información"
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(o => !o)}>?</button>
      <AnimatePresence>
        {open && <motion.span role="tooltip" id={id} className="tip-pop" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{text}</motion.span>}
      </AnimatePresence>
    </span>
  );
}

/** Palabra técnica con su definición al pasar el cursor. */
export function Term({ children, def }: { children: ReactNode; def: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <span className="term" tabIndex={0} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>{children}</span>
      <AnimatePresence>{open && <motion.span role="tooltip" className="tip-pop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{def}</motion.span>}</AnimatePresence>
    </span>
  );
}

export function HowTo({ items, title = "¿Cómo leer esta página?" }: { items: ReactNode[]; title?: string }) {
  return (
    <details className="howto">
      <summary><Lightbulb size={18} />{title}<ChevronDown size={16} className="chev" /></summary>
      <ul className="howto-body">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </details>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string;
}) {
  const id = useId();
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="seg-bg" transition={{ type: "spring", bounce: .2, duration: .4 }} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Control principal del simulador: variación del empleo entre −25% y +10%. */
export function EmploymentSlider({ value, onChange, compact = false }: { value: number; onChange: (v: number) => void; compact?: boolean }) {
  const span = EMP_MAX - EMP_MIN;
  const posOf = (v: number) => ((v - EMP_MIN) / span) * 100;
  const scen = SCENARIOS.find(s => s.emp === value);
  return (
    <div className="slider-wrap">
      <div className="slider-head">
        <div>
          <div className="kpi-label">Variación del empleo en 2025</div>
          {!compact && <div className="slider-value">{signed(value, 0, "%")}</div>}
        </div>
        <span className={`pill ${value < 0 ? "crit" : value > 0 ? "good" : "info"}`}>
          {scen ? scen.label : value < 0 ? "Escenario intermedio (caída)" : "Escenario intermedio (mejora)"}
        </span>
      </div>
      <input type="range" min={EMP_MIN} max={EMP_MAX} step={1} value={value}
        aria-label="Variación del empleo" aria-valuetext={`${signed(value, 0, "%")} de empleo`}
        style={{ ["--zero" as string]: `${posOf(0)}%` }}
        onChange={e => onChange(Number(e.target.value))} />
      <div className="ticks">
        {SCENARIOS.map(s => (
          <button key={s.key} type="button" style={{ left: `${posOf(s.emp)}%` }} onClick={() => onChange(s.emp)} title={`Ir al escenario ${s.label}`}>
            <b>{signed(s.emp, 0, "%")}</b>{s.short}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChartTip({ title, rows }: { title: ReactNode; rows: { color: string; label: string; value: string; kind?: "line" | "dot" }[] }) {
  return (
    <div className="chart-tip">
      <b>{title}</b>
      {rows.map((r, i) => (
        <div className="r" key={i}>
          <i style={{ display: "inline-block", width: r.kind === "dot" ? 8 : 12, height: r.kind === "dot" ? 8 : 2, borderRadius: r.kind === "dot" ? 8 : 2, background: r.color }} />
          <b>{r.value}</b><span className="muted">{r.label}</span>
        </div>
      ))}
    </div>
  );
}
