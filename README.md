# versos-ia

Programa de consola que recibe una **situación**, un **mundo** y **3 sentimientos**, y genera:

1. Un objeto JSON con los datos del mundo.
2. Un verso literario corto que evoca ese mundo imaginario (modelo de texto).
3. Un audio `.wav` con el verso narrado (modelo de voz).

Proyecto del taller "Mundos imaginarios (refuerzo)" de Node.js (SENA). Usa únicamente `process.argv`, módulos nativos (`fs`, `path`), `object-hash`, `async/await`, `fetch` y `process.loadEnvFile`.

---

## Requisitos

- Node.js **20.12 o superior** (`node -v`).
- npm y Git.
- Una clave gratuita de **Groq** (sirve para el texto y para la voz).
- Haber aceptado los términos del modelo de voz Orpheus en la consola de Groq.
- Un reproductor de audio que abra archivos `.wav`.

## Servicios elegidos

Combinación **Groq (texto) + Groq (voz)**: una sola clave. El modelo de voz solo habla inglés, por eso el verso se pide en inglés (`VERSO_IDIOMA=English`).

| Paso | Servicio | Modelo / URL | Clave | Límite gratuito |
|------|----------|--------------|-------|-----------------|
| Texto | Groq | `openai/gpt-oss-20b` · `https://api.groq.com/openai/v1/chat/completions` | `gsk_...` | 30 peticiones/minuto y 1.000/día |
| Voz | Groq Orpheus | `canopylabs/orpheus-v1-english` · `https://api.groq.com/openai/v1/audio/speech` | la misma `gsk_...` | Máximo 200 caracteres por petición; cuota de voz mucho menor que la de texto |

Enlaces:

- Groq, crear clave: https://console.groq.com/keys
- Groq, modelos: https://console.groq.com/docs/models
- Groq, límites: https://console.groq.com/docs/rate-limits
- Groq, documentación de Orpheus: https://console.groq.com/docs/text-to-speech
- Aceptar los términos de Orpheus: https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english

> **Voz en español (opcional):** `.env.example` trae comentadas las variables para Cloudflare Workers AI (Deepgram Aura-2 en español). `voz.js` detecta si la URL es de Groq o de Cloudflare y arma el cuerpo correcto en cada caso.

## Instalación

```bash
git clone <url-del-repositorio>
cd versos-ia
npm install
```

Copia el archivo de ejemplo y completa tu clave:

```bash
copy .env.example .env      # Windows
# cp .env.example .env      # Linux / macOS
```

Edita `.env`:

```env
TEXTO_API_KEY=tu_clave_de_groq
TEXTO_URL=https://api.groq.com/openai/v1/chat/completions
TEXTO_MODELO=openai/gpt-oss-20b
VOZ_API_KEY=tu_clave_de_groq
VOZ_URL=https://api.groq.com/openai/v1/audio/speech
VOZ_MODELO=canopylabs/orpheus-v1-english
VOZ_NOMBRE=hannah
VERSO_IDIOMA=English
```

> Nunca subas `.env` a Git. Ya está incluido en `.gitignore`.

## Uso

Las comillas son obligatorias para la situación y el mundo. No olvides el doble guion (`--`) después de `npm start`:

```bash
npm start -- "Una tormenta eléctrica amenaza la ciudad flotante" "Aerópolis, un archipiélago de islas que flotan sobre las nubes" nostalgia miedo esperanza
```

Salida esperada:

```text
Paso 1: mundo guardado en data/mundo_62ed257a.json
Paso 2: verso guardado en versos/mundo_62ed257a.txt
Paso 3: audio guardado en audios/mundo_62ed257a.wav
Listo. Escucha la carpeta audios/
```

Si ejecutas el mismo comando otra vez, no se gastan créditos:

```text
Paso 1: mundo guardado en data/mundo_62ed257a.json
Paso 2: el verso ya existía, no se llamó al modelo de texto.
Paso 3: el audio ya existía, no se llamó al modelo de voz.
Listo. Escucha la carpeta audios/
```

Ejemplo de verso generado (`versos/mundo_62ed257a.txt`):

```text
Storm drums over glassy sky islands,
old memories of sunlit tides whisper,
yet thunder's edge keeps the dream alive.
```

