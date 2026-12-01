# Revisión obligatoria de seguridad

Antes de publicar una tabla, migración o funcionalidad que use datos:

1. Identificar propietario, clientes, columnas privadas y permisos necesarios. Mantener los secretos fuera de tablas y vistas públicas. Usar proyecciones explícitas y evitar permisos de tabla cuando haya columnas privadas.
2. Versionar el cambio, revisar RLS, permisos de tabla y columna, secuencias, vistas, RPC y Storage. Toda escritura debe comprobar identidad y autorización en el servidor. Las altas públicas requieren validación y un límite que se aplique también fuera del formulario.
3. Probar en privado lecturas y escrituras permitidas y denegadas para visitantes, cuentas ordinarias, comerciantes y administradores. Registrar evidencia, copia previa y forma de revertir sin volver a habilitar accesos inseguros.
4. Comparar el historial de migraciones de pruebas y producción. Publicar solo tras la revisión y las pruebas. Volver a consultar el asesor de seguridad y comprobar los permisos efectivos y los recorridos afectados.

## Acceso de comerciantes

Los PIN antiguos se consideran comprometidos. El panel antiguo solo los comparaba en el navegador. La base de datos reservaba la escritura efectiva a administradores. Durante la transición, la administración tramita los cambios y verifica quién representa al comercio por un canal ya conocido.

El reemplazo debe usar cuentas individuales de Supabase Auth y una relación privada entre el identificador de usuario y el establecimiento, creada por un administrador tras verificar su titularidad. Validar en RLS el usuario y el comercio y permitir únicamente los campos autorizados. No reutilizar el correo comercial público como prueba de identidad. Ensayar alta, rescisión, recuperación y aislamiento entre comercios antes de habilitar el autoservicio. Nunca reutilizar los PIN anteriores.

## Tablón

El formulario público mantiene su inserción validada. Un límite global en base de datos permite hasta cinco altas públicas en diez minutos y treinta en veinticuatro horas. La cuota se aplica también a la API directa y es compartida. Supervisar los rechazos y revisar en privado cualquier ajuste. La gestión autorizada queda fuera de esta cuota.
