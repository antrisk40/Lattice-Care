import jwt from 'jsonwebtoken';

// Back-compat: allow a single JWT_SECRET in .env
const FALLBACK_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || FALLBACK_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || FALLBACK_SECRET;

export const generateAccessToken = (staffId, role) => {
  return jwt.sign({ id: staffId, role }, JWT_ACCESS_SECRET, {
    expiresIn: '15m',
  });
};

export const generateRefreshToken = (staffId, role) => {
  return jwt.sign({ id: staffId, role }, JWT_REFRESH_SECRET, {
    expiresIn: '7d',
  });
};

export const verifyAccessToken = (token) => {
  return jwt.verify(token, JWT_ACCESS_SECRET);
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, JWT_REFRESH_SECRET);
};
