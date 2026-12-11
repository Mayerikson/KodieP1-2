const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

// O teste não precisa carregar o .env nem instalar dependências externas.
const originalModuleLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'dotenv') return { config() {} };
  return originalModuleLoad.call(this, request, parent, isMain);
};

process.env.GEMINI_API_KEY = 'test-gemini-key';
process.env.GEMINI_MODEL = 'gemini-3.1-flash-lite';

const { requestCompletion } = require('../src/services/gemini.service');
Module._load = originalModuleLoad;

test('envia prompt para Gemini e extrai texto da resposta', async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  let requestedOptions;

  global.fetch = async (url, options) => {
    requestedUrl = url;
    requestedOptions = options;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{"category":"duvida"}' }] } }]
      })
    };
  };

  try {
    const result = await requestCompletion([
      { role: 'system', content: 'Classifique mensagens.' },
      { role: 'user', content: 'Onde está meu pedido?' }
    ]);

    assert.equal(result, '{"category":"duvida"}');
    assert.equal(
      requestedUrl,
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent'
    );
    assert.equal(requestedOptions.headers['x-goog-api-key'], 'test-gemini-key');

    const body = JSON.parse(requestedOptions.body);
    assert.equal(body.systemInstruction.parts[0].text, 'Classifique mensagens.');
    assert.equal(body.contents[0].parts[0].text, 'Onde está meu pedido?');
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
  } finally {
    global.fetch = originalFetch;
  }
});

test('converte limite de requisições do Gemini em erro conhecido', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 429,
    json: async () => ({ error: { message: 'quota exceeded' } })
  });

  try {
    await assert.rejects(
      requestCompletion([{ role: 'user', content: 'Teste' }]),
      (error) => error.code === 'AI_RATE_LIMIT' && error.statusCode === 429
    );
  } finally {
    global.fetch = originalFetch;
  }
});
