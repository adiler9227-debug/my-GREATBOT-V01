require('dotenv').config();

module.exports = {
  // Telegram
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  OWNER_ID: process.env.OWNER_ID || '0',
  
  // OpenAI
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  
  // Google Sheets
  GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID,
  GOOGLE_SERVICE_ACCOUNT_EMAIL: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  
  // WhatsApp (Meta Cloud API)
  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
  WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN || 'textile_bot_verify_2026',
  
  // Server
  PORT: process.env.PORT || 3000,
  
  // Категории (канонические для таблицы)
  CATEGORIES: {
    SALARY: 'ЗП',
    ADVANCE: 'АВАНС',
    PURCHASE: 'Закуп',
    OTHER_EXPENSES: 'Прочие расходы',
    INCOME: 'Поступление ДС'
  },
  
  // Канонические имена сотрудников
  EMPLOYEES: {
    ADILET: 'Адилет',
    GULNAR: 'Гульнар',
    NARGIZA: 'Наргиза'
  }
};