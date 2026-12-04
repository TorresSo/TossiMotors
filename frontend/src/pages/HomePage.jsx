import { Link, useOutletContext } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import BusinessDetails from '../components/BusinessDetails.jsx';
import ResourceState from '../components/ResourceState.jsx';
import useResource from '../hooks/useResource.js';
import { publicApi } from '../api/public.js';
const loadPreview = (signal) => publicApi.getVehicles('page=1&limit=3&condition=USED&available=true&sortBy=mileage&sortOrder=asc', signal);
export default function HomePage() {
  const { business } = useOutletContext();
  const vehicles = useResource(loadPreview);
  return <>
    <Hero home title={<>Encontrá el auto<br />que sigue</>}><p>Explorá los 0 km y usados de nuestro catálogo.</p></Hero>
    <section className="container section" aria-labelledby="catalog-preview">
      <div className="section-heading"><div><p className="eyebrow">SELECCIÓN TOSSI</p><h2 id="catalog-preview">Destacados</h2></div><Link to="/vehiculos">Ver todos los vehículos →</Link></div>
      <p className="muted">Usados disponibles con menos kilómetros para tu próximo viaje. Compará su kilometraje y precio, y encontrá el que va con vos.</p>
      <ResourceState resource={vehicles} label="los vehículos" />
      {vehicles.data && (vehicles.data.length ? <div className="vehicle-grid">{vehicles.data.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} highlighted />)}</div> : <p>Próximamente, más usados destacados. Explorá todas nuestras unidades en el catálogo.</p>)}
    </section>
    <section className="business-band"><div className="container section">
      <p className="eyebrow">CONOCENOS</p><h2>{business.data?.businessName || 'Nuestro comercio'}</h2>
      <ResourceState resource={business} label="la información del comercio" />
      {business.data && <><p className="intro">{business.data.description}</p><BusinessDetails business={business.data} /></>}
      <Link to="/nosotros">Más sobre nosotros →</Link>
    </div></section>
  </>;
}
