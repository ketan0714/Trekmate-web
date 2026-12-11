const express = require("express");
const pool = require("./db");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const authenticateToken = require("./middleware/authMiddleware");
const requireAdmin = require("./middleware/roleMiddleware");

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_POSTGRES_INTEGER = 2147483647;
const TREK_COLUMNS = "id, name, location, difficulty, elevation, duration, description";


app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
}));

app.use(express.json());
app.use("/api/auth", authRoutes);

function validateTrek(body) {
  const { name, location, difficulty, elevation, duration, description } =
    body ?? {};
  const errors = [];

  if (
    typeof name !== "string" ||
    name.trim().length < 3 ||
    name.trim().length > 150
  ) {
    errors.push("Name must contain 3 to 150 characters.");
  }

  if (!["Easy", "Moderate", "Difficult"].includes(difficulty)) {
    errors.push("Difficulty must be Easy, Moderate, or Difficult.");
  }

  if (
    !Number.isInteger(elevation) ||
    elevation < 1 ||
    elevation > MAX_POSTGRES_INTEGER
  ) {
    errors.push("Elevation must be a positive 32-bit integer.");
  }

  for (const [field, value] of Object.entries({ location, duration, description })) {
    if (typeof value !== "string" || !value.trim()) {
      errors.push(`${field} is required.`);
    }
  }

  return errors;
}

app.get("/", (req, res) => {
  res.status(200).json({ message: "TrekMate API is running" });
});

app.get("/api/db-test", async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT current_database() AS database, COUNT(*)::integer AS total_treks
      FROM treks
    `);

    res.status(200).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

app.get("/api/treks", authenticateToken,  async (req, res, next) => {
  const {
    name = "",
    minElevation,
    maxElevation,
    sortBy = "id",
    order = "asc",
  } = req.query;

  const allowedSortFields = ["id", "name", "elevation"];

  if (!allowedSortFields.includes(sortBy) || !["asc", "desc"].includes(order)) {
    return res.status(400).json({
      error: "Use sortBy=id, name, or elevation and order=asc or desc.",
    });
  }

  if (typeof name !== "string") {
    return res.status(400).json({ error: "Provide a single trek name." });
  }

  const conditions = [];
  const values = [];

  if (name.trim()) {
    values.push(`%${name.trim()}%`);
    conditions.push(`name ILIKE $${values.length}`);
  }

  for (const [field, rawValue, operator] of [
    ["minElevation", minElevation, ">="],
    ["maxElevation", maxElevation, "<="],
  ]) {
    if (rawValue === undefined) continue;

    const elevation = Number(rawValue);
    if (
      typeof rawValue !== "string" ||
      !/^\d+$/.test(rawValue) ||
      !Number.isInteger(elevation) ||
      elevation < 1 ||
      elevation > MAX_POSTGRES_INTEGER
    ) {
      return res.status(400).json({
        error: `${field} must be a positive 32-bit integer.`,
      });
    }

    values.push(elevation);
    conditions.push(`elevation ${operator} $${values.length}`);
  }

  if (
    minElevation !== undefined &&
    maxElevation !== undefined &&
    Number(minElevation) > Number(maxElevation)
  ) {
    return res.status(400).json({
      error: "minElevation must be less than or equal to maxElevation.",
    });
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  try {
    const { rows } = await pool.query(
      `SELECT ${TREK_COLUMNS}
       FROM treks
       ${where}
       ORDER BY ${sortBy} ${order}, id ASC`,
      values
    );

    res.status(200).json({ count: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
});

app.get("/api/treks/summary", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        COUNT(*)::integer AS total_treks,
        ROUND(AVG(elevation), 2)::double precision AS average_elevation,
        MIN(elevation) AS minimum_elevation,
        MAX(elevation) AS maximum_elevation,
        COALESCE(SUM(elevation), 0)::double precision AS total_elevation
      FROM treks
    `);

    res.status(200).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
}); 

app.get("/api/treks/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > MAX_POSTGRES_INTEGER) {
    return res.status(400).json({
      error: "ID must be a positive 32-bit integer.",
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT ${TREK_COLUMNS} FROM treks WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Trek not found." });
    }

    res.status(200).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

app.post("/api/treks", authenticateToken, requireAdmin, async(req, res, next) => {
  const errors = validateTrek(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const { name, location, difficulty, elevation, duration, description } = req.body;

  try {
    const { rows } = await pool.query(
      `INSERT INTO treks (name, location, difficulty, elevation, duration, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${TREK_COLUMNS}`,
      [
        name.trim(),
        location.trim(),
        difficulty,
        elevation,
        duration.trim(),
        description.trim(),
      ]
    );

    const trek = rows[0];
    res.location(`/api/treks/${trek.id}`);
    res.status(201).json({ message: "Trek created.", data: trek });
  } catch (err) {
    next(err);
  }
});
//update the trek 
app.put("/api/treks/:id", async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > MAX_POSTGRES_INTEGER) {
    return res.status(400).json({
      error: "ID must be a positive 32-bit integer.",
    });
  }

  const errors = validateTrek(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const { name, location, difficulty, elevation, duration, description } = req.body;

  try {
    const { rows } = await pool.query(
      `UPDATE treks
       SET name = $1, location = $2, difficulty = $3,
           elevation = $4, duration = $5, description = $6
       WHERE id = $7
       RETURNING ${TREK_COLUMNS}`,
      [
        name.trim(),
        location.trim(),
        difficulty,
        elevation,
        duration.trim(),
        description.trim(),
        id,
      ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Trek not found." });
    }

    res.status(200).json({ message: "Trek updated.", data: rows[0] });
  } catch (err) {
    next(err);
  }
});

//deleting trek
app.delete("/api/treks/:id", async (req, res, next) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1 || id > MAX_POSTGRES_INTEGER) {
    return res.status(400).json({
      error: "ID must be a positive 32-bit integer.",
    });
  }

  try {
    const { rows } = await pool.query(
      `DELETE FROM treks WHERE id = $1 RETURNING ${TREK_COLUMNS}`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Trek not found." });
    }

    res.status(200).json({ message: "Trek deleted.", data: rows[0] });
  } catch (err) {
    next(err);
  }
});

app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint not found.",
    path: req.originalUrl,
  });
});



app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body." });
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`TrekMate API running at http://localhost:${PORT}`);
});