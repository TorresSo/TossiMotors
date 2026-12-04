import { Link } from 'react-router-dom';
import VehicleImage from './VehicleImage.jsx';
import { conditionLabel, formatPrice, vehicleUrl } from '../lib/catalog.js';
export default function VehicleCard({ vehicle, catalogSearch = '', highlighted = false }) {
  return <article className={`vehicle-card${highlighted ? ' vehicle-card-highlighted' : ''}`} data-vehicle-id={vehicle.id}>
    <Link className="card-image-link" to={vehicleUrl(vehicle.id, catalogSearch)} aria-label={`Ver ${vehicle.name}`}>
      <VehicleImage src={vehicle.images[0]?.imageUrl} name={vehicle.name} /><span className="condition-tag">{conditionLabel(vehicle.condition)}</span>
    </Link>
    <div className="card-body"><p className="card-category">{vehicle.category.name}</p>
      <h3><Link to={vehicleUrl(vehicle.id, catalogSearch)}>{vehicle.name}</Link></h3>
      <p className="vehicle-summary">{vehicle.year} <span>·</span> {vehicle.fuelType} <span>·</span> {vehicle.transmission}{vehicle.condition === 'USED' && <> <span>·</span> <strong>{Number(vehicle.mileage).toLocaleString('es-AR')} km</strong></>}</p>
      <p className="price">{formatPrice(vehicle.price)}</p>
      <div className="card-bottom"><span className={`availability ${vehicle.available ? 'available' : ''}`}>{vehicle.available ? 'Disponible' : 'No disponible'}</span>
        <Link to={vehicleUrl(vehicle.id, catalogSearch)}>Ver detalle <span aria-hidden="true">↗</span></Link></div>
    </div>
  </article>;
}
