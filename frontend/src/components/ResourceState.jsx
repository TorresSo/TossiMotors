export default function ResourceState({ resource, label = 'la información' }) {
  if (resource.loading) return <div className="state-box" role="status"><span className="loading-dot" /> Cargando {label}…</div>;
  if (resource.error) return <div className="state-box error" role="alert">
    <h2>{resource.error.status === 404 ? 'Información no disponible' : 'No pudimos cargar la información'}</h2>
    <p>{resource.error.status === 404 ? 'La publicación no existe o ya no está visible.' : 'Intentá nuevamente en unos instantes.'}</p>
    <button onClick={resource.retry}>Reintentar</button>
  </div>;
  return null;
}
