# MotionPlay Arcade · Christmas Rescue

Juego navideño basado en [Fruit Ninja de CollidingScopes](https://github.com/collidingScopes/fruit-ninja). Conserva MediaPipe, lanzamiento, movimiento y colisiones por mano, con interfaz en español de Chile.

## Ejecutar

Sirve este directorio por HTTP local, por ejemplo `python3 -m http.server 8000`, y abre `http://localhost:8000` en Chrome. Concede acceso a la cámara. Three.js y MediaPipe se cargan desde CDN, por lo que se necesita internet. La cámara requiere `localhost` o HTTPS.

## Juego

- Cuenta regresiva de 3, 2, 1 y partida de 2 minutos. El tiempo y los puntos se muestran durante el juego. Una mano activa controla los cortes.
- Seis objetos navideños positivos tridimensionales. Carbón (-20) y Don Musgo (-100) son enemigos; su frecuencia y penalizaciones se configuran en `arcade-config.js`.
- Don Musgo tiene arte original generado para este proyecto, presentado como personaje 3D prerenderizado en el motor Three.js. La imagen fuente se conserva en `don-musgo.png`.
- Tres regalos de poder: tiempo lento por 4 segundos, Santa rescata todos los objetos positivos presentes y Rudolph duplica los puntos durante 8 segundos. Sus apariciones son aleatorias y configurables.
- Taller navideño original `workshop-scene.jpg`, nieve, luces que parpadean y visitas animadas de un duende y Santa en segundo plano. Los visitantes son SVG originales de este proyecto.
- Trayectorias variadas y colisiones sobre el recorrido entre dos muestras de la mano para reconocer movimientos rápidos.

## Fotos y galería local

El juego toma una foto aleatoria durante la partida y la muestra al terminar. Para **guardarla y mostrarla en la galería de la feria**, cada jugador debe marcar voluntariamente la casilla de autorización antes de jugar; si es menor, necesita autorización de su apoderado. Sin esa aceptación, la foto solo vive en memoria y se borra al comenzar otra partida o cerrar la página. Con aceptación, se guarda en IndexedDB **en este navegador y computador**, sin enviarse al servidor. La galería aparece tras 60 segundos sin iniciar otra partida, rota las fotos cada 5 segundos y conserva las 40 más recientes. El botón «Borrar galería local» elimina todas las fotos guardadas. Una ventana privada o el borrado de datos del navegador puede eliminar la galería.

## Verificación

Ejecuta `node --test tests/*.test.js` y `node --check game.js`. Se debe validar cámara USB, sonido, sensibilidad de colisiones y rendimiento con el computador y pantalla de la feria.

## Licencias y atribución

El README del proyecto original declara “MIT License”, pero falta un archivo `LICENSE` formal. Confirma ese aviso antes del uso comercial y conserva la atribución a CollidingScopes. Los nuevos modelos procedurales, SVG y efectos son originales; las imágenes del taller y Don Musgo fueron generadas para este proyecto. Revisa también las condiciones de Three.js y MediaPipe antes de distribuir el juego comercialmente.
