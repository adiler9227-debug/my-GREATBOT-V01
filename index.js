const TelegramBot = require('node-telegram-bot-api');
const config = require('./config');
const interpreter = require('./interpreter');
const sheets = require('./sheets');

// Initialize Telegram Bot
const bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, { polling: true });

// Store pending invoices: ChatID -> ParsedData
const PENDING_INVOICES = new Map();

console.log('🤖 Textile Invoice Bot is running (Telegram)...');

// Handle Text Messages
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const fromId = msg.from.id;

  // Security Check
  if (config.OWNER_ID && fromId !== config.OWNER_ID) {
    console.log(`⛔ Unauthorized access from ${fromId}`);
    // Optional: reply to user
    // bot.sendMessage(chatId, '⛔ Access Denied');
    return;
  }

  // Handle Photo (Invoice Image)
  if (msg.photo) {
    const photo = msg.photo[msg.photo.length - 1]; // Get highest resolution
    const fileId = photo.file_id;
    
    try {
      await bot.sendChatAction(chatId, 'typing');
      const fileLink = await bot.getFileLink(fileId);
      
      const parsedData = await interpreter.interpretImage(fileLink);
      await handleParsedData(chatId, parsedData);
      
    } catch (error) {
      console.error('Error handling photo:', error);
      bot.sendMessage(chatId, '❌ Ошибка при обработке фото.');
    }
    return;
  }

  // Handle Text
  if (msg.text) {
    try {
      await bot.sendChatAction(chatId, 'typing');
      const parsedData = await interpreter.interpret(msg.text);
      await handleParsedData(chatId, parsedData);
    } catch (error) {
      console.error('Error handling text:', error);
      bot.sendMessage(chatId, '❌ Ошибка при обработке текста.');
    }
  }
});

// Helper to handle parsed data and ask for confirmation
async function handleParsedData(chatId, data) {
  if (!data) {
    await bot.sendMessage(chatId, '❓ Не удалось распознать данные.');
    return;
  }

  // Save to temporary storage
  PENDING_INVOICES.set(chatId, data);

  // Format summary for user
  const summary = `
📝 *Проверьте данные:*
📅 Дата: ${data.date}
🏢 Поставщик: ${data.contractor}
📄 Договор: ${data.contract || '-'}
💰 Итого: ${data.total_sum} ${data.currency}
📦 Позиций: ${data.items.length}

Это БЕЛЫЙ или СЕРЫЙ?
`;

  // Send confirmation with Inline Keyboard
  await bot.sendMessage(chatId, summary, {
    parse_mode: 'Markdown',
    reply_markup: {
      inline_keyboard: [
        [
          { text: "⚪ Белый", callback_data: "WHITE" },
          { text: "⚫ Серый", callback_data: "GRAY" }
        ],
        [
          { text: "❌ Отмена", callback_data: "CANCEL" }
        ]
      ]
    }
  });
}

// Handle Callback Queries (Button Clicks)
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;
  const messageId = query.message.message_id;

  if (data === 'CANCEL') {
    PENDING_INVOICES.delete(chatId);
    await bot.editMessageText('❌ Отменено.', { chat_id: chatId, message_id: messageId });
    return;
  }

  const pendingData = PENDING_INVOICES.get(chatId);
  if (!pendingData) {
    await bot.sendMessage(chatId, '⚠️ Данные устарели. Пожалуйста, отправьте накладную снова.');
    return;
  }

  // Save to Sheets
  await bot.editMessageText('⏳ Сохраняю...', { chat_id: chatId, message_id: messageId });
  
  const success = await sheets.addInvoice(pendingData, data); // data is 'WHITE' or 'GRAY'
  
  if (success) {
    await bot.editMessageText(`✅ Сохранено как *${data === 'WHITE' ? 'БЕЛЫЙ' : 'СЕРЫЙ'}*`, { 
      chat_id: chatId, 
      message_id: messageId,
      parse_mode: 'Markdown'
    });
  } else {
    await bot.editMessageText('❌ Ошибка при сохранении в таблицу.', { chat_id: chatId, message_id: messageId });
  }

  PENDING_INVOICES.delete(chatId);
});
