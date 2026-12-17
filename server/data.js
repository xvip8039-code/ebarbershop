const fs = require("fs");
const path = require("path");

const BOOKINGS_FILE = path.join(__dirname, "..", "bookings.json");
const MASTERS_FILE = path.join(__dirname, "..", "masters.json");

const DEFAULT_MASTERS = [
  {
    id: "aziz",
    name: "Aziz",
    years: 5,
    price: 50000,
    rating: 4.9,
    reviews: 124,
    image: "/images/aziz.jpg",
    specialty: {
      uz: "Fade va zamonaviy soch turmaklari",
      ru: "Фейд и современные стрижки",
      en: "Skin fade & modern haircuts",
    },
    bio: {
      uz: "Har bir mijozning yuz tuzilishiga mos zamonaviy fade va klassik uslublar ustasi.",
      ru: "Мастер современных фейдов и классических стрижек с индивидуальным подходом.",
      en: "Specialist in precision skin fades and tailored modern styles.",
    },
  },
  {
    id: "bek",
    name: "Bek",
    years: 3,
    price: 40000,
    rating: 4.8,
    reviews: 89,
    image: "/images/bek.jpg",
    specialty: {
      uz: "Teksturali crop va yoshlar uslubi",
      ru: "Текстурный кроп и молодёжный стиль",
      en: "Textured crop & youth styling",
    },
    bio: {
      uz: "Yoshlar orasida ommabop trend turmaklar va tezkor sifatli xizmat.",
      ru: "Популярные молодёжные стрижки и быстрый качественный сервис.",
      en: "Trend-focused cuts with clean line-ups and effortless styling.",
    },
  },
  {
    id: "sardor",
    name: "Sardor",
    years: 8,
    price: 70000,
    rating: 5.0,
    reviews: 215,
    image: "/images/sardor.jpg",
    specialty: {
      uz: "Klassik turmak va soqol dizayni",
      ru: "Классика и моделирование бороды",
      en: "Classic cuts & beard sculpting",
    },
    bio: {
      uz: "8 yillik tajribaga ega katta usta. Klassik uslub va soqol parvarishi bo'yicha mutaxassis.",
      ru: "Старший мастер с 8-летним опытом. Эксперт по классике и уходу за бородой.",
      en: "Senior barber with 8 years of mastery in classic cuts and hot-towel shaves.",
    },
  },
  {
    id: "jasur",
    name: "Jasur",
    years: 2,
    price: 35000,
    rating: 4.7,
    reviews: 64,
    image: "/images/jasur.jpg",
    specialty: {
      uz: "Taper fade va bolalar turmagi",
      ru: "Тейпер фейд и детские стрижки",
      en: "Taper fade & kids haircuts",
    },
    bio: {
      uz: "Saranjom taper fade va bolalar hamda o'smirlar uchun qulay xizmat.",
      ru: "Аккуратный тейпер фейд и комфортные стрижки для детей и подростков.",
      en: "Clean taper fades and friendly, patient service for all ages.",
    },
  },
  {
    id: "doston",
    name: "Doston",
    years: 6,
    price: 60000,
    rating: 4.9,
    reviews: 158,
    image: "/images/doston.jpg",
    specialty: {
      uz: "Slick back va qirollik soqol olish",
      ru: "Слик-бэк и королевское бритьё",
      en: "Slick back & royal shave",
    },
    bio: {
      uz: "Issiq sochiq bilan soqol olish va jiddiy biznes uslubidagi turmaklar ustasi.",
      ru: "Мастер королевского бритья горячим полотенцем и деловых стрижек.",
      en: "Expert in executive slick-backs and traditional hot-towel straight-razor shaves.",
    },
  },
  {
    id: "otabek",
    name: "Otabek",
    years: 4,
    price: 45000,
    rating: 4.8,
    reviews: 102,
    image: "/images/otabek.jpg",
    specialty: {
      uz: "Jingalak sochlar va yuz parvarishi",
      ru: "Кудрявые волосы и уход за лицом",
      en: "Curly hair & facial care",
    },
    bio: {
      uz: "Jingalak va qalin sochlarni to'g'ri shakllantirish hamda yuz niqoblari bo'yicha usta.",
      ru: "Специалист по укладке кудрявых волос и комплексному уходу за лицом.",
      en: "Curly hair specialist offering precision shaping and revitalizing facial treatments.",
    },
  },
  {
    id: "rustam",
    name: "Rustam",
    years: 10,
    price: 80000,
    rating: 5.0,
    reviews: 310,
    image: "/images/rustam.jpg",
    specialty: {
      uz: "VIP kompleks va bosh usta",
      ru: "VIP-комплекс и шеф-барбер",
      en: "VIP grooming & master barber",
    },
    bio: {
      uz: "10 yillik tajribaga ega bosh usta. To'liq VIP xizmat: soch, soqol va parvarish.",
      ru: "Шеф-барбер с 10-летним стажем. Полный VIP-уход: стрижка, борода и стайлинг.",
      en: "Head master barber with 10 years of experience delivering full VIP grooming.",
    },
  },
];

