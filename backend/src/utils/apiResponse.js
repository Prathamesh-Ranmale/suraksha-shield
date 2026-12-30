function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = null } = {}) {
  const payload = { success: true, message };
  if (data !== null) payload.data = data;
  if (meta !== null) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, message = 'Internal server error', code = 'INTERNAL_ERROR', details = null } = {}) {
  const payload = {
    success: false,
    error: { code, message },
  };
  if (details !== null) payload.error.details = details;
  return res.status(statusCode).json(payload);
}

module.exports = { sendSuccess, sendError };
