import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import "./Navbar.css";

export default function Navbar() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
    const isSignedIn = Boolean(user);

    function handleLogout() {
    signOut();
    navigate("/login", { replace: true });
    }

  return (
    <nav className="navbar" aria-label="Main navigation">
      <Link className="navbar-logo" to="/">
        TREKMATE
      </Link>

      <ul className="navbar-links">
        <li><NavLink to="/" end>Home</NavLink></li>
        <li><NavLink to="/explore">Explore</NavLink></li>
        <li><NavLink to="/about">About</NavLink></li>
        <li><NavLink to="/contact">Contact</NavLink></li>
        <li>
          {isSignedIn ? (
            <button
              className="navbar-logout"
              type="button"
              onClick={handleLogout}
            >
              Logout
            </button>
          ) : (
            <NavLink to="/login">Login</NavLink>
          )}
        </li>
      </ul>
    </nav>
  );
}