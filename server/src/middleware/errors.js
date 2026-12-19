export function notFound(_req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === 'CastError') return res.status(400).json({ error: 'Invalid incident id.' });
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    return res.status(400).json({ error: 'Please check the submitted fields.', details });
  }
  if (error.name === 'StrictModeError') return res.status(400).json({ error: 'Request contains an unsupported field.' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({ error: error.message || 'Something went wrong.', ...(error.details ? { details: error.details } : {}) });
}
