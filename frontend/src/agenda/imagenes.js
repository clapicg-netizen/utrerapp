const maximo = 5_000_000;
const objetivo = 1_000_000;
const tipos = ['image/jpeg', 'image/png', 'image/webp'];

export async function prepararImagen(archivo, etiqueta) {
  const prefijo = etiqueta + ' «' + archivo.name + '»: ';
  if (!tipos.includes(archivo.type) || !archivo.size) throw new Error(prefijo + 'elige una imagen JPG, PNG o WebP.');
  if (archivo.size > 30_000_000) throw new Error(prefijo + 'supera el límite de entrada de 30 MB. El límite de almacenamiento es 5 MB por archivo.');
  const url = URL.createObjectURL(archivo);
  const imagen = new Image();
  try {
    imagen.src = url;
    await imagen.decode();
    const ancho = imagen.naturalWidth;
    const alto = imagen.naturalHeight;
    if (!ancho || !alto || ancho * alto > 50_000_000) throw new Error('Las dimensiones superan 50 megapíxeles o no son válidas.');
    const lado = Math.max(ancho, alto);
    if (lado <= 1800 && archivo.size <= objetivo) return archivo;
    const lienzo = document.createElement('canvas');
    const escala = Math.min(1, 1800 / lado);
    lienzo.width = Math.max(1, Math.round(ancho * escala));
    lienzo.height = Math.max(1, Math.round(alto * escala));
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    let resultado;
    for (const calidad of [.9, .8, .7]) {
      const blob = await new Promise(resolve => lienzo.toBlob(resolve, 'image/webp', calidad));
      if (!blob || blob.type !== 'image/webp') break;
      resultado = blob;
      if (blob.size <= objetivo) break;
    }
    if (resultado && resultado.size <= maximo) {
      return new File([resultado], archivo.name.replace(/\.[^.]+$/, '') + '.webp', { type: resultado.type });
    }
    if (archivo.size <= maximo) return archivo;
    throw new Error('No se pudo reducir al límite de almacenamiento de 5 MB.');
  } catch (error) {
    throw new Error(prefijo + (error.message || 'No se pudo leer o comprimir la imagen.'));
  } finally { URL.revokeObjectURL(url); }
}
