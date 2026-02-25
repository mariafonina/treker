# Трекер привычек — Telegram Mini App

Минималистичный трекер привычек внутри Telegram.

## Стек
- **Frontend:** React + Vite + TypeScript
- **Backend:** Hono + SQLite (better-sqlite3)
- **Бот:** grammY
- **Telegram SDK:** @twa-dev/sdk

## Быстрый старт

### 1. Переменные окружения
```bash
cp .env.example .env
# Заполни BOT_TOKEN и WEBAPP_URL
```

### 2. Backend
```bash
cd backend
npm install
npm run dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Telegram Bot
Создай бота через @BotFather, получи токен, укажи в `.env`.
Настрой Mini App URL через @BotFather → /newapp.

## Структура
```
frontend/   — React приложение (Telegram Mini App)
backend/    — API сервер + Telegram бот + напоминания
```

## Функционал MVP
- ✅ Авторизация через Telegram
- ✅ Создание/редактирование/удаление привычек
- ✅ Ежедневная отметка выполнения
- ✅ Навигация по дням
- ✅ Стрики 🔥
- ✅ Статистика и тепловая карта
- ✅ Напоминания через бота
- ✅ Адаптивная тема (светлая/тёмная)
