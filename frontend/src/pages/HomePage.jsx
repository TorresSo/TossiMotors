import { Link, useOutletContext } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import BusinessDetails from '../components/BusinessDetails.jsx';
import ResourceState from '../components/ResourceState.jsx';
import useResource from '../hooks/useResource.js';
import { publicApi } from '../api/public.js';
const loadPreview = (signal) => publicApi.getVehicles('page=1&limit=3&sortBy=id&sortOrder=asc', signal);
export default function HomePage() {
  const { business } = useOutletContext();
  const vehicles = useResource(loadPreview);
  return <>
    <Hero title={<>Encontrá el auto<br />que sigue</>}><p>Explorá los 0 km y usados de nuestro catálogo.</p></Hero>
    <section className="container section" aria-labelledby="catalog-preview">
      <div className="section-heading"><div><p className="eyebrow">EXPLORÁ EL CATÁLOGO</p><h2 id="catalog-preview">Conocé nuestras unidades</h2></div><Link to="/vehiculos">Ver todos los vehículos →</Link></div>
      <p className="muted">Primeras publicaciones del catálogo. Importes sin moneda especificada.</p>
      <ResourceState resource={vehicles} label="los vehículos" />
      {vehicles.data && (vehicles.data.length ? <div className="vehicle-grid">{vehicles.data.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}</div> : <p>No hay publicaciones disponibles en este momento.</p>)}
    </section>
    <section className="business-band"><div className="container section">
      <p className="eyebrow">CONOCENOS</p><h2>{business.data?.businessName || 'Nuestro comercio'}</h2>
      <ResourceState resource={business} label="la información del comercio" />
      {business.data && <><p className="intro">{business.data.description}</p><BusinessDetails business={business.data} /></>}
      <Link to="/nosotros">Más sobre nosotros →</Link>
    </div></section>
  </>;
}
