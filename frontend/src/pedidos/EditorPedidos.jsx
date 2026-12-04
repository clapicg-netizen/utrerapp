import React, { useId, useRef } from 'react';
import { Campo, Imagen } from '../pages/admin/Controles';
import { numeroPedidos } from './modelo';

export default function EditorPedidos({ pedidos, cambiar, anexar, archivoLocal }) {
  const numero = numeroPedidos(pedidos.whatsapp);
  const secuencia = useRef(0);
  const prefijo = useId();
  const actualizar = (campo, valor) => cambiar(actual => ({ ...actual, [campo]: valor }));
  const campo = nombre => ({ value: pedidos[nombre], onChange: event => actualizar(nombre, event.target.value) });
  const actualizarProducto = (id, clave, valor) => cambiar(actual => ({
    ...actual, productos: actual.productos.map(prod => prod.id === id ? { ...prod, [clave]: valor } : prod),
  }));

  function añadir() {
    const id = `producto-${Date.now()}-${prefijo}-${secuencia.current++}`;
    cambiar(actual => ({ ...actual, productos: [...actual.productos, {
      id, nombre_producto: '', categoria: '', precio: '', descripcion_ingredientes: '', imagen_producto: '', disponible: true,
    }] }));
  }

  return <>
    <label className="admin-checkbox"><input type="checkbox" checked={pedidos.activo} onChange={event => actualizar('activo', event.target.checked)} /> Activar pedidos en este establecimiento</label>
    <Campo etiqueta="WhatsApp de pedidos" type="tel" maxLength={30} {...campo('whatsapp')}
      onChange={event => {
        const valor = event.target.value;
        cambiar(actual => ({ ...actual, whatsapp: valor,
          whatsapp_verificado: numeroPedidos(valor) === actual.whatsapp_verificado ? actual.whatsapp_verificado : '' }));
      }} />
    <label className="admin-checkbox"><input type="checkbox" disabled={!numero} checked={Boolean(numero && numero === pedidos.whatsapp_verificado)}
      onChange={event => actualizar('whatsapp_verificado', event.target.checked ? numero : '')} /> He confirmado este número con el establecimiento</label>
    <Campo etiqueta="Horario de pedidos" maxLength={160} {...campo('horario')} />
    <label className="admin-checkbox"><input type="checkbox" checked={pedidos.domicilio} onChange={event => actualizar('domicilio', event.target.checked)} /> Ofrecer domicilio</label>
    <label className="admin-checkbox"><input type="checkbox" checked={pedidos.recogida} onChange={event => actualizar('recogida', event.target.checked)} /> Ofrecer recogida</label>
    <Campo etiqueta="Pedido mínimo en euros" inputMode="decimal" maxLength={9} {...campo('minimo')} />
    <Campo etiqueta="Gastos de reparto en euros" inputMode="decimal" maxLength={9} {...campo('reparto')} />
    <Campo etiqueta="Condiciones de reparto y recogida" ancho multilinea maxLength={500} {...campo('condiciones')} />
    <div className="admin-wide pedidos-editor">
      <h3>Productos de la carta</h3>
      {pedidos.productos.map((producto, indice) => {
        const dato = nombre => ({
          value: producto[nombre] ?? '',
          onChange: event => actualizarProducto(producto.id, nombre, event.target.value),
        });
        const archivo = archivoLocal(producto.imagen_producto);
        return <fieldset key={producto.id} className="pedidos-editor-producto">
          <legend>{producto.nombre_producto || `Producto ${indice + 1}`}</legend>
          <Campo etiqueta="Nombre del producto" maxLength={100} {...dato('nombre_producto')} />
          <Campo etiqueta="Categoría del producto" maxLength={70} {...dato('categoria')} />
          <Campo etiqueta="Precio en euros" inputMode="decimal" maxLength={9} {...dato('precio')} />
          <label className="admin-checkbox"><input type="checkbox" checked={producto.disponible === true}
            onChange={event => actualizarProducto(producto.id, 'disponible', event.target.checked)} /> Disponible</label>
          <Campo etiqueta="Descripción del producto" ancho multilinea maxLength={500} {...dato('descripcion_ingredientes')} />
          <Campo etiqueta="URL de la fotografía" inputMode="url" maxLength={2048} {...dato('imagen_producto')} value={archivo ? '' : producto.imagen_producto || ''} />
          <Campo etiqueta="Subir foto del producto" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            onChange={event => {
              const foto = event.target.files[0];
              if (foto) actualizarProducto(producto.id, 'imagen_producto', anexar(foto));
              event.target.value = '';
            }} />
          {producto.imagen_producto && <Imagen src={producto.imagen_producto} alt={producto.nombre_producto} />}
          <button type="button" className="admin-button admin-danger" onClick={() => cambiar(actual => ({
            ...actual, productos: actual.productos.filter(prod => prod.id !== producto.id),
          }))}>Quitar producto</button>
        </fieldset>;
      })}
      <button type="button" className="admin-button" onClick={añadir}>Añadir producto</button>
    </div>
  </>;
}
