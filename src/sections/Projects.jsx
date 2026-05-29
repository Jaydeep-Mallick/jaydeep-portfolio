/*
 * Projects — Everswap-style section overlay
 * Everswap "One Pool" section: big heading + description + list items
 *
 * Portfolio adaptation: MISSIONS heading + numbered project list
 */
import { useState } from "react";
import { portfolioConfig } from "../config/portfolio";

export default function Projects() {
  const { projects } = portfolioConfig;

  return (
    <div style={{
      width: "100%", height: "100%",
      display: "flex", flexDirection: "column",
      alignItems: "flex-start", justifyContent: "center",
      position: "relative",
    }}>
      <div className="ev-vignette-strong" aria-hidden="true" />

      <div style={{
        position: "relative", zIndex: 1,
        padding: "0 clamp(2rem, 8vw, 8rem)",
        width: "100%", maxWidth: "900px",
      }}>
        {/* Section kicker — Everswap style */}
        <div className="ev-kicker" style={{ marginBottom: "1.2rem" }}>
          Selected Work
        </div>

        {/* Giant heading */}
        <h2 className="ev-section" style={{ margin: "0 0 3rem 0" }}>
          Projects
        </h2>

        {/* Project list — clean numbered rows */}
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {projects.map((p, i) => (
            <ProjectRow key={p.id} project={p} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ProjectRow({ project, index }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex", alignItems: "baseline",
        gap: "clamp(1rem, 3vw, 3rem)",
        padding: "1.4rem 0",
        borderTop: "1px solid rgba(248,247,242,0.07)",
        cursor: "default",
        transition: "border-color 0.25s",
        borderColor: hovered ? "rgba(248,247,242,0.18)" : "rgba(248,247,242,0.07)",
      }}
    >
      {/* Number */}
      <span style={{
        fontFamily: "'Space Grotesk',sans-serif",
        fontWeight: 900,
        fontSize: "clamp(1rem, 2vw, 1.6rem)",
        color: hovered ? "#818cf8" : "rgba(248,247,242,0.12)",
        letterSpacing: "-0.03em",
        minWidth: "2ch",
        transition: "color 0.25s",
        flexShrink: 0,
      }}>
        {String(index + 1).padStart(2, "0")}
      </span>

      {/* Title + tags */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontFamily: "'Space Grotesk',sans-serif",
          fontWeight: 900,
          fontSize: "clamp(1.1rem, 2.5vw, 2rem)",
          letterSpacing: "-0.035em",
          textTransform: "uppercase",
          color: hovered ? "#F8F7F2" : "rgba(248,247,242,0.65)",
          transition: "color 0.25s",
          lineHeight: 1,
          marginBottom: "0.4rem",
        }}>
          {project.title}
        </div>
        <div style={{
          fontFamily: "'Space Mono',monospace",
          fontSize: "9px",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: "rgba(248,247,242,0.22)",
        }}>
          {project.tags.slice(0, 4).join(" · ")}
        </div>
      </div>

      {/* Links */}
      <div style={{
        display: "flex", gap: "1.5rem", alignItems: "center", flexShrink: 0,
      }}>
        <a
          href={project.liveUrl} target="_blank" rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          style={{
            fontFamily: "'Space Mono',monospace",
            fontSize: "8px", letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: hovered ? "#818cf8" : "rgba(248,247,242,0.2)",
            textDecoration: "none",
            transition: "color 0.2s",
          }}
        >
          Live ↗
        </a>
        <a
          href={project.githubUrl} target="_blank" rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          style={{
            fontFamily: "'Space Mono',monospace",
            fontSize: "8px", letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: hovered ? "#38bdf8" : "rgba(248,247,242,0.15)",
            textDecoration: "none",
            transition: "color 0.2s",
          }}
        >
          Code ↗
        </a>
      </div>
    </div>
  );
}
