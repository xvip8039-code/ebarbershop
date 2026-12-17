import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, Calendar, Clock, User, Phone, Scissors } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function BookingPage() {
  const { master: paramMaster } = useParams();
  const { masters, services, timeSlots, lang, t } = useApp();

  const todayStr = new Date().toLocaleDateString("sv-SE");
  const [selectedMaster, setSelectedMaster] = useState(paramMaster || "");
  const [selectedService, setSelectedService] = useState("haircut");
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998");
  const [busySlots, setBusySlots] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    if (paramMaster) {
      setSelectedMaster(paramMaster);
    } else if (!selectedMaster && masters.length > 0) {
      setSelectedMaster(masters[0].name);
    }
  }, [paramMaster, masters, selectedMaster]);

  useEffect(() => {
    if (!selectedMaster || !date) return;
    setTime("");
    fetch(`/api/busy?master=${encodeURIComponent(selectedMaster)}&date=${encodeURIComponent(date)}`)
      .then((res) => res.json())
      .then((data) => setBusySlots(Array.isArray(data) ? data : []))
      .catch(() => setBusySlots([]));
  }, [selectedMaster, date]);

  const masterObj = useMemo(
    () => masters.find((m) => m.name === selectedMaster) || masters[0],
    [masters, selectedMaster]
  );

  const serviceObj = useMemo(
    () => services.find((s) => s.id === selectedService) || services[0],
    [services, selectedService]
  );

  const totalPrice = useMemo(() => {
    if (!masterObj) return 0;
    return Math.max(20000, masterObj.price + (serviceObj?.priceAdd || 0));
  }, [masterObj, serviceObj]);

  const isSlotPast = (slot) => {
    return new Date(`${date}T${slot}:00+05:00`) <= new Date();
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanPhone = phone.replace(/[\s()-]/g, "");
    if (!selectedMaster || !date || !time || name.trim().length < 2 || !/^\+?\d{9,15}$/.test(cleanPhone)) {
      setError(t.booking.errFill);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          master: selectedMaster,
          serviceId: selectedService,
          date,
          time,
          name: name.trim(),
          phone: cleanPhone,
        }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setError(t.booking.errTaken);
        setBusySlots((prev) => [...prev, time]);
        setTime("");
        return;
      }
      if (!res.ok) {
        setError(data.error || t.booking.errServer);
        return;
      }
      setConfirmed(data.booking);
    } catch {
      setError(t.booking.errServer);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 560 }}>
          <div className="card" style={{ textAlign: "center", padding: "40px 28px" }}>
            <CheckCircle2 size={56} color="var(--success)" style={{ margin: "0 auto 16px" }} />
            <h1 style={{ fontSize: "2.1rem", marginBottom: 10 }}>{t.booking.successTitle}</h1>
            <p style={{ color: "var(--text-muted)", marginBottom: 24 }}>{t.booking.successDesc}</p>

            <div style={{ background: "var(--bg-subtle)", borderRadius: 12, padding: 18, textAlign: "left", marginBottom: 24, display: "grid", gap: 8 }}>
              <div><strong>{t.admin.colMaster}:</strong> {confirmed.master}</div>
              <div><strong>{t.admin.colService}:</strong> {confirmed.serviceName}</div>
              <div><strong>{t.booking.selectDate}:</strong> {confirmed.date} • {confirmed.time}</div>
              <div><strong>{t.booking.totalPrice}:</strong> {(confirmed.price || 0).toLocaleString("ru-RU")} {t.barbers.sum}</div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setConfirmed(null);
                  setTime("");
                  setName("");
                }}
              >
                {t.booking.bookAnother}
              </button>
              <Link to="/" className="btn btn-outline">
                {t.nav.home}
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1 className="section-title">{t.booking.title}</h1>
            <p className="section-subtitle">{t.booking.subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="booking-layout">
          <div style={{ display: "grid", gap: 24 }}>
            {/* 1. Select Master */}
            <div className="card">
              <h2 style={{ fontSize: "1.35rem", marginBottom: 14 }}>{t.booking.selectMaster}</h2>
              <div className="master-pills">
                {masters.map((m) => (
                  <button
                    type="button"
                    key={m.id}
                    className={`master-pill ${selectedMaster === m.name ? "active" : ""}`}
                    onClick={() => setSelectedMaster(m.name)}
                  >
                    <img src={m.image} alt={m.name} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{m.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                        {m.price.toLocaleString("ru-RU")}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Select Service */}
            <div className="card">
              <h2 style={{ fontSize: "1.35rem", marginBottom: 14 }}>{t.booking.selectService}</h2>
              <div className="grid-2" style={{ gap: 12 }}>
                {services.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setSelectedService(s.id)}
                    style={{
                      textAlign: "left",
                      padding: 14,
                      borderRadius: 12,
                      border: `1px solid ${selectedService === s.id ? "var(--accent)" : "var(--border)"}`,
                      background: selectedService === s.id ? "var(--accent-soft)" : "var(--bg-elevated)",
                      color: "var(--text)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>{s.name?.[lang] || s.name?.uz}</div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{s.duration}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Date & Time */}
            <div className="card">
              <h2 style={{ fontSize: "1.35rem", marginBottom: 14 }}>{t.booking.selectDate}</h2>
              <div style={{ marginBottom: 18 }}>
                <input
                  type="date"
                  className="input"
                  min={todayStr}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div style={{ fontWeight: 600, marginBottom: 10, fontSize: "0.95rem" }}>{t.booking.selectTime}</div>
              <div className="time-grid">
                {timeSlots.map((slot) => {
                  const busy = busySlots.includes(slot);
                  const past = isSlotPast(slot);
                  const disabled = busy || past;
                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={disabled}
                      className={`time-slot ${time === slot ? "active" : ""}`}
                      onClick={() => setTime(slot)}
                      title={busy ? t.booking.busy : past ? t.booking.past : slot}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Client Info */}
            <div className="card">
              <h2 style={{ fontSize: "1.35rem", marginBottom: 14 }}>{t.booking.clientInfo}</h2>
              <div className="grid-2" style={{ gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.88rem", marginBottom: 6, fontWeight: 600 }}>
                    {t.booking.nameLabel}
                  </label>
                  <input
                    type="text"
                    className="input"
                    style={{ width: "100%" }}
                    placeholder={t.booking.namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.88rem", marginBottom: 6, fontWeight: 600 }}>
                    {t.booking.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    className="input"
                    style={{ width: "100%" }}
                    placeholder={t.booking.phonePlaceholder}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Summary Sticky Card */}
          <aside className="card" style={{ position: "sticky", top: 92 }}>
            <h2 style={{ fontSize: "1.5rem", marginBottom: 16 }}>{t.booking.summary}</h2>

            {masterObj && (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
                <img
                  src={masterObj.image}
                  alt={masterObj.name}
                  style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", objectPosition: "top center" }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{masterObj.name}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    {masterObj.years} {t.barbers.years}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: "grid", gap: 10, fontSize: "0.92rem", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Scissors size={16} color="var(--accent)" />
                <span>{serviceObj?.name?.[lang] || serviceObj?.name?.uz}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Calendar size={16} color="var(--accent)" />
                <span>{date}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Clock size={16} color="var(--accent)" />
                <span>{time || "—"}</span>
              </div>
              {name && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <User size={16} color="var(--accent)" />
                  <span>{name}</span>
                </div>
              )}
              {phone && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Phone size={16} color="var(--accent)" />
                  <span>{phone}</span>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingTop: 14, borderTop: "1px solid var(--border)", marginBottom: 18 }}>
              <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>{t.booking.totalPrice}</span>
              <span style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--accent)" }}>
                {totalPrice.toLocaleString("ru-RU")} {t.barbers.sum}
              </span>
            </div>

            {error && (
              <div style={{ color: "var(--danger)", fontSize: "0.88rem", marginBottom: 12, fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
              {submitting ? t.booking.submitting : t.booking.submitBtn}
            </button>
          </aside>
        </form>
      </div>
    </section>
  );
}
