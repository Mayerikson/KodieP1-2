const test = require('node:test');
const assert = require('node:assert/strict');
const {
  classifyMessageInputSchema,
  classificationSchema
} = require('../src/schemas/classification.schema');
const { applyHumanReviewRule } = require('../src/services/classification.service');

const validClassification = {
  category: 'reclamacao',
  priority: 'alta',
  department: 'logistica',
  sentiment: 'negativo',
  summary: 'Cliente informa atraso na entrega do pedido.',
  suggestedReply: 'Vamos verificar o status da entrega e retornar com uma atualização.',
  confidence: 0.91,
  requiresHuman: false,
  tags: ['entrega', 'atraso']
};

test('aceita uma mensagem válida e preenche customer quando não enviado', () => {
  const result = classifyMessageInputSchema.safeParse({ message: 'Meu pedido ainda não chegou.' });
  assert.equal(result.success, true);
  assert.deepEqual(result.data.customer, {});
});

test('rejeita mensagem curta ou vazia', () => {
  const result = classifyMessageInputSchema.safeParse({ message: '  ' });
  assert.equal(result.success, false);
});

test('rejeita e-mail inválido no cadastro do cliente', () => {
  const result = classifyMessageInputSchema.safeParse({
    message: 'Preciso de ajuda com meu pedido.',
    customer: { email: 'email-invalido' }
  });
  assert.equal(result.success, false);
});

test('aceita a estrutura completa de classificação', () => {
  const result = classificationSchema.safeParse(validClassification);
  assert.equal(result.success, true);
});

test('rejeita setor fora da lista permitida', () => {
  const result = classificationSchema.safeParse({ ...validClassification, department: 'marketing' });
  assert.equal(result.success, false);
});

test('rejeita confiança fora do intervalo de zero a um', () => {
  const result = classificationSchema.safeParse({ ...validClassification, confidence: 1.4 });
  assert.equal(result.success, false);
});

 test('marca casos urgentes para revisão humana mesmo se a IA não marcar', () => {
  const result = applyHumanReviewRule({ ...validClassification, priority: 'urgente', requiresHuman: false });
  assert.equal(result.requiresHuman, true);
});

 test('marca classificações de baixa confiança para revisão humana', () => {
  const result = applyHumanReviewRule({ ...validClassification, confidence: 0.4, requiresHuman: false });
  assert.equal(result.requiresHuman, true);
});
