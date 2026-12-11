const { classifyMessageInputSchema } = require('../schemas/classification.schema');
const { classifyMessage } = require('../services/classification.service');

async function classify(req, res, next) {
  const validation = classifyMessageInputSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      requestId: req.id,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Confira os campos enviados e tente novamente.',
        details: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      }
    });
  }

  try {
    const data = await classifyMessage(validation.data);
    return res.status(200).json({ success: true, requestId: req.id, data });
  } catch (error) {
    return next(error);
  }
}

module.exports = { classify };
