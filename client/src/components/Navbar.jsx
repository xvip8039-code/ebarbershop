import React, { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { Scissors, Moon, Sun, Menu, X, ShieldCheck, Snowflake } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Navbar() {
  const { lang, setLang, theme, toggleTheme, newYear, toggleNewYear, t } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand font-display" onClick={closeMenu}>
          <Scissors size={24} />
          <span>{t.brand}</span>
        </Link>

        <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            {t.nav.home}
          </NavLink>
          <NavLink to="/barbers" className="nav-link" onClick={closeMenu}>
            {t.nav.barbers}
          </NavLink>
          <NavLink to="/services" className="nav-link" onClick={closeMenu}>
            {t.nav.services}
          </NavLink>
          <NavLink to="/book" className="nav-link" onClick={closeMenu}>
            {t.nav.book}
          </NavLink>
          <NavLink to="/admin" className="nav-link" onClick={closeMenu} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <ShieldCheck size={15} />
            {t.nav.admin}
          </NavLink>
        </nav>

        <div className="nav-controls">
          <button
            className={`icon-btn ny-toggle-btn ${newYear ? "active" : ""}`}
            onClick={toggleNewYear}
            aria-label="New Year Mode"
            title={lang === "ru" ? "Новогодний режим" : lang === "en" ? "New Year Mode" : "Yangi Yil rejimi"}
          >
            <Snowflake size={16} className={newYear ? "spin-slow" : ""} />
            <span className="ny-label">
              {lang === "ru" ? "Новый год" : lang === "en" ? "New Year" : "Yangi Yil"}
            </span>
          </button>

          <select
            className="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Language"
          >
            <option value="uz">UZ</option>
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>

          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            className="icon-btn mobile-menu-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
