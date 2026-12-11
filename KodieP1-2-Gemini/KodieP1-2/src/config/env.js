require('dotenv').config();

const parsedTimeout = Number.parseInt(process.env.GEMINI_REQUEST_TIMEOUT_MS || '30000', 10);

module.exports = {
  port: Number.parseInt(process.env.PORT || '3000', 10),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  geminiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
  geminiRequestTimeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 30000
};