### Validaciones

El programa termina con `process.exitCode = 1` y un mensaje claro si:

- No llegan exactamente 5 argumentos.
- Algún argumento está vacío o solo tiene espacios.
- Los 3 sentimientos no son distintos (sin distinguir mayúsculas).

Ejemplo de mensaje:

```text
Deben llegar exactamente 5 argumentos (situación, mundo y 3 sentimientos) y llegaron 0.
Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>
```

## Estructura del proyecto

```text
versos-ia/
├── src/
│   ├── index.js      # orquesta los pasos 1 a 3 y traduce los errores
│   ├── mundo.js      # valida argumentos, crea/guarda/lee el JSON
│   ├── verso.js      # llama al modelo de texto y guarda el .txt
│   └── voz.js        # llama al modelo de voz y devuelve los bytes del audio
├── data/             # JSON generados (ignorado por Git)
├── versos/           # versos .txt (ignorado por Git)
├── audios/           # audios .wav (ignorado por Git)
├── evidencias/       # capturas y pruebas del taller
├── .env              # claves reales (ignorado por Git)
├── .env.example      # ejemplo sin claves (sí va a Git)
├── .gitignore
├── package.json
├── PROMPT.md
└── README.md
```

Las rutas se construyen desde la ubicación de cada archivo:

```js
const RUTA_DATA = path.join(__dirname, '..', 'data');
```

Así el programa funciona sin importar desde qué carpeta se ejecute.

## Cómo funciona

1. `index.js` carga `.env` con `process.loadEnvFile`.
2. `mundo.js` valida `process.argv.slice(2)`, calcula el id con `object-hash` sobre `{ situacion, mundo, sentimientos }` (sin `creadoEn`) y guarda `data/mundo_<id>.json`.
3. `index.js` **vuelve a leer el JSON desde el archivo** con `leerMundo` y lo envía a `escribirVerso`.
4. `verso.js` arma el mensaje de sistema con `VERSO_IDIOMA` (template literal), hace `fetch` con `AbortSignal.timeout(30000)`, valida `respuesta.ok`, revisa que el verso no llegue vacío, lo recorta si supera 200 caracteres y lo guarda en `versos/mundo_<id>.txt`.
5. `index.js` lee el verso **desde el `.txt`** y llama a `generarVoz`.
6. `voz.js` hace `fetch` con `AbortSignal.timeout(60000)`, convierte la respuesta con `Buffer.from(await respuesta.arrayBuffer())`, valida que los bytes no estén vacíos y que empiecen por `RIFF`, y `guardarVoz` los escribe **sin `'utf-8'`** en `audios/mundo_<id>.wav`.

### Mensaje de sistema

El mensaje de sistema pide al modelo:

- Un solo verso literario de 2 a 4 líneas, poesía y no una explicación ni un cuento.
- En el idioma de `VERSO_IDIOMA`.
- Máximo 180 caracteres (la voz admite hasta 200).
- Que evoque la situación y el mundo con imágenes y metáforas.
- Que exprese los 3 sentimientos con imágenes, sin enumerarlos.
- Sin título, markdown, comillas, corchetes, emojis ni notas, porque la voz lo leería todo.

### Errores controlados

| Situación | Estado / error | Mensaje |
|-----------|----------------|---------|
| Clave inválida | 401 / 403 | La API key no es válida. Revisa tu archivo `.env`. |
| Límite de uso | 402 / 429 | Superaste el límite gratuito. Espera un momento (incluye `retry-after` si existe). |
| Modelo o URL incorrectos | 404 / 410 | El modelo o la URL no existen. Revisa tu configuración. |
| Términos de Orpheus sin aceptar | 400 (`model_terms_required`) | Debes aceptar los términos del modelo de voz en la consola de Groq. |
| Petición rechazada | 400 | El servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres. |
| Sin conexión / URL mal escrita | `TypeError` | No se pudo conectar. Revisa tu internet o la URL. |
| Tiempo de espera | `TimeoutError` | El servicio tardó demasiado en responder. |

Las claves nunca se imprimen en consola ni en los mensajes de error.

## Ahorro de cuota

