# 🤖 Textile Bot - Умный финансовый бот для швейного бизнеса

Telegram бот с AI для учёта расходов/доходов. Понимает естественную речь, голосовые сообщения и отвечает на аналитические вопросы.

---

## 🚀 Быстрый старт

### 1️⃣ Установка

```bash
# Установи Node.js 18+ (если нет)
# https://nodejs.org/

# Клонируй или скачай проект
cd textile-bot

# Установи зависимости
npm install
```

### 2️⃣ Настройка Supabase

1. **Создай проект:**
   - Иди на https://supabase.com
   - Sign up / Log in
   - Create new project:
     - Name: `textile-business`
     - Password: придумай надёжный пароль
     - Region: **Singapore** (ближе к Кыргызстану)

2. **Запусти SQL скрипт:**
   - Открой **SQL Editor** в Supabase
   - Скопируй содержимое файла `database-setup.sql`
   - Нажми **Run**
   - Должно появиться: "✅ База данных успешно создана!"

3. **Получи ключи:**
   - Settings → API
   - Скопируй:
     - **URL**: `https://xxxxx.supabase.co`
     - **anon/public key**: `eyJhbGc...`

### 3️⃣ Настройка OpenAI

1. **Получи API ключ:**
   - Иди на https://platform.openai.com
   - Login / Sign up
   - API keys → Create new secret key
   - Скопируй ключ (начинается с `sk-`)

2. **Пополни баланс:**
   - Billing → Add payment method
   - Добавь минимум $5-10

### 4️⃣ Настройка переменных окружения

1. **Создай файл `.env`:**
   ```bash
   cp .env.example .env
   ```

2. **Заполни данные:**
   ```env
   TELEGRAM_TOKEN=8455815049:AAH5PI3j3nkoaqvMF4kBxt8tG936Kiycn7w
   SUPABASE_URL=https://твой-проект.supabase.co
   SUPABASE_KEY=твой_anon_key
   OPENAI_API_KEY=sk-твой_ключ
   OWNER_ID=7942779556
   ```

### 5️⃣ Запуск

```bash
# Локально (для теста)
npm start

# Или с автоперезагрузкой при изменениях
npm run dev
```

Если всё работает, увидишь:
```
🤖 Бот запускается...
✅ Бот успешно запущен!
👑 Owner ID: 7942779556
🌍 Timezone: Asia/Bishkek
```

---

## 🌐 Деплой на Railway

### Вариант 1: Через GitHub

1. **Создай репозиторий:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/твой-username/textile-bot.git
   git push -u origin main
   ```

2. **Деплой на Railway:**
   - Иди на https://railway.app
   - New Project → Deploy from GitHub
   - Выбери свой репозиторий
   - Railway автоматически обнаружит Node.js

3. **Добавь переменные окружения:**
   - Settings → Variables → Raw Editor
   - Вставь:
     ```
     TELEGRAM_TOKEN=8455815049:AAH5PI3j3nkoaqvMF4kBxt8tG936Kiycn7w
     SUPABASE_URL=https://твой-проект.supabase.co
     SUPABASE_KEY=твой_anon_key
     OPENAI_API_KEY=sk-твой_ключ
     OWNER_ID=7942779556
     ```

4. **Деплой!**
   - Railway автоматически задеплоит
   - Логи: Deployments → View Logs

### Вариант 2: Через Railway CLI

```bash
# Установи Railway CLI
npm install -g @railway/cli

# Логин
railway login

# Инициализация
railway init

# Добавь переменные
railway variables set TELEGRAM_TOKEN=...
railway variables set SUPABASE_URL=...
railway variables set SUPABASE_KEY=...
railway variables set OPENAI_API_KEY=...
railway variables set OWNER_ID=7942779556

# Деплой
railway up
```

---

## 📖 Использование

### Для Owner (ты):

**Ввод данных:**
```
Ты: "Гульнар зп 45к"
Бот: ✅ ЗП Гульнар 45000

Ты: "кнопки 2к барашек 15к"
Бот: ✅ Закуп: Кнопки 2000, Барашек 15000

Ты: "от 15го турар аванс 20к"
Бот: ✅ Аванс Турар 20000 (15.12)
```

**Голосовой ввод:**
```
🎤 "Записывай. От пятнадцатого числа кнопки две тысячи, 
    барашек пятнадцать тысяч, доставка три с половиной."

Бот: ✅ Записал 3 операции (15.12):
     📦 Кнопки: 2 000 с
     📦 Барашек: 15 000 с
     🚚 Доставка: 3 500 с
