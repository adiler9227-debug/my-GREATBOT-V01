const { google } = require('googleapis');
const config = require('./config');

// Инициализация Google Sheets API
const auth = new google.auth.GoogleAuth({
  credentials: {
    type: 'service_account',
    project_id: process.env.GOOGLE_PROJECT_ID,
    private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
    private_key: config.GOOGLE_PRIVATE_KEY,
    client_email: process.env.GOOGLE_CLIENT_EMAIL,
    client_id: process.env.GOOGLE_CLIENT_ID,
    auth_uri: 'https://accounts.google.com/o/oauth2/auth',
    token_uri: 'https://oauth2.googleapis.com/token',
    auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
  },
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const sheets = google.sheets({ version: 'v4', auth });

const FINANCE_SHEET_ID = process.env.GOOGLE_SHEET_ID || config.GOOGLE_SHEET_ID;

/**
 * Add invoice to Google Sheets
 * @param {object} data - Invoice data from interpreter
 * @param {string} type - 'WHITE' or 'GRAY'
 * @returns {boolean}
 */
async function addInvoice(data, type) {
  try {
    const { date, contractor, contract, items, total_sum, currency } = data;
    
    // Format items for display
    // e.g. "Fabric (100x200), Buttons (50x10)"
    const itemsStr = items.map(i => `${i.name} (${i.qty}x${i.price})`).join(', ');

    // Row format:
    // Date | Contractor | Contract | Type | Items | Total | Currency
    const row = [
      date,
      contractor,
      contract || '-',
      type === 'WHITE' ? 'БЕЛЫЙ' : 'СЕРЫЙ',
      itemsStr,
      total_sum,
      currency
    ];
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: FINANCE_SHEET_ID,
      range: 'Накладные!A:G', // Target sheet 'Накладные'
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [row],
      },
    });
    
    return true;
  } catch (error) {
    console.error('Sheets Error:', error);
    return false;
  }
}

module.exports = { addInvoice };
