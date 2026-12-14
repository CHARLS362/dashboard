import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Gauge, HelpCircle, LineChart, Map, Menu, Printer, ShieldCheck, SlidersHorizontal, Target, X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { PROV_BY_CODE } from "./lib/data";
import { Confianza } from "./pages/Confianza";
import { Focalizacion } from "./pages/Focalizacion";
import { Glosario } from "./pages/Glosario";
import { Pronostico } from "./pages/Pronostico";
import { Resumen } from "./pages/Resumen";
import { Simulador } from "./pages/Simulador";
import { Territorio } from "./pages/Territorio";

export type PageKey = "resumen" | "territorio" | "simulador" | "pronostico" | "focalizacion" | "confianza" | "glosario";
interface Store {
  emp: number; setEmp: (v: number) => void;
  prov: string | null; setProv: (v: string | null) => void;
  compare: string[]; toggleCompare: (c: string) => void;
  go: (p: PageKey) => void;
}
const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

const PAGES: { key: PageKey; label: string; sub: string; icon: ReactNode; title: string; desc: string; group: string; color: string }[] = [
  { key: "resumen", label: "Resumen ejecutivo", sub: "Lo esencial en 1 minuto", icon: <Gauge size={18} />, title: "Resumen ejecutivo", desc: "Situación de la pobreza monetaria en la Región Puno y principales alertas", group: "Situación" , color: "var(--lago)" },
  { key: "territorio", label: "Mapa y provincias", sub: "Dónde está la pobreza", icon: <Map size={18} />, title: "Mapa y provincias", desc: "Explore cada provincia, compárelas y vea su detalle", group: "Situación" , color: "var(--pollera)" },
  { key: "simulador", label: "Simulador de empleo", sub: "¿Qué pasaría si…?", icon: <SlidersHorizontal size={18} />, title: "Simulador de empleo", desc: "Mueva el control para ver cómo cambiaría la pobreza si el empleo sube o baja", group: "Escenarios y decisiones" , color: "var(--achiote)" },
  { key: "pronostico", label: "Pronóstico 2026–2030", sub: "Tendencia a futuro", icon: <LineChart size={18} />, title: "Pronóstico 2026–2030", desc: "Hacia dónde va la pobreza si se mantiene la tendencia observada", group: "Escenarios y decisiones" , color: "#7a5bc7" },
  { key: "focalizacion", label: "Focalización de programas", sub: "A quién priorizar", icon: <Target size={18} />, title: "Focalización de programas sociales", desc: "Cuántos hogares pobres alcanza un programa según su cobertura", group: "Escenarios y decisiones" , color: "#2f8f5b" },
  { key: "confianza", label: "Confianza del modelo", sub: "¿Qué tan fiable es?", icon: <ShieldCheck size={18} />, title: "Confianza del modelo", desc: "Precisión, equidad entre grupos y factores que explican la pobreza", group: "Respaldo técnico" , color: "#0077b6" },
  { key: "glosario", label: "Glosario y método", sub: "Términos explicados", icon: <BookOpen size={18} />, title: "Glosario y metodología", desc: "Qué significa cada término y de dónde salen los datos", group: "Respaldo técnico" , color: "#c8901a" },
];

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const page = PAGES.find(x => x.key === p.get("p"))?.key ?? "resumen";
  const emp = Math.max(-25, Math.min(10, Number(p.get("emp") ?? 0) || 0));
  const prov = p.get("prov") && PROV_BY_CODE[p.get("prov")!] ? p.get("prov") : null;
  return { page, emp, prov };
}

const TOUR = [
  { t: "Bienvenido al Observatorio de Pobreza de Puno", d: "Este tablero muestra cuántos hogares están en pobreza monetaria en cada provincia de Puno, cómo ha cambiado desde 2017 y qué podría pasar a futuro. No necesita conocimientos técnicos." },
  { t: "Explore el mapa", d: "En «Mapa y provincias» haga clic en cualquier provincia para ver su detalle o agregarla a una comparación." },
  { t: "Pruebe escenarios", d: "En «Simulador de empleo» mueva el control: el mapa y las cifras se recalculan al instante usando las proyecciones del modelo." },
  { t: "Tome decisiones informadas", d: "«Pronóstico» muestra la tendencia hasta 2030 con su margen de error, y «Focalización» indica cuántos hogares pobres alcanzaría un programa social según su tamaño." },
  { t: "¿Dudas con un término?", d: "Las palabras subrayadas con puntos y los íconos «?» muestran una explicación. También puede abrir el Glosario en cualquier momento." },
];

/** Chakana (cruz andina escalonada): marca del observatorio. */
function Chakana() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M9 2h6v4h3v3h4v6h-4v3h-3v4H9v-4H6v-3H2V9h4V6h3z" opacity=".95" />
      <circle cx="12" cy="12" r="3" fill="#fffdfa" />
    </svg>
  );
}

