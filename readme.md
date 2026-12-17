# MotionPlay Arcade · Christmas Rescue

Versión navideña basada en [Fruit Ninja de CollidingScopes](https://github.com/collidingScopes/fruit-ninja). Conserva el seguimiento de manos con MediaPipe, los lanzamientos y el núcleo de colisiones. La interfaz está en español de Chile.

## Ejecutar

Sirve este directorio por HTTP local, por ejemplo `python3 -m http.server 8000`, y abre `http://localhost:8000` en Chrome. Concede acceso a la cámara. Three.js y MediaPipe se cargan desde CDN, por lo que se necesita internet. La cámara requiere `localhost` o HTTPS.

## Juego

- Cuenta regresiva de 3, 2, 1 y partida de 2 minutos completos. El tiempo y los puntos se muestran durante la partida; los objetos perdidos ya no terminan el juego anticipadamente.
- Una mano activa. El indicador inferior y el cursor luminoso muestran cuándo está detectada. Las colisiones siguen el segmento recorrido entre dos muestras de la mano para que los cortes rápidos sean más fiables.
- Seis objetos positivos tridimensionales procedurales: regalo, esfera, bastón, estrella, campana y regalo dorado.
- Carbón travieso y Don Musgo, el Apagaluces, enemigo verde original. Restan inicialmente 20 y 100 puntos respectivamente, con efectos distintos. Las penalizaciones, duración, frecuencia y sensibilidad básica están en `arcade-config.js`.
- Trayectorias variadas con distintas posiciones y alturas máximas dentro del área visible.
- Escenario navideño original `workshop-scene.jpg`, nieve y luces animadas. El fondo se generó para este proyecto; los modelos son geometría original. No se incorporó música ni modelos externos.
- Una foto de recuerdo se toma en un momento aleatorio entre el 25 % y el 75 % de cada partida, si la cámara está disponible. Solo se guarda en memoria durante la partida; se borra al iniciar la siguiente o al cerrar la página. Si falla la captura, el resultado aparece sin foto.

## Verificación

Ejecuta `node --test tests/*.test.js` para las comprobaciones de temporizador, colisiones y trayectorias. `node --check game.js` comprueba la sintaxis principal. Se debe validar el control, el sonido y el rendimiento con la cámara USB y la pantalla externa que se usarán en la feria.

## Licencias y atribución

El README del proyecto original declara “MIT License”, pero el repositorio no incluye un archivo `LICENSE` con el texto y titular formales. Antes del uso comercial, se debe confirmar ese aviso y conservarlo. La atribución a CollidingScopes aparece en la interfaz. Three.js y MediaPipe se cargan de CDN; sus condiciones deben revisarse antes de distribuir una versión comercial.
