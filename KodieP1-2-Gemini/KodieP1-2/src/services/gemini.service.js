const env = require('../config/env');

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

async function requestCompletion(messages) {
  if (!env.geminiApiKey) {
    throw createServiceError(
      'A integração com a IA ainda não foi configurada. Informe GEMINI_API_KEY no arquivo .env.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  const systemMessage = messages.find((message) => message.role === 'system');
  const userMessages = messages.filter((message) => message.role !== 'system');
  const requestBody = {
    contents: userMessages.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }]
    })),
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 700,
      responseMimeType: 'application/json'
    }
  };

  if (systemMessage) {
    requestBody.systemInstruction = {
      parts: [{ text: systemMessage.content }]
    };
  }

  let response;
  try {
    response = await fetch(
      `${env.geminiBaseUrl}/${encodeURIComponent(env.geminiModel)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': env.geminiApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(env.geminiRequestTimeoutMs)
      }
    );
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw createServiceError('A IA demorou mais que o limite configurado para responder.', 504, 'AI_TIMEOUT');
    }
    throw createServiceError('Não foi possível estabelecer conexão com o serviço Gemini.', 502, 'AI_CONNECTION_ERROR');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerMessage = payload.error && payload.error.message
      ? String(payload.error.message)
      : '';

    if (response.status === 401 || response.status === 403) {
      throw createServiceError(
        'O Gemini recusou a chave ou o acesso ao modelo. Confira GEMINI_API_KEY, a disponibilidade do modelo e o nível de acesso do projeto no AI Studio.',
        502,
        'AI_AUTH_OR_ACCESS_ERROR'
      );
    }

    if (response.status === 429) {
      throw createServiceError(
        'O limite de requisições do Gemini foi atingido. Aguarde um pouco e tente novamente.',
        429,
        'AI_RATE_LIMIT'
      );
    }

    // A mensagem do provedor é mantida fora da resposta pública para não expor detalhes internos.
    void providerMessage;
    throw createServiceError('O Gemini não conseguiu processar a mensagem. Tente novamente.', 502, 'AI_PROVIDER_ERROR');
  }

  const parts = payload.candidates && payload.candidates[0]
    && payload.candidates[0].content && payload.candidates[0].content.parts;
  const content = Array.isArray(parts)
    ? parts.map((part) => part.text || '').join('').trim()
    : '';

  if (!content) {
    throw createServiceError('O Gemini retornou uma resposta vazia ou bloqueada. Tente reformular a mensagem.', 502, 'AI_EMPTY_RESPONSE');
  }

  return content;
}

module.exports = { requestCompletion };
