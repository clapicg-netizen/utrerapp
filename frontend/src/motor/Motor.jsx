import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CarFront, MapPin, MessageCircle, Phone } from 'lucide-react';
import { motorPreview } from '../lib/supabaseClient';
import { enlaceExterno, formatoEuros, fotoMotor, leerMotor } from './repository';
import './motor.css';

export const motorEnabled = motorPreview || process.env.REACT_APP_MOTOR === 'true';
export const motorUrl = '/?vista=motor';

export function MotorEntry() {
  if (!motorEnabled) return null;
  return <a className="motor-entry" href={motorUrl}>
    <CarFront aria-hidden="true" size={24} />
    <span><strong>UtrerApp Motor</strong><small>Concesionarios y vehículos de ocasión</small></span>
    <ArrowRight className="motor-entry-arrow" aria-hidden="true" size={20} />
  </a>;
}

function Vehiculo({ ficha }) {
  const foto = fotoMotor(ficha.foto_url);
  const enlace = enlaceExterno(ficha.ficha_url);
  return <article className="motor-vehicle">
    {foto && <img src={foto} alt={ficha.nombre} loading="lazy" />}
    <div>
      <h3>{ficha.nombre}</h3>
      {ficha.caracteristicas && <p>{ficha.caracteristicas}</p>}
      <p className="motor-price">{ficha.precio == null ? 'Consultar precio' : formatoEuros(ficha.precio)}</p>
      {enlace && <a className="motor-vehicle-link" href={enlace} target="_blank" rel="noreferrer">Ver ficha en el concesionario</a>}
    </div>
  </article>;
}

function Escaparate({ comercio, vehiculos }) {
  const portada = fotoMotor(comercio.portada_url);
  const web = enlaceExterno(comercio.web_url);
  const telefono = comercio.telefono?.replace(/[^+\d]/g, '');
  const whatsapp = comercio.whatsapp?.replace(/\D/g, '');
  return <section className="motor-showroom" aria-labelledby={'motor-comercio-' + comercio.id}>
    <div className="motor-dealer">
      {portada && <img src={portada} alt={comercio.nombre} />}
      <div className="motor-dealer-content">
        {comercio.subcategoria && <p className="motor-category">{comercio.subcategoria}</p>}
        <h2 id={'motor-comercio-' + comercio.id}>{comercio.nombre}</h2>
        {comercio.descripcion && <p>{comercio.descripcion}</p>}
        {comercio.direccion && <p className="motor-address"><MapPin aria-hidden="true" size={18} /> {comercio.direccion}</p>}
        <div className="motor-actions">
          {telefono && <a href={'tel:' + telefono}><Phone aria-hidden="true" size={17} /> Llamar</a>}
          {/^[1-9]\d{7,14}$/.test(whatsapp || '') && <a href={'https://wa.me/' + whatsapp} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" size={17} /> WhatsApp</a>}
          {web && <a href={web} target="_blank" rel="noreferrer">Catálogo del concesionario</a>}
        </div>
      </div>
    </div>
    {vehiculos.length > 0 && <div className="motor-catalog">
      <h3>Vehículos del escaparate</h3>
      <p>Consulta con el concesionario el precio y la disponibilidad actuales.</p>
      <div className="motor-grid">{vehiculos.map(ficha => <Vehiculo key={ficha.id} ficha={ficha} />)}</div>
    </div>}
  </section>;
}

export default function Motor() {
  const consulta = useQuery({ queryKey: ['motor'], queryFn: ({ signal }) => leerMotor({ signal }) });
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (consulta.isSuccess && id) document.getElementById(id)?.scrollIntoView();
  }, [consulta.isSuccess]);
  return <main className="motor-page">
    <div className="motor-hero">
      <nav className="motor-shell" aria-label="Navegación de Motor"><a href="/"><ArrowLeft size={17} aria-hidden="true" /> Volver a UtrerApp</a></nav>
      <div className="motor-shell motor-heading">
        <CarFront size={34} aria-hidden="true" />
        <h1>UtrerApp Motor</h1>
        <p>Concesionarios y vehículos de ocasión en Utrera.</p>
      </div>
    </div>
    <div className="motor-shell motor-content">
      {consulta.isPending && <p role="status">Cargando escaparates…</p>}
      {consulta.isError && <p role="alert">No se pudo cargar Motor. <button type="button" onClick={() => consulta.refetch()}>Reintentar</button></p>}
      {consulta.isSuccess && consulta.data.comercios.length === 0 && <p>Todavía no hay establecimientos en Motor.</p>}
      {consulta.data?.comercios.map(comercio => <Escaparate key={comercio.id} comercio={comercio}
        vehiculos={consulta.data.vehiculos.filter(ficha => ficha.comercio_id === comercio.id)} />)}
      <footer className="motor-footer">
        <p>UtrerApp es un escaparate comercial. Las consultas y las compraventas se gestionan directamente con cada establecimiento.</p>
      </footer>
    </div>
  </main>;
}
