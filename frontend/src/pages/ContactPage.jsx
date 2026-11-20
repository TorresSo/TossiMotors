import { useOutletContext } from 'react-router-dom';
import BusinessDetails from '../components/BusinessDetails.jsx';
import ResourceState from '../components/ResourceState.jsx';
import QueryForm from '../components/QueryForm.jsx';
export default function ContactPage() {
  const { business } = useOutletContext();
  return <div className="container section"><p className="eyebrow">ESTAMOS PARA AYUDARTE</p><h1>Contacto</h1>
    <ResourceState resource={business} label="la información del comercio" /><BusinessDetails business={business.data} />
    <div className="contact-form"><QueryForm /></div>
  </div>;
}
