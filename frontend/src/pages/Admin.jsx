import { useEffect, useState } from "react";

import "./Admin.css";

import authFetch from "../services/authFetch";
import ProtectedRoute from "../Component/ProtectedRoute";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API_URL = `${API_BASE}/api/treks`;

const EMPTY_FORM = {
  name: "",
  location: "",
  difficulty: "Easy",
  elevation: "",
  duration: "",
  description: "",
};

async function trekRequest(path = "", options = {}) {
  const response = await authFetch(`${API_URL}${path}`, options);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.details?.join(" ") || result.error || `Request failed (${response.status}).`
    );
  }

  return result.data;
}

export default function Admin() {
  return (
    <ProtectedRoute adminOnly>
      <AdminDashboard />
    </ProtectedRoute>
  );
}

function AdminDashboard() {
  const [treks, setTreks] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    trekRequest("", { signal: controller.signal })
      .then(setTreks)
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      });

    return () => controller.abort();
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleEdit(id) {
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const trek = await trekRequest(`/${id}`);
      setForm({
        name: trek.name,
        location: trek.location,
        difficulty: trek.difficulty,
        elevation: String(trek.elevation),
        duration: trek.duration,
        description: trek.description,
      });
      setEditingId(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const isEditing = editingId !== null;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const savedTrek = await trekRequest(isEditing ? `/${editingId}` : "", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, elevation: Number(form.elevation) }),
      });

      setTreks((previous) =>
        isEditing
          ? previous.map((trek) => trek.id === savedTrek.id ? savedTrek : trek)
          : [...previous, savedTrek]
      );
      resetForm();
      setSuccess(`${savedTrek.name} was ${isEditing ? "updated" : "added"}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(trek) {
    if (!window.confirm(`Delete ${trek.name}?`)) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await trekRequest(`/${trek.id}`, { method: "DELETE" });
      setTreks((previous) => previous.filter((item) => item.id !== trek.id));

      if (editingId === trek.id) {
        resetForm();
      }

      setSuccess(`${trek.name} was deleted.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-page">
      <h1>TrekMate Admin</h1>

      <section className="admin-stat" aria-labelledby="trek-count">
        <h2 id="trek-count">Total Treks</h2>
        <p className="admin-total" aria-live="polite">
          {treks === null ? (error ? "Unavailable" : "Loading…") : treks.length}
        </p>
      </section>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {success && <p className="admin-success" role="status">{success}</p>}

      <section className="admin-form-card" aria-labelledby="trek-form-title">
        <h2 id="trek-form-title">
          {editingId === null ? "Add a Trek" : `Edit Trek #${editingId}`}
        </h2>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label>
            Trek name
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>

          <label>
            Location
            <input name="location" value={form.location} onChange={handleChange} required />
          </label>

          <label>
            Difficulty
            <select name="difficulty" value={form.difficulty} onChange={handleChange}>
              <option>Easy</option>
              <option>Moderate</option>
              <option>Difficult</option>
            </select>
          </label>

          <label>
            Elevation (m)
            <input
              name="elevation"
              type="number"
              value={form.elevation}
              onChange={handleChange}
              required
            />
          </label>

          <label>
            Duration
            <input
              name="duration"
              value={form.duration}
              onChange={handleChange}
              placeholder="2-3 hrs"
              required
            />
          </label>

          <label className="admin-full-width">
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              required
            />
          </label>

          <button type="submit" disabled={busy || treks === null}>
            {busy ? "Please wait…" : editingId === null ? "Add Trek" : "Save Changes"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={resetForm} disabled={busy}>
              Cancel Edit
            </button>
          )}
        </form>
      </section>

      <section className="admin-form-card admin-trek-list" aria-labelledby="trek-list">
        <h2 id="trek-list">Manage Treks</h2>

        {treks?.length === 0 && <p>No treks yet.</p>}

        {treks?.map((trek) => (
          <article className="admin-trek-row" key={trek.id}>
            <div>
              <h3>{trek.name}</h3>
              <p>{trek.location} · {trek.difficulty} · {trek.elevation} m</p>
            </div>

            <div className="admin-trek-actions">
              <button type="button" disabled={busy} onClick={() => handleEdit(trek.id)}>
                Edit
              </button>
              <button type="button" disabled={busy} onClick={() => handleDelete(trek)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}