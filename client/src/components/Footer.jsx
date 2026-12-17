import React from "react";
import { Link } from "react-router-dom";
import { Scissors, Clock } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Footer() {
  const { t } = useApp();

  return (
    <footer className="footer">
      <div className="container" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 24, alignItems: "center" }}>
        <div>
          <div className="brand font-display" style={{ fontSize: "1.4rem", marginBottom: 6 }}>
            <Scissors size={20} />
            <span>{t.brand}</span>
          </div>
          <p style={{ maxWidth: 420 }}>{t.footer.desc}</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text)" }}>
            <Clock size={16} color="var(--accent)" />
            {t.footer.hours}
          </span>
          <div style={{ display: "flex", gap: 16 }}>
            <Link to="/barbers" style={{ color: "var(--accent)" }}>{t.nav.barbers}</Link>
            <Link to="/book" style={{ color: "var(--accent)" }}>{t.nav.book}</Link>
            <Link to="/admin" style={{ color: "var(--accent)" }}>{t.nav.admin}</Link>
          </div>
          <span style={{ fontSize: "0.8rem" }}>© {new Date().getFullYear()} eBarbershop. {t.footer.rights}</span>
        </div>
      </div>
    </footer>
  );
}
