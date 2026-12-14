import { Card } from "../components/ui";
import { DATA } from "../lib/data";

const TERMS: [string, string][] = [
  ["Pobreza monetaria", "Situación de un hogar cuyo gasto por persona no alcanza para cubrir el costo de una canasta básica de alimentos y servicios (línea de pobreza del INEI)."],
  ["ENAHO", "Encuesta Nacional de Hogares que el INEI aplica cada año. Es la fuente oficial para medir la pobreza en el Perú."],
  ["Tasa ponderada", "Porcentaje de hogares pobres usando el factor de expansión (FACTOR07), que permite que la muestra represente a toda la población de la región."],
  ["Punto porcentual (pp)", "Diferencia entre dos porcentajes. Si la pobreza pasa de 30% a 32%, sube 2 pp (no 2%)."],
  ["Modelo de aprendizaje automático", "Programa que aprende de datos históricos qué características de un hogar (vivienda, educación, empleo, etc.) se asocian con la pobreza, para estimarla en otros hogares."],
  ["Ensemble", "Combinación de varios modelos (CatBoost, XGBoost y LightGBM). Al promediar sus resultados se obtienen estimaciones más estables."],
  ["Escenario de empleo", "Simulación de cómo cambiaría la pobreza si el empleo de los hogares subiera o bajara un porcentaje determinado."],
  ["Pronóstico", "Proyección estadística de la tendencia hacia años futuros. Siempre se acompaña de un rango de incertidumbre."],
  ["Rango de confianza (80% / 95%)", "Intervalo en el que se espera que esté el valor real. Con 80%, de cada 10 veces, en 8 el valor real caería dentro del rango."],
  ["Focalización", "Selección de los hogares que recibirán un programa social, priorizando a los de mayor probabilidad de ser pobres."],
  ["Error de inclusión (filtración)", "Hogares no pobres que reciben el programa."],
  ["Error de exclusión", "Hogares pobres que quedan fuera del programa."],
  ["AUC-ROC", "Medida de qué tan bien el modelo distingue hogares pobres de no pobres. 0,5 equivale al azar y 1 a un acierto perfecto."],
  ["Recall (sensibilidad)", "De todos los hogares pobres, el porcentaje que el modelo identifica."],
  ["Precisión", "De los hogares que el modelo marca como pobres, el porcentaje que realmente lo es."],
  ["Validación walk-forward", "Evaluación que entrena con años pasados y prueba con el año siguiente, como ocurriría en la realidad. Evita que el modelo «vea el futuro»."],
  ["Sesgo / calibración", "Diferencia sistemática entre la tasa estimada y la real en un grupo. La calibración ajusta el umbral de decisión por provincia para corregirla."],
  ["SHAP", "Técnica que mide cuánto aporta cada característica del hogar a la estimación del modelo. Permite explicar sus decisiones."],
];

export function Glosario() {
  const s = DATA.series;
  return (
    <div className="stack">
      <Card title="Glosario" sub="Términos usados en el tablero, explicados en lenguaje sencillo">
        <div className="glossary">{TERMS.map(([t, d]) => <article key={t}><h4>{t}</h4><p>{d}</p></article>)}</div>
      </Card>
      <div className="grid">
        <Card className="c6" title="Fuentes de datos">
          <ul className="plain-list">
            <li><span className="ic">1</span><span><b>INEI – ENAHO {s[0].year}–{s[s.length - 1].year}</b>, módulos de vivienda, educación, empleo, gasto y producción agropecuaria. {s.reduce((a, x) => a + x.n, 0).toLocaleString("es-PE")} hogares de la Región Puno.</span></li>
            <li><span className="ic">2</span><span><b>Límites provinciales:</b> cartografía oficial del INEI (13 provincias).</span></li>
            <li><span className="ic">3</span><span><b>Prueba del modelo:</b> {DATA.households.length.toLocaleString("es-PE")} hogares de 2025 no usados en el entrenamiento.</span></li>
          </ul>
        </Card>
        <Card className="c6" title="Cómo se calcularon las cifras">
          <ul className="plain-list">
            <li><span className="ic">A</span><span><b>Tasas provinciales y escenarios:</b> salidas del modelo Ensemble calibrado por provincia (cuaderno 08).</span></li>
            <li><span className="ic">B</span><span><b>Simulador:</b> interpolación lineal entre los cuatro escenarios calculados por el modelo (−25%, −10%, 0%, +10% de empleo). No extrapola fuera de ese rango.</span></li>
            <li><span className="ic">C</span><span><b>Pronóstico:</b> tendencia lineal, Holt amortiguado (φ = 0,8) y promedio móvil sobre la serie anual, con intervalos de predicción t de Student y evaluación del error en 2021–2025.</span></li>
            <li><span className="ic">D</span><span><b>Focalización:</b> hogares ordenados por probabilidad estimada de pobreza; cobertura y precisión calculadas sobre la muestra de prueba (sin ponderar).</span></li>
          </ul>
        </Card>
      </div>
      <Card title="Limitaciones">
        <ul className="plain-list">
          <li><span className="ic">!</span><span>Algunas provincias tienen muestras pequeñas (menos de 50 hogares, como Moho, Yunguyo o Lampa): sus cifras tienen mayor incertidumbre.</span></li>
          <li><span className="ic">!</span><span>El pronóstico usa solo 9 años e incluye la pandemia de 2020; refleja tendencias, no predicciones exactas.</span></li>
          <li><span className="ic">!</span><span>Las cifras de focalización corresponden a la muestra de prueba y no están expandidas a la población total.</span></li>
        </ul>
      </Card>
    </div>
  );
}
