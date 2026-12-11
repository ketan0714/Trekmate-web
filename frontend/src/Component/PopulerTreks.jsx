import { Link } from "react-router-dom";
import rajgadPhoto from "../assets/explore/rajgad.jpg";
import tornaPhoto from "../assets/explore/torna.jpg";
import kalsubaiPhoto from "../assets/explore/kasubai.jpg";
import lohagadPhoto from "../assets/explore/Lohagad.jpg";
import "./PopulerTreks.css";

const popularTreks = [
  {
    name: "Rajgad Fort",
    location: "Pune, Maharashtra",
    image: rajgadPhoto,
    description: "Explore a historic hill fort with sweeping views of the Sahyadris.",
  },
  {
    name: "Torna Fort",
    location: "Velhe, Pune",
    image: tornaPhoto,
    description: "Follow a steep ridge trail to a fort above the Velhe valley.",
  },
  {
    name: "Kalsubai Peak",
    location: "Maharashtra",
    image: kalsubaiPhoto,
    description: "Climb to Maharashtra’s highest peak and visit the summit temple.",
  },
  {
    name: "Lohagad Fort",
    location: "Lonavala, Maharashtra",
    image: lohagadPhoto,
    description: "Walk through stone gateways and explore a fort near Lonavala.",
  },
];

export default function PopulerTreks() {
  return (
    <section className="popular-treks" aria-labelledby="popular-treks-title">
      <div className="popular-treks-inner">
        <div className="popular-treks-heading">
          <h2 id="popular-treks-title">Popular Treks</h2>
          <Link to="/explore">
            View all treks <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="popular-treks-grid">
          {popularTreks.map((trek) => (
            <article className="popular-trek-card" key={trek.name}>
              <div className="popular-trek-photo">
                <img src={trek.image} alt={trek.name} loading="lazy" />
              </div>

              <div className="popular-trek-body">
                <p className="popular-trek-location">{trek.location}</p>
                <h3>{trek.name}</h3>
                <p className="popular-trek-description">{trek.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}