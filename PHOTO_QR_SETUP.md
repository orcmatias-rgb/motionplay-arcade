# Fotos al celular por QR

El QR aparece directamente al solicitarlo, sin iniciar sesión en el juego. El panel administrativo conserva la cuenta del encargado. La migración `public_photo_upload` y la versión 7 de `hyper-processor` se aplicaron al proyecto `zvfjwlkuehxilhvpbdtj` el 18 de diciembre de 2026. La descarga local de ambas fotos sigue funcionando si falla Internet; no se crea un QR sin una subida confirmada.

## Arquitectura

- GitHub Pages sirve `index.html`, `photo.html` (móvil) y `photo-admin.html` (encargado). La URL del QR lleva un token aleatorio de 256 bits en el fragmento `#token=...`; el fragmento no viaja a GitHub Pages y la página lo quita del historial antes de consultar el backend.
- La función `supabase/functions/photo-share/index.ts` recibe el JPG solicitado sin pedir credenciales, comprueba origen, formato y tamaño, aplica límites por IP y globales, y lo guarda en el bucket privado `christmas-recollections`. Guarda solo el hash del token y devuelve la URL del QR. El token se deriva mediante HMAC de un identificador aleatorio de 256 bits y un secreto de servidor, de modo que un reintento puede recuperar la misma URL sin duplicar la foto. Las rutas administrativas siguen exigiendo una cuenta autorizada.
- La página móvil resuelve el token mediante la función. Esta comprueba el vencimiento y crea una URL firmada para Storage válida hasta 120 segundos y nunca más allá de la vida restante de la foto. El archivo no se puede listar públicamente. La función también impone límites de solicitudes; los controles del gateway/WAF de Supabase deben mantenerse activos.
- La tarea `supabase/cron-setup.sql` llama a la función cada 15 minutos con una firma HMAC de timestamp. La función borra el archivo privado y su registro vencido. Un administrador puede borrarlo antes desde el panel. La galería local de la máquina de la feria no se sube automáticamente.
- Solo se envía la foto al pulsar “Lleva tu foto al celular”. La foto local sigue disponible si no hay Internet. La autorización del participante o adulto responsable se solicita verbalmente antes de capturar y compartir, conforme al flujo acordado para la feria.

## Actualización del proyecto existente

Estos pasos ya se completaron en el proyecto indicado arriba; consérvalos como referencia para otro despliegue o una recuperación.

1. En el SQL Editor, ejecuta **una vez** `supabase/migrations/20261218000000_public_photo_upload.sql`. Esta migración permite que las fotos nuevas no dependan de una cuenta de operador, sin abrir el acceso público a las tablas.
2. En **Edge Functions → hyper-processor → Code**, reemplaza el código por el contenido actualizado de `supabase/functions/photo-share/index.ts` y pulsa **Deploy updates**. Conserva **Verify JWT desactivado**. Los cuatro secretos existentes y el job `motionplay-expired-photos` se mantienen; no vuelvas a ejecutar `cron-setup.sql`.
3. Comprueba que `GET /functions/v1/hyper-processor/public-config` responda con `qrEnabled` y `jpegQuality`, y que `GET /functions/v1/hyper-processor/stats` siga rechazando solicitudes sin la cuenta del encargado. Luego publica la rama en GitHub Pages.

Verificación del 18 de diciembre de 2026: `public-config` respondió 200; `stats` sin sesión respondió 401; una foto PNG de prueba se subió con 201 y su enlace se resolvió con 200. El bucket seguía privado, RLS activo y el job `motionplay-expired-photos` activo. La foto de prueba vence en 24 horas y será eliminada por ese job.

## Configuración inicial para otro proyecto

