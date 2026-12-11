import "./Explore.css"
import authFetch from "../services/authFetch";
import { useEffect, useState } from "react";
import rajgadPhoto from "../assets/explore/rajgad.jpg";
import tornaPhoto from "../assets/explore/torna.jpg";
import kalsubaiPhoto from "../assets/explore/kasubai.jpg";
import harishchandragadPhoto from "../assets/explore/hgad.jpg";
import lohagadPhoto from "../assets/explore/Lohagad.jpg";
import visapurPhoto from "../assets/explore/visapur.jpg";

const trekPhotos = {
  "rajgad fort": rajgadPhoto,
  "torna fort": tornaPhoto,
  "kalsubai peak": kalsubaiPhoto,
  harishchandragad: harishchandragadPhoto,
  "lohagad fort": lohagadPhoto,
  "visapur fort": visapurPhoto,
};


const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";


function Explore() {

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [saved, setSaved] = useState([]);

  const [treks, setTreks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTreks() {
      try {
        const response = await authFetch(`${API_BASE}/api/treks`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Request failed (${response.status}).`);
        }

        const result = await response.json();
        setTreks(result.data);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(`Could not load treks. ${err.message}`);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTreks();
    return () => controller.abort();
  }, []);

  const filteredTreks = treks.filter((trek) => {
    const matchesSearch =
      trek.name.toLowerCase().includes(search.toLowerCase()) ||
      trek.location.toLowerCase().includes(search.toLowerCase());

    const matchesDifficulty =
      difficulty === 'All' || trek.difficulty === difficulty;

    return matchesSearch && matchesDifficulty;
  });

  function toggleSaved(name) {
    setSaved((previous) =>
      previous.includes(name)
        ? previous.filter((item) => item !== name)
        : [...previous, name]
    );
  }

    return(
        <>
        <main className="explore-page">
            <section className="explore-hero">
                <p className="explore-tagline">
                    FEEL MORE · ENJOY MORE
                </p>
                <h1>Find your next mountain story</h1>
                <p className="explore-description">from misty monsoon triail to ancient hills forts, discover the wild beauty of the sahyadris - one trek at a time</p>

                <form
                  className="explore-search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const formData = new FormData(event.currentTarget);
                    setSearch(formData.get("query").trim());
                  }}
                >
                  <input
                    type="search"
                    name="query"
                    aria-label="Search treks"
                    placeholder="Search treks, forts, or destinations..."
                  />
                  <button type="submit">Search</button>
                </form>
        </section>
          <section className="explore-content">
        <div className="explore-heading">
          <h2>Find Your Next Adventure</h2>
          <p>{filteredTreks.length} treks found</p>
        </div>

        <div className="explore-filters">
          {['All', 'Easy', 'Moderate', 'Difficult'].map((level) => (
            <button
              key={level}
              className={
                difficulty === level ? 'filter active' : 'filter'
              }
              onClick={() => setDifficulty(level)}
            >
              {level === 'All' ? 'All Treks' : level}
            </button>
          ))}
        </div>

        {loading && <p role="status">Loading treks…</p>}
        {error && <p role="alert">{error}</p>}

        <div className="trek-grid">
          {filteredTreks.map((trek) => (
            <article className="trek-card" key={trek.name}>
              <div className="trek-image">
                {trekPhotos[trek.name.trim().toLowerCase()] ? (
                  <img
                    src={trekPhotos[trek.name.trim().toLowerCase()]}
                    alt={trek.name}
                    loading="lazy"
                  />
                ) : (
                  <div className="trek-image-placeholder">Photo coming soon</div>
                )}

                <span
                  className={`difficulty ${trek.difficulty.toLowerCase()}`}
                >
                  {trek.difficulty}
                </span>

                <button
                  className={`save-button ${
                    saved.includes(trek.name) ? 'saved' : ''
                  }`}
                  onClick={() => toggleSaved(trek.name)}
                  aria-label={`Save ${trek.name}`}
                >
                  {saved.includes(trek.name) ? '♥' : '♡'}
                </button>
              </div>

              <div className="trek-info">
                <p className="trek-location">⌖ {trek.location}</p>
                <h3>{trek.name}</h3>
                <p className="trek-description">{trek.description}</p>

                <div className="trek-meta">
                  <span>▲ {trek.elevation} m</span>
                  <span>◷ {trek.duration}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {!loading && !error && filteredTreks.length === 0 && (
          <p className="no-results">
            No treks found. Try another search or difficulty.
          </p>
        )}
      </section>
        </main>    
        
        </>
    )
}

export default Explore;