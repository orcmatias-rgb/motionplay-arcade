# MotionPlay Arcade · Christmas Rescue

Juego navideño basado en [Fruit Ninja de CollidingScopes](https://github.com/collidingScopes/fruit-ninja). Conserva MediaPipe, lanzamiento, movimiento y colisiones por mano, con interfaz en español de Chile.

## Ejecutar

Sirve este directorio por HTTP local, por ejemplo `python3 -m http.server 8000`, y abre `http://localhost:8000` en Chrome. Concede acceso a la cámara. Three.js y MediaPipe se cargan desde CDN, por lo que se necesita internet. La cámara requiere `localhost` o HTTPS.

## Versión en línea

La versión de prueba se publica en `https://orcmatias-rgb.github.io/motionplay-arcade/` desde la rama `gh-pages`. Esa rama se actualiza desde `feature/christmas-rescue-audiovisual-v2` sin fusionar el PR a `main`. Para publicar una nueva versión después de probarla, sube la rama de desarrollo y luego ejecuta `git push origin feature/christmas-rescue-audiovisual-v2:gh-pages`. Abre el enlace en Chrome con conexión a internet y concede acceso a la cámara. Las fotos de la galería permanecen en el almacenamiento local de ese navegador y equipo; GitHub Pages no las recibe.

## Juego

- La pantalla inicial muestra una guía visual con las seis fichas que suman, los dos enemigos que descuentan y los cuatro poderes. Sus miniaturas se renderizan una sola vez desde los mismos modelos 3D del juego; carbón y Don Musgo reutilizan sus retratos. Una nueva postura del mismo Santa (`santa-rules-presenter.png`) presenta las reglas mediante un globo de texto. Los puntos, penalizaciones, duración y tiempos de poderes se leen de la configuración real. También explica el control con una mano y cómo centrar el rostro y los hombros frente a la cámara para la foto final.
- Cuenta regresiva de 3, 2, 1 y partida de 2 minutos. El tiempo y los puntos se muestran durante el juego. Una mano activa controla los cortes.
- Seis objetos navideños positivos tridimensionales con bordes redondeados, materiales metálicos, textura procedural de papel, lazos en volumen y detalles luminosos integrados. Carbón (-20) y Don Musgo (-100) son enemigos; su frecuencia y penalizaciones se configuran en `arcade-config.js`.
- Don Musgo conserva su ilustración original sin el aro verde. Santa y el carbón tienen nuevos personajes prerenderizados con el mismo acabado, en `santa-premium.png` y `coal-premium.png`. Los tres usan una sola textura cada uno y no requieren animación esquelética.
- Cuatro poderes: tiempo lento por 4 segundos, Santa rescata todos los objetos positivos presentes, Rudolph duplica los puntos durante 8 segundos y velocidad x2 durante 6 segundos aumenta la frecuencia de lanzamientos y el alcance del corte. Sus iconos interactivos son modelos 3D distintos: copo cristalino, emblema de Santa, medalla dorada con Rudolph y rayo eléctrico. Todos muestran su duración o mensaje de efecto, partículas y una señal musical propia. Sus apariciones son aleatorias y configurables.
- Taller navideño original `workshop-scene.jpg`, nieve, luces que parpadean y visitas animadas de un duende y Santa en segundo plano. Se turnan durante la partida, sin aparecer juntos; sus frases navideñas y alusivas al juego varían sin repetición inmediata. El texto central es transparente para dejar visible el área de juego. Las voces del navegador usan una voz española preferida, un ritmo más natural y música atenuada mientras hablan; la calidad final depende de las voces instaladas en el equipo. El duende lateral usa `visitor-elf-premium.png`.
- Trayectorias variadas y colisiones sobre el recorrido entre dos muestras de la mano para reconocer movimientos rápidos.
- La probabilidad por lanzamiento es 16 % para enemigos y 8 % para poderes; ambos valores siguen configurables en `arcade-config.js`. Los objetos positivos ahora dan 15, 8, 10, 35, 15 y 70 puntos, respectivamente, en el orden de `christmas-objects.js`. Las penalizaciones siguen en 20 y 100 puntos.

## Música y premios

La banda sonora y los efectos se sintetizan en `arcade-audio.js`; no se reproduce ni descarga ningún archivo musical. La melodía cambia gradualmente de tempo entre menú, partida, velocidad x2, tiempo lento y últimos 15 segundos. Hay señales distintas para regalos y adornos, combos, carbón, Don Musgo, poderes y cierre. El botón de música permite activarla desde el menú; al iniciar se activa si el jugador no la apagó. Los navegadores requieren un clic para iniciar audio. La música vuelve al pasar a la galería.

El récord se guarda en `localStorage` en el equipo local. Los umbrales de premios se configuran en `arcade-config.js` (`prizeThresholds`). Están en `null` hasta que la feria defina los puntajes oficiales; al configurarlos, se anuncia la categoría y el gran premio recibe una celebración propia. No se modifica la puntuación por combos.

## Fotos y galería local

El juego intenta tomar una foto sorpresa durante la partida. Al llegar a cero, agranda la cámara y muestra una cuenta regresiva de 3, 2, 1 para una segunda foto posada. Ambas aparecen en marcos navideños junto al puntaje, cada una con su botón de descarga. Si una captura falla, la otra y el resultado siguen disponibles. La galería guarda las dos imágenes como una sola participación en IndexedDB **solo en este navegador y computador**, sin enviarlas al servidor. Cada imagen también puede descargarse desde la galería para entregarla después al cliente. Las entradas antiguas con una sola foto siguen visibles. El equipo de la feria debe informar verbalmente al jugador antes de iniciar, tal como indicó el organizador; si la persona no acepta, no se debe iniciar esa partida con este modo de fotos. No hay casilla digital de autorización. La galería aparece tras 60 segundos de inactividad, tanto desde la pantalla final como desde la pantalla inicial cuando hay fotos anteriores. Los tres puntajes más altos quedan fijos en el podio, con el primero destacado; otras tres participaciones rotan cada 5 segundos. Se conservan como máximo 40 participaciones, siempre incluyendo las tres mejores y completando con las más recientes. El botón «Borrar galería local» elimina todas las fotos guardadas. Una ventana privada o el borrado de datos del navegador puede eliminar la galería.

## Verificación

Ejecuta `node --test tests/*.test.js`, `node --check game.js`, `node --check christmas-objects.js` y `node --check arcade-audio.js`. Abre `visual-review.html` desde el servidor local para comparar todos los modelos interactivos sin iniciar la cámara. La rotación ahora se calcula por tiempo transcurrido, los destellos reutilizan una geometría compartida y la resolución WebGL se limita para cuidar los gráficos integrados. Se debe validar cámara USB, sonido, sensibilidad de colisiones y rendimiento con el computador, altavoces y pantalla de la feria.

## Licencias y atribución

El README del proyecto original declara “MIT License”, pero falta un archivo `LICENSE` formal. Confirma ese aviso antes del uso comercial y conserva la atribución a CollidingScopes. Los nuevos modelos procedurales y efectos son originales; las imágenes del taller y los personajes fueron generadas para este proyecto. La partitura y efectos de WebAudio se programaron aquí sin muestras externas. Revisa también las condiciones de Three.js y MediaPipe antes de distribuir el juego comercialmente.
