# Galería y ranking compartidos — rama de trabajo

## Punto de retorno

La rama parte de `25ca80b`, que sigue disponible como punto de retorno. El despliegue de esta versión utiliza `gh-pages`; `main` y la rama de referencia no se modifican.

## Estado actual

- `GalleryStore` conserva las dos fotos y el puntaje en IndexedDB, aislado por navegador y dispositivo.
- El récord individual se guarda en `localStorage`.
- La función `photo-share` solo sube la foto solicitada mediante QR; `photo_shares` guarda el puntaje de esa foto, pero no representa una partida con dos imágenes.
- Los archivos están en el bucket privado `christmas-recollections`. Los enlaces QR tienen vencimiento y la tarea de limpieza borra los archivos vencidos.

## Diseño propuesto

1. Crear una entidad de participación con identificador, puntaje, fecha y las rutas privadas de la foto sorpresa y la foto final. La escritura debe ser idempotente por partida para evitar duplicados al reintentar una subida.
2. Al terminar una partida, componer y comprimir las dos fotos en el navegador y subirlas en segundo plano. La pantalla de resultado y las descargas locales deben aparecer aunque la conexión falle; dejar un estado visible de sincronización y permitir reintento.
3. Una función del servidor devuelve solo el podio. Genera enlaces firmados breves para las fotos de esos tres puestos; el bucket sigue privado y no se ofrece un listado directo de Storage.
4. Los tres mejores puntajes, con ambas fotos, permanecen mientras ocupen el podio. Cuando una participación sale del podio, sus archivos vuelven al vencimiento del QR original (configurado actualmente en 24 horas). La galería local del equipo sigue eliminando participaciones fuera del podio a las cuatro horas; los demás dispositivos no pueden listarlas.
5. Mantener los enlaces QR con su vencimiento propio. La galería compartida no debe ampliar la validez de un QR ya emitido. El QR y la descarga de cada una de las dos fotos deben poder reutilizar la imagen ya subida, evitando una segunda transferencia.
6. Limitar tamaño, tipo de imagen, frecuencia de cargas y uso total de almacenamiento. No aceptar puntajes fuera de rango. El organizador eligió mantener el juego sin inicio de sesión: un navegador público puede modificar cualquier valor que calcule localmente, por lo que el ranking no tendrá protección completa contra puntajes inventados.

## Verificación antes de publicar

- Dos navegadores y dos dispositivos muestran el mismo podio; ninguna participación fuera del podio aparece en la galería compartida.
- La subida de cada partida crea una sola entrada con dos fotos; repetir la petición no duplica datos.
- Sin internet, el resultado y ambas descargas locales siguen disponibles; al recuperar conexión se puede reintentar.
- La sustitución del tercer lugar, el vencimiento de cuatro horas y la limpieza de ambos archivos funcionan en el servidor.
- Las fotos y el puntaje de otro visitante no se pueden modificar desde el navegador.
- El QR y el panel de administración actuales conservan sus restricciones.

## Estado de esta rama

- Implementados en código: subida automática de las dos fotos, reutilización de la subida cuando se abre el QR, reintento manual si falla Internet, registro idempotente de la partida y consulta pública de los tres mejores con enlaces firmados. La galería usa el podio remoto cuando está disponible y el local si no se puede consultar.
- La migración `20261219180051_shared_gallery` se aplicó en Supabase y la Edge Function `hyper-processor` se desplegó como versión 8. El bucket continúa privado y la ruta `leaders` respondió correctamente con el origen del sitio. Las pruebas locales pasaron. Falta validar dos dispositivos y una partida real con la cámara de la feria.

## Decisiones tomadas

- Solo las fotos del podio serán visibles desde cualquier dispositivo. Las demás se entregarán por el QR de cada participante.
- El juego no pedirá iniciar sesión, ni siquiera al preparar el equipo. Los límites de uso reducen abusos, pero no pueden demostrar que un puntaje provenga de una partida real.
