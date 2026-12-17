const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const TOKEN = process.env.BOT_TOKEN; // Telegram bot tokeni
const CHAT_ID = process.env.CHAT_ID; // Ibo akaning chat ID si
const PORT = process.env.PORT || 3000;
const FILE = path.join(__dirname, "bookings.json");
const PASSWORD = process.env.ADMIN_PASSWORD; // admin paroli
const MASTERS = ["Aziz", "Bek", "Sardor", "Jasur", "Doston", "Otabek", "Rustam"];
// Fayl oxiridagi sahifalarni o'qib oladi
const SOURCE = fs.readFileSync(__filename, "utf8").replace(/\r/g, "");
const PAGES = {};
for (const m of SOURCE.matchAll(/^\/\*=== (\S+)\n([\s\S]*?)\n===\*\/$/gm)) PAGES[m[1]] = m[2];

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg" };

let bookings = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : [];

function reply(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// Brauzerdan kelgan ma'lumotni serverda ham tekshiramiz
function isValid(b) {
  return MASTERS.includes(b.master)
    && /^\d{4}-\d{2}-\d{2}$/.test(b.date)
    && /^(09|1\d|20):00$/.test(b.time)
    && new Date(`${b.date}T${b.time}:00+05:00`) > new Date() // o'tgan vaqt emas
    && typeof b.name === "string" && b.name.trim().length > 0 && b.name.length <= 40
    && /^\+?\d{9,15}$/.test(b.phone);
}

async function sendTelegram(b) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: `Yangi yozilish\nUsta: ${b.master}\nVaqt: ${b.date} ${b.time}\nMijoz: ${b.name}\nTel: ${b.phone}`,
    }),
  });
  if (!res.ok) throw new Error("Telegram xatosi");
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (url.pathname === "/api/busy") {
    const busy = bookings
      .filter((b) => b.master === url.searchParams.get("master") && b.date === url.searchParams.get("date"))
      .map((b) => b.time);
    return reply(res, 200, busy);
  }

  if (url.pathname === "/api/book" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 2000) req.destroy();
    });
    req.on("end", async () => {
      let b;
      try { b = JSON.parse(body); } catch { return reply(res, 400, {}); }
      if (!b || !isValid(b)) return reply(res, 400, {});

      const taken = bookings.some((x) => x.master === b.master && x.date === b.date && x.time === b.time);
      if (taken) return reply(res, 409, {});

      const booking = { id: crypto.randomUUID(), came: false, master: b.master, date: b.date, time: b.time, name: b.name.trim(), phone: b.phone };
      bookings.push(booking); // vaqtni darhol band qilamiz
      try {
        await sendTelegram(booking);
        fs.writeFileSync(FILE, JSON.stringify(bookings, null, 2));
        reply(res, 200, {});
      } catch {
        bookings = bookings.filter((x) => x !== booking);
        reply(res, 502, {});
      }
    });
    return;
  }

  // Admin so'rovlari: parol har safar serverda tekshiriladi
  if (url.pathname.startsWith("/api/admin/")) {
    if (!PASSWORD || req.headers["x-password"] !== encodeURIComponent(PASSWORD)) {
      return setTimeout(() => reply(res, 401, {}), 1000); // parol terishni sekinlashtiradi
    }
    if (url.pathname === "/api/admin/bookings") return reply(res, 200, bookings);
    if (url.pathname === "/api/admin/came" && req.method === "POST") {
      const booking = bookings.find((b) => b.id === url.searchParams.get("id"));
      if (!booking) return reply(res, 404, {});
      booking.came = !booking.came;
      fs.writeFileSync(FILE, JSON.stringify(bookings, null, 2));
      return reply(res, 200, {});
    }
    return reply(res, 404, {});
  }

  // Sahifalar shu faylning pastki qismidan olinadi
  const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  if (!Object.hasOwn(PAGES, name)) return reply(res, 404, {});
  res.writeHead(200, { "Content-Type": TYPES[path.extname(name)] + "; charset=utf-8" });
  res.end(PAGES[name]);
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));

/*=== index.html
<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBarbershop</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>eBarbershop</h1>
    <div>
      <select id="lang">
        <option value="uz">UZ</option>
        <option value="ru">RU</option>
        <option value="en">EN</option>
      </select>
      <button id="theme">🌙</button>
    </div>
  </header>

  <main>
    <h2 id="title"></h2>
    <div id="masters" class="grid"></div>
  </main>

  <script src="app.js"></script>
</body>
</html>
===*/

