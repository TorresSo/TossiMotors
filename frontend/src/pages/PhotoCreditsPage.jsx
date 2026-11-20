import carPhotos from '../lib/car-photo-manifest.json';

export default function PhotoCreditsPage() {
  return <section className="container section photo-credits">
    <h1>Créditos de fotografías</h1>
    <p>Las fotografías muestran el modelo y año publicados como referencia visual. El color, equipamiento y unidad disponible pueden variar.</p>
    <ul>{carPhotos.map(photo => <li key={photo.slug}>
      <strong>{photo.model}</strong> · {photo.artist} · <a href={photo.source} target="_blank" rel="noopener noreferrer">Fotografía original</a>{photo.licenseUrl && <> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></>}
    </li>)}</ul>
  </section>;
}
