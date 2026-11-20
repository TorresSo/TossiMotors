import { useOutletContext } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import BusinessDetails from '../components/BusinessDetails.jsx';
import ResourceState from '../components/ResourceState.jsx';
export default function AboutPage() {
  const { business } = useOutletContext();
  return <><Hero title={business.data ? `Conocé ${business.data.businessName}` : 'Conocé nuestro comercio'}>
    {business.data && <p>{business.data.description}</p>}
  </Hero><section className="container section"><h2>Información de contacto</h2>
    <ResourceState resource={business} label="la información del comercio" /><BusinessDetails business={business.data} />
  </section></>;
}
