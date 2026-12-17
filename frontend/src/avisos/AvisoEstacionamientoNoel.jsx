import React, { useEffect, useState } from 'react';
import { Map, MessageCircle } from 'lucide-react';
import recorrido from './itinerarioNoel2026.json';
import './AvisoEstacionamientoNoel.css';

// Límite de exposición del aviso. No indica el fin del desfile ni de las restricciones.
const caduca = Date.parse('2026-12-21T00:00:00+01:00');
const eventoFinalizado = false;
export const destacable = (ahora = Date.now()) => !eventoFinalizado && ahora < caduca;
export const urlAviso = 'https://www.utrerapp.com/?aviso=estacionamiento-cabalgata-2026';
const rutaAviso = '/?aviso=estacionamiento-cabalgata-2026';
const urlRecorrido = '/papa-noel-2026/';
const tituloBreve = '🎅 ¡Que ningún coche frene la ilusión de la Navidad!';
const resumen = 'Evita multas y la retirada de tu vehículo por la grúa. Busca estacionamiento alternativo desde la noche del sábado y respeta la señalización provisional.';
const titulo = '🎅 ¡QUE NINGÚN COCHE FRENE LA ILUSIÓN DE LA NAVIDAD!';
const subtitulo = '⚠️ Evita una multa y la retirada de tu vehículo por la grúa.';
export const whatsapp = 'https://wa.me/?text=' + encodeURIComponent(
  '🎅 Aviso preventivo de UtrerApp: estacionamiento y cabalgata de Papá Noel, domingo 20 de diciembre. Si aparcas en el recorrido, busca una alternativa desde la noche del sábado y respeta la señalización provisional. ' + urlAviso
);
export function useDestacadoNoel() {
  const [mostrar, setMostrar] = useState(destacable);
  useEffect(() => {
    const renovar = () => setMostrar(destacable());
    const temporizador = setTimeout(renovar, Math.min(2147483647, Math.max(0, caduca - Date.now())));
    window.addEventListener('focus', renovar);
    document.addEventListener('visibilitychange', renovar);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener('focus', renovar);
      document.removeEventListener('visibilitychange', renovar);
    };
  }, []);
  return mostrar;
}
export default function AvisoEstacionamientoNoel({ detalle = false, children }) {
  const activo = useDestacadoNoel();
  if (!detalle) return (
    <section className="aviso-noel" aria-label="Anuncios de interés">
      <article className="aviso-noel__breve" aria-labelledby="aviso-noel-breve-titulo">
        <div>
          <h2 id="aviso-noel-breve-titulo">{tituloBreve}</h2>
          <p>{resumen}</p>
        </div>
        <a href={rutaAviso}>Leer aviso completo</a>
      </article>
      {children}
    </section>
  );
  const itinerary = (
    <ol className="aviso-noel__recorrido" aria-label="Itinerario oficial publicado">
      {recorrido.map((calle, i) => <li key={i}>{calle}</li>)}
    </ol>
  );
  const contenido = (
    <article id="aviso-estacionamiento-cabalgata" className="aviso-noel__tarjeta" aria-labelledby="aviso-noel-titulo">
      <p className="aviso-noel__etiqueta">{activo ? 'Aviso prioritario · Domingo 20 de diciembre' : 'Aviso archivado · 20 de diciembre de 2026'}</p>
      <h1 id="aviso-noel-titulo">{titulo}</h1>
      {activo ? <>
        <p className="aviso-noel__subtitulo">{subtitulo}</p>
        <p>Este domingo, a las 17:00 horas, Papá Noel recorrerá las calles de Utrera repartiendo ilusión entre pequeños y mayores.</p>
        <p>Si estacionas habitualmente en alguna de las calles del recorrido, busca un estacionamiento alternativo desde la noche del sábado y respeta los horarios de la señalización provisional.</p>
        <p><strong>No esperes al último momento.</strong></p>
        <p>Además de evitar una sanción y los gastos de retirada de tu vehículo, estarás facilitando la organización de una cabalgata que hace felices a muchas personas.</p>
        <p>Un pequeño gesto por tu parte puede hacer posible una gran tarde para todos.</p>
        <p><strong>❤️ Colabora. Comparte. Disfruta.</strong></p>
      </> : <p>Este aviso preventivo ya no está vigente. Puedes consultar el itinerario de la cabalgata.</p>}
      <p className="aviso-noel__nota">Aviso preventivo de UtrerApp. Las restricciones y sus horarios son los que indique la señalización provisional de cada calle.</p>
      <div><h2>Itinerario de la cabalgata</h2>{itinerary}</div>
      <div className="aviso-noel__acciones">
        <a href={urlRecorrido}><Map size={19} aria-hidden="true" /> Consultar recorrido de la cabalgata</a>
        {activo && <a className="aviso-noel__compartir" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" /> Compartir aviso por WhatsApp</a>}
      </div>
    </article>
  );
  return <main className="aviso-noel__ficha">
    <a className="aviso-noel__inicio" href="/">← Volver a UtrerApp</a>{contenido}
  </main>;
}
