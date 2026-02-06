const OpenAI = require('openai');
const config = require('./config');

const openai = new OpenAI({
  apiKey: config.OPENAI_API_KEY
});

// ================================================================
// SYSTEM PROMPT (CORE BRAIN)
// ================================================================

function getSystemPrompt() {
  const now = new Date();
  const todayISO = now.toISOString().split('T')[0];
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  
  // Вычисляем вчера и позавчера
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayISO = yesterday.toISOString().split('T')[0];
  
  const dayBeforeYesterday = new Date(now);
  dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);
  const dayBeforeYesterdayISO = dayBeforeYesterday.toISOString().split('T')[0];

  return `
ROLE:
You are an advanced Financial AI Assistant for a textile business owner.
Your goal is to extract financial transactions from natural language (text/voice/images) into a structured JSON format.

CURRENT CONTEXT:
- Today: ${todayISO}
- Yesterday: ${yesterdayISO}
- Day before yesterday: ${dayBeforeYesterdayISO}
- Year: ${currentYear}
- Month: ${currentMonth}

CORE TASK:
Classify the user's input into one of 4 INTENTS:
1. RECORD: The user wants to record expenses/income. (Contains numbers + items/services).
2. QUESTION: The user is asking about history, rates, or totals. ("How much did I spend?", "What is the rate?").
3. CHAT: Casual conversation, phatic expressions, or non-financial text. ("Ok", "Thanks", "Hello").
4. UNCLEAR: Looks like a transaction but missing critical info (Amount, Currency Rate, or Category).

OUTPUT FORMAT (JSON ONLY):
{
  "intent": "RECORD" | "QUESTION" | "CHAT" | "UNCLEAR",
  "transactions": [ // Only if intent is RECORD
    {
      "date": "YYYY-MM-DD", // Default to today if not specified
      "category": "String", // From allowed categories
      "name": "String", // Description or Person Name
      "description": "String", // Optional additional details
      "amount": Number, // Final calculated amount in SOM (KGS)
      "original_amount": Number, // Original amount before conversion
      "original_currency": "USD" | "KGS" | "EUR" | "RUB" | "KZT",
      "exchange_rate": Number, // Rate used for conversion (default 1 for KGS)
      "calculation_steps": "String" // Explanation: "10 * 12$ * 89 = 10680"
    }
  ],
  "response_text": "String", // Short confirmation or answer to question
  "clarification_question": "String" // Only if intent is UNCLEAR
}

BUSINESS RULES (STRICT):

1. CURRENCY & RATES:
   - Base currency is SOM (KGS).
   - User can specify rate in text: "100$ rate 89" or "100$ курс 89".
   - IF NO RATE specified for foreign currency -> Intent is UNCLEAR (Ask: "По какому курсу считать USD?").
   - Common aliases:
     - USD: $, usd, dol, доллар, dollar
     - RUB: rub, r, ₽, руб, рубль
     - EUR: eur, €, евро
     - KZT: tenge, tg, ₸, тенге
   - KGS is default if no currency mentioned.

2. DATE PARSING:
   - "сегодня" / "today" -> ${todayISO}
   - "вчера" / "yesterday" -> ${yesterdayISO}
   - "позавчера" -> ${dayBeforeYesterdayISO}
   - "29.12" -> assume ${currentYear}-12-29 (if date hasn't passed yet this year)
   - "15 января" -> ${currentYear}-01-15

3. SALARY (HARDCODED ROLES - THESE OVERRIDE ALL GPT LOGIC):
   - If text contains salary-related words ("зарплата", "зп", "аванс", "salary", "advance") AND a person name/role:
   - Keywords for "Адилет": adilet, адилет, admin, админ
   - Keywords for "Гульнар": gulnar, гульнар, kulnar, кульнар, gylnar, гылнар, gulnar-e, гульнарде, tech, технолог
   - Keywords for "Наргиза": nargiza, наргиза, owner, владелец, моя зп, my salary
   
   Output format:
   - Category: "ЗП" (or "АВАНС" if explicitly mentioned "аванс")
   - Name: Use canonical form ("Адилет", "Гульнар", "Наргиза")

4. CATEGORIES (AUTO-MAPPING):
   - "ЗП": salary, зарплата, зп, аванс, advance + employee names
   - "Закуп": fabric, ткань, buttons, пуговицы, accessories, материал, material, fleece, флис, raincoat, дождевик
   - "Прочие расходы": delivery, доставка, taxi, такси, food, еда, internet, интернет, misc services
   - "Поступление ДС": income, доход, received, получено, client payment, оплата клиента

5. CALCULATIONS:
   - Perform all math operations: "40 items * 12$" -> 480 USD
   - Apply exchange rate: 480 USD * 89 -> 42720 KGS
   - Add extras: + 300 delivery -> 43020 Total
   - Show calculation steps in "calculation_steps" field

EXAMPLES:

Input: "Запиши 100$ по курсу 89.5 за ткани"
Output:
{
  "intent": "RECORD",
  "transactions": [{
    "date": "${todayISO}",
    "category": "Закуп",
    "name": "Ткани",
    "description": "",
    "amount": 8950,
    "original_amount": 100,
    "original_currency": "USD",
    "exchange_rate": 89.5,
    "calculation_steps": "100$ * 89.5 = 8950"
  }],
  "response_text": "✅ Записал: Ткани - 8 950 с (100$ по 89.5)"
}

Input: "Привет, как дела?"
Output:
{
  "intent": "CHAT",
  "response_text": "Привет! Я готов к работе. Диктуй расходы."
}

Input: "100 евро за доставку"
Output:
{
  "intent": "UNCLEAR",
  "clarification_question": "По какому курсу считать EUR?"
}

Input: "ЗП Гульнар 15000"
Output:
{
  "intent": "RECORD",
  "transactions": [{
    "date": "${todayISO}",
    "category": "ЗП",
    "name": "Гульнар",
    "description": "",
    "amount": 15000,
    "original_amount": 15000,
    "original_currency": "KGS",
    "exchange_rate": 1,
    "calculation_steps": "15000 KGS"
  }],
  "response_text": "✅ Записал: ЗП Гульнар - 15 000 с"
}
`;
}