const SERVICES = [
  {
    id: "haircut",
    duration: "45 min",
    priceAdd: 0,
    name: { uz: "Erkaklar soch turmagi", ru: "Мужская стрижка", en: "Men's Haircut" },
    desc: {
      uz: "Soch yuvish, usta maslahati, turmaklash va ukladka.",
      ru: "Мытьё головы, консультация мастера, стрижка и укладка.",
      en: "Wash, consultation, precision cut, and styling.",
    },
  },
  {
    id: "beard",
    duration: "30 min",
    priceAdd: -15000,
    name: { uz: "Soqol tekislash va dizayn", ru: "Моделирование бороды", en: "Beard Sculpt & Trim" },
    desc: {
      uz: "Ustara bilan kontur chiqarish, issiq sochiq va balzam.",
      ru: "Окантовка опасной бритвой, горячее полотенце и бальзам.",
      en: "Razor line-up, hot towel treatment, and nourishing balm.",
    },
  },
  {
    id: "combo",
    duration: "75 min",
    priceAdd: 25000,
    name: { uz: "Soch + Soqol (Kompleks)", ru: "Стрижка + Борода (Комплекс)", en: "Haircut + Beard Combo" },
    desc: {
      uz: "To'liq ko'rinish: soch turmagi, soqol dizayni va yuz parvarishi.",
      ru: "Полный образ: стрижка, моделирование бороды и уход.",
      en: "Complete grooming package for hair and beard.",
    },
  },
  {
    id: "vip",
    duration: "90 min",
    priceAdd: 50000,
    name: { uz: "VIP Qirollik parvarishi", ru: "VIP Королевский уход", en: "VIP Royal Grooming" },
    desc: {
      uz: "Soch, soqol, qora niqob, bug'li muolaja va bosh massaji.",
      ru: "Стрижка, борода, чёрная маска, распаривание и массаж головы.",
      en: "Haircut, beard, black charcoal mask, steam, and scalp massage.",
    },
  },
];

const TIME_SLOTS = [
  "09:00", "10:00", "11:00", "12:00",
  "13:00", "14:00", "15:00", "16:00",
  "17:00", "18:00", "19:00", "20:00",
];

function loadMasters() {
  try {
    if (!fs.existsSync(MASTERS_FILE)) {
      fs.writeFileSync(MASTERS_FILE, JSON.stringify(DEFAULT_MASTERS, null, 2), "utf8");
      return DEFAULT_MASTERS;
    }
    const raw = fs.readFileSync(MASTERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_MASTERS;
  } catch {
    return DEFAULT_MASTERS;
  }
}

function saveMasters(masters) {
  fs.writeFileSync(MASTERS_FILE, JSON.stringify(masters, null, 2), "utf8");
}

function loadBookings() {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    const raw = fs.readFileSync(BOOKINGS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookings(bookings) {
  fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), "utf8");
}

module.exports = {
  get MASTERS() {
    return loadMasters();
  },
  SERVICES,
  TIME_SLOTS,
  loadMasters,
  saveMasters,
  loadBookings,
  saveBookings,
};
