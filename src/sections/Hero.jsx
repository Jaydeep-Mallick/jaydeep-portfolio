/*
 * Hero — Everswap-style
 * Everswap hero: kicker ("DeFi at Peak."), giant title ("EverSwap"), subtitle ("Scroll to start")
 *
 * Portfolio adaptation:
 *   < Gen AI Developer />        ← kicker
 *   JAYDEEP                      ← huge
 *   MALLICK                      ← huge, accent
 *   Scroll to explore ↓          ← subtitle
 */
import { portfolioConfig } from "../config/portfolio";

export default function Hero() {
  const { name } = portfolioConfig.personal;
  const [first, ...rest] = name.split(" ");
  const last = rest.join(" ");

  return (
    <div style={{
      width: "100%", height: "100%",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      position: "relative",
    }}>
      {/* Vignette */}
      <div className="ev-vignette" aria-hidden="true" />

      {/* Content */}
      <div style={{
        position: "relative", zIndex: 1,
        display: "flex", flexDirection: "column",
        alignItems: "center", textAlign: "center",
        padding: "0 1.5rem",
      }}>
        {/* Kicker — Everswap uses "DeFi at Peak." */}
        <div className="ev-kicker" style={{ marginBottom: "2rem" }}>
          &lt; Gen AI Developer /&gt;
        </div>

        {/* Giant name — two lines like EverSwap */}
        <div style={{ lineHeight: 0, marginBottom: "0.08em" }}>
          <h1 className="ev-hero" style={{ margin: 0 }}>{first}</h1>
        </div>
        <div style={{ lineHeight: 0, marginBottom: "3rem" }}>
          <span className="ev-hero" style={{ color: "#818cf8" }}>{last}</span>
        </div>

        {/* Subtitle — Everswap uses "Scroll to start" */}
        <div className="ev-label">Scroll to explore</div>
      </div>

      {/* Scroll cue */}
      <div style={{
        position: "absolute", bottom: "2.5rem",
        left: "50%", transform: "translateX(-50%)",
        display: "flex", flexDirection: "column",
        alignItems: "center", gap: "0.6rem",
      }}>
        <div
          className="ev-scroll-cue"
          style={{ width: "1px", height: "40px",
            background: "linear-gradient(to bottom, rgba(248,247,242,0.5), transparent)" }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}