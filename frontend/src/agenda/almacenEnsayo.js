export function abrirAlmacenEnsayo(inicial) {
  let apertura;
  function abrir() {
    if (!apertura) apertura = new Promise((resolve, reject) => {
      const peticion = indexedDB.open('utrerapp-agenda-ensayo', 1);
      peticion.onupgradeneeded = () => peticion.result.createObjectStore('agenda');
      peticion.onsuccess = () => resolve(peticion.result);
      peticion.onerror = () => reject(new Error('No se pudo abrir el almacenamiento de este navegador.'));
    });
    return apertura;
  }
  async function operar(accion, escritura = false) {
    const db = await abrir();
    return new Promise((resolve, reject) => {
      const transaccion = db.transaction('agenda', escritura ? 'readwrite' : 'readonly');
      const almacen = transaccion.objectStore('agenda');
      const lectura = almacen.get('datos');
      let resultado;
      let error;
      lectura.onsuccess = () => {
        try {
          const datos = lectura.result || inicial();
          resultado = accion(datos);
          if (escritura) almacen.put(datos, 'datos');
        } catch (causa) {
          error = causa;
          transaccion.abort();
        }
      };
      transaccion.oncomplete = () => resolve(resultado);
      transaccion.onabort = () => reject(error || new Error('No se pudo guardar en este navegador. Comprueba el espacio disponible.'));
    });
  }
  return operar;
}
