import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getBusiness } from '../api/business.js';
import useResource from '../hooks/useResource.js';
import ResourceState from '../components/ResourceState.jsx';
import BusinessForm from '../components/BusinessForm.jsx';
export default function AdminBusinessPage(){
  const {privateRequest}=useAuth();const resource=useResource(getBusiness);const [saved,setSaved]=useState(null);const business=saved||resource.data;const missing=resource.error?.status===404;
  return <><h1>Información del comercio</h1><p>Estos datos se muestran en Contacto y en el pie del sitio. WhatsApp e Instagram son opcionales.</p>{!missing&&<ResourceState resource={resource} label="la información del comercio"/>}{missing&&!saved&&<p role="status">Todavía no hay información institucional. Completá los datos para crearla.</p>}{(business||missing)&&<BusinessForm business={business} onSave={async body=>{const {data}=await privateRequest('/admin/business',{method:business?'PATCH':'POST',expectedStatus:business?200:201,body});setSaved(data);window.dispatchEvent(new Event('tossi:business-updated'));}}/>}<Link to="/contacto">Ver Contacto</Link><button className="text-button" onClick={()=>{setSaved(null);resource.retry();}}>Volver a consultar al servidor</button></>;
}
