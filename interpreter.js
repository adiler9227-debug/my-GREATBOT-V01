const OpenAI = require('openai');
const config = require('./config');

const openai = new OpenAI({
  apiKey: config.OPENAI_API_KEY
});

// ================================================================
// SYSTEM PROMPT (INVOICE PARSER)
// ================================================================

function getSystemPrompt() {
  const now = new Date();
  const todayISO = now.toISOString().split('T')[0];

  return `
ROLE:
You are an expert Accountant AI for a textile business.
Your task is to extract INVOICE details from text or images into a structured JSON format.

CURRENT CONTEXT:
- Today: ${todayISO}

TASK:
Extract the following fields from the input (Invoice/Накладная):
1. date: The date of the invoice (YYYY-MM-DD). If missing, use today's date.
2. contractor: The name of the supplier/vendor (Поставщик).
3. contract: The contract number or name (Договор). If missing, return null or empty string.
4. items: Array of items in the invoice. Each item should have:
   - name: Item name (fabric type, service, etc.)
   - price: Price per unit
   - qty: Quantity
   - sum: Total sum for this item
5. total_sum: The total amount of the invoice.
6. currency: The currency of the invoice (KGS, USD, EUR, RUB). Default to KGS if not specified.

OUTPUT FORMAT (JSON ONLY):
{
  "date": "YYYY-MM-DD",
  "contractor": "String",
  "contract": "String",
  "items": [
    { "name": "String", "price": Number, "qty": Number, "sum": Number }
  ],
  "total_sum": Number,
  "currency": "KGS" | "USD" | "EUR" | "RUB"
}
`;
}

module.exports = {
  /**
   * Interpret text input
   * @param {string} text 
   */
  async interpret(text) {
    if (!text) return null;
    
    try {
      const messages = [
        { role: 'system', content: getSystemPrompt() },
        { role: 'user', content: text }
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messages,
        response_format: { type: "json_object" },
        temperature: 0.1
      });

      const content = completion.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      console.error('Interpreter Error (Text):', error);
      return null;
    }
  },

  /**
   * Interpret image input (Invoice Photo)
   * @param {string} imageUrl 
   */
  async interpretImage(imageUrl) {
    if (!imageUrl) return null;

    try {
      const messages = [
        { role: 'system', content: getSystemPrompt() },
        { 
          role: 'user', 
          content: [
            { type: "text", text: "Parse this invoice image and extract details into JSON." },
            { type: "image_url", image_url: { url: imageUrl } }
          ] 
        }
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messages,
        response_format: { type: "json_object" },
        temperature: 0.1
      });

      const content = completion.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      console.error('Interpreter Error (Image):', error);
      return null;
    }
  }
};
