const { google } = require('googleapis');
const config = require('./config');

// Инициализация Google Sheets API
const auth = new google.auth.GoogleAuth({
  credentials: {
    type: 'service_account',
    project_id: process.env.GOOGLE_PROJECT_ID,
    private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
    private_key: config.GOOGLE_PRIVATE_KEY, // Используем обработанный ключ из config.js
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    client_id: process.env.GOOGLE_CLIENT_ID,
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
    auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
  },
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const sheets = google.sheets({ version: 'v4', auth });

// ID таблицы берем из конфига или хардкодим если не вынесли (лучше использовать env)
const FINANCE_SHEET_ID = process.env.FINANCE_SHEET_ID || '1yEYgV00uX1zxxR4B2zqIchoNk38zF914-gK1CwBTVgE';

// ==========================================
// ДОБАВЛЕНИЕ ТРАНЗАКЦИИ В ТАБЛИЦУ ФИНАНСОВ
// ==========================================

/**
 * Добавить транзакцию в Google Sheets
 * @param {object} data - Данные транзакции из interpreter.js
 * @returns {boolean}
 */
function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

async function addTransaction(data) {
  try {
    // Извлекаем данные из структуры interpreter.js
    // { amount, original_currency, category, description, date, exchange_rate }
    const { date, category, description, amount, original_currency, exchange_rate } = data;
    
    // Определяем дату
    const dateObj = new Date(date);
    const month = dateObj.getMonth(); // 0-11
    
    // Форматируем дату в DD.MM.YYYY
    const formattedDate = dateObj.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    
    // Сумма как ЧИСЛО (не текст!)
    // Если валюта не KGS, interpreter уже должен был сконвертировать или мы делаем это здесь?
    // В interpreter.js логика валидации, но сумма может прийти в original_currency.
    // Если есть exchange_rate, умножаем.
    let finalAmount = amount;
    if (original_currency !== 'KGS' && exchange_rate) {
        finalAmount = amount * exchange_rate;
    }
    
    const numericAmount = Math.round(finalAmount);
    
    // Имя/Описание с заглавной буквы
    const formattedName = capitalize(description || 'Без описания');
    
    // Категория
    const formattedCategory = capitalize(category);
    
    // Определяем название листа по месяцу
    const monthNames = {
      0: 'ЯНВАРЬ', 1: 'ФЕВРАЛЬ', 2: 'МАРТ', 3: 'АПРЕЛЬ',
      4: 'МАЙ', 5: 'ИЮНЬ', 6: 'ИЮЛЬ', 7: 'АВГУСТ',
      8: 'СЕНТЯБРЬ', 9: 'ОКТЯБРЬ', 10: 'НОЯБРЬ', 11: 'ДЕКАБРЬ'
    };
    
    const sheetName = `Расходы и доходы ${monthNames[month]}`;
    
    // Строка для добавления (данные с колонки B!)
    // Структура листа: A=Пусто, B=Дата, C=Имя/Описание, D=Сумма, E=Категория
    const row = [
      '',               // A: пусто
      formattedDate,    // B: Дата
      formattedName,    // C: Имя Сотрудника / Описание
      numericAmount,    // D: Сумма (ЧИСЛО!)
      formattedCategory // E: Вид работы / Категория
    ];
    
    // Находим первую пустую строку: читаем колонку C (Имя Сотрудника) начиная со строки 6
    const startRow = 6;
    const checkRange = `${sheetName}!C${startRow}:C500`; 
    
    let firstEmptyRow = startRow;
    
    try {
      const checkResponse = await sheets.spreadsheets.values.get({
        spreadsheetId: FINANCE_SHEET_ID,
        range: checkRange,
      });
      
      const rows = checkResponse.data.values || [];
      
      // Ищем первую пустую ячейку
      let foundEmpty = false;
      for (let i = 0; i < rows.length; i++) {
        const cellValue = rows[i] && rows[i][0] ? rows[i][0].toString().trim() : '';
        if (cellValue === '') {
          firstEmptyRow = startRow + i;
          foundEmpty = true;
          break;
        }
      }
      
      if (!foundEmpty) {
        firstEmptyRow = startRow + rows.length;
      }
      
    } catch (error) {
      console.log(`⚠️ Ошибка чтения листа "${sheetName}", возможно он не создан.`, error.message);
      // Если листа нет, это критично, но пока просто вернем false или попробуем писать в строку 6
      // В идеале можно создать лист, но это сложно.
    }
    
    // Записываем в найденную строку (A:E)
    const range = `${sheetName}!A${firstEmptyRow}:E${firstEmptyRow}`;
    
    await sheets.spreadsheets.values.update({
      spreadsheetId: FINANCE_SHEET_ID,
      range: range,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [row]
      }
    });
    
    console.log(`✅ Записано в "${sheetName}" строка ${firstEmptyRow}: ${formattedName} - ${numericAmount}`);
    return true;
    
  } catch (error) {
    console.error('❌ Ошибка записи в Google Sheets:', error.message);
    return false;
  }
}

module.exports = {
  addTransaction
};
