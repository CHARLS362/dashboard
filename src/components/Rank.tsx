import { motion } from "framer-motion";
import { DATA } from "../lib/data";
import { C, pct } from "../lib/format";

/** Ranking de provincias con reordenamiento animado. Marca negra = tasa observada ENAHO. */
export function Rank({ values, selected, onSelect, max = 60, showReal = true }: {
  values: Record<string, number>; selected: string | null; onSelect: (c: string | null) => void; max?: number; showReal?: boolean;
}) {
  const rows = [...DATA.provinces].sort((a, b) => values[b.code] - values[a.code]);
  return (
    <div className="rank" role="list">
      {rows.map((p, i) => (
        <motion.button layout transition={{ type: "spring", stiffness: 300, damping: 32 }} key={p.code} role="listitem"
          className={`rank-row ${selected === p.code ? "sel" : ""}`} onClick={() => onSelect(selected === p.code ? null : p.code)}
          aria-label={`${i + 1}. ${p.name}: ${pct(values[p.code])}`}>
          <span className="pos">{i + 1}</span>
          <span className="nm">{p.name}</span>
          <span className="rank-track">
            <motion.span className="rank-bar" initial={false} animate={{ width: `${values[p.code] / max * 100}%` }} transition={{ duration: .6 }}
              style={{ background: !selected || selected === p.code ? C.blue : C.muted }} />
            {showReal && <span className="rank-mark" style={{ left: `calc(${p.real / max * 100}% - 1px)` }} title={`Observada: ${pct(p.real)}`} />}
          </span>
          <span className="val">{pct(values[p.code])}</span>
        </motion.button>
      ))}
    </div>
  );
}
