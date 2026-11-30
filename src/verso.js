// verso.js
// Responsabilidad: enviar el mundo guardado a un modelo de lenguaje y
// guardar el verso en versos/mundo_<id>.txt.

const fs = require('fs');
const path = require('path');

const RUTA_VERSOS = path.join(__dirname, '..', 'versos');

// paso 1: construir el mensaje de sistema con el idioma configurado.
function mensajeSistema() {
  const idioma = (process.env.VERSO_IDIOMA || 'español').trim();

  return [
    'Eres un poeta que escribe versos para las pantallas de carga de un videojuego.',
    `Escribe un solo verso literario de 2 a 4 líneas en ${idioma}.`,
    'Debe ser poesía, no una explicación ni un cuento.',
    'Máximo 180 caracteres en total, contando espacios y saltos de línea.',
    'Evoca la situación y el mundo con imágenes y metáforas.',
    'Expresa los tres sentimientos con imágenes; no los enumeres como una lista.',
    'No incluyas título, markdown, comillas, corchetes, emojis ni notas aclaratorias.',
    'Responde únicamente con el verso.',
  ].join(' ');
}

// paso 2: consultar el modelo de texto con fetch y devolver el verso limpio.
async function escribirVerso(mundo) {
  const apiKey = (process.env.TEXTO_API_KEY || '').trim();
  const url = (process.env.TEXTO_URL || '').trim();
  const modelo = (process.env.TEXTO_MODELO || '').trim();

  if (apiKey === '' || apiKey.startsWith('pega')) {
    throw new Error('Falta TEXTO_API_KEY en el archivo .env. Copia .env.example y escribe tu clave.');
  }
  if (url === '' || modelo === '') {
    throw new Error('Falta TEXTO_URL o TEXTO_MODELO en el archivo .env. Revisa tu configuración.');
  }

  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelo,
      messages: [
        { role: 'system', content: mensajeSistema() },
        // El mensaje del usuario es el contenido del JSON guardado.
        { role: 'user', content: JSON.stringify(mundo) },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  // paso 3: validar el estado HTTP. index.js traduce el código a un mensaje en español.
  if (!respuesta.ok) {
    const error = new Error(`HTTP ${respuesta.status}`);
    error.status = respuesta.status;
    error.retryAfter = respuesta.headers.get('retry-after');
    throw error;
  }

  const datos = await respuesta.json();
  const eleccion = datos && datos.choices && datos.choices[0];
  const texto = eleccion && eleccion.message && eleccion.message.content;

  // paso 4: validar que la respuesta no llegue vacía.
  if (!texto || texto.trim() === '') {
    throw new Error('El modelo de texto devolvió una respuesta vacía.');
  }

  // paso 5: limpiar markdown y comillas que la voz leería mal.
  let verso = texto.trim();
  verso = verso.replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/, '').trim();
  verso = verso.replace(/^["'“”«»]+|["'“”«»]+$/g, '').trim();
  // Quitar los espacios sobrantes al final de cada línea.
  verso = verso
    .split('\n')
    .map((linea) => linea.trim())
    .join('\n');

  // paso 6: recortar si supera los 200 caracteres (límite del servicio de voz).
  if (verso.length > 200) {
    const corte = verso.lastIndexOf('\n', 200);
    verso = corte > 0 ? verso.slice(0, corte).trim() : verso.slice(0, 200).trim();
    console.warn('Aviso: el verso superaba 200 caracteres y fue recortado.');
  }

  return verso;
}

// paso 7: guardar el verso en versos/mundo_<id>.txt.
function guardarVerso(id, verso) {
  fs.mkdirSync(RUTA_VERSOS, { recursive: true });
  const ruta = rutaVerso(id);
  fs.writeFileSync(ruta, verso, 'utf-8');
  return ruta;
}

function rutaVerso(id) {
  return path.join(RUTA_VERSOS, `mundo_${id}.txt`);
}

module.exports = {
  escribirVerso,
  guardarVerso,
  rutaVerso,
  RUTA_VERSOS,
};
