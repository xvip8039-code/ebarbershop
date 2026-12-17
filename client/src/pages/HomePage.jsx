import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Star, Clock, Shield, Globe, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function HomePage() {
  const { masters, services, lang, newYear, t } = useApp();
  const featured = masters.slice(0, 4);

  const marqueeItems =
    lang === "ru"
      ? ["7 МАСТЕРОВ", "МГНОВЕННАЯ ЗАПИСЬ В TELEGRAM", "ПРЕМИУМ СЕРВИС", "ТАШКЕНТ", "09:00 — 20:00", newYear ? "🎄 С НОВЫМ ГОДОМ!" : "⭐ РЕЙТИНГ 4.9"]
      : lang === "en"
      ? ["7 MASTER BARBERS", "INSTANT TELEGRAM BOOKING", "LUXURY GROOMING", "TASHKENT", "OPEN 09:00 — 20:00", newYear ? "🎄 HAPPY NEW YEAR!" : "⭐ RATED 4.9"]
      : ["7 NAFAR USTA", "TEZKOR TELEGRAM NAVBAT", "PREMIUM XIZMAT", "TOSHKENT", "HAR KUNI 09:00 — 20:00", newYear ? "🎄 YANGI YIL MUBORAK!" : "⭐ 4.9 REYTING"];

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <img src="/images/hero-barbershop.jpg" alt="eBarbershop interior" className="hero-bg" />
        <div className="hero-overlay" />
        <div className="container hero-content animate-rise">
          <div className="hero-badge">
            <span className="barber-pole-dot" />
            {newYear
              ? lang === "ru"
                ? "🎄 С Новым Годом! • Праздничный режим"
                : lang === "en"
                ? "🎄 Happy New Year! • Festive Edition"
                : "🎄 Yangi Yil Muborak! • Bayramona Rejim"
              : t.hero.badge}
          </div>
          <h1 className="hero-title">{t.hero.title}</h1>
          <p className="hero-subtitle">{t.hero.subtitle}</p>
          <div className="hero-actions">
            <Link to="/book" className="btn btn-primary">
              <CalendarCheck size={18} />
              {t.hero.ctaBook}
            </Link>
            <Link to="/barbers" className="btn btn-outline" style={{ color: "#f8f5ef", borderColor: "rgba(255,255,255,0.3)" }}>
              {t.hero.ctaBarbers}
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="hero-stats">
            <div>
              <div className="stat-value">7</div>
              <div className="stat-label">{t.hero.statMasters}</div>
            </div>
            <div>
              <div className="stat-value">09:00–20:00</div>
              <div className="stat-label">{t.hero.statHours}</div>
            </div>
            <div>
              <div className="stat-value">Telegram</div>
              <div className="stat-label">{t.hero.statInstant}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Animated Marquee Ticker */}
      <div className="marquee-bar" aria-hidden="true">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={idx} className="marquee-item">
              <Sparkles size={13} /> {item}
            </span>
          ))}
        </div>
      </div>

      {/* Featured Barbers */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.home.featuredTitle}</h2>
              <p className="section-subtitle">{t.home.featuredSub}</p>
            </div>
            <Link to="/barbers" className="btn btn-outline btn-sm">
              {t.home.viewAllBarbers} <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid-barbers">
            {featured.map((m) => (
              <article key={m.id} className="barber-card">
                <div className="barber-img-wrap">
                  <img src={m.image} alt={m.name} className="barber-img" />
                  <span className="barber-rating">
                    <Star size={13} fill="currentColor" /> {m.rating}
                  </span>
                </div>
                <div className="barber-body">
                  <div className="barber-top">
                    <h3 className="barber-name">{m.name}</h3>
                    <span className="barber-price">
                      {m.price.toLocaleString("ru-RU")} {t.barbers.sum}
                    </span>
                  </div>
                  <div className="barber-meta">
                    <span>{m.years} {t.barbers.years}</span>
                    <span>• {m.reviews} {t.barbers.reviews}</span>
                  </div>
                  <p className="barber-specialty">{m.specialty?.[lang] || m.specialty?.uz}</p>
                  <Link to={`/book/${m.name}`} className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
                    {t.barbers.bookBtn}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Services Preview */}
      <section className="section" style={{ background: "var(--bg-subtle)" }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.home.servicesTitle}</h2>
              <p className="section-subtitle">{t.home.servicesSub}</p>
            </div>
            <Link to="/services" className="btn btn-outline btn-sm">
              {t.home.viewAllServices} <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid-2">
            {services.map((s) => (
              <div key={s.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
                <div>
                  <h3 style={{ fontSize: "1.35rem", marginBottom: 4 }}>{s.name?.[lang] || s.name?.uz}</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>{s.desc?.[lang] || s.desc?.uz}</p>
                  <span style={{ fontSize: "0.82rem", color: "var(--accent)", fontWeight: 600 }}>{s.duration}</span>
                </div>
                <Link to="/book" className="btn btn-outline btn-sm">
                  {t.barbers.bookBtn}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="section">
        <div className="container">
          <h2 className="section-title" style={{ marginBottom: 28 }}>{t.home.whyTitle}</h2>
          <div className="grid-3">
            <div className="card">
              <div className="feature-icon"><Clock size={22} /></div>
              <h3 style={{ fontSize: "1.35rem", marginBottom: 6 }}>{t.home.why1Title}</h3>
              <p style={{ color: "var(--text-muted)" }}>{t.home.why1Desc}</p>
            </div>
            <div className="card">
              <div className="feature-icon"><Shield size={22} /></div>
              <h3 style={{ fontSize: "1.35rem", marginBottom: 6 }}>{t.home.why2Title}</h3>
              <p style={{ color: "var(--text-muted)" }}>{t.home.why2Desc}</p>
            </div>
            <div className="card">
              <div className="feature-icon"><Globe size={22} /></div>
              <h3 style={{ fontSize: "1.35rem", marginBottom: 6 }}>{t.home.why3Title}</h3>
              <p style={{ color: "var(--text-muted)" }}>{t.home.why3Desc}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