```

**Вопросы AI:**
```
Ты: "Сколько потратил на ЗП в декабре?"
Бот: 💼 ЗП декабрь: 285 000 с
     ├ Гульнар: 90 000 с
     ├ Турар: 95 000 с
     └ Жазгуль: 100 000 с
```

### Для других ролей:

**Boss/Manager:**
- Просмотр всех данных
- Вопросы AI
- Статистика

**Worker:**
- Просмотр только своих данных
- Вопросы про свою зарплату

---

## 🎯 Возможности

### ✅ Что умеет:

- 🎤 **Голосовой ввод** (через Whisper API)
- 💬 **Естественная речь** ("Гульнар зп 45к")
- 🧠 **Контекст разговора** (помнит последние 10 сообщений)
- 📊 **AI аналитика** (отвечает на вопросы)
- 🔐 **Система ролей** (owner/boss/manager/worker)
- ⚡ **Массовый ввод** (несколько операций сразу)
- 🗓️ **Умные даты** ("от 15го", "вчера", "сегодня")

### 📋 Категории:

- 💼 **ЗП** - зарплата сотрудников
- 💵 **АВАНС** - аванс сотрудникам
- 📦 **Закуп** - материалы (кнопки, барашек, нитки)
- 🚚 **Прочие расходы** - доставка, такси
- 💰 **Поступление ДС** - деньги от клиентов

---

## 🔧 Настройка

### Добавление пользователей:

```sql
-- Добавить Boss
INSERT INTO users (telegram_id, username, first_name, role, permissions) 
VALUES (
  123456789,
  'boss_username',
  'Имя Boss',
  'boss',
  '{"can_write": false, "can_read_all": true}'
);

-- Добавить Worker
INSERT INTO users (telegram_id, username, first_name, role, permissions) 
VALUES (
  987654321,
  'worker_username',
  'Гульнар',
  'worker',
  '{"can_write": false, "can_read_own": true}'
);
```

### Изменение категорий:

Отредактируй `config.js`:
```javascript
CATEGORIES: {
  'Новая категория': {
    type: 'expense',  // или 'income'
    emoji: '🎯',
    description: 'Описание'
  }
}
```

---

## 📊 Структура проекта

```
textile-bot/
├── package.json          # Зависимости
├── .env.example          # Шаблон переменных окружения
├── config.js             # Конфигурация
├── database.js           # Работа с Supabase
├── ai.js                 # ChatGPT интеграция
├── index.js              # Главный файл бота
├── database-setup.sql    # SQL для создания БД
└── README.md             # Документация
```

---

## 🐛 Решение проблем

### Бот не запускается:

1. Проверь переменные в `.env`
2. Проверь что установлены зависимости: `npm install`
3. Проверь логи: должно быть "✅ Бот успешно запущен!"

### Бот не отвечает:

1. Проверь что твой Telegram ID правильный
2. Проверь что ты добавлен в базу как owner
3. Проверь в Supabase: `SELECT * FROM users WHERE telegram_id = 7942779556;`

### GPT не парсит:

1. Проверь что у тебя есть баланс на OpenAI
2. Проверь API ключ
3. Проверь модель в config.js (должно быть `gpt-4-turbo-preview`)

### База данных не создаётся:

1. Проверь что скопировал весь SQL скрипт
2. Проверь что нет ошибок в SQL Editor
3. Попробуй запустить по частям (сначала CREATE TABLE, потом INSERT)

---

## 💰 Стоимость

### OpenAI API:
- **GPT-4 Turbo**: ~$0.01 за 1000 токенов входа, ~$0.03 за 1000 токенов выхода
- **Whisper**: ~$0.006 за минуту аудио
- **Примерно**: $5-10 в месяц при активном использовании

### Supabase:
- **Free tier**: 500 MB БД, 2 GB transfer (хватит надолго)
- **Pro**: $25/месяц (если понадобится больше)

### Railway:
- **Free tier**: $5 credit/месяц (хватит для начала)
- **Developer**: $5/месяц фиксированно

---

## 🔐 Безопасность

- ✅ Токены и ключи в `.env` (не в коде)
- ✅ `.env` в `.gitignore` (не попадёт в Git)
- ✅ Row Level Security в Supabase
- ✅ Проверка прав на каждое действие

**Никогда не коммить `.env` в Git!**

---

## 📞 Поддержка

Если что-то не работает:

1. Проверь логи в консоли
2. Проверь логи в Railway (Deployments → Logs)
3. Проверь данные в Supabase (Table Editor)

---

## 🎉 Готово!

Теперь у тебя есть мощный AI бот для управления финансами!

**Следующие шаги:**
- Добавь других пользователей (boss, workers)
- Настрой автоматические отчёты
- Интеграция с Google Sheets (опционально)

Удачи! 🚀
