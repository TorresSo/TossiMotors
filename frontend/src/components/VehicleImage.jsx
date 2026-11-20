import { useState } from 'react';
import { isPlaceholder } from '../lib/catalog.js';
export default function VehicleImage({ src, name, eager = false }) {
  const [failedSource, setFailedSource] = useState(null);
  const placeholder = isPlaceholder(src);
  const unavailable = !src || failedSource === src || placeholder;
  return <div className={`vehicle-image ${unavailable ? 'image-fallback' : ''}`}>
    {unavailable ? <div role="img" aria-label={`Fotografía no disponible de ${name}`}>
      <svg viewBox="0 0 160 64" fill="none" aria-hidden="true"><path d="M20 42 27 22h83l25 20h9v13H14V42h6Zm7-20 13-13h53l17 13M39 22h70M51 9l-5 13M88 9l7 13" stroke="currentColor" strokeWidth="2"/><circle cx="39" cy="53" r="9" fill="currentColor"/><circle cx="119" cy="53" r="9" fill="currentColor"/></svg>
      <span>{placeholder ? 'Fotografía de la unidad pendiente' : 'Fotografía no disponible'}</span>
    </div> : <img src={src} alt={name} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedSource(src)} />}
  </div>;
}
