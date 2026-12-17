export const parseJsonFields = (fields = []) => (req, _res, next) => {
  if (!req.body || typeof req.body !== 'object') return next();
  for (const field of fields) {
    if (typeof req.body[field] === 'string') {
      try {
        req.body[field] = JSON.parse(req.body[field]);
      } catch {
        // Leave as string so validator can handle comma-separated or report error
      }
    }
  }
  return next();
};
