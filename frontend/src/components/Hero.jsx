import { Link } from 'react-router-dom';
// Fotografía editorial ilustrativa: no representa una unidad del inventario.
export default function Hero({ compact = false, home = false, title, children }) {
  return <section className={`hero ${compact ? 'hero-compact' : ''} ${home ? 'hero-home' : ''}`}><div className="container hero-content">
    <p className="eyebrow">TU PRÓXIMO AUTO EMPIEZA ACÁ</p><h1>{title}</h1>{children}
    {!compact && <Link className="button" to="/vehiculos">Ver vehículos <span aria-hidden="true">→</span></Link>}
  </div><span className="photo-note">Fotografía ilustrativa</span></section>;
}
