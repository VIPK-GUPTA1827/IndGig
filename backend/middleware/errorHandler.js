const isProd = () => process.env.NODE_ENV === 'production';

const redactSecrets = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\b(token|access_token|refresh_token|secret|password|passwd|api_?key|key|code|authorization|jwt)=([^&\s]+)/gi, '$1=[REDACTED]')
    .replace(/mongodb(\+srv)?:\/\/[^\s'"]+/gi, 'mongodb$1://[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[JWT_REDACTED]');
};

const safeRouteLabel = (req) => {
  if (!req) return 'unknown';
  const raw = req.route?.path ? `${req.baseUrl || ''}${req.route.path}` : (req.path || '/');
  return String(raw).split('?')[0];
};

const redactError = (err, req, status = err?.statusCode || err?.status || 500) => ({
  level: 'error',
  requestId: req?.id || null,
  method: req?.method || 'UNKNOWN',
  route: safeRouteLabel(req),
  status,
  name: err?.name || 'Error',
  message: redactSecrets(err?.message || 'Internal Server Error'),
  ...(isProd() ? {} : { stack: redactSecrets(err?.stack || '') })
});

const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${safeRouteLabel(req)}`,
    ...(req.id ? { requestId: req.id } : {})
  });
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose / Mongo / JSON errors -> 4xx
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID or value format';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Duplicate entry';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }

  if (status >= 500) {
    // Structured redacted error log; never dump raw headers, query strings, or secrets
    console.error(JSON.stringify(redactError(err, req, status)));
    if (isProd() && !err.isOperational) {
      message = 'Internal Server Error';
    }
  }

  const body = { success: false, message: redactSecrets(message) || 'Internal Server Error' };
  if (req?.id) body.requestId = req.id;
  if (err.isOperational && err.code) body.code = err.code;
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler, redactSecrets, redactError };
