const { classificationSchema } = require('../schemas/classification.schema');
const { SYSTEM_PROMPT, buildUserPrompt } = require('../prompts/classification.prompt');

function applyHumanReviewRule(classification) {
  const requiresHuman = classification.requiresHuman
    || classification.confidence < 0.55
    || classification.priority === 'urgente'
    || classification.department === 'gestao';
  return { ...classification, requiresHuman };
}

async function classifyMessage(input) {
  const { requestCompletion } = require('./gemini.service');
  const content = await requestCompletion([
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(input) }
  ]);

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    const invalidResponse = new Error('A resposta da IA não veio em JSON válido. Tente novamente.');
    invalidResponse.statusCode = 502;
    invalidResponse.code = 'AI_INVALID_JSON';
    throw invalidResponse;
  }

  const result = classificationSchema.safeParse(parsed);
  if (!result.success) {
    const invalidShape = new Error('A resposta da IA não respeitou o formato de classificação esperado.');
    invalidShape.statusCode = 502;
    invalidShape.code = 'AI_INVALID_SCHEMA';
    throw invalidShape;
  }

  return applyHumanReviewRule(result.data);
}

module.exports = { classifyMessage, applyHumanReviewRule };
