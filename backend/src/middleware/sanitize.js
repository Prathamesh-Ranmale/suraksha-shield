/**
 * Express 5-safe recursive NoSQL injection sanitizer.
 * Strips object keys starting with "$" or containing "." (or "__proto__" / "constructor").
 * Mutates objects in place without reassigning req.query (which is a getter in Express 5).
 */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      sanitizeValue(value[i]);
    }
    return value;
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) {
        delete value[key];
      } else {
        sanitizeValue(value[key]);
      }
    }
  }

  return value;
}

function mongoSanitize(req, _res, next) {
  if (req.body && typeof req.body === 'object') sanitizeValue(req.body);
  if (req.params && typeof req.params === 'object') sanitizeValue(req.params);
  if (req.query && typeof req.query === 'object') sanitizeValue(req.query);
  next();
}

module.exports = { mongoSanitize, sanitizeValue };
