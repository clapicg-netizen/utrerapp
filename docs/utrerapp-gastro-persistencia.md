# UtrerApp Gastro · Persistencia y acceso por restaurante

La prueba privada usa datos ficticios en el navegador. La integración recuperada guarda la carta y las condiciones en `comercios_utrera.datos_especiales.pedidos_whatsapp` desde el panel central. Ese editor conserva el permiso de administración general de UtrerApp. La delegación a restaurantes requiere otro permiso y una superficie de escritura limitada a Gastro.

## Diseño para la siguiente prueba aislada

| Recurso | Datos | Escritura prevista |
| --- | --- | --- |
| Membresías Gastro | ID de restaurante, UID de Supabase Auth y estado de acceso | Administración central |
| Configuración Gastro | Domicilio, recogida, mínimo y gastos en céntimos, horario y condiciones | Administradores del restaurante asignado y administración central |
| Publicación y destino | Activación operativa, teléfono confirmado y fecha de verificación | Administración central. Cualquier cambio de teléfono invalida la verificación anterior |
| Productos Gastro | Restaurante, categoría, nombre, descripción, precio en céntimos, disponibilidad y referencia de foto | Administradores del restaurante asignado y administración central |
| Fotografías Gastro | Objeto bajo el prefijo del restaurante, con nombre único | Administradores del restaurante asignado y administración central |

- Habilitar RLS en recursos nuevos. Comprobar membresía activa con el UID de la sesión tanto para filas existentes (`USING`) como para los valores guardados (`WITH CHECK`). Restringir la lectura de membresías a la propia cuenta y a la administración central. Mantener las reglas de `comercios_utrera`.
- Aplicar los permisos del bucket de Gastro al prefijo del restaurante. Asociar cada foto a productos del mismo restaurante y separar borradores de imágenes publicadas.
- Entregar al escaparate únicamente la carta pública y su configuración publicada. Mantener la vista de gestión detrás de Supabase Auth. Resolver el restaurante mediante la membresía de la cuenta y aplicar permisos en la base de datos aunque se altere la petición del navegador.
- Usar el catálogo actual como entrada de un importador idempotente por ID de comercio y producto. Hacer primero una comparación en pruebas. Mantener el original durante la comprobación y cambiar la lectura pública solo tras validar la importación. La migración debe dejar desactivada cualquier ficha sin número confirmado.
- Guardar únicamente información de carta y condiciones. El nombre, dirección, observaciones y mensaje del cliente se manejan durante el pedido en el navegador y se comparten al abrir WhatsApp.

## Casos de aceptación en Supabase de pruebas

1. Crear dos restaurantes ficticios, dos cuentas asignadas y una sin asignar. Cada restaurante puede editar sus propios productos, disponibilidad, fotos y costes. Las solicitudes cruzadas de lectura privada, modificación, borrado y subida deben fallar.
2. Alterar el ID del restaurante o el prefijo de Storage en una petición. Comprobar que no se puede trasladar un producto o un objeto al otro restaurante.
3. Probar con la cuenta sin asignar y en sesión anónima. Deben poder leer el escaparate publicado y quedar fuera de los borradores y de las escrituras.
4. Desactivar un restaurante y cambiar un número previamente confirmado. Comprobar que el enlace de WhatsApp desaparece en ambos casos. Revocar una membresía y comprobar que la sesión ya abierta pierde la capacidad de guardar.
5. Importar dos veces, comparar filas y totales y revisar fotos y condiciones en Firefox 115. Verificar que el panel general conserva sus permisos y que el acceso de restaurante no puede editar otros módulos.
