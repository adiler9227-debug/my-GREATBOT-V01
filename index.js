const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const config = require('./config');
const interpreter = require('./interpreter');
const sheets = require('./sheets');

const app = express();
app.use(bodyParser.json());

// ==========================================
// TELEGRAM NOTIFICATION HELPER
// ==========================================
async function sendTelegramNotification(text) {
  if (!config.TELEGRAM_BOT_TOKEN || !config.OWNER_ID) return;
  
  // Если OWNER_ID - это номер телефона, а Telegram ID другой, то это может не сработать.
  // Но обычно OWNER_ID для Telegram - это числовой ID (e.g. 123456789).
  // Для WhatsApp это номер телефона.
  // В config.js у нас один OWNER_ID.
  // Если они разные, нам нужно разделить их (TELEGRAM_CHAT_ID vs WHATSAPP_OWNER_PHONE).
  // Пока предположим, что уведомления идут в Telegram, если там настроен ID.
  // Но если OWNER_ID это телефон, то в Telegram мы не отправим.
  // Оставим пока пустым или просто логируем.
  // Лучше отправлять ответ в WhatsApp.
  console.log('Telegram notification skipped (using WhatsApp reply).');
}

// ==========================================
// WHATSAPP API HELPER
// ==========================================
async function sendWhatsAppMessage(to, body) {
  try {
    await axios({
      method: 'POST',
      url: `https://graph.facebook.com/v18.0/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      headers: {
        'Authorization': `Bearer ${config.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      data: {
        messaging_product: 'whatsapp',
        to: to,
        text: { body: body },
      },
    });
    console.log(`✅ WhatsApp message sent to ${to}`);
  } catch (error) {
    console.error('❌ Error sending WhatsApp message:', error.response ? error.response.data : error.message);
  }
}

// ==========================================
// WEBHOOK ROUTES
// ==========================================

// Root route for health check
app.get('/', (req, res) => {
  res.send('🤖 Textile Finance Bot is running!');
});

// Verification request from Meta
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === config.WHATSAPP_VERIFY_TOKEN) {
      console.log('✅ Webhook verified!');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400); // Bad Request if parameters are missing
  }
});

// Incoming messages
app.post('/webhook', async (req, res) => {
  const body = req.body;

  // Check if this is an event from a WhatsApp API
  if (body.object === 'whatsapp_business_account') {
    res.sendStatus(200); // Acknowledge receipt immediately

    try {
      if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages && body.entry[0].changes[0].value.messages[0]) {
        const message = body.entry[0].changes[0].value.messages[0];
        const from = message.from; // Sender's phone number
        const messageBody = message.text ? message.text.body : '';
        
        console.log(`📨 New message from ${from}: ${messageBody}`);

        // SECURITY: Check if sender is OWNER
        // config.OWNER_ID should match the phone number (without + usually)
        if (config.OWNER_ID && from !== config.OWNER_ID) {
          console.log(`⛔ Access denied for ${from} (Expected: ${config.OWNER_ID})`);
          // Optional: Send "Access Denied" reply
          // await sendWhatsAppMessage(from, "⛔ У вас нет доступа к этому боту.");
          return;
        }

        if (!messageBody) {
            console.log('⚠️ Received non-text message. Skipping.');
            return;
        }

        // 🧠 INTERPRETATION
        const interpretation = await interpreter.interpret(messageBody);
        console.log('🧠 Interpretation result:', JSON.stringify(interpretation, null, 2));

        if (interpretation.intent === 'RECORD') {
          // Запись транзакций
          let savedCount = 0;
          let responseText = "";

          if (interpretation.transactions && interpretation.transactions.length > 0) {
            for (const t of interpretation.transactions) {
              const success = await sheets.addTransaction(t);
              if (success) {
                savedCount++;
                responseText += `✅ ${t.category}: ${t.amount} ${t.original_currency} (${t.description})\n`;
              } else {
                responseText += `❌ Ошибка записи: ${t.description}\n`;
              }
            }
          }
          
          if (savedCount > 0) {
              await sendWhatsAppMessage(from, `Записано:\n${responseText}`);
          } else {
              await sendWhatsAppMessage(from, "❌ Не удалось записать данные. Попробуйте еще раз.");
          }

        } else if (interpretation.intent === 'QUESTION') {
          // Ответ на вопрос (если GPT вернул ответ)
          // В interpreter.js мы не реализовали генерацию ответа на вопрос, только классификацию.
          // Если intent QUESTION, interpreter может вернуть answer (если мы так настроили) или нам нужно спросить GPT снова.
          // Проверим interpreter.js... В текущей реализации он возвращает JSON.
          // Если там есть поле answer, используем его. Если нет - просто скажем "Это вопрос".
          
          const reply = interpretation.answer || "🤔 Это хороший вопрос, но я пока умею только записывать расходы.";
          await sendWhatsAppMessage(from, reply);

        } else if (interpretation.intent === 'UNCLEAR') {
          // Неясно
          const question = interpretation.clarification_question || "😕 Не совсем понял. Уточните, пожалуйста.";
          await sendWhatsAppMessage(from, question);

        } else {
          // CHAT or other
          await sendWhatsAppMessage(from, "🤖 Я слушаю. Чтобы записать расход, скажите например: 'ЗП Адилет 5000'");
        }
      }
    } catch (error) {
      console.error('❌ Error processing webhook:', error);
    }
  } else {
    // Return a '404 Not Found' if event is not from a WhatsApp API
    res.sendStatus(404);
  }
});

// Start server
app.listen(config.PORT, () => {
  console.log(`🚀 Server is running on port ${config.PORT}`);
  console.log(`🔗 Webhook URL: [YOUR_RAILWAY_URL]/webhook`);
  console.log(`🔑 Verify Token: ${config.WHATSAPP_VERIFY_TOKEN}`);
});
