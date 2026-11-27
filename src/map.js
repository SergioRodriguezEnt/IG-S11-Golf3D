// Generación de mapas: rejilla aleatoria de alturas interpolada con Catmull-Rom bicúbica.
// Módulo de cálculo puro (sin three.js ni física).
import { TERRENO } from "./config";

const CELDAS = TERRENO.rejilla;
const ULTIMA_CELDA = CELDAS - 1;
const MITAD = TERRENO.tamano / 2;
const LADO_CELDA = TERRENO.tamano / CELDAS;

const limitar = (valor, minimo, maximo) =>
  Math.min(Math.max(valor, minimo), maximo);
const mezclar = (desde, hasta, factor) => desde + (hasta - desde) * factor;
const aleatorioEntre = (aleatorio, minimo, maximo) =>
  mezclar(minimo, maximo, aleatorio());

// Generador pseudoaleatorio con semilla (mulberry32): devuelve números en [0, 1).
export function crearAleatorio(semilla) {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mezcla = estado;
    mezcla = Math.imul(mezcla ^ (mezcla >>> 15), mezcla | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> 7), mezcla | 61);
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296;
  };
}

// Transición suave (smoothstep) de 0 a 1 cuando valor pasa de inicio a fin.
function suavizado(inicio, fin, valor) {
  const progreso = limitar((valor - inicio) / (fin - inicio), 0, 1);
  return progreso * progreso * (3 - 2 * progreso);
}

// 0 en el centro, 1 a partir de radioLlano.
export function factorLlano(x, z, centro) {
  const distancia = Math.hypot(x - centro.x, z - centro.z);
  return suavizado(TERRENO.radioLlano * 0.3, TERRENO.radioLlano, distancia);
}

function puntoAleatorio(aleatorio) {
  const limite = TERRENO.limiteJuego;
  return {
    x: aleatorioEntre(aleatorio, -limite, limite),
    z: aleatorioEntre(aleatorio, -limite, limite),
  };
}

// Mapa = alturas de la rejilla (anillo exterior elevado) + salida y hoyo, junto con la
// altura media y la amplitud del relieve (para colorear por altura).
export function generarMapa(aleatorio) {
  const amplitud = aleatorioEntre(
    aleatorio,
    TERRENO.amplitudMin,
    TERRENO.amplitudMax
  );
  const media = aleatorioEntre(
    aleatorio,
    -TERRENO.desnivelMax,
    TERRENO.desnivelMax
  );
  const alturaBorde = media + amplitud + TERRENO.alturaBorde;

  const alturas = [];
  for (let fila = 0; fila < CELDAS; fila++) {
    const valores = [];
    for (let columna = 0; columna < CELDAS; columna++) {
      const esBorde = [fila, columna].some(
        (indice) => indice === 0 || indice === ULTIMA_CELDA
      );
      valores.push(
        esBorde
          ? alturaBorde + aleatorio() * TERRENO.variacionBorde
          : aleatorioEntre(aleatorio, media - amplitud, media + amplitud)
      );
    }
    alturas.push(valores);
  }

  let salida, hoyo, distancia;
  do {
    salida = puntoAleatorio(aleatorio);
    hoyo = puntoAleatorio(aleatorio);
    distancia = Math.hypot(hoyo.x - salida.x, hoyo.z - salida.z);
  } while (
    distancia < TERRENO.distanciaMin ||
    distancia > TERRENO.distanciaMax
  );

  return { alturas, salida, hoyo, media, amplitud };
}

// Spline Catmull-Rom: valor entre actual y siguiente (progreso 0..1), usando los vecinos
// anterior y posterior para que la curva sea suave.
function catmullRom(anterior, actual, siguiente, posterior, progreso) {
  const cuadrado = progreso * progreso;
  return (
    0.5 *
    (2 * actual +
      (siguiente - anterior) * progreso +
      (2 * anterior - 5 * actual + 4 * siguiente - posterior) * cuadrado +
      (3 * actual - anterior - 3 * siguiente + posterior) * cuadrado * progreso)
  );
}

// Cada valor de la rejilla es la altura en el centro de su celda; fuera de la rejilla
// se repite el valor más cercano. Se interpola primero cada fila y luego entre filas.
function interpolar(alturas, x, z) {
  const columnaContinua = (x + MITAD) / LADO_CELDA - 0.5;
  const filaContinua = (z + MITAD) / LADO_CELDA - 0.5;
  const columna = Math.floor(columnaContinua);
  const fila = Math.floor(filaContinua);

  const altura = (indiceFila, indiceColumna) =>
    alturas[limitar(indiceFila, 0, ULTIMA_CELDA)][
      limitar(indiceColumna, 0, ULTIMA_CELDA)
    ];
  const interpolarFila = (indiceFila) =>
    catmullRom(
      altura(indiceFila, columna - 1),
      altura(indiceFila, columna),
      altura(indiceFila, columna + 1),
      altura(indiceFila, columna + 2),
      columnaContinua - columna
    );

  return catmullRom(
    interpolarFila(fila - 1),
    interpolarFila(fila),
    interpolarFila(fila + 1),
    interpolarFila(fila + 2),
    filaContinua - fila
  );
}

// Altura final: interpolación aplanada alrededor de la salida y del hoyo.
export function alturaMapa(mapa, x, z) {
  let altura = interpolar(mapa.alturas, x, z);
  for (const centro of [mapa.hoyo, mapa.salida]) {
    const alturaCentro = interpolar(mapa.alturas, centro.x, centro.z);
    altura = mezclar(alturaCentro, altura, factorLlano(x, z, centro));
  }
  return altura;
}

export function fueraDeLimites(posicion) {
  return Math.abs(posicion.x) > MITAD || Math.abs(posicion.z) > MITAD;
}
