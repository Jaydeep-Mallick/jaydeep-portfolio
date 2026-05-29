import { useState } from "react";
import { Send, Check } from "lucide-react";
import confetti from "canvas-confetti";
import emailjs from "@emailjs/browser";
import { portfolioConfig } from "../config/portfolio";

export default function Contact() {
  const { email, socials } = portfolioConfig.personal;
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle, sending, success, error

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setStatus("sending");

    const { serviceId, templateId, publicKey } = portfolioConfig.emailjs;

    const templateParams = {
      name: formData.name,
      email: formData.email,
      message: formData.message,
      title: `Portfolio Contact from ${formData.name}`,
      time: new Date().toLocaleString(),
      from_name: formData.name,
      reply_to: formData.email,
      to_name: portfolioConfig.personal.name,
    };

    if (
      serviceId === "YOUR_SERVICE_ID" || 
      templateId === "YOUR_TEMPLATE_ID" || 
      !publicKey || 
      publicKey === "YOUR_PUBLIC_KEY"
    ) {
      // Simulation mode if keys are not configured
      console.warn("EmailJS credentials not set, simulating dispatch...");
      setTimeout(() => {
        setStatus("success");
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#818cf8", "#38bdf8", "#ffffff"]
        });
        setFormData({ name: "", email: "", message: "" });
        setTimeout(() => setStatus("idle"), 5000);
      }, 1200);
      return;
    }

    emailjs.send(serviceId, templateId, templateParams, publicKey)
      .then(() => {
        setStatus("success");
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#818cf8", "#38bdf8", "#ffffff"]
        });
        setFormData({ name: "", email: "", message: "" });
        setTimeout(() => setStatus("idle"), 5000);
      })
      .catch((error) => {
        console.error("EmailJS dispatch failed:", error);
        setStatus("error");
        setTimeout(() => setStatus("idle"), 5000);
      });
  };

  return (
    <div style={{
      width: "100%", height: "100%",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      position: "relative",
    }}>
      <div className="ev-vignette-strong" aria-hidden="true" />

      {/* Responsive layout container */}
      <div className="ev-contact-container" style={{ position: "relative", zIndex: 1 }}>
        
        {/* Left Column: Direct Info & Socials */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div className="ev-kicker" style={{ marginBottom: "1.5rem" }}>
            Get in touch
          </div>
          <h2 className="ev-contact" style={{ margin: "0 0 2rem 0" }}>
            Hello<span style={{ color: "#818cf8" }}>.</span>
          </h2>
          
          <a
            href={`mailto:${email}`}
            style={{
              fontFamily: "'Space Grotesk',sans-serif",
              fontWeight: 500,
              fontSize: "clamp(0.9rem, 2vw, 1.4rem)",
              letterSpacing: "-0.015em",
              color: "rgba(248,247,242,0.45)",
              textDecoration: "none",
              marginBottom: "2.5rem",
              transition: "color 0.2s",
              display: "inline-block",
            }}
            onMouseEnter={e => e.currentTarget.style.color = "#818cf8"}
            onMouseLeave={e => e.currentTarget.style.color = "rgba(248,247,242,0.45)"}
          >
            {email}
          </a>

          {/* Socials buttons */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "3rem" }}>
            {socials.map(s => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                style={{
                  fontFamily: "'Space Mono',monospace",
                  fontSize: "8px", letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  padding: "0.65rem 1.2rem",
                  border: "1px solid rgba(248,247,242,0.14)",
                  color: "rgba(248,247,242,0.45)",
                  textDecoration: "none",
                  borderRadius: "100px",
                  transition: "all 0.2s",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = "#F8F7F2";
                  e.currentTarget.style.borderColor = "rgba(248,247,242,0.35)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = "rgba(248,247,242,0.45)";
                  e.currentTarget.style.borderColor = "rgba(248,247,242,0.14)";
                }}
              >
                {s.name}
              </a>
            ))}
          </div>

          <div className="ev-label">
            © {new Date().getFullYear()} Jaydeep Mallick
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
          
          {/* Name */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <label htmlFor="name" className="ev-label">Your Name</label>
            <input
              type="text"
              id="name"
              name="name"
              required
              disabled={status === "sending"}
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Enter your name"
              className="ev-contact-input"
            />
          </div>

          {/* Email */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <label htmlFor="email" className="ev-label">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              required
              disabled={status === "sending"}
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email"
              className="ev-contact-input"
            />
          </div>

          {/* Message */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <label htmlFor="message" className="ev-label">Message Details</label>
            <textarea
              id="message"
              name="message"
              required
              rows={4}
              disabled={status === "sending"}
              value={formData.message}
              onChange={handleInputChange}
              placeholder="Briefly describe your project or proposal..."
              className="ev-contact-input"
              style={{ resize: "none" }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={status === "sending" || !formData.name || !formData.email || !formData.message}
            className="ev-contact-btn"
            style={{
              background: status === "success" 
                ? "#10b981" 
                : status === "error" 
                ? "#ef4444" 
                : status === "sending" 
                ? "transparent" 
                : "#F8F7F2",
              color: status === "sending" 
                ? "rgba(248,247,242,0.45)" 
                : status === "success" || status === "error"
                ? "#ffffff"
                : "#000008",
              borderColor: status === "success" 
                ? "#10b981" 
                : status === "error" 
                ? "#ef4444" 
                : status === "sending" 
                ? "rgba(248,247,242,0.12)" 
                : "#F8F7F2",
              cursor: status === "sending" ? "not-allowed" : "pointer"
            }}
          >
            {status === "sending" ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
                <span className="ev-spinner" /> Dispatching...
              </span>
            ) : status === "success" ? (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                <Check size={10} /> Message Dispatched!
              </span>
            ) : status === "error" ? (
              "Dispatch Failed. Retry?"
            ) : (
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                Send Message <Send size={9} />
              </span>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
