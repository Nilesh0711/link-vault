import { verifyAccessToken } from '../utils/auth.js';

function getTokenFromRequest(req) {
  const authorization = req.headers.authorization;
  if (authorization && authorization.startsWith('Bearer ')) {
    return authorization.slice(7).trim();
  }

  if (req.query && typeof req.query.token === 'string' && req.query.token.trim() !== '') {
    return req.query.token.trim();
  }

  return null;
}

function attachUserFromToken(req, token) {
  const validation = verifyAccessToken(token);
  if (!validation.valid) {
    return null;
  }

  const { payload } = validation;
  req.user = {
    userId: payload.sub,
    email: payload.email,
    name: payload.name,
  };

  return req.user;
}

export function optionalAuth(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) {
    req.user = null;
    return next();
  }

  const user = attachUserFromToken(req, token);
  if (!user) {
    req.user = null;
  }

  return next();
}

export function requireAuth(req, res, next) {
  const token = getTokenFromRequest(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
    });
  }

  const validation = verifyAccessToken(token);
  if (!validation.valid) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token',
    });
  }

  req.user = {
    userId: validation.payload.sub,
    email: validation.payload.email,
    name: validation.payload.name,
  };

  return next();
}
