import { useEffect, useRef, useState } from "react";
import bgMusicSrc from "../audio/mixkit-relax-beat-292.mp3";

/*
 * SiteNav — Everswap-exact left navigation
 *
 * Everswap's nav: fixed left-center, 5 items (sections),
 * each item is a diamond-shaped SVG icon. Active item is
 * highlighted, inactive items are dimmed.
 *
 * We replicate this exactly:
 *  - Fixed left edge, vertical center
 *  - 4 items (Home, Missions, Profile, Contact)
 *  - Each is an SVG diamond (up+down chevron = 4 arrows converging)
 *  - Active = bright white, inactive = dim
 *  - Hover shows section label
 *  - Click scrolls to that section's territory
 *
 * "Active" detection: since sections are fixed overlays (no scroll position
 * tied to section IDs), we derive active section from scrollY / maxScroll.
 */

const SECTIONS = [
  { label: "Home",     scrollFraction: 0      },
  { label: "Projects", scrollFraction: 1 / 3  },
  { label: "Profile",  scrollFraction: 2 / 3  },
  { label: "Contact",  scrollFraction: 1      },
];

/* Everswap-exact diamond nav icon — two chevrons forming a diamond */
function DiamondIcon({ active }) {
  const dim   = active ? "rgba(248,247,242,0.9)"  : "rgba(248,247,242,0.18)";
  const glow  = active ? "0 0 6px rgba(129,140,248,0.7)" : "none";

  return (
    <svg
      width="20" height="21" viewBox="0 0 20 21" fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: glow }}
      aria-hidden="true"
    >
      {/* Top chevron — path-up */}
      <path
        d="M2.926 9.493C2.977 9.493 3.026 9.473 3.063 9.438L9.863 2.983C9.941 2.91 10.062 2.91 10.139 2.983L16.939 9.438C16.976 9.473 17.025 9.493 17.076 9.493H19.123L19.562 9.076L10.139 0.131C10.062 0.057 9.941 0.057 9.863 0.131L0.44 9.076L0.879 9.493H2.926Z"
        fill={dim}
      />
      {/* Center diamond */}
      <rect
        width="4.2" height="4.2" rx="0.2"
        transform="matrix(-0.707107 0.707107 0.707107 0.707107 10 7.619)"
        fill={active ? "#818cf8" : dim}
      />
      {/* Bottom chevron — path-down */}
      <path
        d="M3.062 11.555C3.025 11.52 2.976 11.5 2.925 11.5H0.881L0.441 11.918L9.863 20.863C9.94 20.937 10.061 20.937 10.138 20.863L19.56 11.918L19.119 11.5H17.076C17.025 11.5 16.976 11.52 16.938 11.555L10.138 18.011C10.061 18.085 9.94 18.085 9.863 18.011L3.062 11.555Z"
        fill={dim}
      />
    </svg>
  );
}


