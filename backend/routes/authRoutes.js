const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({
      error: "Name must contain at least 2 characters.",
    });
  }

  const normalizedEmail = typeof email === "string"
    ? email.trim().toLowerCase()
    : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      error: "Password must be at least 8 characters and at most 72 bytes.",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, name, email, role`,
      [name.trim(), normalizedEmail, passwordHash]
    );

    if (rows.length === 0) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    return res.status(201).json({
      message: "Account created.",
      user: rows[0],
    });
  } catch (err) {
    next(err);
  }
});


router.post("/login", async (req, res, next) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = typeof email === "string"
    ? email.trim().toLowerCase()
    : "";

  if (
    !normalizedEmail ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({ error: "Enter a valid email and password." });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    const account = rows[0];

    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign(
      { role: account.role },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        subject: String(account.id),
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;