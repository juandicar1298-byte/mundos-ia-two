# Evidencias del taller `versos-ia`

Esta carpeta reúne las salidas de texto de las pruebas y la lista de capturas de pantalla que se toman desde el equipo donde se ejecutó el programa.

## Mundos generados

| Mundo | id | Sentimientos | Archivos |
|-------|----|--------------|----------|
| Aerópolis (tormenta eléctrica) | `62ed257a` | nostalgia, miedo, esperanza | `data/mundo_62ed257a.json`, `versos/mundo_62ed257a.txt`, `audios/mundo_62ed257a.wav` |
| Umbra (eclipse eterno) | `1741c97d` | soledad, asombro, valentía | `data/mundo_1741c97d.json`, `versos/mundo_1741c97d.txt`, `audios/mundo_1741c97d.wav` |

Comandos:

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
npm start -- "Un eclipse eterno congela los mares de cristal" "Umbra, un reino subterráneo iluminado por hongos que cantan" soledad asombro valentía
```

## Archivos de texto incluidos

| Archivo | Contenido |
|---------|-----------|
| `01-validacion-cantidad-argumentos.txt` | Error por no enviar los 5 argumentos y ejemplo de uso. |
| `02-validacion-argumento-vacio.txt` | Error por un argumento con solo espacios. |
| `03-validacion-sentimientos-repetidos.txt` | Error por sentimientos repetidos (`Miedo` y `miedo`). |
| `04-mundo2-verso-guardado-audio-pendiente.txt` | Resultado parcial: el verso se guarda aunque falle la voz. |
| `05-ejecucion-mundo1-completa.txt` | Ejecución del mundo Aerópolis hasta el audio. |
| `06-ejecucion-mundo2-continua.txt` | Mundo Umbra: continúa desde el paso 3 sin volver a pedir el verso. |
| `07-segunda-ejecucion-reutiliza.txt` | Mismo comando otra vez: no llama a ninguna API. |
| `08-dry-run-con-gitignore.txt` | `npm publish --dry-run` con `.gitignore`: no aparecen `.env`, `data/`, `versos/` ni `audios/`. |
| `09-error-401-clave-invalida.txt` | Clave alterada a propósito. |
| `10-error-404-modelo-inexistente.txt` | Nombre del modelo alterado a propósito. |
| `11-error-400-terminos-voz.txt` | Groq rechaza la voz porque faltaba aceptar los términos de Orpheus. |
| `12-error-sin-conexion-url.txt` | URL del texto mal escrita (`TypeError` de `fetch`). |
| `13-dry-run-sin-gitignore.txt` | `npm publish --dry-run` con `.gitignore.off`: aparece `.env`. |
| `14-git-ls-files.txt` | Archivos versionados: `.env` no aparece. |

## Capturas de pantalla

1. Ejecución completa de los dos mundos (comando y salida en consola).
2. Archivos generados de cada mundo: JSON, verso y audio (explorador mostrando tamaño y duración del `.wav`).
3. Segunda ejecución del mismo comando, donde se reutilizan los archivos.
4. Tres errores provocados con su mensaje en español (401, 404 y sin conexión).
5. `npm publish --dry-run` con y sin `.gitignore`.
6. `git ls-files` mostrando que `.env` no está en el repositorio.

Los audios de los dos mundos se copian a `evidencias/audios/`.

> Las capturas deben hacerse en el equipo del aprendiz y no deben mostrar el contenido de `.env`.
