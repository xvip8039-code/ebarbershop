const $ = (id) => document.querySelector("#" + id);
let password = "";
let bookings = [];
let page = "today";
// Narxlar bosh sahifadagi narxlar bilan bir xil bo'lishi kerak
const prices = { Aziz: 50000, Bek: 40000, Sardor: 70000, Jasur: 35000, Doston: 60000, Otabek: 45000, Rustam: 80000 };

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
    addRow(["Usta", "Yozilgan", "Kelgan", "Daromad (so'm)"], "th");
    for (const master of new Set(bookings.map((b) => b.master))) {
      const own = bookings.filter((b) => b.master === master);
      const came = own.filter((b) => b.came).length;
      addRow([master, own.length, came, (came * prices[master]).toLocaleString("ru-RU")]);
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
