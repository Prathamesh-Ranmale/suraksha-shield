/**
 * Escape user-provided strings before using in MongoDB $regex to prevent ReDoS / injection.
 */
function escapeRegex(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { escapeRegex };
