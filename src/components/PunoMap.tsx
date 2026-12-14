import { geoArea, geoMercator, geoPath } from "d3-geo";
import { useMemo, useState } from "react";
import { DATA, PROV_BY_CODE } from "../lib/data";
import { BINS, binColor, C, pct, pp } from "../lib/format";

const W = 520, H = 600;
const SMALL = 150000; // ha: en provincias pequeñas solo se rotula el valor
const NUDGE: Record<string, [number, number]> = { "2104": [10, 14], "2113": [12, -4], "2110": [10, 4] };
const SHORT: Record<string, string> = { "2110": "S. A. de Putina" };

export function PunoMap({ values, selected, onSelect, compare = [] }: {
  values: Record<string, number>; selected: string | null; onSelect: (code: string | null) => void; compare?: string[];
}) {
  const { paths, cents } = useMemo(() => {
    // d3 usa orientación esférica: si un polígono cubre "casi todo el globo", sus anillos están invertidos
    for (const f of DATA.geo.features) {
      if (geoArea(f) > 2 * Math.PI) {
        const g = f.geometry;
        if (g.type === "Polygon") g.coordinates.forEach(r => r.reverse());
        else g.coordinates.forEach(poly => poly.forEach(r => r.reverse()));
      }
    }
    const proj = geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], DATA.geo);
    const gp = geoPath(proj);
    return {
      paths: DATA.geo.features.map(f => ({ code: f.properties.code, ha: f.properties.ha, d: gp(f) || "" })),
      cents: Object.fromEntries(DATA.geo.features.map(f => [f.properties.code, gp.centroid(f)])),
    };
  }, []);
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);

  return (
    <div className="map-wrap" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="map-svg" role="img" aria-label="Mapa de las 13 provincias de Puno coloreado por tasa de pobreza">
        {paths.map(p => {
          const v = values[p.code];
          const dim = selected && selected !== p.code && !compare.includes(p.code);
          return (
            <path key={p.code} d={p.d} fill={binColor(v)} opacity={dim ? .55 : 1}
              className={selected === p.code || compare.includes(p.code) ? "sel" : ""}
              tabIndex={0} role="button" aria-label={`${PROV_BY_CODE[p.code]?.name}: ${pct(v)}`}
              onMouseMove={e => {
                const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                setHover({ code: p.code, x: e.clientX - r.left, y: e.clientY - r.top });
              }}
              onClick={() => onSelect(selected === p.code ? null : p.code)}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(selected === p.code ? null : p.code); } }} />
          );
        })}
        {paths.map(p => {
          const [x, y] = cents[p.code], [dx, dy] = NUDGE[p.code] || [0, 0], v = values[p.code];
          const dark = v >= BINS[1];
          const small = p.ha < SMALL;
          return (
            <text key={p.code} x={x + dx} y={y + dy} textAnchor="middle" fill={dark ? "#fff" : C.text} stroke={dark ? "rgba(0,0,0,.35)" : "#fff"}>
              {!small && <tspan x={x + dx} dy="-0.2em">{SHORT[p.code] || PROV_BY_CODE[p.code]?.name}</tspan>}
              <tspan x={x + dx} dy={small ? "0.35em" : "1.15em"}>{pct(v, small ? 0 : 1)}</tspan>
            </text>
          );
        })}
      </svg>
      {hover && (() => {
        const p = PROV_BY_CODE[hover.code];
        return (
          <div className="map-tip" style={{ left: Math.min(hover.x + 14, 330), top: hover.y + 14 }}>
            <b style={{ fontSize: ".9rem" }}>{p.name}</b>
            <div><b>{pct(values[hover.code], 2)}</b> <span className="muted">pobreza estimada</span></div>
            <div><b>{pct(p.real, 2)}</b> <span className="muted">observada ENAHO 2025</span></div>
            <div className="muted">Diferencia {pp(values[hover.code] - p.real, 2)}</div>
            <div className="muted" style={{ marginTop: 4 }}>Clic para ver el detalle</div>
          </div>
        );
      })()}
      <div className="scale">
        <b>Pobreza estimada</b>
        <div className="scale-bins">
          {[`<${BINS[0]}%`, `${BINS[0]}–${BINS[1]}`, `${BINS[1]}–${BINS[2]}`, `${BINS[2]}–${BINS[3]}`, `≥${BINS[3]}%`].map((l, i) => (
            <div key={l}><i style={{ background: C.seq[i] }} /><span>{l}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
