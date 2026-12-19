# Revisión general de fluidez

## Cambios de esta pasada

- La estela de la mano conserva su brillo y su duración de 350 ms. CSS anima su desvanecimiento y el navegador la retira al terminar; el bucle WebGL ya no recorre ni actualiza cada trazo en todos los cuadros.
- Los objetos activos se compactan en el mismo arreglo, sin generar otro arreglo por cuadro. El límite de 18 objetos del frenesí se consulta directamente.
- La geometría visible se recalcula al cambiar el tamaño de pantalla y se reutiliza entre cuadros, sin alterar la conversión entre la mano y las colisiones.
- Las partículas conservan sus posiciones, número y colores. Sus matrices siguen actualizándose para el movimiento; el buffer de color solo se vuelve a subir cuando cambian los colores de sus posiciones.
- MediaPipe conserva la frecuencia completa durante el juego y la cuenta regresiva. En menú, resultados y galería, procesa como máximo unas 12 muestras por segundo; una pestaña oculta deja de enviar imágenes.
- El podio renueva sus enlaces firmados cada 30 minutos mientras está visible, antes de que venza su hora de validez. Las fotos continúan en el bucket privado.

## Observaciones y prioridades siguientes

1. El perfil integrado `?perf=1` separa tiempos de cámara, lanzamiento, actualización, colisión, UI, audio y renderizado. Hay que registrar esos datos en el Mac de la feria durante una partida normal y ambos frenesíes. Sin esa medición no se puede afirmar una ganancia concreta de FPS.
2. Los modelos 3D usan geometrías y materiales compartidos, pero cada pieza produce una llamada de dibujo. Si el perfil muestra que WebGL domina el tiempo, evaluar instancias por tipo de ficha. Es un cambio más amplio y requiere validar visualmente cada modelo y el orden de transparencia.
3. Las seis escenas suman aproximadamente 3,3 MB. Conviene comparar su decodificación y la transición entre escenas en el equipo de la feria. Una conversión a formatos más compactos debe verificarse visualmente antes de reemplazar los originales.
4. El sistema de voz del navegador depende de la voz instalada en el Mac. Comprobar volumen, latencia y claridad con los altavoces reales; no cambiar la voz actual sin esa prueba.

## Verificación realizada

- `node --test tests/*.test.js`: 17 pruebas aprobadas.
- `node --check game.js`: sintaxis válida.
- Chrome local a 1920 × 1080 con cámara simulada: pantalla inicial revisada, frenesí de mitad de partida ejecutado con objetos y partículas activos, sin excepciones de JavaScript. La estela se retiró al terminar su animación o su temporizador de respaldo. Esta prueba no representa los FPS del equipo de la feria.
- Pendiente en el Mac de la feria: medir FPS y percentil 95 de cuadros con `?perf=1`, comprobar trayectorias de mano lentas y rápidas, frenesíes, pantalla completa, seis escenarios, sonidos y podio abierto por más de una hora.
