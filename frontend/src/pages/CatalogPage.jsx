import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicApi } from '../api/public.js';
import { catalogParams, changeCatalog, SORT_OPTIONS } from '../lib/catalog.js';
import useResource from '../hooks/useResource.js';
import Hero from '../components/Hero.jsx';
import ResourceState from '../components/ResourceState.jsx';
import VehicleCard from '../components/VehicleCard.jsx';

function Filters({ params, categories, onApply }) {
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(params.get('categoryId') || '');
  return <div className="filters-wrap">
    <button className="filter-toggle secondary" aria-expanded={open} aria-controls="catalog-filters" onClick={() => setOpen(!open)}>Filtros {open ? '−' : '+'}</button>
    <form id="catalog-filters" className={`filters ${open ? 'is-open' : ''}`} onSubmit={(event) => {
      event.preventDefault(); onApply(Object.fromEntries(new FormData(event.currentTarget))); setOpen(false);
    }}>
      <label className="search-field">Buscar vehículo<input name="q" type="search" maxLength={200} defaultValue={params.get('q') || ''} placeholder="Marca, modelo o palabra clave" /></label>
      <label>Categoría<select name="categoryId" value={categoryId} onChange={(event) => setCategoryId(event.target.value)} disabled={!categories.data}>
        <option value="">Todas las categorías</option>
        {params.get('categoryId') && !categories.data?.some((item) => String(item.id) === params.get('categoryId')) && <option value={params.get('categoryId')}>Categoría no disponible</option>}
        {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <label>Condición<select name="condition" defaultValue={params.get('condition') || ''}><option value="">0 km y usados</option><option value="ZERO_KM">0 km</option><option value="USED">Usados</option></select></label>
      <label>Disponibilidad<select name="available" defaultValue={params.get('available') || ''}><option value="">Todas</option><option value="true">Disponible</option><option value="false">No disponible</option></select></label>
      <button type="submit">Buscar</button>
    </form>
  </div>;
}

export default function CatalogPage() {
  const [search, setSearch] = useSearchParams();
  const params = catalogParams(search);
  const query = params.toString();
  const loader = useCallback((signal) => publicApi.getVehicles(query, signal), [query]);
  const vehicles = useResource(loader);
  const categories = useResource(publicApi.getCategories);
  const update = (changes) => setSearch(changeCatalog(params, changes));
  const clear = () => setSearch(catalogParams());
  const pages = vehicles.meta ? Math.max(1, Math.ceil(vehicles.meta.total / vehicles.meta.limit)) : 1;
  const page = Number(params.get('page'));
  return <><Hero compact title="Encontrá tu próximo vehículo"><p>Un catálogo para elegir a tu ritmo.</p></Hero>
    <div className="container catalog-content">
      <Filters key={query} params={params} categories={categories} onApply={(changes) => update({ ...changes, categoryId: changes.categoryId ?? params.get('categoryId') ?? '' })} />
      <ResourceState resource={categories} label="las categorías" />
      <div className="results-toolbar"><div><h2>{vehicles.meta ? `${vehicles.meta.total} vehículos encontrados` : 'Nuestro catálogo'}</h2><button className="text-button" onClick={clear}>Limpiar filtros</button></div>
        <label>Ordenar por<select value={`${params.get('sortBy')}:${params.get('sortOrder')}`} onChange={(event) => { const [sortBy, sortOrder] = event.target.value.split(':'); update({ sortBy, sortOrder }); }}>{SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div><p className="muted small">Importes sin moneda especificada.</p>
      <ResourceState resource={vehicles} label="los vehículos" />
      {vehicles.data && (vehicles.data.length ? <div className="vehicle-grid">{vehicles.data.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} catalogSearch={query} />)}</div> : <div className="state-box empty" role="status"><span className="empty-symbol" aria-hidden="true">⌕</span><h2>No encontramos vehículos</h2><p>Probá otra búsqueda o limpiá los filtros para ver el catálogo.</p><button onClick={clear}>Limpiar filtros</button></div>)}
      {vehicles.meta && vehicles.meta.total > 0 && <nav className="pagination" aria-label="Paginación del catálogo"><button className="secondary" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Anterior</button><span aria-live="polite">Página {page} de {pages}</span><button className="secondary" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>Siguiente</button></nav>}
    </div></>;
}
