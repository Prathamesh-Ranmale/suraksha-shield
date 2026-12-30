const AppError = require('../utils/AppError');

/**
 * Validates req.body / req.query / req.params against Zod schemas.
 * Replaces req.body and req.params with parsed (stripped) values to prevent mass assignment.
 */
function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    const errors = [];

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        errors.push(...formatZodErrors(result.error, 'body'));
      } else {
        req.body = result.data;
      }
    }

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        errors.push(...formatZodErrors(result.error, 'params'));
      } else {
        req.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        errors.push(...formatZodErrors(result.error, 'query'));
      } else {
        // Store parsed query safely without overwriting Express 5 getter
        req.validatedQuery = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed.', 400, 'VALIDATION_ERROR', errors));
    }

    return next();
  };
}

function formatZodErrors(zodError, location) {
  return zodError.issues.map((issue) => ({
    location,
    field: issue.path.join('.') || location,
    message: issue.message,
  }));
}

module.exports = { validate };
