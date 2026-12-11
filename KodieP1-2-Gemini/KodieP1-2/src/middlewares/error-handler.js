function notFound(req, res) {
  return res.status(404).json({
    success: false,
    requestId: req.id,
    error: { code: 'ROUTE_NOT_FOUND', message: 'A rota solicitada não existe.' }
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const malformedJson = error.type === 'entity.parse.failed';
  const statusCode = malformedJson ? 400 : (Number.isInteger(error.statusCode) ? error.statusCode : 500);
  const code = malformedJson ? 'INVALID_JSON' : (error.code || 'INTERNAL_ERROR');
  const message = malformedJson
    ? 'O corpo da requisição precisa ser um JSON válido.'
    : (statusCode >= 500 && !error.statusCode ? 'Ocorreu um erro interno. Tente novamente.' : error.message);

  return res.status(statusCode).json({
    success: false,
    requestId: req.id,
    error: { code, message }
  });
}

module.exports = { notFound, errorHandler };
