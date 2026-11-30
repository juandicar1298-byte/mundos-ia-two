// index.js
// Responsabilidad: orquestar los tres pasos, reutilizar los archivos que ya
// existen y mostrar errores claros en español.

const fs = require('fs');
const path = require('path');

const { crearMundo, guardarMundo, leerMundo, rutaJson } = require('./mundo');
const { escribirVerso, guardarVerso, rutaVerso } = require('./verso');
const { generarVoz, guardarVoz, rutaAudio } = require('./voz');

// paso 0: cargar las variables del archivo .env (Node 20.12 o superior).
const RUTA_ENV = path.join(__dirname, '..', '.env');
try {
  process.loadEnvFile(RUTA_ENV);
} catch (error) {
  console.warn('Aviso: no se encontró el archivo .env; se usarán las variables del sistema.');
}

// Traduce los errores técnicos a mensajes comprensibles, sin mostrar claves.
function mensajeDeError(error) {
  if (error.name === 'TimeoutError') {
    return 'Error: el servicio tardó demasiado en responder. Intenta de nuevo más tarde.';
  }
  if (error instanceof TypeError) {
    return 'Error: no se pudo conectar. Revisa tu internet o la URL.';
  }
  if (error.status === 401 || error.status === 403) {
    return 'Error: la API key no es válida. Revisa tu archivo .env.';
  }
  if (error.status === 402 || error.status === 429) {
    let mensaje = 'Error: superaste el límite gratuito. Espera un momento';
    if (error.retryAfter) {
      mensaje += ` (reintenta en ${error.retryAfter} segundos)`;
    }
    return mensaje + '.';
  }
  if (error.status === 404 || error.status === 410) {
    return 'Error: el modelo o la URL no existen. Revisa tu configuración.';
  }
  if (error.status === 400 && error.faltanTerminos) {
    return 'Error: debes aceptar los términos del modelo de voz en la consola de Groq (https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english).';
  }
  if (error.status === 400) {
    return 'Error: el servicio rechazó la petición. Revisa el modelo, la voz o que el verso no supere los 200 caracteres.';
  }
  if (error.status) {
    return `Error: el servicio respondió con estado ${error.status}. Intenta de nuevo.`;
  }
  return 'Error: ' + error.message;
}

async function main() {
  // paso 1: validar los argumentos y crear el objeto del mundo.
  let mundo;
  try {
    mundo = crearMundo(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  const id = mundo.id;

  try {
    // paso 2: guardar el objeto en data/mundo_<id>.json.
    const rutaDelJson = guardarMundo(mundo);
    console.log(`Paso 1: mundo guardado en data/mundo_${id}.json`);

    // paso 3: si el .txt no existe, leer el JSON guardado y pedir el verso.
    const rutaTxt = rutaVerso(id);
    if (fs.existsSync(rutaTxt)) {
      console.log('Paso 2: el verso ya existía, no se llamó al modelo de texto.');
    } else {
      const mundoLeido = leerMundo(rutaDelJson); // se consulta el archivo, no la memoria
      const verso = await escribirVerso(mundoLeido);
      guardarVerso(id, verso);
      console.log(`Paso 2: verso guardado en versos/mundo_${id}.txt`);
    }

    // paso 4: si el audio no existe, leer el verso del .txt y generar la voz.
    const rutaWav = rutaAudio(id);
    if (fs.existsSync(rutaWav)) {
      console.log('Paso 3: el audio ya existía, no se llamó al modelo de voz.');
    } else {
      const versoLeido = fs.readFileSync(rutaTxt, 'utf-8'); // se envía el verso guardado
      const bytes = await generarVoz(versoLeido);
      guardarVoz(id, bytes);
      console.log(`Paso 3: audio guardado en audios/mundo_${id}.wav`);
    }

    console.log('Listo. Escucha la carpeta audios/');
  } catch (error) {
    console.error(mensajeDeError(error));
    process.exitCode = 1;
  }
}

main();
