const categories = ['duvida', 'reclamacao', 'solicitacao', 'elogio', 'outro'];
const priorities = ['baixa', 'media', 'alta', 'urgente'];
const departments = ['atendimento', 'financeiro', 'suporte', 'comercial', 'logistica', 'gestao'];
const sentiments = ['positivo', 'neutro', 'negativo'];

function success(data) {
  return { success: true, data };
}

function failure(issues) {
  return { success: false, error: { issues } };
}

function addUnknownKeyIssues(value, allowedKeys, issues, prefix) {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      issues.push({ path: prefix.concat(key), message: 'Campo não permitido.' });
    }
  }
}

const classifyMessageInputSchema = {
  safeParse(value) {
    const issues = [];
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return failure([{ path: [], message: 'Envie um objeto JSON.' }]);
    }

    addUnknownKeyIssues(value, ['message', 'customer', 'source'], issues, []);
    let message = value.message;
    if (typeof message !== 'string') {
      issues.push({ path: ['message'], message: 'A mensagem precisa ser um texto.' });
    } else {
      message = message.trim();
      if (message.length < 3) issues.push({ path: ['message'], message: 'A mensagem precisa ter pelo menos 3 caracteres.' });
      if (message.length > 5000) issues.push({ path: ['message'], message: 'A mensagem deve ter no máximo 5000 caracteres.' });
    }

    let customer = {};
    if (value.customer !== undefined) {
      if (!value.customer || typeof value.customer !== 'object' || Array.isArray(value.customer)) {
        issues.push({ path: ['customer'], message: 'Os dados do cliente precisam ser um objeto.' });
      } else {
        addUnknownKeyIssues(value.customer, ['name', 'email', 'phone'], issues, ['customer']);
        customer = {};
        for (const field of ['name', 'email', 'phone']) {
          const fieldValue = value.customer[field];
          if (fieldValue !== undefined) {
            if (typeof fieldValue !== 'string') {
              issues.push({ path: ['customer', field], message: 'O campo precisa ser um texto.' });
              continue;
            }
            const cleaned = fieldValue.trim();
            const maxLength = field === 'name' ? 120 : field === 'email' ? 254 : 30;
            if (cleaned.length > maxLength) {
              issues.push({ path: ['customer', field], message: 'O campo excede o tamanho permitido.' });
            }
            if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
              issues.push({ path: ['customer', 'email'], message: 'Informe um e-mail válido.' });
            }
            customer[field] = cleaned;
          }
        }
      }
    }

    let source;
    if (value.source !== undefined) {
      if (typeof value.source !== 'string') {
        issues.push({ path: ['source'], message: 'A origem precisa ser um texto.' });
      } else {
        source = value.source.trim();
        if (source.length > 80) issues.push({ path: ['source'], message: 'A origem deve ter no máximo 80 caracteres.' });
      }
    }

    if (issues.length) return failure(issues);
    const data = { message, customer };
    if (source !== undefined) data.source = source;
    return success(data);
  }
};

const classificationSchema = {
  safeParse(value) {
    const issues = [];
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return failure([{ path: [], message: 'A classificação precisa ser um objeto JSON.' }]);
    }

    const allowed = ['category', 'priority', 'department', 'sentiment', 'summary', 'suggestedReply', 'confidence', 'requiresHuman', 'tags'];
    addUnknownKeyIssues(value, allowed, issues, []);

    for (const [field, options] of Object.entries({ category: categories, priority: priorities, department: departments, sentiment: sentiments })) {
      if (!options.includes(value[field])) {
        issues.push({ path: [field], message: 'Valor fora das opções permitidas.' });
      }
    }

    for (const field of ['summary', 'suggestedReply']) {
      if (typeof value[field] !== 'string' || value[field].trim().length < 5) {
        issues.push({ path: [field], message: 'Informe um texto com pelo menos 5 caracteres.' });
      } else if (value[field].trim().length > (field === 'summary' ? 500 : 1000)) {
        issues.push({ path: [field], message: 'O texto excede o tamanho permitido.' });
      }
    }

    if (typeof value.confidence !== 'number' || !Number.isFinite(value.confidence) || value.confidence < 0 || value.confidence > 1) {
      issues.push({ path: ['confidence'], message: 'A confiança deve ser um número entre 0 e 1.' });
    }
    if (typeof value.requiresHuman !== 'boolean') {
      issues.push({ path: ['requiresHuman'], message: 'Informe true ou false.' });
    }
    if (!Array.isArray(value.tags) || value.tags.length > 8 || value.tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.trim().length > 40)) {
      issues.push({ path: ['tags'], message: 'Envie até oito tags de texto, com até 40 caracteres cada.' });
    }

    if (issues.length) return failure(issues);
    return success({
      category: value.category,
      priority: value.priority,
      department: value.department,
      sentiment: value.sentiment,
      summary: value.summary.trim(),
      suggestedReply: value.suggestedReply.trim(),
      confidence: value.confidence,
      requiresHuman: value.requiresHuman,
      tags: value.tags.map((tag) => tag.trim())
    });
  }
};

module.exports = { classifyMessageInputSchema, classificationSchema };
