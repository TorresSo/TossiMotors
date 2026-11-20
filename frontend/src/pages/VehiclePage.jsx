import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { publicApi } from '../api/public.js';
import { catalogUrl, conditionLabel, formatPrice } from '../lib/catalog.js';
import useResource from '../hooks/useResource.js';
import ResourceState from '../components/ResourceState.jsx';
import VehicleImage from '../components/VehicleImage.jsx';
import QueryForm from '../components/QueryForm.jsx';
function VehicleDetail({ vehicle }) {
  const [selected, setSelected] = useState(0);
  const facts = [['Categoría', vehicle.category.name], ['Condición', conditionLabel(vehicle.condition)], ['Año', vehicle.year], ['Kilometraje', `${vehicle.mileage.toLocaleString('es-AR')} km`], ['Combustible', vehicle.fuelType], ['Transmisión', vehicle.transmission]];
  return <article className="vehicle-detail" data-vehicle-id={vehicle.id}>
    <div className="gallery"><VehicleImage src={vehicle.images[selected]?.imageUrl} name={vehicle.name} eager />
      {vehicle.images.length > 1 && <div className="thumbnails" aria-label="Fotografías del vehículo">{vehicle.images.map((image, index) => <button key={image.id} className="thumbnail" aria-label={`Ver fotografía ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}><VehicleImage src={image.imageUrl} name={`Fotografía ${index + 1} de ${vehicle.name}`} /></button>)}</div>}
      <section className="description"><h2>Descripción</h2><p>{vehicle.description}</p></section>
    </div>
    <div className="vehicle-facts"><p className="eyebrow">{vehicle.category.name}</p><h1>{vehicle.name}</h1><p className="reference">Publicación #{vehicle.id}</p>
      <p className="price detail-price">{formatPrice(vehicle.price)}</p><p className="muted small">Importe sin moneda especificada.</p><p className={`availability ${vehicle.available ? 'available' : ''}`}>{vehicle.available ? 'Disponible' : 'No disponible'}</p>
      <dl className="technical-data">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="visit-card"><h2>Conocé nuestro comercio</h2><p>Encontrá nuestros datos y horarios para planificar tu visita.</p><Link className="button" to="/nosotros">Ver datos del comercio →</Link></div>
      <QueryForm key={vehicle.id} vehicle={vehicle} />
    </div>
  </article>;
}
export default function VehiclePage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const loader = useCallback((signal) => publicApi.getVehicle(id, signal), [id]);
  const vehicle = useResource(loader);
  return <div className="container section"><Link className="back-link" to={catalogUrl(search)}>← Volver al catálogo</Link><ResourceState resource={vehicle} label="el vehículo" />{vehicle.data && <VehicleDetail key={vehicle.data.id} vehicle={vehicle.data} />}</div>;
}
