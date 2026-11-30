# PROMPT.md — Cómo construí `versos-ia`

## A. Declaración

**Usé IA: sí.** La usé como apoyo para revisar el código que ya tenía en `src/`, encontrar por qué no se generaba el audio, ordenar los commits y escribir la documentación. Después estudié el código para poder explicarlo en la sustentación.

## B. Herramienta y modelo

- Herramienta: **Claude Code** (app de escritorio de Claude, pestaña Code).
- Modelo: **Claude Opus 5.5** (noviembre de 2026).
- Entorno: Windows 11, Node.js 24.15.0, npm 11.12.1, Git 2.53.0.

<!-- POR COMPLETAR: si la primera versión de src/ la hiciste con otra herramienta (por ejemplo OpenCode, como en mundos-ia), escríbelo aquí. -->

## C. Prompt inicial (literal)

```text
hazme esto recuerda que lo tienes que hacer como si fuera mio mira mis archivos de node y mira como trabajo y hazlo despues lo estudiamos
```

Junto con ese mensaje pegué el enunciado completo del taller "Mundos imaginarios (refuerzo)" (secciones 1 a 9 de la guía).

## D. Prompts siguientes

### 1. Revisión del proyecto y del error de voz (respuesta al prompt inicial)

**Respuesta de la IA:** revisó mis proyectos anteriores (`mundos-ia`) para seguir mi forma de trabajar (CommonJS, comentarios `// paso N:`, función `mensajeDeError` en `index.js`, evidencias en `.txt`). Ejecutó el programa y el paso 3 falló con un 400. Leyó el cuerpo de la respuesta y encontró que Groq exige aceptar los términos del modelo Orpheus.

**Qué hice:** acepté los términos del modelo en la consola de Groq y volví a ejecutar el programa. Como el JSON y el verso ya existían, solo se llamó al modelo de voz.

<!-- POR COMPLETAR: escribe aquí al menos 2 prompts más que le hagas a la IA mientras estudias el código (por ejemplo: "explícame paso a paso voz.js", "cómo hago que reciba 5 sentimientos"), qué te respondió y qué hiciste con la respuesta. -->

## E. Cambios sobre lo que entregó la IA

1. **Mensaje claro cuando faltan los términos del modelo de voz.** Antes el error 400 decía "revisa el modelo, la voz o que el verso no supere los 200 caracteres", y el verso solo tenía 120. En `voz.js` se lee el cuerpo del error y se marca `error.faltanTerminos`; `index.js` muestra el enlace para aceptarlos.
2. **Limpiar los espacios al final de cada línea del verso.** El modelo devolvía líneas terminadas en dos espacios (salto de línea de markdown). Se agregó en `verso.js` un `split('\n')` + `trim()` por línea.
3. **Sentimientos en minúsculas antes de calcular el id.** Así `Miedo` y `miedo` producen el mismo id y se reutilizan los archivos.

<!-- POR COMPLETAR: el taller pide cambios que hiciste TÚ. Revisa estos tres, cambia o agrega los tuyos (por ejemplo, si cambias la voz, el mensaje de sistema o un mensaje de error). -->

## F. Una línea de código que no entendía al principio

```js
if (bytes.toString('ascii', 0, 4) !== 'RIFF') {
```

Todo archivo WAV empieza con las letras `RIFF` en sus primeros 4 bytes. Esta línea toma los bytes 0 a 3 del audio, los convierte en texto y revisa si dicen `RIFF`. Si no, lo que llegó no es un audio (por ejemplo, un JSON de error), y el programa lanza un error en lugar de guardar un archivo dañado.

<!-- Reescríbela con tus propias palabras cuando la estudies. -->

## G. Un error y cómo lo resolví

**Mensaje del programa (antes del cambio):**

```text
Error: el servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.
```

**Respuesta real de Groq (estado 400):**

```text
The model `canopylabs/orpheus-v1-english` requires terms acceptance. Please have the org admin accept the terms at https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english
code: model_terms_required
```

**Causa:** la clave era correcta y el verso medía 120 caracteres, pero el modelo de voz Orpheus exige aceptar sus términos una vez en la consola de Groq.

**Solución:** acepté los términos en el enlace del mensaje. Además, el programa ahora reconoce ese caso y muestra: `Error: debes aceptar los términos del modelo de voz en la consola de Groq (...)` (evidencia en `evidencias/11-error-400-terminos-voz.txt`). Como el verso ya estaba guardado, la siguiente ejecución continuó desde el paso 3 sin gastar cuota de texto.
