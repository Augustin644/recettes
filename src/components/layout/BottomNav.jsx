import { NavLink, useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";

export default function BottomNav() {
  const navigate = useNavigate();
  return (
    <nav className="bottom-nav">
      <Tab to="/" label="Livres" icon="book" end />
      <Tab to="/favoris" label="Favoris" icon="heart" />

      <div className="nav-fab-slot">
        <button className="fab nav-fab" onClick={() => navigate('/ajouter')} aria-label="Ajouter une recette">
          <Icon name="plus" size={24} stroke={2} />
        </button>
      </div>

      <Tab to="/planning" label="Planning" icon="calendar" />
      <Tab to="/profil" label="Profil" icon="user" />
    </nav>
  );
}

function Tab({ to, label, icon, end }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
      <span className="nav-btn__icon"><Icon name={icon} size={22} /></span>
      <span className="nav-btn__label">{label}</span>
    </NavLink>
  );
}
