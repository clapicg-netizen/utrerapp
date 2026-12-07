import { centimos, fotoProducto, prepararPedidos } from '../../frontend/src/pedidos/modelo.js';

const texto = valor => typeof valor === 'string' ? valor.trim() : '';
function imagen(valor) {
  const foto = texto(valor);
  if (!foto) return '';
  if (!/^https:\/\//i.test(foto) && !/^data:image\/(jpeg|png|webp);base64,/i.test(foto)) {
    throw new Error('Las fotos deben ser HTTPS o imágenes JPEG, PNG o WebP incrustadas.');
  }
  const url = fotoProducto(foto, true);
  if (!url) throw new Error('Hay una imagen con formato inválido.');
  return url;
}

export function modalidadCarta(carta) {
  if (carta.modalidad === undefined) return carta.carrito === true ? 'pedidos' : 'consulta';
  return carta.modalidad === 'pedidos' ? 'pedidos' : 'consulta';
}

export function importarCarta(json) {
  if (new TextEncoder().encode(json).length > 1800000) throw new Error('Reduce las fotos o el tamaño del JSON.');
  const carta = JSON.parse(json);
  if (!texto(carta?.nombre) || !Array.isArray(carta.productos) || !carta.productos.length || carta.productos.length > 500) {
    throw new Error('Incluye el nombre del negocio y entre 1 y 500 productos.');
  }
  if (carta.modalidad !== undefined && !['consulta', 'pedidos'].includes(carta.modalidad)) {
    throw new Error('Selecciona la modalidad consulta o pedidos.');
  }
  const filas = carta.productos.map((p, i) => {
    if (!p || !texto(p.nombre) || !texto(p.categoria)) throw new Error('Faltan nombre o categoría en la fila ' + (i + 1));
    if (p.precio !== null && centimos(p.precio) === null) throw new Error('Precio inválido en la fila ' + (i + 1) + '. Usa null si es ilegible.');
    return {
      id: texto(p.id) || String(i + 1), nombre_producto: texto(p.nombre), categoria: texto(p.categoria),
      precio: p.precio, descripcion_ingredientes: texto(p.ingredientes), imagen_producto: imagen(p.foto),
      disponible: p.precio !== null && p.disponible !== false,
    };
  });
  if (new Set(filas.map(p => p.id)).size !== filas.length) throw new Error('Hay referencias repetidas.');
  const revisadas = prepararPedidos({ activo: false, minimo: 0, reparto: 0,
    productos: filas.map(p => ({ ...p, precio: p.precio ?? 0 })) }, { demostracion: true }).productos;
  return {
    nombre: texto(carta.nombre), logo: imagen(carta.logo), portada: imagen(carta.portada),
    color: /^#[a-f\d]{6}$/i.test(carta.color) ? carta.color : '#244b39',
    acento: /^#[a-f\d]{6}$/i.test(carta.acento) ? carta.acento : '',
    modalidad: modalidadCarta(carta),
    revision: Array.isArray(carta.revision) ? carta.revision.map(texto).filter(Boolean) : [],
    productos: revisadas.map((p,i) => ({
      id: p.id, nombre: p.nombre_producto, categoria: p.categoria,
      precio: filas[i].precio === null ? null : p.precio, ingredientes: p.descripcion_ingredientes,
      foto: p.imagen_producto, disponible: p.disponible,
    })),
  };
}
