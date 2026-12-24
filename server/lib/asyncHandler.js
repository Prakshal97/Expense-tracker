// Express 4 doesn't forward a rejected promise from an async handler to next() on its own.
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
