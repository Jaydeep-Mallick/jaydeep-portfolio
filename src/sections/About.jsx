/*
 * About — Everswap-style section overlay
 * Everswap "Made for EVERyone" section: LPs/Borrowers/Traders columns
 *
 * Portfolio adaptation:
 *   ABOUT ME.     ← left column, giant heading
 *   [bio]         ← right, body text
 *   [skills]      ← right, flat tags
 *   [meta]        ← right, key facts
 */
import { portfolioConfig } from "../config/portfolio";

const SKILLS = ["React", "Python", "SQL", "GenAI", "Figma", "Node.js", "Tailwind", "JavaScript", "Vite", "HTML5"];

export default function About() {
  const { bio, location } = portfolioConfig.personal;

  return (
    <div style={{
      width: "100%", height: "100%",
      display: "flex", alignItems: "center", justifyContent: "center",
      position: "relative",
    }}>
      <div className="ev-vignette-strong" aria-hidden="true" />

      <div style={{
        position: "relative", zIndex: 1,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "clamp(2rem, 6vw, 6rem)",
        padding: "0 clamp(2rem, 7vw, 7rem)",
        width: "100%", maxWidth: "1100px",
        alignItems: "center",
      }}>
        {/* Left — giant ABOUT ME. */}
        <div>
          <div style={{ overflow: "hidden" }}>
            <h2 className="ev-section" style={{ margin: 0 }}>About</h2>
          </div>
          <div style={{ overflow: "hidden" }}>
            <span className="ev-section" style={{ color: "#818cf8" }}>Me.</span>
          </div>
        </div>

        {/* Right — bio, skills, meta with dark transparent background */}
        <div style={{ 
          display: "flex", 
          flexDirection: "column", 
          gap: "1.8rem",
          background: "rgba(0, 0, 8, 0.72)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          border: "1px solid rgba(248, 247, 242, 0.06)",
          padding: "clamp(1.5rem, 3.5vw, 2.5rem)",
          borderRadius: "4px",
          boxShadow: "0 24px 50px rgba(0,0,0,0.4)",
          margin: "1.5rem 0"
        }}>
          {/* Bio */}
          <p style={{
            fontFamily: "'Inter',sans-serif",
            fontWeight: 300,
            fontSize: "clamp(0.78rem, 1vw, 0.9rem)",
            lineHeight: 1.75,
            color: "rgba(248,247,242,0.68)",
            margin: 0,
          }}>
            {bio}
          </p>

          {/* Skills */}
          <div>
            <div className="ev-label" style={{ marginBottom: "0.8rem" }}>Technologies</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {SKILLS.map(s => (
                <span key={s} style={{
                  fontFamily: "'Space Mono',monospace",
                  fontSize: "8px", letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  padding: "0.35rem 0.7rem",
                  border: "1px solid rgba(248,247,242,0.16)",
                  color: "rgba(248,247,242,0.58)",
                  borderRadius: "2px",
                }}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Key facts */}
          <div style={{
            paddingTop: "1rem",
            borderTop: "1px solid rgba(248,247,242,0.06)",
            display: "flex", flexDirection: "column", gap: "0.4rem",
          }}>
            {[
              ["Location", location],
              ["Institute", "NIAT · B.Tech CSE"],
              ["Focus",    "Generative AI · Frontend"],
              ["Status",  "Open to opportunities"],
            ].map(([lbl, val]) => (
              <div key={lbl} style={{ display: "flex", gap: "1.5rem", alignItems: "baseline" }}>
                <span className="ev-label" style={{ minWidth: "5rem" }}>{lbl}</span>
                <span style={{
                  fontFamily: "'Space Mono',monospace",
                  fontSize: "9px", letterSpacing: "0.1em",
                  color: "rgba(248,247,242,0.48)",
                }}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
