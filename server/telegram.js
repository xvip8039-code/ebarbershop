const { MASTERS, loadBookings, saveBookings } = require("./data");

function createTelegramBot({ token, chatId }) {
  if (!token || !chatId) {
    console.warn("[Telegram] BOT_TOKEN or CHAT_ID missing — bot disabled.");
    return {
      sendBookingNotification: async () => {},
      sendTestMessage: async () => ({ ok: false, error: "Missing credentials" }),
      startPolling: () => {},
    };
  }

  const baseUrl = `https://api.telegram.org/bot${token}`;

  async function apiCall(method, payload) {
    const res = await fetch(`${baseUrl}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.description || `Telegram ${method} failed`);
    }
    return data.result;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  async function sendBookingNotification(booking) {
    const priceText = (booking.price || 0).toLocaleString("ru-RU");
    const text = [
      `✂️ <b>Yangi yozilish — eBarbershop</b>`,
      ``,
      `💈 <b>Usta:</b> ${escapeHtml(booking.master)}`,
      `🧴 <b>Xizmat:</b> ${escapeHtml(booking.serviceName || "Soch turmagi")}`,
      `📅 <b>Sana:</b> ${escapeHtml(booking.date)}`,
      `⏰ <b>Vaqt:</b> ${escapeHtml(booking.time)}`,
      `👤 <b>Mijoz:</b> ${escapeHtml(booking.name)}`,
      `📞 <b>Telefon:</b> <code>${escapeHtml(booking.phone)}</code>`,
      `💰 <b>Narx:</b> ${priceText} so'm`,
    ].join("\n");

    return apiCall("sendMessage", {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "✅ Keldi (Belgilash)", callback_data: `came:${booking.id}` },
            { text: "❌ Bekor qilish", callback_data: `cancel:${booking.id}` },
          ],
        ],
      },
    });
  }

  async function sendTestMessage() {
    try {
      await apiCall("sendMessage", {
        chat_id: chatId,
        text: "✅ <b>eBarbershop</b> Telegram boti muvaffaqiyatli ulandi va ishlamoqda!",
        parse_mode: "HTML",
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function formatTodayBookings() {
    const today = new Date().toLocaleDateString("sv-SE");
    const bookings = loadBookings()
      .filter((b) => b.date === today && b.status !== "cancelled")
      .sort((a, b) => a.time.localeCompare(b.time));

    if (bookings.length === 0) {
      return `📅 <b>Bugun (${today})</b> uchun hozircha yozilishlar yo'q.`;
    }

    const lines = bookings.map((b) => {
      const icon = b.came ? "✅" : "⏳";
      return `${icon} <b>${b.time}</b> — ${escapeHtml(b.master)} | ${escapeHtml(b.name)} (<code>${escapeHtml(b.phone)}</code>)`;
    });

    return `📅 <b>Bugungi yozilishlar (${today}):</b>\n\n${lines.join("\n")}`;
  }

  function formatStats() {
    const bookings = loadBookings().filter((b) => b.status !== "cancelled");
    const total = bookings.length;
    const cameList = bookings.filter((b) => b.came);
    const totalRevenue = cameList.reduce((sum, b) => sum + (b.price || 0), 0);

    const byMaster = MASTERS.map((m) => {
      const own = bookings.filter((b) => b.master === m.name);
      const came = own.filter((b) => b.came);
      const rev = came.reduce((s, b) => s + (b.price || m.price), 0);
      return `• <b>${m.name}</b>: ${came.length}/${own.length} keldi — ${rev.toLocaleString("ru-RU")} so'm`;
    });

    return [
      `📊 <b>eBarbershop Umumiy Statistika</b>`,
      ``,
      `📌 Jami yozilishlar: <b>${total}</b>`,
      `✅ Kelgan mijozlar: <b>${cameList.length}</b>`,
      `💰 Jami tushum: <b>${totalRevenue.toLocaleString("ru-RU")} so'm</b>`,
      ``,
      `💈 <b>Ustalar bo'yicha:</b>`,
      ...byMaster,
    ].join("\n");
  }

  function formatBarbers() {
    const lines = MASTERS.map(
      (m) => `✂️ <b>${m.name}</b> — ${m.years} yil tajriba | ${m.price.toLocaleString("ru-RU")} so'm | ⭐ ${m.rating}`
    );
    return `💈 <b>eBarbershop Ustalarimiz (7 nafar):</b>\n\n${lines.join("\n")}`;
  }

  async function handleCommand(message) {
    const fromChatId = String(message.chat.id);
    if (fromChatId !== String(chatId)) {
      await apiCall("sendMessage", {
        chat_id: fromChatId,
        text: "Salom! Bu eBarbershop admin boti. Mijozlar sayt orqali navbatga yozilishlari mumkin.",
      });
      return;
    }

    const text = (message.text || "").trim().split(/\s+/)[0].toLowerCase();

    if (text === "/start" || text === "/help") {
      await apiCall("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: [
          `💈 <b>Assalomu alaykum, Ibo aka!</b>`,
          `<b>eBarbershop</b> boshqaruv botiga xush kelibsiz.`,
          ``,
          `Quyidagi buyruqlardan foydalanishingiz mumkin:`,
          `/today — Bugungi barcha yozilishlar`,
          `/stats — Ustalar daromadi va statistika`,
          `/barbers — 7 nafar usta ro'yxati`,
          `/help — Yordam`,
        ].join("\n"),
        reply_markup: {
          keyboard: [
            [{ text: "/today" }, { text: "/stats" }],
            [{ text: "/barbers" }, { text: "/help" }],
          ],
          resize_keyboard: true,
        },
      });
    } else if (text === "/today") {
      await apiCall("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: formatTodayBookings(),
      });
    } else if (text === "/stats") {
      await apiCall("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: formatStats(),
      });
    } else if (text === "/barbers") {
      await apiCall("sendMessage", {
        chat_id: chatId,
        parse_mode: "HTML",
        text: formatBarbers(),
      });
    }
  }

  async function handleCallback(callbackQuery) {
    const data = callbackQuery.data || "";
    const [action, bookingId] = data.split(":");
    const bookings = loadBookings();
    const booking = bookings.find((b) => b.id === bookingId);

    if (!booking) {
      await apiCall("answerCallbackQuery", {
        callback_query_id: callbackQuery.id,
        text: "Yozilish topilmadi!",
        show_alert: true,
      });
      return;
    }

    let statusBadge = "";
    if (action === "came") {
      booking.came = !booking.came;
      booking.status = booking.came ? "completed" : "pending";
      saveBookings(bookings);
      statusBadge = booking.came ? "✅ Mijoz keldi deb belgilandi" : "⏳ Kutilmoqda holatiga qaytarildi";
    } else if (action === "cancel") {
      booking.status = "cancelled";
      booking.came = false;
      saveBookings(bookings);
      statusBadge = "❌ Yozilish bekor qilindi";
    }

    await apiCall("answerCallbackQuery", {
      callback_query_id: callbackQuery.id,
      text: statusBadge,
    });

    const msg = callbackQuery.message;
    if (msg && msg.text) {
      const baseText = msg.text.split("\n\nHolat:")[0];
      await apiCall("editMessageText", {
        chat_id: msg.chat.id,
        message_id: msg.message_id,
        text: `${baseText}\n\nHolat: ${statusBadge}`,
        reply_markup:
          booking.status === "cancelled"
            ? { inline_keyboard: [] }
            : {
                inline_keyboard: [
                  [
                    {
                      text: booking.came ? "↩️ Kelmadi deb o'zgartirish" : "✅ Keldi (Belgilash)",
                      callback_data: `came:${booking.id}`,
                    },
                    { text: "❌ Bekor qilish", callback_data: `cancel:${booking.id}` },
                  ],
                ],
              },
      }).catch(() => {});
    }
  }

  let offset = 0;
  let pollingActive = false;

  async function pollLoop() {
    while (pollingActive) {
      try {
        const res = await fetch(`${baseUrl}/getUpdates?offset=${offset}&timeout=25`);
        const json = await res.json();
        if (json.ok && Array.isArray(json.result)) {
          for (const update of json.result) {
            offset = update.update_id + 1;
            if (update.message && update.message.text) {
              await handleCommand(update.message).catch((e) => console.error("[Telegram cmd]", e.message));
            } else if (update.callback_query) {
              await handleCallback(update.callback_query).catch((e) => console.error("[Telegram cb]", e.message));
            }
          }
        }
      } catch (err) {
        console.error("[Telegram poll]", err.message);
        await new Promise((r) => setTimeout(r, 4000));
      }
    }
  }

  function startPolling() {
    if (pollingActive) return;
    pollingActive = true;
    pollLoop();
    console.log("[Telegram] Bot polling started.");
  }

  return {
    sendBookingNotification,
    sendTestMessage,
    startPolling,
  };
}

module.exports = { createTelegramBot };
