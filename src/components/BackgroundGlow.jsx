import { useEffect, useRef } from "react";
import Interactive3DScene from "./Interactive3DScene";

/**
 * BackgroundGlow — Solar System Nebula Atmosphere
 *
 * 4 section "nebula" layers that cross-fade as you scroll:
 *  Hero     → warm gold corona  (near the sun)
 *  Projects → orange-red nebula (inner solar system)
 *  About    → cool blue nebula  (outer planets)
 *  Contact  → teal-earth nebula (home planet)
 *
 * Zero React re-renders — pure RAF + CSS transition.
 */

const SCENES = [
  {
    id: "bg-s-hero",
    section: "home",
    // Space view — deep indigo from orbit
    gradient:
      "radial-gradient(ellipse 90% 70% at 18% 30%, rgba(20,60,180,0.10) 0%, rgba(56,189,248,0.04) 55%, transparent 75%)," +
      "radial-gradient(ellipse 55% 45% at 80% 72%, rgba(129,140,248,0.05) 0%, transparent 55%)",
  },
  {
    id: "bg-s-projects",
    section: "projects",
    // Ocean approach — blue-teal
    gradient:
      "radial-gradient(ellipse 80% 65% at 75% 40%, rgba(4,90,180,0.12) 0%, rgba(20,184,166,0.05) 50%, transparent 72%)," +
      "radial-gradient(ellipse 50% 40% at 12% 70%, rgba(56,189,248,0.06) 0%, transparent 55%)",
  },
  {
    id: "bg-s-about",
    section: "about",
    // Continental view — teal/forest
    gradient:
      "radial-gradient(ellipse 85% 65% at 48% 35%, rgba(6,80,120,0.10) 0%, rgba(20,184,166,0.06) 50%, transparent 72%)," +
      "radial-gradient(ellipse 45% 50% at 14% 80%, rgba(20,184,166,0.05) 0%, transparent 55%)",
  },
  {
    id: "bg-s-contact",
    section: "contact",
    // Surface/horizon — atmospheric blue
    gradient:
      "radial-gradient(ellipse 78% 60% at 30% 60%, rgba(30,100,200,0.12) 0%, rgba(56,189,248,0.06) 50%, transparent 72%)," +
      "radial-gradient(ellipse 50% 45% at 80% 20%, rgba(20,184,166,0.05) 0%, transparent 55%)",
  },
];

export default function BackgroundGlow() {
  const mouseGlowRef = useRef(null);

  /* ── Scene opacity driven by section proximity ── */
  useEffect(() => {
    let rafId;
    const tick = () => {
      const centerY = window.scrollY + window.innerHeight * 0.5;
      SCENES.forEach(({ id, section }) => {
        const sec   = document.getElementById(section);
        const layer = document.getElementById(id);
        if (!sec || !layer) return;
        const secCenter = sec.offsetTop + sec.offsetHeight * 0.5;
        const dist      = Math.abs(centerY - secCenter);
        const fade      = window.innerHeight * 1.5;
        layer.style.opacity = Math.max(0, Math.min(1, 1 - dist / fade));
      });
    };
    const onScroll = () => { rafId = requestAnimationFrame(tick); };
    window.addEventListener("scroll", onScroll, { passive: true });
    tick();
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(rafId); };
  }, []);

  /* ── Mouse-follow solar glow ── */
  useEffect(() => {
    const glow = mouseGlowRef.current;
    if (!glow) return;
    let mx = 0, my = 0, cx = 0, cy = 0, animId;
    const onMouse = (e) => { mx = e.clientX; my = e.clientY; };
    window.addEventListener("mousemove", onMouse);
    const update = () => {
      cx += (mx - cx) * 0.06;
      cy += (my - cy) * 0.06;
      glow.style.transform = `translate3d(${cx - 320}px, ${cy - 320}px, 0)`;
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => { window.removeEventListener("mousemove", onMouse); cancelAnimationFrame(animId); };
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none z-0"
      style={{ background: "radial-gradient(ellipse 100% 80% at 50% 0%, #00001e 0%, #000008 55%, #000004 100%)" }}
      aria-hidden="true"
    >
      {/* ── Solar System 3D canvas ── */}
      <Interactive3DScene />

      {/* ── Section nebula layers ── */}
      {SCENES.map(({ id, gradient }) => (
        <div
          key={id}
          id={id}
          className="absolute inset-0 scene-layer"
          style={{ background: gradient, opacity: 0 }}
        />
      ))}

      {/* ── Orbital grid overlay ── */}
      <div className="absolute inset-0 grid-bg opacity-[0.55]" />

      {/* ── Floating nebula blobs ── */}
      <div
        className="absolute top-[6%] left-[3%] w-96 h-96 rounded-full blur-[140px] animate-float-slow"
        style={{ background: "rgba(129,140,248,0.05)" }}
      />
      <div
        className="absolute bottom-[14%] right-[4%] w-[500px] h-[500px] rounded-full blur-[160px] animate-float-medium"
        style={{ background: "rgba(56,189,248,0.04)" }}
      />
      <div
        className="absolute top-[48%] left-[42%] -translate-x-1/2 w-[600px] h-[280px] rounded-full blur-[180px] animate-pulse-glow"
        style={{ background: "rgba(56,189,248,0.03)" }}
      />

      {/* ── Scanlines ── */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "linear-gradient(rgba(129,140,248,0.012) 50%, transparent 50%)",
          backgroundSize: "100% 3px",
          opacity: 0.5,
        }}
      />

      {/* ── Mouse-follow solar glow ── */}
      <div
        ref={mouseGlowRef}
        className="absolute top-0 left-0 w-[640px] h-[640px] rounded-full pointer-events-none blur-[110px]"
        style={{
          background: "radial-gradient(circle, rgba(129,140,248,0.15) 0%, rgba(56,189,248,0.05) 40%, transparent 70%)",
          opacity: 0.5,
          willChange: "transform",
        }}
      />
    </div>
  );
}
