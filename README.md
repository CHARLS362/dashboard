# Observatorio de Pobreza Monetaria · Región Puno

**Proyecto final del curso de Visualización de Datos** — Carlos Turpo, décimo ciclo.

🔗 **Dashboard en línea:** https://charls362.github.io/dashboard/

Dashboard interactivo en React que estima la pobreza monetaria de los hogares de Puno (ENAHO 2017–2025) a partir de sus condiciones de vida, con un modelo Ensemble (CatBoost + XGBoost + LightGBM).

## Contenido del repositorio

| Carpeta | Qué contiene |
|---|---|
| `src/`, `index.html`, `vite.config.ts` | Código del dashboard (React 18 + TypeScript + Vite) |
| `notebooks/` | Los 9 notebooks del análisis **con sus salidas**: configuración, ETL, EDA, preprocesamiento, validación walk-forward, modelado y umbral, equidad, SHAP y proyecciones |
| `.github/workflows/deploy.yml` | Compila y publica el dashboard en GitHub Pages en cada push a `main` |

> Los datos crudos de la ENAHO no se incluyen (son públicos en el portal de microdatos del INEI). El dashboard ya trae sus datos procesados en `src/data/data.json`.

---


Dashboard interactivo y animado para presentar los datos, predicciones y escenarios del proyecto a usuarios **no expertos** y apoyar la toma de decisiones.

## Abrir sin instalar nada

Entra al enlace de arriba, o ejecuta `npm run build` y abre **`dist/index.html`** (un solo archivo con todo incluido; solo la tipografía se descarga de internet).

## Páginas

| Página | Para qué sirve |
|---|---|
| **Resumen ejecutivo** | Situación 2025 en una frase, KPI animados, evolución 2017–2025 y alertas automáticas |
| **Mapa y provincias** | Mapa interactivo, ranking animado, ficha detallada por provincia y comparador (hasta 4) |
| **Simulador de empleo** | Control deslizante de −25% a +10% de empleo: el mapa, el ranking y las cifras se recalculan al instante |
| **Pronóstico 2026–2030** | 3 métodos (tendencia lineal, Holt amortiguado y promedio reciente), con bandas de confianza del 80% y 95%, error histórico de cada método y efecto opcional del empleo |
| **Focalización de programas** | «Si el programa atiende al X% de hogares, ¿a cuántos pobres llega?»: gráfico de cuadros, curva de cobertura frente a selección al azar y desglose por provincia y zona |
| **Confianza del modelo** | Métricas explicadas en lenguaje sencillo, comparación de modelos, equidad entre grupos, factores SHAP y perfil de los no detectados |
| **Glosario y método** | Términos, fuentes, método de cálculo y limitaciones |

Además incluye una guía de bienvenida, ayudas «¿Cómo leer esta página?», definiciones al pasar el cursor, exportación a CSV, impresión/PDF, URL compartible (guarda la página, el escenario y la provincia) y diseño adaptable a móvil.

## Desarrollo

```bash
npm install
npm run data     # (opcional) regenera src/data/data.json; requiere las salidas del modelo en ../05_Dataset_y_Modelo
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # genera dist/index.html (archivo único)
```

Tecnologías: React 18, TypeScript, Vite, Recharts, Framer Motion y d3-geo.

## Notas metodológicas

- **Simulador:** interpola linealmente entre los 4 escenarios calculados por el modelo; no extrapola fuera de −25% … +10%.
- **Pronóstico:** se basa en la serie anual 2017–2025 (9 puntos) e incluye 2020; se muestra siempre con su rango de incertidumbre.
- **Focalización:** usa los 1 079 hogares de prueba 2025 (no vistos en el entrenamiento), sin ponderar.
