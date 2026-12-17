# eBarbershop

Modern multi-page React barbershop website with Node.js backend, Admin Panel (sidebar, stats, barber management & star ratings), New Year mode, 3 languages (UZ / RU / EN), Dark/Light theme, and Telegram Bot integration.

## Setup

1. Create `.env` at root:
```env
BOT_TOKEN=your_telegram_bot_token
CHAT_ID=your_telegram_chat_id
ADMIN_USERNAME=salom
ADMIN_PASSWORD=0000
PORT=3000
```

2. Install frontend dependencies & build:
```bash
npm --prefix client install
npm run build
```

3. Start server:
```bash
npm start
```
