import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import CustomCursor from "./components/CustomCursor";
import SiteNav from "./components/Navbar";
import ScrollBar from "./components/ScrollHUD";
import SolarSequenceBackground from "./components/SolarSequenceBackground";
import Hero from "./sections/Hero";
import Projects from "./sections/Projects";
import About from "./sections/About";
import Contact from "./sections/Contact";

/*
 * Everswap-exact architecture:
 *
 *   body: 500vh tall  ← the "scroll space"
 *   canvas: fixed     ← 3D Earth, z=0
 *   sections: fixed   ← 4 overlays, z=10, opacity driven by scrollY
 *   nav/hud: fixed    ← z=50+
 *
 * A single RAF reads window.scrollY and updates:
 *   1. Section opacity (crossfade at scroll thirds)
 *   2. Nothing else — Earth reads scrollY itself
 *
 * Scroll territory per section (out of 500vh total):
 *   Hero:     0  – 125vh   (peaks at 0)
 *   Projects: 125 – 250vh  (peaks at 125vh)
 *   About:    250 – 375vh  (peaks at 250vh)
 *   Contact:  375 – 500vh  (peaks at 375vh)
 *
 * With 5 pages of scroll (page = window.innerHeight), each section
 * occupies 1.25 pages. Progress = scrollY / maxScroll, so sectionProgress
 * goes 0 → 3 across the full scroll range.
 */

const PAGE_COUNT = 5; // total body height = 5 * 100vh

/* ── Minimal preloader ──────────────────────────────────────── */
function Preloader({ pct }) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "#000008",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        gap: "2rem",
      }}
    >
      {/* Logo */}
      <div style={{ textAlign: "center" }}>
        <div style={{
          fontFamily: "'Space Grotesk',sans-serif",
          fontWeight: 900, fontSize: "3rem",
          letterSpacing: "-0.05em", color: "#F8F7F2",
          lineHeight: 1,
        }}>
          J<span style={{ color: "#818cf8" }}>M</span>
        </div>
      </div>

      {/* Slim progress bar — Everswap style */}
      <div style={{ width: "160px", height: "1px", background: "rgba(248,247,242,0.08)" }}>
        <div style={{
          height: "100%", width: `${pct}%`,
          background: "linear-gradient(to right, #818cf8, #38bdf8)",
          transition: "width 0.05s linear",
        }} />
      </div>

      {/* Percent */}
      <span style={{
        fontFamily: "'Space Mono',monospace",
        fontSize: "10px", letterSpacing: "0.3em",
        color: "rgba(129,140,248,0.4)",
      }}>
        {Math.round(pct).toString().padStart(3, "0")}%
      </span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════ */
export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [preloadPct, setPreloadPct] = useState(0);

  // When preloading reaches 100%, trigger setLoaded(true) after a brief delay
  useEffect(() => {
    if (preloadPct >= 100) {
      const timer = setTimeout(() => {
        setLoaded(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [preloadPct]);

  /* Refs to each section overlay — we update opacity directly in RAF */
  const overlayRefs = useRef([null, null, null, null]);

  /*
   * Single RAF: reads scrollY, updates section opacities.
   * We DON'T use React state here — direct DOM for 60fps.
   *
   * sp = sectionProgress = scrollNorm × 3  (0→3)
   * opacity_i = clamp(1 - |sp - i| / 0.5, 0, 1)
   *
   * This gives each section a visibility window of ±0.5 section-widths.
   * Sections fully visible at their index, invisible 0.5 away.
   */
  useEffect(() => {
    if (!loaded) return;

    let raf;
    const tick = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const norm = window.scrollY / max;
      const sp = norm * 3; // 0 → 3

      overlayRefs.current.forEach((el, i) => {
        if (!el) return;
        const dist = Math.abs(sp - i);
        const opacity = Math.max(0, 1 - dist / 0.48);
        el.style.opacity = String(opacity);
        el.style.pointerEvents = opacity > 0.2 ? "auto" : "none";
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loaded]);

  return (
    <>
      {/* ── 1. Fixed sequence canvas — always at z=0 ── */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0 }}>
        <SolarSequenceBackground
          onProgress={(pct) => setPreloadPct(pct)}
          onLoaded={() => setPreloadPct(100)}
        />
      </div>

      {/* ── 2. Film grain ── */}
      <div className="film-grain" aria-hidden="true" />

      {/* ── 3. Section overlays — all fixed, opacity driven by RAF ── */}
      {loaded && (
        <>
          {/* Hero — index 0 (starts visible) */}
          <div
            ref={el => { overlayRefs.current[0] = el; }}
            className="ev-section-overlay"
            style={{ opacity: 1 }}
          >
            <Hero />
          </div>

          {/* Projects — index 1 */}
          <div
            ref={el => { overlayRefs.current[1] = el; }}
            className="ev-section-overlay"
            style={{ opacity: 0, pointerEvents: "none" }}
          >
            <Projects />
          </div>

          {/* About — index 2 */}
          <div
            ref={el => { overlayRefs.current[2] = el; }}
            className="ev-section-overlay"
            style={{ opacity: 0, pointerEvents: "none" }}
          >
            <About />
          </div>

          {/* Contact — index 3 */}
          <div
            ref={el => { overlayRefs.current[3] = el; }}
            className="ev-section-overlay"
            style={{ opacity: 0, pointerEvents: "none" }}
          >
            <Contact />
          </div>
        </>
      )}

      {/* ── 4. Persistent UI ── */}
      {loaded && (
        <>
          <CustomCursor />
          <SiteNav overlayRefs={overlayRefs} />
          <ScrollBar />
        </>
      )}

      {/* ── 5. Preloader ── */}
      <AnimatePresence>
        {!loaded && (
          <motion.div key="pre" exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <Preloader pct={preloadPct} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 6. Scroll spacer — creates scroll territory ── */}
      {/* 500vh total; sections activated at 0%, 33%, 67%, 100% of maxScroll */}
      <div
        style={{ height: `${PAGE_COUNT * 100}vh` }}
        id="scroll-space"
        aria-hidden="true"
      />
    </>
  );
}