- Si `versos/mundo_<id>.txt` existe, **no** se llama al modelo de texto.
- Si `audios/mundo_<id>.wav` existe, **no** se llama al modelo de voz.
- El id es estable porque no incluye `creadoEn`; los mismos datos siempre producen el mismo id.
- Si un paso falla, los archivos de los pasos anteriores se conservan y la siguiente ejecución continúa desde donde quedó (ver `evidencias/04-mundo2-verso-guardado-audio-pendiente.txt`).

## Publicación y experimento con `.gitignore`

Comprobación sin publicar:

```bash
npm publish --dry-run
```

Resultado con `.gitignore`: el paquete incluye `src/`, `README.md`, `PROMPT.md`, `package.json`, `.env.example` y `evidencias/`. **No** aparecen `.env`, `data/`, `versos/` ni `audios/`.

Experimento obligatorio: al renombrar `.gitignore` a `.gitignore.off`, `npm publish --dry-run` incluye archivos que deberían ser privados: aparece `.env` (con la clave real de Groq) y también los JSON de `data/` y los versos de `versos/`. Esto es peligroso porque npm usa `.gitignore` como lista de exclusión cuando no existe un `.npmignore`: sin `.gitignore`, una publicación real subiría la clave al registro público de npm, donde cualquiera podría descargarla y gastar la cuota o usar la cuenta. Después del experimento se restauró el nombre `.gitignore`. Las salidas están en `evidencias/08-dry-run-con-gitignore.txt` y `evidencias/13-dry-run-sin-gitignore.txt`.

## Preguntas de reflexión

**¿Por qué el id se calcula sin la fecha? ¿Qué pasaría si la incluyeras?**
Porque el id debe identificar los mismos datos de entrada. Si incluyera `creadoEn`, cada ejecución daría un id distinto, se crearían archivos nuevos cada vez y nunca se reutilizarían el verso ni el audio: cada comando repetido gastaría cuota de texto y de voz.

**¿Por qué el idioma del verso debe coincidir con el idioma de la voz?**
Porque el modelo de voz solo sabe pronunciar el idioma con el que fue entrenado. Orpheus habla inglés: si recibe un verso en español, lo lee con reglas de pronunciación del inglés, con acento muy marcado, palabras deformadas y partes casi ininteligibles. Por eso `VERSO_IDIOMA=English` va con Orpheus y `español` con Aura-2 de Cloudflare.

**¿Qué diferencia hay entre una respuesta JSON de texto y una respuesta con los bytes de un audio? ¿Qué es base64?**
Una respuesta JSON es texto estructurado que se lee con `respuesta.json()` y se recorre por propiedades (`datos.choices[0].message.content`). Un audio son bytes binarios que se leen con `respuesta.arrayBuffer()` y se guardan tal cual. Base64 es una forma de escribir bytes usando solo letras, números, `+` y `/`, para poder meterlos dentro de un JSON; se decodifica con `Buffer.from(texto, 'base64')`.

**¿Qué pasaría si guardas el audio con `'utf-8'`? ¿Por qué?**
El archivo quedaría dañado y no se reproduciría, o sonaría como ruido. Con `'utf-8'` Node trata los bytes como texto y reemplaza los valores que no son caracteres válidos, así que el WAV deja de tener los bytes originales. Por eso el `Buffer` se escribe sin codificación.

**¿Qué pasos consumen cuota gratuita y cómo evitaste repetirlos?**
Consumen cuota la llamada al modelo de texto y la llamada al modelo de voz (la de voz es la más limitada). Se evitan con `fs.existsSync`: si el `.txt` existe se reutiliza su contenido y si el `.wav` existe no se vuelve a pedir. El id estable hace que el mismo comando apunte siempre a los mismos archivos.

**Si usaste IA: ¿qué fue lo más difícil de pedirle y qué parte tuviste que corregir tú?**
Ver `PROMPT.md`.

## Evidencias

La carpeta `evidencias/` contiene las salidas de texto de las pruebas (validaciones, errores provocados, ejecuciones, `npm publish --dry-run` con y sin `.gitignore` y `git ls-files`) y la lista de capturas de pantalla que se toman desde el equipo.

## Autor

Juan Diego — SENA. Licencia MIT.
