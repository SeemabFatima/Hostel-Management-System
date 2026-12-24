import jwt from 'jsonwebtoken';

// Custom middleware 2: verify the Bearer token and attach the user to req.
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Login required.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
  }
}

// Role gate: allowRoles('warden') blocks residents with 403.
export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You are not allowed to do this.' });
    }
    next();
  };
}

export function makeToken(user) {
  return jwt.sign(
    { user_id: user.user_id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

// Custom middleware 1: request logger.
export function requestLogger(req, res, next) {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
}
