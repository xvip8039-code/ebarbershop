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
      <img src="images/${m.name.toLowerCase()}.jpg" alt="${m.name}" onerror="this.outerHTML='<div class=avatar>${m.name[0]}</div>'">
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
