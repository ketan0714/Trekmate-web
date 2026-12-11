const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  const authorization = req.get("Authorization") || "";
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: "A Bearer token is required." });
  }

  let claims;

  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  if (
    typeof claims.sub !== "string" ||
    !["user", "admin"].includes(claims.role)
  ) {
    return res.status(401).json({ error: "Invalid token claims." });
  }

  req.user = { id: claims.sub, role: claims.role };
  next();
}

module.exports = authenticateToken;