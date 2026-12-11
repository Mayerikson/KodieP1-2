const { createApp } = require('./app');
const env = require('./config/env');

const app = createApp();
const server = app.listen(env.port, () => {
  console.log('API de triagem disponível na porta ' + env.port + '.');
  if (!env.geminiApiKey) {
    console.warn('GEMINI_API_KEY não configurada: a rota de classificação responderá com HTTP 503.');
  }
});

function shutdown(signal) {
  console.log('Recebido ' + signal + '. Encerrando a API...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
