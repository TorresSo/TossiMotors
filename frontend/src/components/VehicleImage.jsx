import { useState } from 'react';
import { isPlaceholder } from '../lib/catalog.js';
import carPhotos from '../lib/car-photo-manifest.json';

const photoNames = { 'nissan-frontier': 'Nissan Frontier', 'chevrolet-s10': 'Chevrolet S10', 'ford-ranger': 'Ford Ranger' };
const normalize = value => value.toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const sortedPhotos = [...carPhotos].sort((a, b) => normalize(photoNames[b.slug] || b.model).length - normalize(photoNames[a.slug] || a.model).length);
function illustrationFor(name) {
  const normalized = normalize(name);
  return sortedPhotos.find(photo => normalized.startsWith(normalize(photoNames[photo.slug] || photo.model)));
}
export default function VehicleImage({ src, name, eager = false }) {
  const [failedSource, setFailedSource] = useState(null);
  const placeholder = isPlaceholder(src);
  const photo = illustrationFor(name);
  const illustrative = Boolean(photo && (placeholder || src === photo.remoteUrl));
  const imageSource = illustrative ? `/cars/${photo.file}` : src;
  const unavailable = !imageSource || failedSource === imageSource || (placeholder && !illustrative);
  return <div className={`vehicle-image ${unavailable ? 'image-fallback' : ''}`}>
    {unavailable ? <div role="img" aria-label={`${placeholder ? 'Fotografía pendiente' : 'Fotografía no disponible'} de ${name}`}>
      <svg viewBox="0 0 160 64" fill="none" aria-hidden="true"><path d="M20 42 27 22h83l25 20h9v13H14V42h6Zm7-20 13-13h53l17 13M39 22h70M51 9l-5 13M88 9l7 13" stroke="currentColor" strokeWidth="2"/><circle cx="39" cy="53" r="9" fill="currentColor"/><circle cx="119" cy="53" r="9" fill="currentColor"/></svg>
      <span>{placeholder ? 'Fotografía de la unidad pendiente' : 'Fotografía no disponible'}</span>
    </div> : <><img src={imageSource} alt={`${name}${illustrative ? ', imagen ilustrativa' : ''}`} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedSource(imageSource)} />{illustrative && <span className="photo-disclaimer">Foto ilustrativa</span>}</>}
  </div>;
}