export default function App() {
  const init = readHash();
  const [page, setPage] = useState<PageKey>(init.page);
  const [emp, setEmp] = useState(init.emp);
  const [prov, setProv] = useState<string | null>(init.prov);
  const [compare, setCompare] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const [tour, setTour] = useState<number | null>(() => { try { return localStorage.getItem("tour-visto") ? null : 0; } catch { return 0; } });

  useEffect(() => {
    const p = new URLSearchParams({ p: page, emp: String(emp), ...(prov ? { prov } : {}) });
    history.replaceState(null, "", "#" + p.toString());
  }, [page, emp, prov]);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); setMenu(false); }, [page]);
  // Menú móvil: Escape lo cierra y el foco vuelve al botón que lo abrió
  const menuBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!menu) { if (wasOpen.current) menuBtn.current?.focus(); wasOpen.current = false; return; }
    wasOpen.current = true;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu]);

  const closeTour = () => { setTour(null); try { localStorage.setItem("tour-visto", "1"); } catch { /* sin almacenamiento */ } };
  const store: Store = {
    emp, setEmp, prov, setProv, compare,
    toggleCompare: c => setCompare(xs => xs.includes(c) ? xs.filter(x => x !== c) : [...xs, c].slice(-4)),
    go: setPage,
  };
  const meta = PAGES.find(p => p.key === page)!;
  const groups = [...new Set(PAGES.map(p => p.group))];

  return (
    <Ctx.Provider value={store}>
      <div className="shell">
        <nav id="menu" className={`sidebar ${menu ? "open" : ""}`} aria-label="Secciones">
          <div className="logo">
            <div className="logo-mark"><Chakana /></div>
            <div><b>Observatorio de Pobreza</b><span>Región Puno · ENAHO 2017–2025</span></div>
            <button className="nav-close" onClick={() => setMenu(false)} aria-label="Cerrar menú"><X size={18} /></button>
          </div>
          <div className="nav-scroll">
            {groups.map(g => (
              <div key={g} style={{ display: "contents" }}>
                <div className="nav-label">{g}</div>
                {PAGES.filter(p => p.group === g).map(p => (
                  <button key={p.key} className="nav-item" style={{ "--c": p.color } as CSSProperties} aria-current={page === p.key ? "page" : undefined} onClick={() => setPage(p.key)}>
                    {page === p.key && <motion.span layoutId="nav-bg" className="nav-bg" transition={{ type: "spring", bounce: .2, duration: .45 }} />}
                    <span className="nav-ic">{p.icon}</span><span>{p.label}<small>{p.sub}</small></span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="sidebar-foot">
            Fuente: INEI – ENAHO 2017–2025. Modelo Ensemble (CatBoost + XGBoost + LightGBM).
          </div>
        </nav>
        <AnimatePresence>
          {menu && <motion.div className="scrim" aria-hidden="true" onClick={() => setMenu(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
        </AnimatePresence>

        <div>
          <header className="topbar">
            <div className="topbar-inner">
              <button ref={menuBtn} className="btn menu-btn" onClick={() => setMenu(m => !m)} aria-label="Abrir menú" aria-expanded={menu} aria-controls="menu"><Menu /></button>
              <motion.span key={page} className="page-ic" style={{ ["--c" as string]: meta.color }} initial={{ scale: .6, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", bounce: .45, duration: .6 }} aria-hidden="true">{meta.icon}</motion.span>
              <div><h1>{meta.title}</h1><p>{meta.desc}</p></div>
              <div className="topbar-actions">
                <button className="btn" onClick={() => setTour(0)}><HelpCircle /><span className="lbl">Guía rápida</span></button>
                <button className="btn" onClick={() => window.print()}><Printer /><span className="lbl">Imprimir / PDF</span></button>
              </div>
            </div>
          </header>
          <main className="content">
            <AnimatePresence mode="wait">
              <motion.div key={page} initial={{ opacity: 0, y: 16, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(2px)" }} transition={{ duration: .35, ease: [.22, 1, .36, 1] }}>
                {page === "resumen" && <Resumen />}
                {page === "territorio" && <Territorio />}
                {page === "simulador" && <Simulador />}
                {page === "pronostico" && <Pronostico />}
                {page === "focalizacion" && <Focalizacion />}
                {page === "confianza" && <Confianza />}
                {page === "glosario" && <Glosario />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <AnimatePresence>
        {tour !== null && (
          <motion.div className="tour" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={e => e.target === e.currentTarget && closeTour()}>
            <motion.div className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-t" key={tour} initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <div className="tour-dots">{TOUR.map((_, i) => <i key={i} className={i === tour ? "on" : ""} />)}</div>
              <h3 id="tour-t">{TOUR[tour].t}</h3>
              <p>{TOUR[tour].d}</p>
              <div className="row" style={{ marginTop: 18 }}>
                <button className="btn btn-ghost" onClick={closeTour}>Omitir</button>
                <span className="sp" />
                {tour > 0 && <button className="btn" onClick={() => setTour(tour - 1)}>Anterior</button>}
                {tour < TOUR.length - 1
                  ? <button className="btn btn-primary" onClick={() => setTour(tour + 1)} autoFocus>Siguiente</button>
                  : <button className="btn btn-primary" onClick={closeTour} autoFocus>Empezar</button>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
