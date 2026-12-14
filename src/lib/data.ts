import raw from "../data/data.json";

export type ScenKey = "opt" | "base" | "pes" | "shock";
export interface Province {
  code: string; name: string; real: number; scen: Record<ScenKey, number>;
  n?: number; auc?: number; f1?: number; precision?: number; recall?: number;
  sesgoAntes?: number; sesgoPost?: number; umbral?: number;
}
export interface YearPoint { year: number; n: number; pobres: number; muestra: number; ponderada: number; prob: number | null; errRel: number | null }
export interface Shap { feature: string; value: number; label: string }
export interface FnRow { feature: string; label: string; fn: number; tp: number }
export interface WfRow { model: string; auc: number; aucpr: number; brier: number }
export interface EqRow { group: string; n: number; real: number; pred: number; antes: number; post: number; auc: number; f1: number; precision: number; recall: number }
/** [codigo provincia, urbano(1)/rural(0), pobre real(1/0), probabilidad] */
export type Household = [string, number, number, number];

interface Data {
  provinces: Province[]; global: Record<ScenKey, number>; series: YearPoint[]; households: Household[];
  shap: Shap[]; fn: FnRow[]; walkforward: WfRow[]; metrics: Record<string, string>; equidad: EqRow[];
  geo: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, { code: string; ha: number }>;
  umbralGlobal: number;
}
export const DATA = raw as unknown as Data;
export const PROV_BY_CODE: Record<string, Province> = Object.fromEntries(DATA.provinces.map(p => [p.code, p]));

/** Escenarios del modelo, expresados como cambio porcentual del empleo. */
export const SCENARIOS: { key: ScenKey; emp: number; label: string; short: string }[] = [
  { key: "shock", emp: -25, label: "Shock (−25% empleo)", short: "Shock" },
  { key: "pes", emp: -10, label: "Pesimista (−10% empleo)", short: "Pesimista" },
  { key: "base", emp: 0, label: "Base (sin cambio)", short: "Base" },
  { key: "opt", emp: 10, label: "Optimista (+10% empleo)", short: "Optimista" },
];
export const EMP_MIN = -25;
export const EMP_MAX = 10;
export const REAL_REGION = DATA.series[DATA.series.length - 1].muestra;
