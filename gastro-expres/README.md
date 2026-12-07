# UtrerApp Gastro · Demostraciones exprés

Aplicación independiente. Reutiliza la normalización, el importe y el cálculo del carrito de `frontend/src/pedidos/modelo.js`. Los datos viven en una tabla exclusiva. La pantalla del visitante solo consulta una carta por UUID y no contiene WhatsApp, pagos, ni campos para recoger datos del cliente.

## Modalidades

- `"modalidad": "consulta"` es la opción predeterminada. La vista previa muestra una ficha comercial y su carta, con búsqueda y categorías, sin controles de pedido.
- `"modalidad": "pedidos"` se usa únicamente cuando JuanRa la solicita. En el piloto habilita el carrito simulado y conserva el flujo de demostración. El módulo Gastro de UtrerApp conserva sus funciones.
- Para conservar las cartas anteriores, `"carrito": true` sin un campo `modalidad` sigue interpretándose como un pedido simulado. Una modalidad explícita siempre tiene prioridad.

## Preparación única en pruebas

1. Comprobar el plan del alojamiento antes de usarlo en visitas comerciales. Usar un despliegue aislado de la web municipal que permita acceso anónimo. Desde un checkout completo, ejecutar `npm install` y `npm run build` en `gastro-expres` con Node 22 o posterior. Publicar únicamente `gastro-expres/dist`. Para desarrollo, `npm run dev`. 
2. Revisar y ejecutar `schema.sql` exclusivamente en `utrerapp-pruebas`. Crear o elegir un usuario de Auth de pruebas. Desde SQL administrativo insertar su UID en `gastro_expres.editores`. No habilitar autores anónimos. 
3. Configurar `VITE_GASTRO_SUPABASE_URL` y `VITE_GASTRO_SUPABASE_PUBLISHABLE_KEY` con los valores públicos del proyecto de pruebas. No introducir una clave privilegiada. Compilar una vez. La misma instancia aloja cualquier carta.
4. Confirmar origen HTTPS, acceso sin sesión con enlace, que la tabla no es enumerable anónimamente, y que una cuenta sin permiso no puede crear, cambiar ni borrar cartas.

## Procedimiento para Pilarita

1. Iniciar el cronómetro al recibir fotos legibles o un PDF. Revisar si hay caras, datos privados o material no autorizado antes de incorporar imágenes a la demostración. Conservar la fuente de cada producto para comparar, sin subir fotos de referencia innecesarias.
2. Transcribir categorías, productos, referencias, ingredientes explícitos y precio por variante. Si una variante cuesta distinto, usar una fila y una referencia por variante. Si falta un precio usar `null` y describir la duda en `revision`. Omitir nombres dudosos hasta aclararlos. No inferir ingredientes ni alérgenos. Ejemplo de formato únicamente, con una fila por verificar:

```json
{
  "nombre": "Nombre leído en la carta",
  "color": "#244b39",
  "acento": "#d6b76d",
  "modalidad": "consulta",
  "revision": ["A1: el precio se ve borroso"],
  "productos": [
    { "id": "A1", "categoria": "Categoría impresa", "nombre": "Nombre impreso", "ingredientes": "", "precio": null }
  ]
}
```

3. Añadir `logo`, `portada` o `foto` por producto solo con autorización. Admiten HTTPS o JPEG, PNG y WebP incrustados como data URL. Comprimir antes de importar. Si se omite el logotipo, la carta y la tarjeta muestran un monograma. El límite de importación es 1,8 MB.
4. En la aplicación, entrar con una cuenta de edición habilitada. Elegir **Nueva demostración**, importar el archivo JSON o pegarlo y pulsar **Revisar JSON**. Cotejar recuento y todas las filas con las fotos, revisar pendientes y pulsar **Guardar carta**. La demostración usa un enlace independiente que caduca a los siete días. Abrirlo y comprobar los importes, filtros y modo simulado. Imprimir la tarjeta o guardarla en PDF.
5. Escanear el QR en un segundo móvil sin iniciar sesión. Registrar el tiempo al abrir esa carta y comprobar el nombre y un precio cotejado. Compartir la tarjeta solo con autorización.
6. Para corregir, seleccionar la carta existente, cambiar el JSON, revisar y guardar. El QR sigue siendo el mismo. Para invalidarlo, pulsar **Desactivar enlace** o **Eliminar demostración**. Una nueva consulta al servidor deja de devolver la carta de inmediato y una vista que sigue abierta vuelve a comprobar su acceso como máximo en 30 segundos mientras está activa. Ningún mecanismo puede retirar capturas previas del visitante.

### Alta directamente desde el chat

Con fotos o PDF, extraer y cotejar nombre, categorías, productos, variantes y precios. Usar precio nulo en filas dudosas y anotar qué falta. Usar `color` y `acento` como hexadecimales y `logo` y `portada` solo cuando procedan de material autorizado.

Con el conector Supabase y su herramienta `execute_sql` autorizados para el proyecto de pruebas `bkpusgqsatyymqbisjcv`, ejecutar `select id, vence from gastro_expres.crear_desde_chat(<JSON>::jsonb)`. Para SQL textual, delimitar el JSON con una etiqueta de dólar ausente del contenido. Verificar el resultado mediante `public.gastro_abrir_expres` en una nueva consulta con rol `anon`. Devolver `https://utrerapp-gastro-expres.pages.dev/?d=UUID` para la carta cuando la versión correspondiente esté en el alias, o el origen de la vista previa confirmada por Cloudflare. La tarjeta se obtiene añadiendo `&tarjeta=1`. Sin conector autorizado, la inserción queda bloqueada.

## Aceptación pendiente

Ejecutar tres recorridos completos con fotos de cartas corta, media y larga, registrando inicio, importación, verificación de precios y apertura por QR. En Android, iPhone y Firefox 115, comprobar búsqueda, categorías y carrito. Confirmar desde dos sesiones que las correcciones conservan enlace, que se rechazan un token caducado y otro revocado, y que las entradas no aparecen en la guía pública. Usar una carta de prueba con un vencimiento cercano para comprobar la caducidad sin esperar siete días. El objetivo de la carta sencilla es menos de cinco minutos medidos desde la recepción de fotos legibles.
