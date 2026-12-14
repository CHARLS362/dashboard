import { DATA, SCENARIOS, type Household, type Province, type ScenKey } from "./data";

/* ---------- Simulador de empleo: interpolación lineal entre escenarios del modelo ---------- */
function interp(emp: number, values: Record<ScenKey, number>): number {
  const pts = SCENARIOS.map(s => [s.emp, values[s.key]] as const); // ordenado por empleo ascendente
  if (emp <= pts[0][0]) return pts[0][1];
  if (emp >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (emp >= x0 && emp <= x1) return y0 + (y1 - y0) * (emp - x0) / (x1 - x0);
  }
  return values.base;
}
export const provRate = (p: Province, emp: number) => interp(emp, p.scen);
export const regionRate = (emp: number) => interp(emp, DATA.global);

/* ---------- Pronóstico de la serie anual ---------- */
export type Method = "lineal" | "holt" | "promedio";
export interface ForecastPoint { year: number; mean: number; lo80: number; hi80: number; lo95: number; hi95: number }
// Cuantiles t de Student (dos colas) por grados de libertad 1..10
const T80 = [3.078, 1.886, 1.638, 1.533, 1.476, 1.44, 1.415, 1.397, 1.383, 1.372];
const T95 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];
const tq = (arr: number[], df: number) => arr[Math.max(0, Math.min(arr.length - 1, df - 1))];

function linear(xs: number[], ys: number[], horizon: number[]): ForecastPoint[] {
  const n = xs.length, xb = xs.reduce((a, b) => a + b) / n, yb = ys.reduce((a, b) => a + b) / n;
  const sxx = xs.reduce((a, x) => a + (x - xb) ** 2, 0);
  const b = xs.reduce((a, x, i) => a + (x - xb) * (ys[i] - yb), 0) / sxx, a = yb - b * xb;
  const s = Math.sqrt(ys.reduce((acc, y, i) => acc + (y - (a + b * xs[i])) ** 2, 0) / Math.max(1, n - 2));
  return horizon.map(x => {
    const m = a + b * x, se = s * Math.sqrt(1 + 1 / n + (x - xb) ** 2 / sxx);
    return band(x, m, se, n - 2);
  });
}
function holt(xs: number[], ys: number[], horizon: number[]): ForecastPoint[] {
  // Holt con tendencia amortiguada; parámetros por búsqueda en grilla (mínimo error a 1 paso)
  const phi = 0.8;
  let best = { sse: Infinity, a: 0.5, b: 0.1 };
  for (let a = 0.1; a <= 0.9; a += 0.1) for (let bb = 0.05; bb <= 0.5; bb += 0.05) {
    let l = ys[0], t = ys[1] - ys[0], sse = 0;
    for (let i = 1; i < ys.length; i++) {
      const f = l + phi * t; sse += (ys[i] - f) ** 2;
      const nl = a * ys[i] + (1 - a) * (l + phi * t); t = bb * (nl - l) + (1 - bb) * phi * t; l = nl;
    }
    if (sse < best.sse) best = { sse, a, b: bb };
  }
  let l = ys[0], t = ys[1] - ys[0];
  for (let i = 1; i < ys.length; i++) { const nl = best.a * ys[i] + (1 - best.a) * (l + phi * t); t = best.b * (nl - l) + (1 - best.b) * phi * t; l = nl; }
  const s = Math.sqrt(best.sse / Math.max(1, ys.length - 3));
  const last = xs[xs.length - 1];
  return horizon.map(x => {
    const h = x - last; let damp = 0; for (let k = 1; k <= h; k++) damp += phi ** k;
    return band(x, l + damp * t, s * Math.sqrt(1 + (h - 1) * best.a ** 2 * (1 + best.b) ** 2), ys.length - 3);
  });
}
function average(_xs: number[], ys: number[], horizon: number[]): ForecastPoint[] {
  const k = 3, last = ys.slice(-k), m = last.reduce((a, b) => a + b) / k;
  const s = Math.sqrt(ys.reduce((a, y) => a + (y - ys.reduce((p, q) => p + q) / ys.length) ** 2, 0) / (ys.length - 1));
  return horizon.map(x => band(x, m, s * Math.sqrt(1 + 1 / k), ys.length - 1));
}
function band(year: number, mean: number, se: number, df: number): ForecastPoint {
  const t8 = tq(T80, df), t9 = tq(T95, df);
  return { year, mean, lo80: mean - t8 * se, hi80: mean + t8 * se, lo95: mean - t9 * se, hi95: mean + t9 * se };
}
const METHODS = { lineal: linear, holt, promedio: average };

export function forecast(method: Method, xs: number[], ys: number[], horizon: number[]) {
  return METHODS[method](xs, ys, horizon);
}
/** Error medio absoluto a 1 año, re-estimando con datos hasta el año anterior (2021–2025). */
export function backtestMAE(method: Method, xs: number[], ys: number[], from = 4) {
  const errs: number[] = [];
  for (let i = from; i < xs.length; i++) {
    const f = METHODS[method](xs.slice(0, i), ys.slice(0, i), [xs[i]])[0];
    errs.push(Math.abs(f.mean - ys[i]));
  }
  return errs.reduce((a, b) => a + b, 0) / errs.length;
}

/* ---------- Focalización: ¿qué pasa si el programa atiende al X% de mayor riesgo? ---------- */
export interface Targeting {
  attended: number; poorReached: number; poorTotal: number; nonPoorAttended: number; poorMissed: number;
  coverage: number; precision: number; threshold: number; total: number;
}
export function targeting(hh: Household[], sharePct: number): Targeting {
  const sorted = [...hh].sort((a, b) => b[3] - a[3]);
  const k = Math.round(sorted.length * sharePct / 100);
  const top = sorted.slice(0, k);
  const poorTotal = hh.reduce((a, h) => a + h[2], 0);
  const poorReached = top.reduce((a, h) => a + h[2], 0);
  return {
    attended: k, poorReached, poorTotal, nonPoorAttended: k - poorReached, poorMissed: poorTotal - poorReached,
    coverage: poorTotal ? poorReached / poorTotal : 0, precision: k ? poorReached / k : 0,
    threshold: k ? top[k - 1][3] : 1, total: hh.length,
  };
}
/** Curva completa para el gráfico (0–100%). */
export function targetingCurve(hh: Household[]) {
  const out: { share: number; coverage: number; precision: number; random: number }[] = [];
  for (let s = 0; s <= 100; s += 2) {
    const t = targeting(hh, s);
    out.push({ share: s, coverage: t.coverage * 100, precision: t.precision * 100, random: s });
  }
  return out;
}
