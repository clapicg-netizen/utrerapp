const formato = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export const euros = centimos => formato.format(centimos / 100);
const texto = valor => typeof valor === 'string' ? valor.trim() : '';
const datosObjeto = valor => valor && typeof valor === 'object' && !Array.isArray(valor);

export function centimos(valor) {
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(String(valor).trim())) return null;
  return Math.round(Number(String(valor).replace(',', '.')) * 100);
}

export function numeroPedidos(valor) {
  const limpio = texto(valor).replace(/[\s()-]/g, '');
  const nacional = /^[6789]\d{8}$/.test(limpio) ? '34' + limpio : limpio.replace(/^(\+|00)/, '');
  const formato = nacional.startsWith('34') ? /^34[6789]\d{8}$/ : /^[1-9]\d{9,14}$/;
  return formato.test(nacional) ? nacional : '';
}

export function leerPedidos(ficha) {
  const datos = ficha?.datos_especiales;
  const guardado = datosObjeto(datos?.pedidos_whatsapp) ? datos.pedidos_whatsapp : {};
  const anterior = datosObjeto(datos) ? datos : {};
  return {
    activo: guardado.activo === true,
    whatsapp: guardado.whatsapp ?? anterior.whatsapp_recepcion_pedidos ?? '',
    whatsapp_verificado: guardado.whatsapp_verificado ?? '',
    domicilio: guardado.domicilio !== false,
    recogida: guardado.recogida === true,
    minimo: guardado.minimo ?? anterior.pedido_minimo ?? 0,
    reparto: guardado.reparto ?? anterior.coste_envio ?? 0,
    horario: guardado.horario ?? anterior.horario_pedidos ?? '',
    condiciones: guardado.condiciones ?? '',
    productos: Array.isArray(guardado.productos) ? guardado.productos.filter(datosObjeto) : [],
  };
}

export function fotoProducto(valor, demostracion = false) {
  const url = texto(valor);
  if (demostracion && /^data:image\/(jpeg|png|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/.test(url)) return url;
  if (/^\/(?!\/)[a-zA-Z0-9/_\-.]+$/.test(url)) return url;
  try {
    return new URL(url).protocol === 'https:' ? url : '';
  } catch {
    return '';
  }
}

export function prepararPedidos(pedidos, { vista = false, demostracion = false } = {}) {
  const whatsapp = numeroPedidos(pedidos.whatsapp);
  const verificado = whatsapp && whatsapp === pedidos.whatsapp_verificado;
  if (texto(pedidos.whatsapp) && !whatsapp) throw new Error('Introduce un móvil español o un número de WhatsApp con prefijo internacional.');
  if (pedidos.activo && !verificado) throw new Error('Confirma el número de WhatsApp con el establecimiento antes de activar los pedidos.');
  if (pedidos.activo && !pedidos.domicilio && !pedidos.recogida) throw new Error('Activa domicilio, recogida o ambas modalidades.');
  const minimo = centimos(pedidos.minimo);
  const reparto = centimos(pedidos.reparto);
  if (minimo === null || reparto === null) throw new Error('Introduce un pedido mínimo y un gasto de reparto válidos. Usa 0 si no se aplican.');
  if (new Set(pedidos.productos.map(producto => String(producto.id))).size !== pedidos.productos.length) throw new Error('La carta contiene identificadores repetidos.');
  return {
    ...pedidos,
    whatsapp,
    whatsapp_verificado: verificado ? whatsapp : '',
    minimo: minimo / 100,
    reparto: reparto / 100,
    horario: texto(pedidos.horario),
    condiciones: texto(pedidos.condiciones),
    productos: pedidos.productos.map(producto => {
      const nombre = texto(producto.nombre_producto);
      const categoria = texto(producto.categoria);
      const precio = centimos(producto.precio);
      const imagen = fotoProducto(producto.imagen_producto, demostracion);
      const local = vista && texto(producto.imagen_producto).startsWith('blob:');
      if (!['string', 'number'].includes(typeof producto.id) || !nombre || !categoria || precio === null) throw new Error('Cada producto necesita nombre, categoría y precio válido.');
      if (texto(producto.imagen_producto) && !imagen && !local) throw new Error('Usa una dirección HTTPS para la foto o sube una imagen.');
      return {
        id: producto.id,
        nombre_producto: nombre,
        categoria,
        precio: precio / 100,
        descripcion_ingredientes: texto(producto.descripcion_ingredientes),
        imagen_producto: local ? producto.imagen_producto : imagen,
        disponible: producto.disponible === true,
      };
    }),
  };
}

export function calcularPedido(pedidos, cantidades, modalidad) {
  const lineas = pedidos.productos.filter(p => p.disponible === true && centimos(p.precio) !== null && cantidades[p.id] > 0)
    .map(p => ({ ...p, cantidad: cantidades[p.id], importe: centimos(p.precio) * cantidades[p.id] }));
  const subtotal = lineas.reduce((total, linea) => total + linea.importe, 0);
  const envio = modalidad === 'domicilio' && lineas.length ? centimos(pedidos.reparto) ?? 0 : 0;
  return { lineas, subtotal, envio, total: subtotal + envio };
}

export function mensajePedido(negocio, pedido, modalidad, nombre, direccion, nota) {
  return [
    `Pedido desde UtrerApp para ${negocio.nombre}`,
    `Cliente: ${nombre.trim()}`,
    modalidad === 'domicilio' ? `Entrega a domicilio: ${direccion.trim()}` : 'Recogida en el establecimiento',
    ...pedido.lineas.map(p => `- ${p.cantidad} × ${p.nombre_producto} · ${euros(p.importe)}`),
    `Subtotal: ${euros(pedido.subtotal)}`,
    `Reparto: ${euros(pedido.envio)}`,
    `Total estimado: ${euros(pedido.total)}`,
    nota.trim() && `Observaciones: ${nota.trim()}`,
    'Por favor, confirma disponibilidad, importe definitivo, cobro y entrega. Gracias.',
  ].filter(Boolean).join('\n');
}
