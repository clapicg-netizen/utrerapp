# Agenda Cultural · Eventos y campañas

Agenda administra campañas con fechas, actos independientes y actuaciones recurrentes. El gestor de Teatro conserva sus tablas, permisos y rutas. La decoración de Navidad depende de la presentación de la campaña, con las mismas tablas y operaciones que el resto del año.

## Importación

El CSV admite coma, punto y coma o tabulador, con encabezados en la primera fila. El JSON admite un array de objetos o un objeto con una propiedad `actos` que contenga ese array. Los campos son `titulo`, `descripcion`, `fecha`, `hora`, `horario`, `lugar`, `organizador`, `precio` y `enlace`. El título y la fecha son obligatorios. Fecha ISO AAAA-MM-DD, hora HH:MM y enlaces HTTPS. Hasta 500 filas y 2 MB por archivo. El origen oficial identifica el lote suministrado por el administrador, que debe contrastar el archivo con el documento municipal.

El gestor valida y permite editar las filas antes de guardar. La importación inserta borradores en una sola operación, sin borrar ni actualizar registros existentes. Se comprueba campaña, título, fecha, hora y lugar. La base de datos bloquea duplicados aunque cambie la lista durante la revisión. Para la publicación, abre el borrador y usa «Publicar acto».

## Actos manuales

Usa «+ Nuevo acto» para crear una ficha. Si hay varias actuaciones, escribe las fechas adicionales para generar una serie. Se guarda una ficha por fecha y se puede corregir, aplazar o cancelar cada una por separado. Los actos manuales pueden vincularse a una ficha comercial; el vínculo muestra el nombre y el logotipo que tenga configurado la ficha. Las cancelaciones y aplazamientos se muestran únicamente si el acto sigue publicado.

El PDF completo se administra por campaña. Las imágenes y PDF se alojan en un depósito privado y se comparten con URL firmada temporal solo para contenido publicado o para un administrador. Un enlace ya firmado puede seguir válido hasta cinco minutos. No hay un documento municipal incluido en el ensayo.

## Ensayo y publicación

La ruta privada de Vercel con `?vista=gestor-navidad` permite probar el gestor con datos de sesión en memoria. Se pierde al recargar. La ruta de administración real usa la autorización existente. Las pruebas de migración se ejecutaron en el Supabase de pruebas dentro de una transacción revertida.

La versión pública queda pendiente de aprobación. Antes de promoverla, aplicar y comprobar la migración `agenda_eventos` en la base de producción. Seguir el protocolo de SEGURIDAD.md y confirmar las lecturas públicas, las operaciones de administrador, el aislamiento de borradores y el asesor de Supabase.
