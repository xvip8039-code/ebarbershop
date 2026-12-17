import React from "react";
import { Link } from "react-router-dom";
import { Scissors, Sparkles, Clock, CalendarCheck } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function ServicesPage() {
  const { services, masters, lang, t } = useApp();
  const minMasterPrice = masters.length ? Math.min(...masters.map((m) => m.price)) : 35000;

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">{t.services.title}</h1>
            <p className="section-subtitle">{t.services.subtitle}</p>
          </div>
          <Link to="/book" className="btn btn-primary">
            <CalendarCheck size={18} />
            {t.hero.ctaBook}
          </Link>
        </div>

        <div className="grid-2" style={{ marginBottom: 56 }}>
          {services.map((s) => {
            const estPrice = Math.max(20000, minMasterPrice + (s.priceAdd || 0));
            return (
              <div key={s.id} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div className="feature-icon" style={{ marginBottom: 0 }}>
                      {s.id === "vip" ? <Sparkles size={20} /> : <Scissors size={20} />}
                    </div>
                    <span style={{ fontWeight: 700, color: "var(--accent)", fontSize: "1.1rem" }}>
                      {t.services.from} {estPrice.toLocaleString("ru-RU")} {t.barbers.sum}
                    </span>
                  </div>
                  <h2 style={{ fontSize: "1.55rem", marginBottom: 6 }}>{s.name?.[lang] || s.name?.uz}</h2>
                  <p style={{ color: "var(--text-muted)" }}>{s.desc?.[lang] || s.desc?.uz}</p>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                    <Clock size={15} color="var(--accent)" /> {s.duration}
                  </span>
                  <Link to="/book" className="btn btn-outline btn-sm">
                    {t.barbers.bookBtn}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <h2 className="section-title" style={{ marginBottom: 24 }}>{t.services.galleryTitle}</h2>
        <div className="grid-3">
          <div className="barber-card">
            <img src="/images/hero-barbershop.jpg" alt="Barbershop interior" style={{ height: 240, width: "100%", objectFit: "cover" }} />
          </div>
          {masters.slice(0, 2).map((m) => (
            <div key={m.id} className="barber-card">
              <img src={m.image} alt={m.name} style={{ height: 240, width: "100%", objectFit: "cover", objectPosition: "top center" }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
