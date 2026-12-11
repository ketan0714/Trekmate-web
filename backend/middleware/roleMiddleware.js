function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Sign in first." });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access is required." });
  }

  next();
}

module.exports = requireAdmin;