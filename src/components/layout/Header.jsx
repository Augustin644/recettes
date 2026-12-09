import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";

export default function Header() {
  const { user, dark, setDark } = useApp();
  const navigate = useNavigate();

  return (
    <header className="app-header">
      <div className="header-inner">
        <Link to="/" className="logo">
          <span className="logo__dot" />
          Carnet<span className="logo-accent">.</span>
        </Link>

        <div className="header-actions">
          <button className="icon-btn icon-btn--ghost" onClick={() => setDark(d => !d)} aria-label="Changer de thème">
            <Icon name={dark ? 'sun' : 'moon'} size={20} />
          </button>
          <button className="icon-btn icon-btn--ghost" onClick={() => navigate('/profil')} aria-label="Mon profil" style={{ padding: 0 }}>
            <Avatar name={user.displayName} size={36} />
          </button>
        </div>
      </div>
    </header>
  );
}