export default function SiteNav({ overlayRefs }) {
  const dotsRef = useRef([]);
  const labelsRef = useRef([]);

  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem("portfolio-sound-muted") !== "false";
  });

  const [isSoundHovered, setIsSoundHovered] = useState(false);

  const bgAudioRef = useRef(null);

  // Instantiate background audio once on mount
  useEffect(() => {
    bgAudioRef.current = new Audio(bgMusicSrc);
    bgAudioRef.current.loop = true;
    bgAudioRef.current.volume = 0.35; // soft ambient level
    bgAudioRef.current.preload = "auto";
    
    return () => {
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
        bgAudioRef.current = null;
      }
    };
  }, []);

  // Sync background music play state and handle browser autoplay restrictions
  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;

    let playOnInteract;

    if (!isMuted) {
      audio.play().catch(err => {
        console.warn("Background music autoplay prevented, waiting for interaction:", err);
        playOnInteract = () => {
          audio.play().catch(e => console.warn("Failed to play bg audio on interaction:", e));
          window.removeEventListener("click", playOnInteract);
          window.removeEventListener("scroll", playOnInteract);
        };
        window.addEventListener("click", playOnInteract);
        window.addEventListener("scroll", playOnInteract);
      });
    } else {
      audio.pause();
    }

    return () => {
      if (playOnInteract) {
        window.removeEventListener("click", playOnInteract);
        window.removeEventListener("scroll", playOnInteract);
      }
    };
  }, [isMuted]);

  const isMutedRef = useRef(isMuted);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  /* RAF: drive active indicator from scrollY */
  useEffect(() => {
    let raf;
    const tick = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const norm = window.scrollY / max;
      const sp = norm * 3; // 0→3
      const active = Math.round(sp);

      dotsRef.current.forEach((el, i) => {
        if (!el) return;
        el.setAttribute("data-active", i === active ? "true" : "false");
      });

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const scrollTo = (fraction) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: max * fraction, behavior: "smooth" });
  };

  const toggleMute = (e) => {
    if (e && typeof e.stopPropagation === "function") {
      e.stopPropagation();
    }
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    localStorage.setItem("portfolio-sound-muted", String(nextMuted));
    
    if (bgAudioRef.current) {
      if (!nextMuted) {
        bgAudioRef.current.play().catch(err => {
          console.warn("Synchronous play failed:", err);
        });
      } else {
        bgAudioRef.current.pause();
      }
    }
  };

  return (
    <>
      {/* ── Top-left logo ── */}
      <div style={{
        position: "fixed", top: 28, left: 28, zIndex: 50,
        fontFamily: "'Space Grotesk',sans-serif",
        fontWeight: 900, fontSize: "1.5rem",
        letterSpacing: "-0.05em", color: "#F8F7F2",
        lineHeight: 1, userSelect: "none",
      }}>
        <button
          onClick={() => scrollTo(0)}
          aria-label="Scroll to top"
          style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "inherit", font: "inherit" }}
        >
          J<span style={{ color: "#818cf8" }}>M</span>
        </button>
      </div>

      {/* ── Left nav rail — Everswap diamond icons ── */}
      <nav
        style={{
          position: "fixed",
          left: 28, top: "50%",
          transform: "translateY(-50%)",
          zIndex: 50,
          display: "flex", flexDirection: "column", alignItems: "center",
          gap: 0,
        }}
        aria-label="Section navigation"
      >
        {SECTIONS.map((sec, i) => (
          <div
            key={sec.label}
            style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
          >
            {/* Connector line above (not first) */}
            {i > 0 && (
              <div style={{
                width: "1px", height: "24px",
                background: "rgba(248,247,242,0.06)",
              }} aria-hidden="true" />
            )}

            {/* Icon button + hover label */}
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <button
                ref={el => { dotsRef.current[i] = el; }}
                onClick={() => scrollTo(sec.scrollFraction)}
                aria-label={`Navigate to ${sec.label}`}
                data-active={i === 0 ? "true" : "false"}
                style={{
                  background: "none", border: "none", padding: "4px",
                  cursor: "pointer", lineHeight: 0, display: "block",
                  transition: "opacity 0.2s",
                }}
                /* Re-render icon based on data-active attribute via CSS is tricky,
                   so we use a wrapper approach */
              >
                <NavIcon index={i} dotsRef={dotsRef} />
              </button>

              {/* Hover label */}
              <div style={{
                position: "absolute", left: "calc(100% + 10px)",
                fontFamily: "'Space Mono',monospace",
                fontSize: "8px", letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "rgba(248,247,242,0.35)",
                whiteSpace: "nowrap",
                pointerEvents: "none",
                opacity: 0,
                transform: "translateX(-4px)",
                transition: "opacity 0.2s, transform 0.2s",
              }}
                ref={el => { labelsRef.current[i] = el; }}
              >
                {sec.label}
              </div>
            </div>
          </div>
        ))}
      </nav>

      {/* ── Top-right controls ── */}
      <div style={{
        position: "fixed", top: 28, right: 28, zIndex: 50,
        display: "flex", alignItems: "center", gap: "2.2rem",
      }}>
        {/* Sound Toggle Switch */}
        <button
          onClick={toggleMute}
          onMouseEnter={() => setIsSoundHovered(true)}
          onMouseLeave={() => setIsSoundHovered(false)}
          aria-label={isMuted ? "Unmute sounds" : "Mute sounds"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.65rem",
            backgroundColor: isSoundHovered ? "rgba(0, 0, 8, 0.72)" : "rgba(0, 0, 8, 0.5)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            border: `1px solid ${isSoundHovered ? "rgba(248, 247, 242, 0.15)" : "rgba(248, 247, 242, 0.05)"}`,
            borderRadius: "20px",
            padding: "5px 11px",
            cursor: "pointer",
            outline: "none",
            userSelect: "none",
            transition: "background-color 0.2s, border-color 0.2s",
          }}
        >
          <span style={{
            fontFamily: "'Space Mono',monospace",
            fontSize: "9px",
            letterSpacing: "0.24em",
            textTransform: "uppercase",
            color: isMuted 
              ? (isSoundHovered ? "rgba(248,247,242,0.5)" : "rgba(248,247,242,0.22)") 
              : (isSoundHovered ? "#a5b4fc" : "#818cf8"),
            transition: "color 0.3s",
          }}>
            SOUND
          </span>
          <div style={{
            position: "relative",
            width: "28px",
            height: "14px",
            borderRadius: "7px",
            backgroundColor: isMuted ? "rgba(248,247,242,0.08)" : "rgba(129,140,248,0.3)",
            border: `1px solid ${isMuted 
              ? (isSoundHovered ? "rgba(248,247,242,0.3)" : "rgba(248,247,242,0.12)") 
              : (isSoundHovered ? "#a5b4fc" : "#818cf8")}`,
            transition: "background-color 0.3s, border-color 0.3s",
          }}>
            <div style={{
              position: "absolute",
              top: "1px",
              left: isMuted ? "1px" : "15px",
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              backgroundColor: isMuted 
                ? (isSoundHovered ? "rgba(248,247,242,0.6)" : "rgba(248,247,242,0.35)") 
                : "#F8F7F2",
              boxShadow: isMuted ? "none" : "0 0 4px rgba(129,140,248,0.8)",
              transition: "left 0.3s cubic-bezier(0.25, 1, 0.5, 1), background-color 0.3s, box-shadow 0.3s",
            }} />
          </div>
        </button>

        {/* Hail */}
        <a
          href="mailto:jaydeepmallick40@gmail.com"
          aria-label="Email contact"
          style={{
            fontFamily: "'Space Mono',monospace",
            fontSize: "9px", letterSpacing: "0.24em",
            textTransform: "uppercase",
            color: "rgba(248,247,242,0.28)",
            textDecoration: "none",
            transition: "color 0.2s",
          }}
          onMouseEnter={e => e.currentTarget.style.color = "#818cf8"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(248,247,242,0.28)"}
        >
          Hail ↗
        </a>
      </div>
    </>
  );
}

