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
