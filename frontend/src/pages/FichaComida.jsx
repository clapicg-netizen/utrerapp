import React, { useEffect, useId, useRef, useState } from 'react';
import { Bike, Clock, ShoppingBag } from 'lucide-react';
import { calcularPedido, centimos, euros, fotoProducto, leerPedidos, mensajePedido, numeroPedidos } from '../pedidos/modelo';
import '../pedidos/pedidos.css';

export default function FichaComida({ comercio, borrador, demostracion = false, compacta = false }) {
  const negocio = borrador || comercio;
  const pedidos = leerPedidos(negocio);
  const numero = numeroPedidos(pedidos.whatsapp);
  const configurado = numero && numero === pedidos.whatsapp_verificado;
  const activo = pedidos.activo && configurado && (pedidos.domicilio || pedidos.recogida)
    && centimos(pedidos.minimo) !== null && centimos(pedidos.reparto) !== null;
  const [categoria, setCategoria] = useState('');
  const [cantidades, setCantidades] = useState({});
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [nota, setNota] = useState('');
  const [entrega, setEntrega] = useState('');
  const [revision, setRevision] = useState(false);
  const [aperturaDemo, setAperturaDemo] = useState(false);
  const titulo = useId();
  const carritoId = useId();
  const resumen = useRef(null);
  const revisar = useRef(null);
  const modalidad = entrega && pedidos[entrega] ? entrega : pedidos.domicilio ? 'domicilio' : 'recogida';
  const minimo = centimos(pedidos.minimo) ?? 0;
  const pedido = calcularPedido(pedidos, cantidades, modalidad);
  const categorias = [...new Set(pedidos.productos.map(p => p.categoria).filter(Boolean))];
  const valido = activo && pedido.lineas.length > 0 && pedido.subtotal >= minimo && nombre.trim()
    && (modalidad === 'recogida' || direccion.trim());
  const mensaje = valido ? mensajePedido(negocio, pedido, modalidad, nombre, direccion, nota) : '';
  const enlace = mensaje ? `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}` : '';

  useEffect(() => { if (revision) resumen.current?.focus(); }, [revision]);

  function cambiarCantidad(id, diferencia) {
    setCantidades(actual => ({ ...actual, [id]: Math.max(0, Math.min(99, (actual[id] || 0) + diferencia)) }));
  }

  if (!negocio) return null;
  return <section className="pedidos" aria-labelledby={titulo}>
    <header className="pedidos-cabecera">
      <h2 id={titulo}>{compacta ? 'Carta digital y pedidos' : negocio.nombre}</h2>
      {!compacta && negocio.descripcion && <p>{negocio.descripcion}</p>}
      <div className="pedidos-meta">
        {pedidos.horario && <span><Clock size={16} /> {pedidos.horario}</span>}
        {activo && <span><Bike size={16} /> {minimo > 0 ? `Pedido mínimo ${euros(minimo)}` : 'Sin pedido mínimo'}</span>}
      </div>
      {pedidos.condiciones && <p>{pedidos.condiciones}</p>}
    </header>
    {!activo && <p className="pedidos-aviso" role="status">Pedidos por WhatsApp desactivados.</p>}
    {categorias.length > 0 && <nav aria-label="Categorías de la carta" className="pedidos-categorias">
      {['', ...categorias].map(cat => <button type="button" key={cat} aria-pressed={categoria === cat}
        onClick={() => setCategoria(cat)}>{cat || 'Todas'}</button>)}
    </nav>}
    {activo && pedido.lineas.length > 0 && <a className="pedidos-salto" href={`#${carritoId}`}
      onClick={event => { event.preventDefault(); document.getElementById(carritoId)?.focus(); }}>
      Ver carrito · {euros(pedido.total)}
    </a>}
    <div className="pedidos-columnas">
      <div className="pedidos-lista">
        {!pedidos.productos.length && <p>La carta digital está pendiente de publicar.</p>}
        {pedidos.productos.filter(p => !categoria || p.categoria === categoria).map(prod => {
          const foto = fotoProducto(prod.imagen_producto, demostracion) || (borrador && prod.imagen_producto?.startsWith('blob:') ? prod.imagen_producto : '');
          const precio = centimos(prod.precio);
          return <article className="pedidos-producto" key={prod.id}>
            {foto && <img src={foto} alt={prod.nombre_producto} loading="lazy" />}
            <div><small>{prod.categoria}</small><h3>{prod.nombre_producto}</h3>
              {prod.descripcion_ingredientes && <p>{prod.descripcion_ingredientes}</p>}
              {precio !== null && <strong>{euros(precio)}</strong>}
              {prod.disponible !== true && <p>Agotado</p>}
            </div>
            {activo && prod.disponible === true && precio !== null && <button type="button" aria-label={`Añadir ${prod.nombre_producto}`}
              disabled={revision || (cantidades[prod.id] || 0) >= 99} onClick={() => cambiarCantidad(prod.id, 1)}>Añadir</button>}
          </article>;
        })}
      </div>
      {activo && <aside id={carritoId} tabIndex={-1} className="pedidos-carrito" aria-label="Carrito">
        {!revision || !valido ? <form onSubmit={event => { event.preventDefault(); if (valido) { setAperturaDemo(false); setRevision(true); } }}>
          <h3><ShoppingBag size={19} /> Tu pedido</h3>
          {!pedido.lineas.length && <p>Añade un plato para empezar.</p>}
          {pedido.lineas.map(item => <div key={item.id} className="pedidos-linea">
            <span>{item.nombre_producto}<br /><strong>{euros(item.importe)}</strong></span>
            <div className="pedidos-cantidad">
              <button type="button" aria-label={`Quitar una unidad de ${item.nombre_producto}`} onClick={() => cambiarCantidad(item.id, -1)}>−</button>
              <output aria-label={`Cantidad de ${item.nombre_producto}`}>{item.cantidad}</output>
              <button type="button" aria-label={`Añadir una unidad de ${item.nombre_producto}`} disabled={item.cantidad >= 99} onClick={() => cambiarCantidad(item.id, 1)}>+</button>
            </div>
          </div>)}
          <label>Modalidad<select value={modalidad} onChange={event => setEntrega(event.target.value)}>
            {pedidos.domicilio && <option value="domicilio">A domicilio</option>}
            {pedidos.recogida && <option value="recogida">Recogida</option>}
          </select></label>
          {modalidad === 'recogida' && negocio.direccion && <p>Recogida en {negocio.direccion}</p>}
          <dl className="pedidos-totales" aria-live="polite">
            <div><dt>Subtotal</dt><dd>{euros(pedido.subtotal)}</dd></div>
            <div><dt>Reparto</dt><dd>{euros(pedido.envio)}</dd></div>
            <div><dt>Total estimado</dt><dd>{euros(pedido.total)}</dd></div>
          </dl>
          {pedido.lineas.length > 0 && pedido.subtotal < minimo && <p role="status">Faltan {euros(minimo - pedido.subtotal)} para alcanzar el mínimo de productos.</p>}
          <label>Nombre<input required maxLength={100} value={nombre} onChange={event => setNombre(event.target.value)} /></label>
          {modalidad === 'domicilio' && <label>Dirección de entrega<input required maxLength={200} value={direccion} onChange={event => setDireccion(event.target.value)} /></label>}
          <label>Observaciones (opcional)<textarea rows={2} maxLength={300} value={nota} onChange={event => setNota(event.target.value)} /></label>
          <button ref={revisar} className="pedidos-principal" disabled={!valido}>Revisar pedido</button>
        </form> : <div className="pedidos-revision">
          <h3 tabIndex={-1} ref={resumen}>Revisa tu pedido</h3>
          <p>WhatsApp del establecimiento · +{numero}</p>
          <pre>{mensaje}</pre>
          <p>El establecimiento confirma el pedido, la disponibilidad, el importe definitivo, el cobro y la entrega.</p>
          <button type="button" onClick={() => { setRevision(false); requestAnimationFrame(() => revisar.current?.focus()); }}>Volver a editar</button>
          {demostracion ? <button type="button" className="pedidos-principal" onClick={() => setAperturaDemo(true)}>Simular apertura de WhatsApp</button>
            : borrador ? <p>Vista previa del mensaje.</p>
              : <a className="pedidos-principal" href={enlace} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>}
          {aperturaDemo && <p role="status" data-destino={enlace.split('?')[0]}>Apertura simulada. En el flujo real, WhatsApp abre el mensaje preparado para que tú lo envíes.</p>}
        </div>}
      </aside>}
    </div>
  </section>;
}