1. Proyecto creado: `zvfjwlkuehxilhvpbdtj`. Su URL HTTPS y la **publishable key** ya están en `photo-share-config.js`. La publishable key puede estar en el navegador; la **secret/service role key nunca**.
2. Instala la [CLI oficial](https://supabase.com/docs/guides/local-development/cli/getting-started), inicia sesión y ejecuta en la raíz del repositorio:

   ```sh
   supabase link --project-ref zvfjwlkuehxilhvpbdtj
   supabase db push --remote
   ```

   Las migraciones crean el bucket privado con límite de 3 MB, tablas sin políticas públicas y funciones de límites de solicitudes. Revisa en Storage que `christmas-recollections` esté marcado **Private**.

3. Solo para administrar fotos y opciones, en **Authentication → Users** crea o invita una cuenta para el encargado. Desactiva el registro público de usuarios si el proyecto se dedica a esta función. Copia el UUID de esa cuenta y ejecuta en el SQL Editor:

   ```sql
   insert into public.photo_operators (user_id)
   values ('UUID_DE_LA_CUENTA');
   ```

4. Genera dos secretos **distintos** de al menos 32 caracteres aleatorios (`openssl rand -hex 32` dos veces). Configura en **Edge Function Secrets** los cuatro valores de `supabase/.env.example`: `PUBLIC_SITE_URL`, `ALLOWED_ORIGIN`, `SHARE_TOKEN_SECRET` y `CLEANUP_SECRET`. No guardes los valores reales en Git. `SUPABASE_URL` y `SUPABASE_SECRET_KEYS` los inyecta el proyecto alojado. En este proyecto la función ya fue creada desde el Dashboard con el nombre `hyper-processor` y la verificación JWT está desactivada. Su código corresponde a `supabase/functions/photo-share/index.ts`. Para futuras actualizaciones desde el Dashboard, edita esa función; si usas CLI, primero coloca el archivo bajo `supabase/functions/hyper-processor/index.ts` y ejecuta `supabase functions deploy hyper-processor`.

5. En `photo-share-config.js` configura solamente `supabaseUrl`, `publishableKey` y `functionName`. Ya apuntan al proyecto y a `hyper-processor`. Publica ese archivo junto con las páginas estáticas en GitHub Pages. **No** agregues ninguna clave secreta a ese archivo.
6. Para la eliminación automática, toma `supabase/cron-setup.sql`, sustituye únicamente `REPLACE_WITH_CLEANUP_SECRET` por el valor guardado como `CLEANUP_SECRET` en Edge Function Secrets, y ejecútala **una vez** en el SQL Editor. No guardes ni compartas la consulta con el secreto real. Verifica que el job `motionplay-expired-photos` aparezca activo en Supabase Cron y comprueba sus ejecuciones. El job envía una firma, no el secreto.
7. Abre `photo-admin.html`, inicia sesión como operador y comprueba que el panel indique **CONECTADO**. Allí puedes activar o desactivar QR, ajustar conservación (1–72 horas; 24 por defecto), calidad JPG (0,50–0,95), consultar cantidad y espacio, y eliminar fotos concretas. El juego nunca pide estas credenciales para mostrar un QR.

## Prueba real antes de la feria

1. En una partida con cámara, termina la ronda, toma la foto final y pulsa el botón QR. Debe mostrarse sin formulario de acceso. Comprueba el indicador de carga y escanea el QR con un Android y un iPhone.
2. Comprueba que la página móvil muestre foto, puntos y premio, y que “Descargar mi foto” guarde la imagen. Prueba “Compartir mi foto” cuando el teléfono admita Web Share.
3. Pulsa el QR otra vez: la misma foto debe reutilizar el enlace mientras siga vigente. Desconecta Internet: debe aparecer un error claro y la descarga local debe continuar.
4. Desactiva QR desde el panel y verifica que la función rechace nuevas subidas. Borra una foto desde el panel y confirma que el enlace deje de abrirse. Para comprobar expiración, configura temporalmente 1 hora en el panel, espera el vencimiento y verifica tanto la página móvil como el job de limpieza.
5. Prueba los 90 segundos completos, pantalla completa y las colisiones de la mano antes y después de activarla. Comprueba el aviso y los lanzamientos triples en el frenesí intermedio y los últimos 10 segundos. Valida la velocidad del juego, MediaPipe y la cámara USB en el computador y proyector de la feria. La compresión y la subida ocurren después de la partida, al solicitar el QR.

## Privacidad y límites

No hay listado remoto público, reconocimiento facial, correo ni número del jugador. No se envía la foto para publicidad. La URL del QR es privada por posesión: quien la fotografíe o reciba podrá abrirla hasta que venza. El encargado debe decidir si el participante o su adulto responsable acepta la foto antes de iniciar la partida, y no debe mostrar el QR a otras personas. Cierra la sesión del operador al terminar el evento. Los tokens se guardan solo como hashes en la base de datos; la clave de firma de tokens y la cuenta de servicio viven exclusivamente en la función.

La subida pública se limita a 12 intentos por minuto y 180 subidas por hora por IP, 500 por hora y 1800 por día globalmente, y 500 MB de fotos almacenadas. La consulta de fotos mantiene límites por IP y token. La cabecera IP proviene del proxy; estos límites reducen el abuso, pero un endpoint público requiere supervisar el uso y mantener las protecciones del gateway/WAF de Supabase. Los enlaces firmados ya emitidos pueden mantenerse válidos hasta 120 segundos; la eliminación del archivo los invalida.
