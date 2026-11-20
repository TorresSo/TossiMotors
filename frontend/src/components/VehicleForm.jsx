import { useId, useRef, useState } from 'react';
import { vehicleInput, vehicleText } from '../lib/vehicle-form.js';
import VehicleImage from './VehicleImage.jsx';
export default function VehicleForm({ vehicle, categories, onSave }) {
  const id = useId(); const lock = useRef(false);
  const [values, setValues] = useState(() => ({ ...Object.fromEntries(vehicleText.map(([field]) => [field, vehicle?.[field] || ''])), categoryId: String(vehicle?.categoryId || ''), year: String(vehicle?.year || ''), mileage: String(vehicle?.mileage ?? 0), condition: vehicle?.condition || 'USED', price: vehicle?.price || '', images: vehicle?.images.map(image => image.imageUrl).join('\n') || '' }));
  const [replaceImages,setReplaceImages] = useState(!vehicle); const [errors,setErrors] = useState({}); const [failure,setFailure] = useState(''); const [busy,setBusy] = useState(false);
  const change = event => setValues(current => ({...current,[event.target.name]:event.target.value}));
  async function submit(event) {
    event.preventDefault(); if(lock.current) return;
    const { body, errors: invalid } = vehicleInput(values,replaceImages);
    if (!categories.some(c => c.id === body.categoryId && (c.active || c.id === vehicle?.categoryId))) invalid.categoryId = 'Elegí una categoría activa.';
    setErrors(invalid);setFailure(''); if(Object.keys(invalid).length) return;
    lock.current=true;setBusy(true);
    try { await onSave(body); } catch(error) {setFailure(error.message || 'No pudimos guardar. Conservamos los campos para reintentar.');} finally {lock.current=false;setBusy(false);}
  }
  function field(name,label,type='text') {return <div className="form-field" key={name}><label htmlFor={`${id}-${name}`}>{label}</label><input id={`${id}-${name}`} name={name} type={type} inputMode={['year','mileage'].includes(name)?'numeric':name==='price'?'decimal':undefined} value={values[name]} onChange={change} readOnly={busy} required={name!=='version'} aria-invalid={!!errors[name]} aria-describedby={errors[name]?`${id}-${name}-error`:undefined}/>{error(name)}</div>;}
  function error(name) {return errors[name] && <p id={`${id}-${name}-error`} className="field-error" role="alert">{errors[name]}</p>;}
  return <form className="vehicle-editor" onSubmit={submit} noValidate aria-busy={busy}><h2>Información principal</h2><p>El nombre se forma en el servidor con marca, modelo y versión.</p><div className="vehicle-form-grid">
    {vehicleText.filter(([name])=>['brand','model','version'].includes(name)).map(([name,label])=>field(name,label))}{field('year','Año')}
    <div className="form-field"><label htmlFor={`${id}-condition`}>Condición</label><select id={`${id}-condition`} name="condition" value={values.condition} disabled={busy} onChange={change}><option value="USED">Usado</option><option value="ZERO_KM">0 km</option></select>{error('condition')}</div>
    <div className="form-field"><label htmlFor={`${id}-categoryId`}>Categoría</label><select id={`${id}-categoryId`} name="categoryId" value={values.categoryId} onChange={change} disabled={busy} aria-invalid={!!errors.categoryId} aria-describedby={errors.categoryId?`${id}-categoryId-error`:undefined}><option value="">Elegí una categoría</option>{categories.filter(c=>c.active || c.id===vehicle?.categoryId).map(c=><option key={c.id} value={c.id}>{c.name}{!c.active?' (inactiva, categoría actual)':''}</option>)}</select>{error('categoryId')}</div>
    </div><h2>Características</h2><p className="muted">Importe sin moneda especificada. Ejemplo: 25000000.00.</p><div className="vehicle-form-grid">{field('price','Precio')}{field('fuelType','Combustible')}{field('transmission','Transmisión')}{field('mileage','Kilometraje')}</div>
    <div className="form-field"><label htmlFor={`${id}-description`}>Descripción</label><textarea id={`${id}-description`} name="description" value={values.description} onChange={change} readOnly={busy} required aria-invalid={!!errors.description} aria-describedby={errors.description?`${id}-description-error`:undefined}/>{error('description')}</div>
    <h2>Fotografías</h2>{vehicle && <><div className="admin-gallery">{vehicle.images.map((image,index)=><figure key={image.id}><VehicleImage src={image.imageUrl} name={`${vehicle.name}, foto ${index+1}`}/><figcaption>{index===0?'Principal':`Foto ${index+1}`}</figcaption></figure>)}</div><label className="category-check"><input type="checkbox" checked={replaceImages} disabled={busy} onChange={event=>setReplaceImages(event.target.checked)}/>Reemplazar toda la galería</label></>}
    {replaceImages ? <div className="form-field"><label htmlFor={`${id}-images`}>URLs HTTPS (una por línea)</label><p>Entre 1 y 50 imágenes. La primera será la principal; el orden de las líneas determina la galería.</p><textarea id={`${id}-images`} name="images" rows={5} value={values.images} readOnly={busy} onChange={change} aria-invalid={!!errors.images} aria-describedby={errors.images?`${id}-images-error`:undefined}/>{error('images')}</div> : <p>Se conservarán las fotografías actuales.</p>}
    {!vehicle && <p>La unidad se crea con publicación activa y disponible. Podés cambiar ambos estados después de guardarla.</p>}{failure&&<p role="alert" className="field-error">{failure}</p>}<button disabled={busy}>{busy?'Guardando…':'Guardar vehículo'}</button>
  </form>;
}
