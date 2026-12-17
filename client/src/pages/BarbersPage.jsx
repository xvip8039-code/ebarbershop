import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Search, CalendarCheck } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function BarbersPage() {
  const { masters, lang, t } = useApp();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("default");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = masters.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.specialty?.[lang] || "").toLowerCase().includes(q)
    );
    if (sortBy === "exp") list = [...list].sort((a, b) => b.years - a.years);
    if (sortBy === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [masters, query, sortBy, lang]);

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">{t.barbers.title}</h1>
            <p className="section-subtitle">{t.barbers.subtitle}</p>
          </div>
        </div>

        <div className="filter-bar">
          <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 360 }}>
            <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <input
              type="text"
              className="input"
              style={{ width: "100%", paddingLeft: 40 }}
              placeholder={t.barbers.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select className="select-field" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="default">{t.barbers.sortAll}</option>
            <option value="exp">{t.barbers.sortExp}</option>
            <option value="price-asc">{t.barbers.sortPriceLow}</option>
            <option value="price-desc">{t.barbers.sortPriceHigh}</option>
          </select>
        </div>

        <div className="grid-barbers">
          {filtered.map((m) => (
            <article key={m.id} className="barber-card">
              <div className="barber-img-wrap">
                <img src={m.image} alt={m.name} className="barber-img" />
                <span className="barber-rating">
                  <Star size={13} fill="currentColor" /> {m.rating}
                </span>
              </div>
              <div className="barber-body">
                <div className="barber-top">
                  <h2 className="barber-name">{m.name}</h2>
                  <span className="barber-price">
                    {m.price.toLocaleString("ru-RU")} {t.barbers.sum}
                  </span>
                </div>
                <div className="barber-meta">
                  <span>{m.years} {t.barbers.years}</span>
                  <span>• {m.reviews} {t.barbers.reviews}</span>
                </div>
                <p className="barber-specialty">{m.specialty?.[lang] || m.specialty?.uz}</p>
                <p className="barber-bio">{m.bio?.[lang] || m.bio?.uz}</p>
                <Link to={`/book/${m.name}`} className="btn btn-primary" style={{ marginTop: 10 }}>
                  <CalendarCheck size={17} />
                  {t.barbers.bookBtn}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