/* Separate component so it re-reads data-active via a RAF-driven effect */
function NavIcon({ index, dotsRef }) {
  const svgRef = useRef(null);
  const pathUpRef = useRef(null);
  const centerRef = useRef(null);
  const pathDownRef = useRef(null);

  useEffect(() => {
    let raf;
    const tick = () => {
      const btn = dotsRef.current[index];
      const isActive = btn?.getAttribute("data-active") === "true";
      const dim   = isActive ? "rgba(248,247,242,0.9)"  : "rgba(248,247,242,0.18)";
      const cFill = isActive ? "#818cf8" : dim;
      if (pathUpRef.current)   pathUpRef.current.setAttribute("fill", dim);
      if (centerRef.current)   centerRef.current.setAttribute("fill", cFill);
      if (pathDownRef.current) pathDownRef.current.setAttribute("fill", dim);
      if (svgRef.current) {
        svgRef.current.style.filter = isActive ? "drop-shadow(0 0 4px rgba(129,140,248,0.6))" : "none";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, dotsRef]);

  return (
    <svg ref={svgRef} width="20" height="21" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path ref={pathUpRef}
        d="M2.926 9.493C2.977 9.493 3.026 9.473 3.063 9.438L9.863 2.983C9.941 2.91 10.062 2.91 10.139 2.983L16.939 9.438C16.976 9.473 17.025 9.493 17.076 9.493H19.123L19.562 9.076L10.139 0.131C10.062 0.057 9.941 0.057 9.863 0.131L0.44 9.076L0.879 9.493H2.926Z"
        fill="rgba(248,247,242,0.18)"
      />
      <rect ref={centerRef}
        width="4.2" height="4.2" rx="0.2"
        transform="matrix(-0.707107 0.707107 0.707107 0.707107 10 7.619)"
        fill="rgba(248,247,242,0.18)"
      />
      <path ref={pathDownRef}
        d="M3.062 11.555C3.025 11.52 2.976 11.5 2.925 11.5H0.881L0.441 11.918L9.863 20.863C9.94 20.937 10.061 20.937 10.138 20.863L19.56 11.918L19.119 11.5H17.076C17.025 11.5 16.976 11.52 16.938 11.555L10.138 18.011C10.061 18.085 9.94 18.085 9.863 18.011L3.062 11.555Z"
        fill="rgba(248,247,242,0.18)"
      />
    </svg>
  );
}