/*=== style.css
:root { --bg: #f4f1ec; --card: #ffffff; --text: #1d1b19; --accent: #9a6a22; }
body.dark { --bg: #151413; --card: #201e1c; --text: #d9d4cc; --accent: #c99a52; }

* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); }

header { display: flex; justify-content: space-between; align-items: center; padding: 16px; }
select, button { background: var(--card); color: var(--text); border: 1px solid var(--accent);
  border-radius: 8px; padding: 8px 12px; cursor: pointer; }

main { max-width: 960px; margin: 0 auto; padding: 16px; }
h2 { margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }

.card { background: var(--card); border-radius: 12px; padding: 16px; text-align: center; }
.card img { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; margin-bottom: 8px; }
.card p { margin: 4px 0; }
.card button { margin-top: 8px; width: 100%; }
.btn { display: block; margin-top: 8px; padding: 8px; color: var(--text); text-decoration: none;
  border: 1px solid var(--accent); border-radius: 8px; }
form { display: grid; gap: 12px; max-width: 360px; }
input { padding: 10px; border-radius: 8px; border: 1px solid var(--accent);
  background: var(--card); color: var(--text); }
[hidden] { display: none !important; }
.admin { display: flex; gap: 16px; padding: 16px; }
nav { display: grid; gap: 8px; align-content: start; min-width: 130px; }
nav button.active { background: var(--accent); color: var(--bg); }
section { flex: 1; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 8px; text-align: left; border-bottom: 1px solid var(--accent); }
===*/

/*=== app.js
// Ustalar ro'yxati (ism, narx va tajriba namuna uchun)
const masters = [
  { name: "Aziz", years: 5, price: 50000 },
  { name: "Bek", years: 3, price: 40000 },
  { name: "Sardor", years: 8, price: 70000 },
  { name: "Jasur", years: 2, price: 35000 },
  { name: "Doston", years: 6, price: 60000 },
  { name: "Otabek", years: 4, price: 45000 },
  { name: "Rustam", years: 10, price: 80000 },
];

// Uch tildagi matnlar
const texts = {
  uz: { title: "Ustani tanlang", years: "yil tajriba", sum: "so'm", book: "Yozilish" },
  ru: { title: "Выберите мастера", years: "лет опыта", sum: "сум", book: "Записаться" },
  en: { title: "Choose a barber", years: "years of experience", sum: "UZS", book: "Book" },
};

const langSelect = document.querySelector("#lang");
const themeButton = document.querySelector("#theme");

// Ustalar kartalarini tanlangan tilda chizadi
function render() {
  const lang = langSelect.value;
  const t = texts[lang];

  document.documentElement.lang = lang;
  document.querySelector("#title").textContent = t.title;
  document.querySelector("#masters").innerHTML = masters.map((m) => `
    <article class="card">
      <img src="images/${m.name.toLowerCase()}.jpg" alt="${m.name}">
      <h3>${m.name}</h3>
      <p>${m.years} ${t.years}</p>
      <p>${m.price.toLocaleString("ru-RU")} ${t.sum}</p>
      <a class="btn" href="booking.html?master=${m.name}">${t.book}</a>
    </article>
  `).join("");
}

// Tanlov eslab qolinadi
langSelect.value = localStorage.getItem("lang") || "uz";
if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");

langSelect.addEventListener("change", () => {
  localStorage.setItem("lang", langSelect.value);
  render();
});

themeButton.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

render();
===*/

/*=== booking.html
<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBarbershop</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <a class="btn" href="index.html">←</a>
    <div>
      <select id="lang">
        <option value="uz">UZ</option>
        <option value="ru">RU</option>
        <option value="en">EN</option>
      </select>
      <button id="theme">🌙</button>
    </div>
  </header>
  <main>
    <h2 id="title"></h2>
    <form id="form">
      <input type="date" id="date" required>
      <select id="time" required></select>
      <input id="name" maxlength="40" required>
      <input id="phone" type="tel" placeholder="+998901234567" pattern="\+?[0-9]{9,15}" required>
      <button id="send"></button>
      <p id="message"></p>
    </form>
  </main>
  <script src="booking.js"></script>
</body>
</html>
===*/

