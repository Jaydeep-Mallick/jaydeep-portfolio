/**
 * ScrollBar — Everswap-exact right-edge scroll progress bar
 *
 * Everswap: <div id="scroll-indicator"><div id="scroll-indicator__bar"></div></div>
 * - 2px wide, fixed right edge, full height
 * - Inner bar grows from top, scaleY driven by scroll progress
 */

import { useEffect, useRef } from "react";

export default function ScrollBar() {
  const barRef = useRef(null);

  useEffect(() => {
    let raf;
    const tick = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const progress = window.scrollY / max;
      if (barRef.current) {
        barRef.current.style.transform = `scaleY(${progress})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        right: 0, top: 0, bottom: 0,
        width: "2px",
        background: "rgba(248,247,242,0.05)",
        zIndex: 60,
        pointerEvents: "none",
      }}
    >
      <div
        ref={barRef}
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0, height: "100%",
          background: "#F8F7F2",
          transformOrigin: "top",
          transform: "scaleY(0)",
          willChange: "transform",
        }}
      />
    </div>
  );
}
