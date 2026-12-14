export const dec = (v: number, d = 2) => v.toFixed(d).replace(".", ",");
export const pct = (v: number, d = 1) => `${v.toFixed(d).replace(".", ",")}%`;
export const num = (v: number, d = 0) => v.toLocaleString("es-PE", { minimumFractionDigits: d, maximumFractionDigits: d });
export const pp = (v: number, d = 1) => `${v > 0.0001 ? "+" : v < -0.0001 ? "−" : "±"}${Math.abs(v).toFixed(d).replace(".", ",")}\u00a0pp`;
export const signed = (v: number, d = 1, suf = "") => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(d).replace(".", ",")}${suf}`;

/** Colores (iguales a los tokens CSS; los gráficos SVG necesitan valores concretos). */
export const C = {
  // Paleta «Altiplano»: lago Titicaca, achiote y pollera (validada CVD con dataviz/validate_palette.js)
  blue: "#00809e", blueDark: "#005f78", orange: "#e36c0a", wine: "#b02f6f", ref: "#6b6478", muted: "#cfe1e6", gray: "#a29bb0",
  pos: "#d83a4f", neg: "#00809e", text: "#1d1630", text2: "#4d4560", text3: "#6b6478", grid: "#efe9e2",
  border: "#e7e0d6", good: "#0b7a3b",
  // Secuencial de un solo tono (vino/magenta): más oscuro = más pobreza
  seq: ["#fbe3ec", "#f1a7c3", "#d9628f", "#a9306a", "#5f1640"],
};
export const BINS = [26, 32, 40, 45];
export const binColor = (v: number) =>
  v >= BINS[3] ? C.seq[4] : v >= BINS[2] ? C.seq[3] : v >= BINS[1] ? C.seq[2] : v >= BINS[0] ? C.seq[1] : C.seq[0];

/** Clasificación en lenguaje sencillo. */
export function level(v: number): { label: string; tone: "good" | "warn" | "crit" } {
  if (v >= 40) return { label: "Muy alta", tone: "crit" };
  if (v >= 32) return { label: "Alta", tone: "warn" };
  if (v >= 26) return { label: "Media", tone: "warn" };
  return { label: "Menor", tone: "good" };
}

export function downloadCSV(name: string, head: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => (/[",\n;]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const text = [head, ...rows].map(r => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
