export default function BusinessDetails({ business }) {
  if (!business) return null;
  // Son texto libre en el contrato: no inventamos enlaces sociales.
  const items = [['Dirección', business.address], ['Teléfono', business.phone], ['Correo electrónico', business.email], ['Horario de atención', business.openingHours], ['WhatsApp', business.whatsapp], ['Instagram', business.instagram]];
  return <dl className="business-details">{items.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