/*=== booking.js
const texts = {
  uz: { title: "Yozilish", name: "Ismingiz", send: "Tasdiqlash", ok: "Yozildingiz!", error: "Xato yoki bu vaqt band.", busy: "band" },
  ru: { title: "Запись", name: "Ваше имя", send: "Подтвердить", ok: "Вы записаны!", error: "Ошибка или время занято.", busy: "занято" },
  en: { title: "Booking", name: "Your name", send: "Confirm", ok: "You are booked!", error: "Error or time is taken.", busy: "taken" },
};

const $ = (id) => document.querySelector("#" + id);
const master = new URLSearchParams(location.search).get("master");

// Matnlarni tanlangan tilda yozadi
function translate() {
  const t = texts[$("lang").value];
  $("title").textContent = `${t.title}: ${master}`;
  $("name").placeholder = t.name;
  $("send").textContent = t.send;
  $("message").textContent = "";
}

// Serverdan band vaqtlarni olib, ro'yxatni chizadi
async function loadTimes() {
  const res = await fetch(`/api/busy?master=${master}&date=${$("date").value}`);
  const busy = await res.json();
  const t = texts[$("lang").value];
  let options = "";
  for (let hour = 9; hour <= 20; hour++) {
    const time = String(hour).padStart(2, "0") + ":00";
    const taken = busy.includes(time);
    options += `<option value="${time}" ${taken ? "disabled" : ""}>${time} ${taken ? t.busy : ""}</option>`;
  }
  $("time").innerHTML = options;
}

$("form").addEventListener("submit", async (event) => {
  event.preventDefault(); // sahifa yangilanib ketmasin
  const res = await fetch("/api/book", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      master, date: $("date").value, time: $("time").value,
      name: $("name").value, phone: $("phone").value,
    }),
  });
  await loadTimes();
  $("message").textContent = texts[$("lang").value][res.ok ? "ok" : "error"];
});

$("lang").value = localStorage.getItem("lang") || "uz";
if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");

$("lang").addEventListener("change", () => {
  localStorage.setItem("lang", $("lang").value);
  translate();
  loadTimes();
});
$("theme").addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

// Bugungi sana (mahalliy vaqt bo'yicha)
const today = new Date().toLocaleDateString("sv-SE");
$("date").min = today;
$("date").value = today;
$("date").addEventListener("change", loadTimes);

translate();
loadTimes();
===*/

/*=== admin.html
<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>eBarbershop Admin</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header><h1>eBarbershop Admin</h1></header>

  <main id="login">
    <form id="form">
      <input type="password" id="password" placeholder="Parol" required>
      <button>Kirish</button>
      <p id="message"></p>
    </form>
  </main>

  <div id="panel" class="admin" hidden>
    <nav>
      <button data-page="today">Bugun</button>
      <button data-page="masters">Ustalar</button>
      <button data-page="clients">Mijozlar</button>
      <button id="logout">Chiqish</button>
    </nav>
    <section>
      <table id="table"></table>
    </section>
  </div>

  <script src="admin.js"></script>
</body>
</html>
===*/

/*=== admin.js
const $ = (id) => document.querySelector("#" + id);
let password = "";
let bookings = [];
let page = "today";

if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");

// Har bir admin so'roviga parol qo'shiladi
function api(url, method = "GET") {
  return fetch(url, { method, headers: { "x-password": encodeURIComponent(password) } });
}

async function load() {
  const res = await api("/api/admin/bookings");
  if (!res.ok) {
    $("message").textContent = "Parol noto'g'ri";
    return;
  }
  bookings = await res.json();
  $("login").hidden = true;
  $("panel").hidden = false;
  render();
}

// textContent ishlatiladi: mijoz yozgan matn kod bo'lib ishlamaydi
function addRow(cells, tag = "td") {
  const row = $("table").insertRow();
  for (const value of cells) {
    const cell = document.createElement(tag);
    cell.append(value);
    row.append(cell);
  }
}

function render() {
  $("table").innerHTML = "";
  document.querySelectorAll("[data-page]").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  const sorted = [...bookings].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  if (page === "today") {
    const today = new Date().toLocaleDateString("sv-SE");
    addRow(["Vaqt", "Mijoz", "Usta", "Keldi"], "th");
    for (const b of sorted.filter((x) => x.date === today)) {
      const button = document.createElement("button");
      button.textContent = b.came ? "✅" : "Belgilash";
      button.onclick = async () => {
        await api("/api/admin/came?id=" + b.id, "POST");
        load();
      };
      addRow([b.time, b.name, b.master, button]);
    }
  }

  if (page === "masters") {
    // Har bir usta bo'yicha sanaymiz
    addRow(["Usta", "Yozilgan", "Kelgan"], "th");
    for (const master of new Set(bookings.map((b) => b.master))) {
      const own = bookings.filter((b) => b.master === master);
      addRow([master, own.length, own.filter((b) => b.came).length]);
    }
  }

  if (page === "clients") {
    addRow(["Sana", "Vaqt", "Mijoz", "Telefon", "Usta"], "th");
    for (const b of sorted) addRow([b.date, b.time, b.name, b.phone, b.master]);
  }
}

$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  password = $("password").value;
  load();
});

document.querySelectorAll("[data-page]").forEach((button) => {
  button.onclick = () => {
    page = button.dataset.page;
    render();
  };
});

$("logout").onclick = () => location.reload();
===*/
