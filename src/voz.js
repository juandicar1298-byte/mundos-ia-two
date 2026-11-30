// voz.js
// Responsabilidad: enviar el verso al modelo de texto a voz y devolver
// los bytes del audio para que index.js los guarde.

const fs = require('fs');
const path = require('path');

const RUTA_AUDIOS = path.join(__dirname, '..', 'audios');

// paso 1: pedir el audio al servicio de voz y obtener sus bytes.
async function generarVoz(verso) {
  const apiKey = (process.env.VOZ_API_KEY || process.env.TEXTO_API_KEY || '').trim();
  const url = (process.env.VOZ_URL || '').trim();
  const modelo = (process.env.VOZ_MODELO || '').trim();
  const nombre = (process.env.VOZ_NOMBRE || 'hannah').trim();

  if (apiKey === '' || apiKey.startsWith('pega')) {
    throw new Error('Falta VOZ_API_KEY en el archivo .env. Copia .env.example y escribe tu clave.');
  }
  if (url === '') {
    throw new Error('Falta VOZ_URL en el archivo .env. Revisa tu configuración.');
  }

  // Groq y Cloudflare usan cuerpos distintos.
  const esGroq = url.includes('groq.com');
  const cuerpo = esGroq
    ? { model: modelo, input: verso, voice: nombre, response_format: 'wav' }
    : { text: verso, speaker: nombre, encoding: 'linear16', container: 'wav' };

  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60000), // generar audio puede tardar más que generar texto
  });

  // paso 2: validar el estado HTTP.
  if (!respuesta.ok) {
    const error = new Error(`HTTP ${respuesta.status}`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    // Groq responde 400 si no se aceptaron los términos del modelo de voz.
    const detalle = await respuesta.text();
    error.faltanTerminos = detalle.includes('terms');
    throw error;
  }

  // paso 3: obtener los bytes. Normalmente llegan directamente;
  // si llega un JSON, el audio puede venir como texto en base64.
  const tipo = respuesta.headers.get('content-type') || '';
  let bytes;

  if (tipo.includes('application/json')) {
    const datos = await respuesta.json();
    let base64 = '';

    if (typeof datos.result === 'string') {
      base64 = datos.result;
    } else if (datos.result && typeof datos.result.audio === 'string') {
      base64 = datos.result.audio;
    } else if (typeof datos.audio === 'string') {
      base64 = datos.audio;
    }

    if (base64 === '') {
      throw new Error(
        `El servicio de voz devolvió un JSON sin audio en base64: ${JSON.stringify(datos).slice(0, 200)}`
      );
    }

    bytes = Buffer.from(base64, 'base64');
  } else {
    bytes = Buffer.from(await respuesta.arrayBuffer());
  }

  // paso 4: validar que el audio no llegue vacío y que sea un WAV.
  if (!bytes || bytes.length === 0) {
    throw new Error('El modelo de voz devolvió un audio vacío.');
  }
  if (bytes.toString('ascii', 0, 4) !== 'RIFF') {
    throw new Error('El servicio de voz no devolvió un WAV válido (no empieza por RIFF).');
  }

  return bytes;
}

// paso 5: guardar los bytes tal cual, SIN 'utf-8', en audios/mundo_<id>.wav.
function guardarVoz(id, bytes) {
  fs.mkdirSync(RUTA_AUDIOS, { recursive: true });
  const ruta = rutaAudio(id);
  fs.writeFileSync(ruta, bytes);
  return ruta;
}

function rutaAudio(id) {
  return path.join(RUTA_AUDIOS, `mundo_${id}.wav`);
}

module.exports = {
  generarVoz,
  guardarVoz,
  rutaAudio,
  RUTA_AUDIOS,
};
