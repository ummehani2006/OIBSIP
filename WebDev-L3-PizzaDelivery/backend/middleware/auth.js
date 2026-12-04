const jwt = require("jsonwebtoken");
const { dataStore } = require("../services/dataStore");

async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication token required." });
  }

  try {
    const secret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";
    const decoded = jwt.verify(token, secret);
    const user = await dataStore.findUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: "User account not found." });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: `Access restricted to ${role} accounts.` });
    }
    next();
  };
}

module.exports = { authenticateJWT, requireRole };
