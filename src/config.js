// Parámetros globales del juego. Unidades: metros, segundos, radianes, milisegundos (tweens).

export const FISICA = {
  gravedad: -9.8,
  paso: 1 / 120,
  subpasosMax: 10,
};

export const PARTIDA = {
  semilla: 2026, // misma semilla → misma secuencia de hoyos
};

export const TERRENO = {
  tamano: 30,
  segmentos: 90,
  rejilla: 7, // mapa de alturas de 7×7 celdas
  // Cada hoyo elige una amplitud y una altura media; las alturas interiores
  // quedan en [media - amplitud, media + amplitud].
  amplitudMin: 0.6,
  amplitudMax: 1.8,
  desnivelMax: 0.8, // altura media en [-desnivelMax, desnivelMax]
  alturaBorde: 2, // el anillo exterior supera al relieve interior en esta altura
  variacionBorde: 0.5,
  radioLlano: 3, // zona llana alrededor de salida y hoyo
  limiteJuego: 7, // salida y hoyo dentro de [-limite, limite]
  distanciaMin: 12, // entre salida y hoyo
  distanciaMax: 20,
  friccion: 0.8,
  restitucion: 0.2,
  rodadura: 0.2,
};

export const BOLA = {
  radio: 0.15,
  masa: 0.045,
  friccion: 0.6,
  restitucion: 0.3,
  rodadura: 0.2,
  amortiguacionLineal: 0.3,
  amortiguacionAngular: 0.3,
};

export const HOYO = {
  radio: 0.3,
  alturaMastil: 1.6,
  velocidadMaxEntrada: 3,
};

export const PALO = {
  largo: 1.1,
  anguloAtrasMax: 0.9,
  anguloSeguimiento: -0.4,
};

// Duraciones (ms) de las animaciones con tween.js.
export const ANIMACION = {
  golpe: 900,
  caidaBola: 400,
  aparicionBola: 500,
  escalaHoyo: 400,
  bajarBandera: 400,
  subirBandera: 900,
  girarBandera: 1300,
  cambioTerreno: 1800,
  transicionCamara: 1200,
  escalaInvisible: 0.001, // escala 0 exacta da matrices no invertibles
};

export const CONTROL = {
  velocidadGiro: 1.2,
  velocidadCarga: 0.7,
  margenSoltar: 0.1, // s que el espacio debe seguir suelto para golpear
  rapidezMaxima: 13,
  umbralParada: 0.08,
  tiempoParada: 0.4,
};

export const CAMARA = {
  fov: 50,
  // Posición respecto a la bola para un tiro hacia -Z; se gira según la dirección de tiro.
  desplazamiento: { x: 2.5, y: 1.6, z: 4 },
  alturaMinimaSuelo: 0.6, // la cámara nunca baja de esta altura sobre el terreno
  distanciaMin: 2,
  distanciaMax: 15,
};

export const COLORES = {
  cieloArriba: "#6fb7e8",
  cieloHorizonte: "#d9eef7",
  // Paleta del terreno según la altura relativa (0 = mínimo interior, 1 = máximo).
  paletaTerreno: [
    { altura: 0, color: 0x2f6b2a }, // verde oscuro
    { altura: 0.5, color: 0x5fae45 }, // verde vivo
    { altura: 1, color: 0xc2b25a }, // ocre
    { altura: 1.6, color: 0x8a7d6b }, // roca (bordes)
  ],
  green: 0x9be07a,
  bola: 0xffffff,
  hoyo: 0x111111,
  mastil: 0xeeeeee,
  bandera: 0xe63946,
  varilla: 0x9aa0a6,
  cabeza: 0x333333,
  flecha: 0xffffff,
};
