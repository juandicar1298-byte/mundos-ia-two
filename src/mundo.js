// mundo.js
// Responsabilidad: validar los argumentos, crear el objeto del mundo,
// guardarlo como JSON y volver a leerlo desde el archivo.

const fs = require('fs');
const path = require('path');
const objectHash = require('object-hash');

// Las rutas se construyen desde la ubicación de este archivo,
// no desde la carpeta donde se ejecuta el comando.
const RUTA_DATA = path.join(__dirname, '..', 'data');

const USO =
  'Uso: npm start -- "<situación>" "<mundo>" <sentimiento1> <sentimiento2> <sentimiento3>';

// paso 1: validar que lleguen exactamente 5 argumentos, sin vacíos
// y con los 3 sentimientos distintos (sin distinguir mayúsculas).
function validarArgumentos(args) {
  if (args.length !== 5) {
    throw new Error(
      `Deben llegar exactamente 5 argumentos (situación, mundo y 3 sentimientos) y llegaron ${args.length}.\n${USO}`
    );
  }

  for (let i = 0; i < args.length; i++) {
    if (args[i].trim() === '') {
      throw new Error(`El argumento ${i + 1} está vacío o solo tiene espacios.\n${USO}`);
    }
  }

  const sentimientos = args.slice(2).map((sentimiento) => sentimiento.trim().toLowerCase());
  const sentimientosUnicos = new Set(sentimientos);
  if (sentimientosUnicos.size !== 3) {
    throw new Error(`Los 3 sentimientos deben ser distintos (sin distinguir mayúsculas).\n${USO}`);
  }
}

// paso 2: crear el objeto JSON con id, situación, mundo, sentimientos y fecha.
function crearMundo(args) {
  validarArgumentos(args);

  const situacion = args[0].trim();
  const mundo = args[1].trim();
  // Guardamos los sentimientos en minúsculas para que el id no cambie
  // si se escriben con mayúsculas.
  const sentimientos = args.slice(2).map((sentimiento) => sentimiento.trim().toLowerCase());

  // El id se calcula SIN creadoEn: los mismos datos deben dar siempre el mismo id.
  const id = objectHash({ situacion, mundo, sentimientos }).slice(0, 8);

  return {
    id,
    situacion,
    mundo,
    sentimientos,
    creadoEn: new Date().toISOString(),
  };
}

// paso 3: guardar el objeto en data/mundo_<id>.json.
function guardarMundo(mundo) {
  fs.mkdirSync(RUTA_DATA, { recursive: true });
  const ruta = rutaJson(mundo.id);
  fs.writeFileSync(ruta, JSON.stringify(mundo, null, 2));
  return ruta;
}

// paso 4: leer el archivo JSON y convertirlo en un objeto de JavaScript.
function leerMundo(ruta) {
  const contenido = fs.readFileSync(ruta, 'utf-8');
  return JSON.parse(contenido);
}

// Ruta del JSON de un mundo, reutilizada por index.js.
function rutaJson(id) {
  return path.join(RUTA_DATA, `mundo_${id}.json`);
}

module.exports = {
  crearMundo,
  guardarMundo,
  leerMundo,
  rutaJson,
  RUTA_DATA,
};
