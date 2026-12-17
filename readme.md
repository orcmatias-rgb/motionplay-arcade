# MotionPlay Arcade · Christmas Rescue

Primera versión navideña basada en [Fruit Ninja de CollidingScopes](https://github.com/collidingScopes/fruit-ninja). Conserva su seguimiento de manos con MediaPipe, lanzamiento, colisiones, partículas y sistema de vidas. La interfaz está en español de Chile.

## Ejecutar

Sirve el directorio por HTTP local, por ejemplo `python3 -m http.server 8000`, y abre `http://localhost:8000` en Chrome. Concede acceso a la cámara. Se requiere conexión a internet para cargar Three.js y MediaPipe desde CDN. La cámara necesita un contexto seguro (`localhost` o HTTPS).

## Contenido de esta etapa

- Seis objetos positivos tridimensionales hechos con geometría original: regalo, esfera, bastón, estrella, campana y regalo dorado.
- Carbón travieso como objeto negativo. Al tocarlo, resta 50 puntos, con aviso visible. Si cae, no quita una vida.
- Puntos iniciales por objeto: 10, 15, 20, 50 o 100. Siguen siendo constantes en `christmas-objects.js`.
- Taller navideño original en `workshop.svg`, nieve y luces animadas, cámara en esquina e identidad MotionPlay Arcade.
- Cuenta regresiva visual y sonora de 3, 2, 1 antes de cada partida.
- Efectos originales sintetizados con Web Audio para rescates y carbón, con destellos y partículas mejoradas.

## Verificación

`node --check game.js` y `node --check christmas-objects.js` comprueban sintaxis. No hay suite de pruebas automatizadas en el proyecto original. La prueba física con cámara USB y pantalla externa debe hacerse en el equipo de la feria; el entorno de desarrollo no dispone de esa cámara.

## Licencias y atribución

El README del proyecto original declara “MIT License”, pero el repositorio no incluye archivo `LICENSE` con el texto y titular formales. Antes de usarlo comercialmente, se debe obtener o confirmar ese aviso de licencia y conservarlo. Esta versión conserva la atribución a CollidingScopes en la interfaz. El SVG y los modelos procedurales añadidos son originales; no se incorporaron imágenes, música ni modelos externos. Las bibliotecas Three.js y MediaPipe se cargan de CDN y sus condiciones deben revisarse antes de distribuir una versión comercial.
