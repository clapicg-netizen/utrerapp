import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { calcularPedido, centimos, euros, mensajePedido } from '../../frontend/src/pedidos/modelo.js';
import { importarCarta, modalidadCarta } from './carta.js';
import './estilos.css';

const app = document.querySelector('#app');
const parametros = new URLSearchParams(location.search);
const token = parametros.get('d');
const mostrarTarjeta = parametros.get('tarjeta') === '1';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const tabla = 'gastro_demos_expres';
const url = import.meta.env.VITE_GASTRO_SUPABASE_URL;
const clave = import.meta.env.VITE_GASTRO_SUPABASE_PUBLISHABLE_KEY;
const db = url && clave ? createClient(url, clave) : null;
let espera;
let versionVista = 0;
let cartaVisible = '';

function nodo(tipo, texto, padre) {
  const elemento = document.createElement(tipo);
  if (texto !== undefined) elemento.textContent = texto;
  padre?.append(elemento);
  return elemento;
}
function boton(titulo, padre, accion) {
  const b = nodo('button', titulo, padre);
  b.type = 'button';
  b.onclick = accion;
  return b;
}
function foto(src, alt, padre) {
  const img = nodo('img', undefined, padre);
  img.alt = alt;
  img.referrerPolicy = 'no-referrer';
  img.src = src;
  return img;
}
function enlace(id) {
  const destino = new URL(location.pathname, location.origin);
  destino.searchParams.set('d', id);
  return destino.href;
}
function pintarCarta(carta) {
  app.replaceChildren();
  const conPedidos = modalidadCarta(carta) === 'pedidos';
  const fichaComercial = nodo('section', undefined, app);
  fichaComercial.className = 'ficha-comercial';
  fichaComercial.style.setProperty('--marca', carta.color);
  if (/^#[a-f\d]{6}$/i.test(carta.acento)) {
    fichaComercial.classList.add('ficha-personalizada');
    fichaComercial.style.setProperty('--acento', carta.acento);
  }
  nodo('p', 'UtrerApp · Guía comercial', fichaComercial).className = 'guia-marca';
  const cabecera = nodo('header', undefined, fichaComercial);
  cabecera.style.borderColor = carta.color;
  const identidad = nodo('div', undefined, cabecera);
  identidad.className = 'identidad';
  if (carta.logo) foto(carta.logo, '', identidad).className = 'logo';
  else nodo('span', carta.nombre.slice(0, 2).toLocaleUpperCase('es'), identidad).className = 'monograma';
  const datos = nodo('div', undefined, identidad);
  nodo('h1', carta.nombre, datos);
  nodo('p', conPedidos ? 'Demostración · Pedidos simulados' : 'Vista previa de la ficha comercial', datos);
  if (carta.portada) foto(carta.portada, 'Fotografía del establecimiento', cabecera).className = 'portada';
  nodo('h2', 'Carta digital', fichaComercial);
  const filtros = nodo('section', undefined, fichaComercial);
  filtros.className = 'filtros-carta';
  const buscar = nodo('input', undefined, filtros);
  buscar.type = 'search';
  buscar.placeholder = 'Nombre, ingrediente o referencia';
  buscar.setAttribute('aria-label', 'Buscar en la carta');
  const categoria = nodo('select', undefined, filtros);
  categoria.setAttribute('aria-label', 'Categoría');
  nodo('option', 'Todas las categorías', categoria).value = '';
  for (const cat of new Set(carta.productos.map(p => p.categoria))) nodo('option', cat, categoria).value = cat;
  const lista = nodo('section', undefined, fichaComercial);
  lista.className = conPedidos ? 'lista' : 'carta-consulta';
  const cantidades = Object.create(null);
  const productos = carta.productos.map(p => ({ ...p, nombre_producto: p.nombre }));
  const pie = conPedidos ? nodo('aside', undefined, app) : null;
  const resumen = conPedidos ? nodo('dialog', undefined, app) : null;
  let modalidad = 'recogida';
  let revisarCarrito;

  function ajustarCantidad(id, delta) {
    cantidades[id] = Math.max(0, Math.min(99, (cantidades[id] || 0) + delta));
  }

  function calcularCarrito() {
    return calcularPedido({ productos }, cantidades, modalidad);
  }

  function actualizarCarrito() {
    const pedido = calcularCarrito();
    const unidades = pedido.lineas.reduce((n, p) => n + p.cantidad, 0);
    revisarCarrito.textContent = 'Ver carrito simulado · ' + unidades + ' · ' + euros(pedido.total);
  }

  function pintarResumen(accionActiva) {
    const pedido = calcularCarrito();
    resumen.replaceChildren();
    const cabecera = nodo('div', undefined, resumen);
    cabecera.className = 'resumen-cabecera';
    nodo('h2', 'Resumen del pedido', cabecera).id = 'titulo-resumen';
    boton('Cerrar', cabecera, () => resumen.close());
    const lineas = nodo('ul', undefined, resumen);
    lineas.className = 'resumen-lineas';
    for (const linea of pedido.lineas) {
      const fila = nodo('li', undefined, lineas);
      nodo('strong', linea.nombre_producto, fila);
      nodo('span', ' · ' + euros(linea.importe), fila);
      const controles = nodo('div', undefined, fila);
      for (const [titulo, delta, etiqueta] of [['−', -1, 'Restar una unidad de '], ['+', 1, 'Añadir una unidad de '], ['Eliminar', -99, 'Eliminar ']]) {
        const clave = linea.id + ':' + delta;
        const control = boton(titulo, controles, () => {
          ajustarCantidad(linea.id, delta);
          actualizarCarrito();
          pintarResumen(clave);
        });
        control.dataset.accion = clave;
        control.setAttribute('aria-label', etiqueta + linea.nombre_producto);
        if (delta === -1) nodo('output', String(linea.cantidad), controles);
      }
    }
    if (!pedido.lineas.length) nodo('p', 'El carrito está vacío.', resumen);
    const etiqueta = nodo('label', 'Modalidad de entrega ', resumen);
    const entrega = nodo('select', undefined, etiqueta);
    entrega.dataset.accion = 'entrega';
    nodo('option', 'Recogida en el establecimiento', entrega).value = 'recogida';
    nodo('option', 'Domicilio', entrega).value = 'domicilio';
    entrega.value = modalidad;
    entrega.onchange = () => {
      modalidad = entrega.value;
      actualizarCarrito();
      pintarResumen('entrega');
    };
    nodo('p', 'Total simulado · ' + euros(pedido.total), resumen).className = 'resumen-total';
    if (pedido.lineas.length) {
      nodo('h3', 'Vista previa de WhatsApp', resumen);
      const mensaje = mensajePedido(carta, pedido, modalidad, 'Cliente de demostración', 'Dirección de demostración', '');
      nodo('pre', 'DEMO · PEDIDO SIMULADO\n\n' + mensaje, resumen);
      boton('Simular envío del pedido', resumen, () => {
        for (const id of Object.keys(cantidades)) delete cantidades[id];
        actualizarCarrito();
        resumen.replaceChildren();
        nodo('h2', 'Pedido simulado confirmado', resumen).id = 'titulo-resumen';
        nodo('p', 'Total simulado · ' + euros(pedido.total), resumen).setAttribute('role', 'status');
        boton('Volver a la carta', resumen, () => resumen.close()).focus();
      });
    }
    if (accionActiva) {
      const recuperar = [...resumen.querySelectorAll('[data-accion]')].find(elemento => elemento.dataset.accion === accionActiva);
      (recuperar || entrega).focus();
    }
  }

  if (pie) {
    resumen.className = 'resumen-pedido';
    resumen.setAttribute('aria-labelledby', 'titulo-resumen');
    resumen.addEventListener('close', () => {
      render();
      revisarCarrito.focus();
    });
    revisarCarrito = boton('', pie, () => {
      pintarResumen();
      resumen.showModal();
    });
    revisarCarrito.setAttribute('aria-haspopup', 'dialog');
  }
  const normal = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function render() {
    lista.replaceChildren();
    const consulta = normal(buscar.value.trim());
    const grupos = new Map();
    for (const p of carta.productos) {
      if ((categoria.value && categoria.value !== p.categoria) ||
          !normal([p.id, p.nombre, p.ingredientes].join(' ')).includes(consulta)) continue;
      let grupo = lista;
      if (!conPedidos) {
        if (!grupos.has(p.categoria)) {
          const seccion = nodo('section', undefined, lista);
          nodo('h3', p.categoria, seccion);
          grupos.set(p.categoria, seccion);
        }
        grupo = grupos.get(p.categoria);
      }
      const ficha = nodo('article', undefined, grupo);
      if (p.foto) foto(p.foto, '', ficha).loading = 'lazy';
      const detalle = conPedidos ? ficha : nodo('div', undefined, ficha);
      if (conPedidos) nodo('small', p.categoria + ' · ' + p.id, detalle);
      nodo(conPedidos ? 'h3' : 'h4', p.nombre, detalle);
      if (p.ingredientes) nodo('p', p.ingredientes, detalle);
      nodo('strong', p.precio === null ? 'Precio pendiente de confirmar' : euros(centimos(p.precio)), detalle);
      if (!p.disponible && p.precio !== null) nodo('p', 'No disponible', detalle);
      if (conPedidos && p.disponible) {
        const controles = nodo('div', undefined, ficha);
        const restar = boton('−', controles, () => cambiar(-1));
        restar.setAttribute('aria-label', 'Quitar ' + p.nombre);
        const cantidad = nodo('output', String(cantidades[p.id] || 0), controles);
        boton('+', controles, () => cambiar(1)).setAttribute('aria-label', 'Añadir ' + p.nombre);
        function cambiar(delta) {
          ajustarCantidad(p.id, delta);
          cantidad.textContent = cantidades[p.id];
          actualizarCarrito();
        }
      }
    }
    if (!lista.childElementCount) nodo('p', 'No se encontraron productos.', lista);
  }
  buscar.oninput = categoria.onchange = render;
  render();
  if (pie) actualizarCarrito();
}
async function abrir() {
  const version = ++versionVista;
  clearTimeout(espera);
  const { data, error } = await db.rpc('gastro_abrir_expres', { token });
  if (version !== versionVista) return;
  if (error || !data) {
    cartaVisible = '';
    app.replaceChildren();
    nodo('h1', error ? 'No se pudo cargar la demostración' : 'Demostración no disponible', app);
    if (error) boton('Reintentar', app, abrir);
    return;
  }
  const serializada = JSON.stringify(data.carta);
  if (serializada !== cartaVisible) {
    cartaVisible = serializada;
    if (mostrarTarjeta) {
      app.replaceChildren();
      const ficha = nodo('section', undefined, app);
      ficha.className = 'tarjeta';
      ficha.style.borderTop = '6px solid ' + data.carta.color;
      try {
        await tarjeta(data.carta, enlace(token), ficha);
      } catch {
        if (version !== versionVista) return;
        cartaVisible = '';
        ficha.textContent = 'No se pudo generar el QR.';
        boton('Reintentar', ficha, abrir);
      }
    } else pintarCarta(data.carta);
  }
  if (version !== versionVista) return;
  espera = setTimeout(abrir, Math.max(250, Math.min(30000, Date.parse(data.vence) - Date.now())));
}
async function tarjeta(carta, destino, padre) {
  padre.replaceChildren();
  const qr = await QRCode.toDataURL(destino, { width: 280, margin: 4 });
  foto(qr, 'QR de la carta de demostración', padre);
  if (carta.logo) foto(carta.logo, '', padre).className = 'logo';
  else nodo('span', carta.nombre.slice(0, 2).toLocaleUpperCase('es'), padre).className = 'monograma';
  nodo('h2', carta.nombre, padre);
  nodo('p', 'Escanea para ver la carta de demostración', padre);
  const a = nodo('a', 'Abrir carta de demostración', padre);
  a.href = destino;
  a.target = '_blank';
  a.rel = 'noopener';
  boton('Imprimir tarjeta / guardar PDF', padre, () => window.print());
}
async function gestion() {
  app.replaceChildren();
  nodo('h1', 'Generador de demostraciones Gastro', app);
  const aviso = nodo('p', undefined, app);
  aviso.setAttribute('role', 'status');
  const { data: { session } } = await db.auth.getSession();
  if (!session) {
    const formulario = nodo('form', undefined, app);
    const correo = nodo('input', undefined, formulario);
    correo.type = 'email';
    correo.required = true;
    correo.placeholder = 'Correo del editor';
    correo.setAttribute('aria-label', 'Correo del editor');
    const clave = nodo('input', undefined, formulario);
    clave.type = 'password';
    clave.required = true;
    clave.placeholder = 'Contraseña';
    clave.setAttribute('aria-label', 'Contraseña');
    nodo('button', 'Entrar', formulario).type = 'submit';
    formulario.onsubmit = async event => {
      event.preventDefault();
      const { error } = await db.auth.signInWithPassword({ email: correo.value, password: clave.value });
      if (error) aviso.textContent = 'Acceso rechazado.';
      else gestion();
    };
    return;
  }
  boton('Cerrar sesión', app, async () => { await db.auth.signOut(); gestion(); });
  const permiso = await db.rpc('gastro_editor_expres');
  if (permiso.error || !permiso.data) {
    aviso.textContent = 'Esta cuenta no tiene acceso a la gestión de demostraciones.';
    return;
  }
  let actual = null;
  const selector = nodo('select', undefined, app);
  selector.setAttribute('aria-label', 'Seleccionar demostración');
  const archivo = nodo('input', undefined, app);
  archivo.type = 'file';
  archivo.accept = '.json,application/json';
  archivo.setAttribute('aria-label', 'Importar JSON');
  const json = nodo('textarea', undefined, app);
  json.rows = 16;
  json.placeholder = 'Pega aquí el JSON de la carta';
  json.setAttribute('aria-label', 'JSON de la carta');
  archivo.onchange = async () => {
    const fichero = archivo.files[0];
    if (fichero) json.value = await fichero.text();
  };
  const acciones = nodo('div', undefined, app);
  const resultado = nodo('section', undefined, app);
  resultado.className = 'tarjeta';
  let cartas = [];
  async function cargar(id) {
    const { data, error } = await db.from(tabla).select('id,carta,vence,activa').order('vence', { ascending: false });
    if (error) throw error;
    cartas = data;
    selector.replaceChildren();
    nodo('option', 'Nueva demostración', selector).value = '';
    for (const fila of cartas) {
      const estado = !fila.activa ? ' · desactivada' : Date.parse(fila.vence) <= Date.now() ? ' · caducada' : '';
      nodo('option', fila.carta.nombre + estado, selector).value = fila.id;
    }
    selector.value = id || '';
    await seleccionar();
  }
  async function seleccionar() {
    actual = cartas.find(fila => fila.id === selector.value);
    json.value = actual ? JSON.stringify(actual.carta, null, 2) : '';
    resultado.replaceChildren();
    if (actual?.activa && Date.parse(actual.vence) > Date.now()) await tarjeta(actual.carta, enlace(actual.id), resultado);
  }
  async function operar(accion) {
    acciones.querySelectorAll('button').forEach(b => { b.disabled = true; });
    selector.disabled = true;
    try { await accion(); }
    catch (error) { aviso.textContent = error.message || 'No se pudo completar la operación.'; }
    finally {
      selector.disabled = false;
      acciones.querySelectorAll('button').forEach(b => { b.disabled = false; });
    }
  }
  selector.onchange = () => operar(seleccionar);
  boton('Revisar JSON', acciones, () => operar(async () => {
    const carta = importarCarta(json.value);
    const pendientes = carta.productos.filter(p => p.precio === null).length;
    aviso.textContent = (modalidadCarta(carta) === 'pedidos' ? 'Pedidos simulados · ' : 'Consulta · ') + carta.productos.length + ' productos · ' + pendientes + ' precios pendientes. ' + carta.revision.join(' · ');
  }));
  boton('Guardar carta', acciones, () => operar(async () => {
    const carta = importarCarta(json.value);
    const consulta = actual ? db.from(tabla).update({ carta }).eq('id', actual.id) : db.from(tabla).insert({ carta });
    const { data, error } = await consulta.select('id').single();
    if (error) throw error;
    await cargar(data.id);
    aviso.textContent = 'Carta guardada. Los enlaces nuevos caducan a los 7 días.';
  }));
  boton('Desactivar enlace', acciones, () => operar(async () => {
    if (!actual) return;
    const { error } = await db.from(tabla).update({ activa: false }).eq('id', actual.id);
    if (error) throw error;
    await cargar(actual.id);
    aviso.textContent = 'Enlace desactivado.';
  }));
  boton('Eliminar demostración', acciones, () => operar(async () => {
    if (!actual || !confirm('¿Eliminar esta demostración y su enlace?')) return;
    const { error } = await db.from(tabla).delete().eq('id', actual.id);
    if (error) throw error;
    await cargar();
    aviso.textContent = 'Demostración eliminada.';
  }));
  await operar(() => cargar());
}

if (!db) nodo('h1', 'Falta configurar el entorno de pruebas', app);
else if (token === null) gestion();
else if (uuid.test(token)) {
  abrir();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) abrir(); });
} else nodo('h1', 'Demostración no disponible', app);