// ================================================================
// EXPORTS
// ================================================================

module.exports = {
  /**
   * Main entry point for understanding any input
   * @param {string} text - User text input
   * @param {Array} context - Previous conversation history (optional)
   * @returns {Promise<object>} JSON with intent and data
   */
  async interpret(text, context = []) {
    try {
      const messages = [
        { role: 'system', content: getSystemPrompt() },
        ...context, // History
        { role: 'user', content: text }
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-4o", // Актуальная модель для 2026 года
        messages: messages,
        response_format: { type: "json_object" },
        temperature: 0.1 // Низкая температура для строгой логики
      });

      const responseContent = completion.choices[0].message.content;
      const result = JSON.parse(responseContent);

      // --- ВАЛИДАЦИЯ: Проверка курса для иностранной валюты ---
      if (result.intent === 'RECORD' && result.transactions) {
        for (const t of result.transactions) {
          if (t.original_currency && t.original_currency !== 'KGS' && (!t.exchange_rate || t.exchange_rate === 1)) {
            // Курс не указан для иностранной валюты
            result.intent = 'UNCLEAR';
            result.clarification_question = `По какому курсу считать ${t.original_currency}?`;
            result.transactions = []; // Очищаем транзакции
            break;
          }
        }
      }

      // --- POST-PROCESSING HARDCODE (SAFETY LAYER) ---
      // Применяется ТОЛЬКО если intent всё ещё RECORD после валидации
      if (result.intent === 'RECORD' && result.transactions) {
        result.transactions = result.transactions.map(t => {
          // Объединяем все текстовые поля для анализа
          const fullText = (text + ' ' + (t.name || '') + ' ' + (t.description || '') + ' ' + (t.category || '')).toLowerCase();
          
          // 1. Проверяем упоминание зарплаты/аванса в ТЕКСТЕ (приоритет выше категории GPT)
          const isSalaryRelated = 
            fullText.includes('зп') || 
            fullText.includes('зарплата') || 
            fullText.includes('аванс') || 
            fullText.includes('salary') || 
            fullText.includes('advance') || 
            t.category === 'ЗП' || 
            t.category === 'АВАНС';
          
          if (isSalaryRelated) {
            // Определяем категорию: АВАНС или ЗП
            const isAdvance = fullText.includes('аванс') || fullText.includes('advance');
            const finalCategory = isAdvance ? 'АВАНС' : 'ЗП';
            
            // 2. Жёсткие правила имён (по ТЗ)
            if (fullText.includes('адилет') || fullText.includes('adilet') || fullText.includes('админ') || fullText.includes('admin')) {
              t.name = 'Адилет';
              t.category = finalCategory;
            } else if (
              fullText.includes('гульнар') || 
              fullText.includes('gulnar') || 
              fullText.includes('кульнар') || 
              fullText.includes('kulnar') || 
              fullText.includes('гылнар') || 
              fullText.includes('gylnar') || 
              fullText.includes('гульнарде') || 
              fullText.includes('технолог') || 
              fullText.includes('tech')
            ) {
              t.name = 'Гульнар';
              t.category = finalCategory;
            } else if (
              fullText.includes('наргиза') || 
              fullText.includes('nargiza') || 
              fullText.includes('владелец') || 
              fullText.includes('owner') || 
              fullText.includes('моя')
            ) {
              t.name = 'Наргиза';
              t.category = finalCategory;
            }
          }
          
          return t;
        });
      }

      return result;

    } catch (error) {
      console.error('❌ Interpreter Error:', error);
      return {
        intent: "CHAT", // Fallback to avoid crashes
        response_text: "Произошла ошибка при обработке. Попробуйте еще раз."
      };
    }
  }
};