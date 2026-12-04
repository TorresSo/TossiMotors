import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { getBusiness } from '../api/business.js';
import useResource from '../hooks/useResource.js';
import ResourceState from './ResourceState.jsx';
import BusinessDetails from './BusinessDetails.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const auth = useAuth();
  const business = useResource(getBusiness);
  useEffect(() => { const refresh = () => business.retry(); window.addEventListener('tossi:business-updated', refresh); window.addEventListener('focus', refresh); return () => { window.removeEventListener('tossi:business-updated', refresh); window.removeEventListener('focus', refresh); }; }, [business.retry]);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { business.retry(); }, [location.pathname, business.retry]);
  useEffect(() => { if (business.data) document.title = business.data.businessName; }, [business.data]);
  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0); }, [location.pathname, location.search]);
  const condition = new URLSearchParams(location.search).get('condition');
  const inCatalog = location.pathname.startsWith('/vehiculos');
  return <>
    <a className="skip-link" href="#contenido">Ir al contenido</a>
    <header className="site-header"><div className="container header-inner">
      <Link className="brand" to="/">{business.data?.businessName || 'Inicio'}</Link>
      <button className="menu-toggle" aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Cerrar menú' : 'Menú'} <span aria-hidden="true">☰</span></button>
      <nav id="main-nav" className={menuOpen ? 'is-open' : ''} aria-label="Navegación principal">
        <NavLink to="/" end>Inicio</NavLink>
        <Link to="/vehiculos" aria-current={inCatalog && !condition ? 'page' : undefined}>Vehículos</Link>
        <Link to="/vehiculos?condition=ZERO_KM" aria-current={inCatalog && condition === 'ZERO_KM' ? 'page' : undefined}>0 km</Link>
        <Link to="/vehiculos?condition=USED" aria-current={inCatalog && condition === 'USED' ? 'page' : undefined}>Usados</Link>
        <NavLink to="/nosotros">Nosotros</NavLink>
        <NavLink to="/contacto">Contacto</NavLink>
        <NavLink to={auth.authenticated ? '/admin/consultas' : '/ingresar'}>{auth.authenticated ? 'Panel' : 'Ingresar'}</NavLink>
      </nav>
    </div></header>
    <main id="contenido" tabIndex={-1}><Outlet context={{ business }} /></main>
    <footer className="site-footer"><div className="container">
      <p className="brand">{business.data?.businessName || 'Información del comercio'}</p>
      <ResourceState resource={business} label="los datos del comercio" />
      <BusinessDetails business={business.data} />
      <Link className="photo-credits-link" to="/creditos-fotos">Créditos de fotografías</Link>
    </div></footer>
  </>;
}
