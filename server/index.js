const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Load .env if present (Node 20.12+ / 26 supports process.loadEnvFile, with manual fallback)
const envPath = path.join(__dirname, "..", ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const { SERVICES, TIME_SLOTS, loadMasters, saveMasters, loadBookings, saveBookings } = require("./data");
const { createTelegramBot } = require("./telegram");

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "salom";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "0000";
const DIST_DIR = path.join(__dirname, "..", "client", "dist");
const PUBLIC_DIR = path.join(__dirname, "..", "client", "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const telegram = createTelegramBot({
  token: process.env.BOT_TOKEN,
  chatId: process.env.CHAT_ID,
});

function replyJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-username, x-password",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10000) {
        req.destroy();
        reject(new Error("Body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function isValidBooking(b, mastersList) {
  const masterExists = mastersList.some((m) => m.name === b.master);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(b.date);
  const validTime = TIME_SLOTS.includes(b.time);
  const notPast = validDate && validTime && new Date(`${b.date}T${b.time}:00+05:00`) > new Date();
  const validName = typeof b.name === "string" && b.name.trim().length >= 2 && b.name.trim().length <= 50;
  const cleanPhone = typeof b.phone === "string" ? b.phone.replace(/[\s()-]/g, "") : "";
  const validPhone = /^\+?\d{9,15}$/.test(cleanPhone);

  return masterExists && validDate && validTime && notPast && validName && validPhone;
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return replyJson(res, 204, {});
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  // Public API
  if (pathname === "/api/masters" && req.method === "GET") {
    return replyJson(res, 200, { masters: loadMasters(), services: SERVICES, timeSlots: TIME_SLOTS });
  }

  if (pathname === "/api/busy" && req.method === "GET") {
    const master = url.searchParams.get("master");
    const date = url.searchParams.get("date");
    const bookings = loadBookings();
    const busy = bookings
      .filter((b) => b.master === master && b.date === date && b.status !== "cancelled")
      .map((b) => b.time);
    return replyJson(res, 200, busy);
  }

  if (pathname === "/api/book" && req.method === "POST") {
    let b;
    try {
      b = await readBody(req);
    } catch {
      return replyJson(res, 400, { error: "Invalid request body" });
    }

    const mastersList = loadMasters();
    if (!isValidBooking(b, mastersList)) {
      return replyJson(res, 400, { error: "Validation failed. Check date, time, name, and phone." });
    }

    const bookings = loadBookings();
    const taken = bookings.some(
      (x) => x.master === b.master && x.date === b.date && x.time === b.time && x.status !== "cancelled"
    );
    if (taken) {
      return replyJson(res, 409, { error: "This time slot is already booked." });
    }

    const masterObj = mastersList.find((m) => m.name === b.master);
    const serviceObj = SERVICES.find((s) => s.id === b.serviceId) || SERVICES[0];
    const finalPrice = Math.max(20000, masterObj.price + (serviceObj.priceAdd || 0));

    const booking = {
      id: crypto.randomUUID(),
      came: false,
      status: "pending",
      master: masterObj.name,
      serviceId: serviceObj.id,
      serviceName: serviceObj.name.uz,
      price: finalPrice,
      date: b.date,
      time: b.time,
      name: b.name.trim(),
      phone: b.phone.replace(/[\s()-]/g, ""),
      createdAt: new Date().toISOString(),
    };

    bookings.push(booking);
    saveBookings(bookings);

    let telegramSent = true;
    try {
      await telegram.sendBookingNotification(booking);
    } catch (err) {
      telegramSent = false;
      console.error("[Telegram notify error]", err.message);
    }

    return replyJson(res, 200, { ok: true, booking, telegramSent });
  }

  // Admin API
  if (pathname.startsWith("/api/admin/")) {
    const providedUser = decodeURIComponent(req.headers["x-username"] || "");
    const providedPass = decodeURIComponent(req.headers["x-password"] || "");
    if (!ADMIN_PASSWORD || providedUser !== ADMIN_USERNAME || providedPass !== ADMIN_PASSWORD) {
      return setTimeout(() => replyJson(res, 401, { error: "Unauthorized" }), 600);
    }

    if (pathname === "/api/admin/bookings" && req.method === "GET") {
      return replyJson(res, 200, loadBookings());
    }

    if (pathname === "/api/admin/master" && req.method === "POST") {
      let body;
      try {
        body = await readBody(req);
      } catch {
        return replyJson(res, 400, { error: "Invalid JSON" });
      }
      const mastersList = loadMasters();
      const idx = mastersList.findIndex((m) => m.id === body.id);
      if (idx === -1) return replyJson(res, 404, { error: "Barber not found" });

      const current = mastersList[idx];
      const nextRating = Number(body.rating);
      const nextPrice = Number(body.price);
      const nextYears = Number(body.years);
      const nextReviews = Number(body.reviews);

      mastersList[idx] = {
        ...current,
        rating: Number.isFinite(nextRating) ? Math.min(5, Math.max(1, Math.round(nextRating * 10) / 10)) : current.rating,
        price: Number.isFinite(nextPrice) && nextPrice >= 10000 ? nextPrice : current.price,
        years: Number.isFinite(nextYears) && nextYears >= 0 ? nextYears : current.years,
        reviews: Number.isFinite(nextReviews) && nextReviews >= 0 ? nextReviews : current.reviews,
      };
      saveMasters(mastersList);
      return replyJson(res, 200, { ok: true, master: mastersList[idx] });
    }

    if (pathname === "/api/admin/master/add" && req.method === "POST") {
      let body;
      try {
        body = await readBody(req);
      } catch {
        return replyJson(res, 400, { error: "Invalid JSON" });
      }
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 2) return replyJson(res, 400, { error: "Name is required" });

      const mastersList = loadMasters();
      const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || `barber-${Date.now()}`;
      const id = mastersList.some((m) => m.id === baseId) ? `${baseId}-${Date.now()}` : baseId;
      const specText = (body.specialty || "").trim() || "Klassik va zamonaviy soch turmaklari";

      const newMaster = {
        id,
        name,
        years: Math.max(0, Number(body.years) || 1),
        price: Math.max(10000, Number(body.price) || 40000),
        rating: Math.min(5, Math.max(1, Math.round((Number(body.rating) || 4.8) * 10) / 10)),
        reviews: Math.max(0, Number(body.reviews) || 0),
        image: (body.image || "").trim() || "/images/aziz.jpg",
        specialty: { uz: specText, ru: specText, en: specText },
        bio: { uz: specText, ru: specText, en: specText },
      };

      mastersList.push(newMaster);
      saveMasters(mastersList);
      return replyJson(res, 200, { ok: true, master: newMaster });
    }

    if (pathname === "/api/admin/master/delete" && req.method === "POST") {
      const id = url.searchParams.get("id");
      const mastersList = loadMasters();
      const next = mastersList.filter((m) => m.id !== id);
      if (next.length === mastersList.length) {
        return replyJson(res, 404, { error: "Barber not found" });
      }
      saveMasters(next);
      return replyJson(res, 200, { ok: true });
    }

    if (pathname === "/api/admin/came" && req.method === "POST") {
      const id = url.searchParams.get("id");
      const bookings = loadBookings();
      const booking = bookings.find((b) => b.id === id);
      if (!booking) return replyJson(res, 404, { error: "Not found" });
      booking.came = !booking.came;
      booking.status = booking.came ? "completed" : "pending";
      saveBookings(bookings);
      return replyJson(res, 200, { ok: true, booking });
    }

    if (pathname === "/api/admin/cancel" && req.method === "POST") {
      const id = url.searchParams.get("id");
      const bookings = loadBookings();
      const booking = bookings.find((b) => b.id === id);
      if (!booking) return replyJson(res, 404, { error: "Not found" });
      booking.status = booking.status === "cancelled" ? "pending" : "cancelled";
      if (booking.status === "cancelled") booking.came = false;
      saveBookings(bookings);
      return replyJson(res, 200, { ok: true, booking });
    }

    if (pathname === "/api/admin/test-telegram" && req.method === "POST") {
      const result = await telegram.sendTestMessage();
      return replyJson(res, result.ok ? 200 : 502, result);
    }

    return replyJson(res, 404, { error: "Admin endpoint not found" });
  }

  // Static assets from client/dist or client/public
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  if (serveStaticFile(res, path.join(DIST_DIR, safePath))) return;
  if (serveStaticFile(res, path.join(PUBLIC_DIR, safePath))) return;

  // SPA fallback to client/dist/index.html
  const indexHtml = path.join(DIST_DIR, "index.html");
  if (serveStaticFile(res, indexHtml)) return;

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("eBarbershop API is running. Build the React frontend with `npm run build` or run `npm run dev:client`.");
});

server.listen(PORT, () => {
  console.log(`eBarbershop server running at http://localhost:${PORT}`);
  telegram.startPolling();
});
