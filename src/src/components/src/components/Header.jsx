
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">
        <MapPin size={28} />
        <span>Descubra Paulista</span>
      </Link>

      <nav>
        <Link to="/">Início</Link>
        <Link to="/praias">Praias</Link>
        <Link to="/cultura">Cultura</Link>
        <Link to="/lazer">Lazer</Link>
      </nav>
    </header>
  );
}
