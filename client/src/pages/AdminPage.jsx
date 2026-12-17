import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  BarChart3,
  Users,
  Bot,
  LogOut,
  Lock,
  Send,
  Search,
  Star,
  Plus,
  Trash2,
  Save,
  Scissors,
  TrendingUp,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function AdminPage() {
  const { masters, refreshMasters, t } = useApp();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState("today");
  const [search, setSearch] = useState("");
  const [botStatus, setBotStatus] = useState("");

  // Barber editing state
  const [edits, setEdits] = useState({});
  const [saveMsg, setSaveMsg] = useState("");
  const [newBarber, setNewBarber] = useState({
    name: "",
    years: "3",
    price: "45000",
    rating: "4.8",
    specialty: "",
  });

  async function api(url, method = "GET", bodyObj = null, credsOverride = null) {
    const u = credsOverride ? credsOverride.username : username;
    const p = credsOverride ? credsOverride.password : password;
    const headers = {
      "x-username": encodeURIComponent(u),
      "x-password": encodeURIComponent(p),
    };
    const opts = { method, headers };
    if (bodyObj) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(bodyObj);
    }
    return fetch(url, opts);
  }

  async function fetchBookings(credsOverride = null) {
    const res = await api("/api/admin/bookings", "GET", null, credsOverride);
    if (!res.ok) {
      setLoginError(t.admin.wrongPass);
      return false;
    }
    const data = await res.json();
    setBookings(Array.isArray(data) ? data : []);
    setAuthed(true);
    setLoginError("");
    return true;
  }

  async function handleLogin(e) {
    e.preventDefault();
    await fetchBookings({ username: username.trim(), password });
  }

  async function toggleCame(id) {
    await api(`/api/admin/came?id=${encodeURIComponent(id)}`, "POST");
    await fetchBookings();
  }

  async function toggleCancel(id) {
    await api(`/api/admin/cancel?id=${encodeURIComponent(id)}`, "POST");
    await fetchBookings();
  }

  async function testTelegram() {
    setBotStatus("...");
    const res = await api("/api/admin/test-telegram", "POST");
    setBotStatus(res.ok ? t.admin.testBotOk : t.admin.testBotFail);
  }

  function getEditVal(m, field) {
    return edits[m.id]?.[field] !== undefined ? edits[m.id][field] : m[field];
  }

  function setEditVal(id, field, value) {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value },
    }));
  }

  async function saveMaster(m) {
    setSaveMsg("");
    const payload = {
      id: m.id,
      rating: Number(getEditVal(m, "rating")),
      price: Number(getEditVal(m, "price")),
      years: Number(getEditVal(m, "years")),
    };
    const res = await api("/api/admin/master", "POST", payload);
    if (res.ok) {
      await refreshMasters();
      setSaveMsg(`${m.name} — saqlandi!`);
      setTimeout(() => setSaveMsg(""), 2500);
    }
  }

  async function addMaster(e) {
    e.preventDefault();
    if (!newBarber.name.trim()) return;
    const res = await api("/api/admin/master/add", "POST", newBarber);
    if (res.ok) {
      setNewBarber({ name: "", years: "3", price: "45000", rating: "4.8", specialty: "" });
      await refreshMasters();
      setSaveMsg("Yangi usta qo'shildi!");
      setTimeout(() => setSaveMsg(""), 2500);
    }
  }

  async function deleteMaster(m) {
    const res = await api(`/api/admin/master/delete?id=${encodeURIComponent(m.id)}`, "POST");
    if (res.ok) {
      await refreshMasters();
      setSaveMsg(`${m.name} o'chirildi.`);
      setTimeout(() => setSaveMsg(""), 2500);
    }
  }

  const todayStr = new Date().toLocaleDateString("sv-SE");
  const sortedBookings = useMemo(
    () => [...bookings].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [bookings]
  );

  const todayBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.date === todayStr)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [bookings, todayStr]
  );

  const stats = useMemo(() => {
    const active = bookings.filter((b) => b.status !== "cancelled");
    const came = active.filter((b) => b.came);
    const revenue = came.reduce((sum, b) => sum + (b.price || 0), 0);

    const byMaster = masters.map((m) => {
      const own = active.filter((b) => b.master === m.name);
      const ownCame = own.filter((b) => b.came);
      const ownRev = ownCame.reduce((s, b) => s + (b.price || m.price), 0);
      return {
        id: m.id,
        name: m.name,
        image: m.image,
        rating: m.rating,
        total: own.length,
        came: ownCame.length,
        revenue: ownRev,
      };
    });

    const maxRev = Math.max(1, ...byMaster.map((x) => x.revenue));
    return { total: active.length, came: came.length, revenue, byMaster, maxRev };
  }, [bookings, masters]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedBookings;
    return sortedBookings.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.master.toLowerCase().includes(q)
    );
  }, [sortedBookings, search]);

  if (!authed) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 440 }}>
          <form onSubmit={handleLogin} className="card" style={{ padding: 32, textAlign: "center" }}>
            <div className="feature-icon" style={{ margin: "0 auto 14px" }}>
              <Lock size={22} />
            </div>
            <h1 style={{ fontSize: "1.8rem", marginBottom: 6 }}>{t.admin.loginTitle}</h1>
            <p style={{ color: "var(--text-muted)", marginBottom: 22, fontSize: "0.92rem" }}>
              {t.admin.loginSub}
            </p>
            <input
              type="text"
              className="input"
              style={{ width: "100%", marginBottom: 12 }}
              placeholder="Login (salom)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              type="password"
              className="input"
              style={{ width: "100%", marginBottom: 14 }}
              placeholder="Parol (0000)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {loginError && (
              <div style={{ color: "var(--danger)", fontSize: "0.88rem", marginBottom: 12, fontWeight: 600 }}>
                {loginError}
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
              {t.admin.loginBtn}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <div className="admin-layout">
          {/* Sidebar */}
          <aside className="admin-sidebar">
            <div style={{ padding: "8px 10px 14px", borderBottom: "1px solid var(--border)", marginBottom: 6 }}>
              <div style={{ fontWeight: 700, fontSize: "1.08rem" }}>eBarbershop Admin</div>
              <div style={{ fontSize: "0.78rem", color: "var(--accent)", fontWeight: 600 }}>@{username}</div>
            </div>

            <button className={`sidebar-btn ${tab === "today" ? "active" : ""}`} onClick={() => setTab("today")}>
              <CalendarDays size={18} />
              {t.admin.sidebarToday}
            </button>
            <button className={`sidebar-btn ${tab === "stats" ? "active" : ""}`} onClick={() => setTab("stats")}>
              <BarChart3 size={18} />
              Statistika
            </button>
            <button className={`sidebar-btn ${tab === "barbers" ? "active" : ""}`} onClick={() => setTab("barbers")}>
              <Scissors size={18} />
              Ustalar & Yulduzlar
            </button>
            <button className={`sidebar-btn ${tab === "clients" ? "active" : ""}`} onClick={() => setTab("clients")}>
              <Users size={18} />
              {t.admin.sidebarClients}
            </button>
            <button className={`sidebar-btn ${tab === "settings" ? "active" : ""}`} onClick={() => setTab("settings")}>
              <Bot size={18} />
              {t.admin.sidebarSettings}
            </button>

            <button
              className="sidebar-btn"
              style={{ marginTop: 14, color: "var(--danger)" }}
              onClick={() => {
                setAuthed(false);
                setPassword("");
              }}
            >
              <LogOut size={18} />
              {t.admin.logout}
            </button>
          </aside>

          {/* Main Content */}
          <div style={{ display: "grid", gap: 22 }}>
            {/* Top KPI Summary */}
            <div className="grid-3">
              <div className="card">
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{t.admin.totalBookings}</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--accent)" }}>{stats.total}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{t.admin.totalCame}</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--success)" }}>{stats.came}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{t.admin.totalRevenue}</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
                  {stats.revenue.toLocaleString("ru-RU")} <span style={{ fontSize: "0.9rem" }}>{t.barbers.sum}</span>
                </div>
              </div>
            </div>

            {tab === "today" && (
              <div className="card">
                <h2 style={{ fontSize: "1.5rem", marginBottom: 16 }}>
                  {t.admin.todayTitle} ({todayStr})
                </h2>
                {todayBookings.length === 0 ? (
                  <p style={{ color: "var(--text-muted)" }}>{t.admin.noToday}</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{t.admin.colTime}</th>
                          <th>{t.admin.colClient}</th>
                          <th>{t.admin.colPhone}</th>
                          <th>{t.admin.colMaster}</th>
                          <th>{t.admin.colPrice}</th>
                          <th>{t.admin.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {todayBookings.map((b) => (
                          <tr key={b.id}>
                            <td><strong>{b.time}</strong></td>
                            <td>{b.name}</td>
                            <td>{b.phone}</td>
                            <td>{b.master}</td>
                            <td>{(b.price || 0).toLocaleString("ru-RU")}</td>
                            <td style={{ display: "flex", gap: 8 }}>
                              {b.status === "cancelled" ? (
                                <span className="badge badge-danger">{t.admin.cancelled}</span>
                              ) : (
                                <>
                                  <button className="btn btn-outline btn-sm" onClick={() => toggleCame(b.id)}>
                                    {b.came ? t.admin.cameDone : t.admin.markCame}
                                  </button>
                                  <button className="btn btn-outline btn-sm" style={{ color: "var(--danger)" }} onClick={() => toggleCancel(b.id)}>
                                    {t.admin.cancelBtn}
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === "stats" && (
              <div className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
                  <TrendingUp size={22} color="var(--accent)" />
                  <h2 style={{ fontSize: "1.5rem" }}>{t.admin.mastersTitle}</h2>
                </div>

                <div style={{ display: "grid", gap: 16, marginBottom: 28 }}>
                  {stats.byMaster.map((m) => {
                    const pct = Math.round((m.revenue / stats.maxRev) * 100);
                    return (
                      <div key={m.id} style={{ display: "grid", gap: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.92rem" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                            <img src={m.image} alt={m.name} style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover", objectPosition: "top center" }} />
                            {m.name}
                            <span style={{ color: "var(--accent)", fontSize: "0.82rem" }}>⭐ {m.rating}</span>
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>
                            {m.came}/{m.total} keldi • <strong style={{ color: "var(--text)" }}>{m.revenue.toLocaleString("ru-RU")} {t.barbers.sum}</strong>
                          </span>
                        </div>
                        <div style={{ height: 8, background: "var(--bg-subtle)", borderRadius: 999, overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: "var(--accent)", borderRadius: 999, transition: "width 0.3s" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "barbers" && (
              <div style={{ display: "grid", gap: 22 }}>
                {/* Add New Barber Form */}
                <form onSubmit={addMaster} className="card">
                  <h2 style={{ fontSize: "1.4rem", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                    <Plus size={20} color="var(--accent)" /> Yangi usta qo'shish
                  </h2>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
                    <input
                      type="text"
                      className="input"
                      placeholder="Usta ismi"
                      value={newBarber.name}
                      onChange={(e) => setNewBarber({ ...newBarber, name: e.target.value })}
                      required
                    />
                    <input
                      type="number"
                      className="input"
                      placeholder="Tajriba (yil)"
                      min="0"
                      value={newBarber.years}
                      onChange={(e) => setNewBarber({ ...newBarber, years: e.target.value })}
                    />
                    <input
                      type="number"
                      className="input"
                      placeholder="Narx (so'm)"
                      min="10000"
                      step="5000"
                      value={newBarber.price}
                      onChange={(e) => setNewBarber({ ...newBarber, price: e.target.value })}
                    />
                    <input
                      type="number"
                      className="input"
                      placeholder="Yulduz (1-5)"
                      min="1"
                      max="5"
                      step="0.1"
                      value={newBarber.rating}
                      onChange={(e) => setNewBarber({ ...newBarber, rating: e.target.value })}
                    />
                    <input
                      type="text"
                      className="input"
                      placeholder="Mutaxassisligi"
                      value={newBarber.specialty}
                      onChange={(e) => setNewBarber({ ...newBarber, specialty: e.target.value })}
                    />
                    <button type="submit" className="btn btn-primary">
                      <Plus size={16} /> Qo'shish
                    </button>
                  </div>
                </form>

                {/* Edit / Delete Barbers */}
                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <h2 style={{ fontSize: "1.4rem" }}>Ustalarni tahrirlash va yulduz (reyting) berish</h2>
                    {saveMsg && <span className="badge badge-success">{saveMsg}</span>}
                  </div>

                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Usta</th>
                          <th>Yulduz (1–5 ⭐)</th>
                          <th>Narx (so'm)</th>
                          <th>Tajriba (yil)</th>
                          <th>Amallar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {masters.map((m) => (
                          <tr key={m.id}>
                            <td style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <img
                                src={m.image}
                                alt={m.name}
                                style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover", objectPosition: "top center" }}
                              />
                              <strong>{m.name}</strong>
                            </td>
                            <td>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                <Star size={16} color="var(--accent)" fill="var(--accent)" />
                                <input
                                  type="number"
                                  className="input"
                                  style={{ width: 80, padding: "6px 10px" }}
                                  min="1"
                                  max="5"
                                  step="0.1"
                                  value={getEditVal(m, "rating")}
                                  onChange={(e) => setEditVal(m.id, "rating", e.target.value)}
                                />
                              </div>
                            </td>
                            <td>
                              <input
                                type="number"
                                className="input"
                                style={{ width: 115, padding: "6px 10px" }}
                                min="10000"
                                step="5000"
                                value={getEditVal(m, "price")}
                                onChange={(e) => setEditVal(m.id, "price", e.target.value)}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                className="input"
                                style={{ width: 75, padding: "6px 10px" }}
                                min="0"
                                value={getEditVal(m, "years")}
                                onChange={(e) => setEditVal(m.id, "years", e.target.value)}
                              />
                            </td>
                            <td style={{ display: "flex", gap: 8 }}>
                              <button className="btn btn-primary btn-sm" onClick={() => saveMaster(m)}>
                                <Save size={14} /> Saqlash
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                style={{ color: "var(--danger)" }}
                                onClick={() => deleteMaster(m)}
                                title="O'chirish"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === "clients" && (
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                  <h2 style={{ fontSize: "1.5rem" }}>{t.admin.clientsTitle}</h2>
                  <div style={{ position: "relative", minWidth: 260 }}>
                    <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                    <input
                      type="text"
                      className="input"
                      style={{ width: "100%", paddingLeft: 36 }}
                      placeholder={t.admin.searchClients}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t.booking.selectDate}</th>
                        <th>{t.admin.colTime}</th>
                        <th>{t.admin.colClient}</th>
                        <th>{t.admin.colPhone}</th>
                        <th>{t.admin.colMaster}</th>
                        <th>{t.admin.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClients.map((b) => (
                        <tr key={b.id}>
                          <td>{b.date}</td>
                          <td>{b.time}</td>
                          <td>{b.name}</td>
                          <td>{b.phone}</td>
                          <td>{b.master}</td>
                          <td>
                            {b.status === "cancelled" ? (
                              <span className="badge badge-danger">{t.admin.cancelled}</span>
                            ) : b.came ? (
                              <span className="badge badge-success">{t.admin.cameDone}</span>
                            ) : (
                              <button className="btn btn-outline btn-sm" onClick={() => toggleCame(b.id)}>
                                {t.admin.markCame}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "settings" && (
              <div className="card">
                <h2 style={{ fontSize: "1.5rem", marginBottom: 8 }}>{t.admin.testBotTitle}</h2>
                <p style={{ color: "var(--text-muted)", marginBottom: 18 }}>{t.admin.testBotDesc}</p>
                <button className="btn btn-primary" onClick={testTelegram}>
                  <Send size={16} />
                  {t.admin.testBotBtn}
                </button>
                {botStatus && <p style={{ marginTop: 12, fontWeight: 600, color: "var(--accent)" }}>{botStatus}</p>}

                <div style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
                  <h3 style={{ fontSize: "1.25rem", marginBottom: 10 }}>{t.admin.botCommandsTitle}</h3>
                  <ul style={{ listStyle: "none", display: "grid", gap: 8, color: "var(--text-muted)", fontSize: "0.92rem" }}>
                    <li><code>/start</code> — Bosh menyu va tezkor tugmalar</li>
                    <li><code>/today</code> — Bugungi barcha yozilishlar ro'yxati</li>
                    <li><code>/stats</code> — Ustalar daromadi va umumiy tushum</li>
                    <li><code>/barbers</code> — Ustalar va narxlar ro'yxati</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
