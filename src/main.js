// Golf 3D: orquesta escena, física, entrada del jugador y estados de la partida.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { BOLA, CONTROL, PARTIDA, ANIMACION } from "./config";
import { iniciarFisica, actualizarFisica } from "./physics";
import { crearEscena } from "./scene";
import { crearAleatorio, generarMapa, alturaMapa, fueraDeLimites } from "./map";
import { Terreno } from "./terrain";
import { CamaraJuego } from "./camera";
import { Bola } from "./ball";
import { Palo } from "./club";
import { Hoyo } from "./hole";
import { mostrarMarcador, mostrarPotencia, mostrarMensaje } from "./hud";

const FASE = Object.freeze({
  APUNTANDO: "apuntando",
  GOLPEANDO: "golpeando",
  RODANDO: "rodando",
  TRANSICION: "transicion", // cámara viajando hasta la bola
  EMBOCADA: "embocada", // celebración y cambio de terreno
});

const TECLA = Object.freeze({
  IZQUIERDA: "ArrowLeft",
  DERECHA: "ArrowRight",
  GOLPE: "Space",
  REINICIAR: "KeyR",
});

const DELTA_MAXIMO = 0.05; // s; evita saltos de simulación tras una pausa larga

let escena, camara, renderer, terreno, camaraJuego, bola, palo, hoyo;
const aleatorio = crearAleatorio(PARTIDA.semilla);
const reloj = new THREE.Clock();
const teclasPulsadas = new Set();
const estado = {
  fase: FASE.APUNTANDO,
  angulo: 0, // dirección de tiro alrededor del eje Y
  potencia: 0, // 0..1
  sentidoCarga: 1,
  cargando: false,
  tiempoSoltado: 0,
  tiempoQuieta: 0,
  numeroHoyo: 1,
  golpes: 0, // del hoyo actual
  totalAnterior: 0, // de los hoyos completados
  puntoTiro: new THREE.Vector3(), // suelo bajo la bola al golpear
};

iniciarFisica().then(iniciar);

function iniciar() {
  let controles;
  ({ escena, camara, renderer, controles } = crearEscena());
  terreno = new Terreno(escena, generarMapa(aleatorio));
  camaraJuego = new CamaraJuego(camara, controles, terreno);
  bola = new Bola(escena);
  palo = new Palo(escena);
  hoyo = new Hoyo(escena);

  window.addEventListener("keydown", alPulsar);
  window.addEventListener("keyup", (evento) =>
    teclasPulsadas.delete(evento.code)
  );
  window.addEventListener("blur", alPerderFoco);

  reiniciarHoyo();
  renderer.setAnimationLoop(bucle);
}

function bucle() {
  const segundos = Math.min(reloj.getDelta(), DELTA_MAXIMO);
  if (estado.fase === FASE.APUNTANDO) actualizarApuntado(segundos);
  actualizarFisica(segundos);
  if (estado.fase === FASE.RODANDO) comprobarBola(segundos);
  TWEEN.update();
  camaraJuego.actualizar();
  renderer.render(escena, camara);
}

// ---------- Entrada ----------

// El golpe no se lanza al soltar la tecla: algunos sistemas envían keyup/keydown repetidos
// mientras se mantiene pulsada. Se lanza en actualizarApuntado si el espacio sigue suelto.
function alPulsar(evento) {
  if (Object.values(TECLA).includes(evento.code)) evento.preventDefault();
  teclasPulsadas.add(evento.code);

  const empiezaCarga =
    estado.fase === FASE.APUNTANDO && !estado.cargando && !evento.repeat;
  if (evento.code === TECLA.GOLPE && empiezaCarga) {
    estado.cargando = true;
    estado.potencia = 0;
    estado.sentidoCarga = 1;
    estado.tiempoSoltado = 0;
  }
  // Durante la celebración y el cambio de terreno no se puede reiniciar.
  if (evento.code === TECLA.REINICIAR && estado.fase !== FASE.EMBOCADA)
    reiniciarHoyo();
}

// Si la ventana pierde el foco no llegará el keyup: se cancela la carga.
function alPerderFoco() {
  teclasPulsadas.clear();
  estado.cargando = false;
  mostrarPotencia(0);
  if (estado.fase === FASE.APUNTANDO) palo.preparar(0);
}

// ---------- Fases ----------

function actualizarApuntado(segundos) {
  const giro =
    Number(teclasPulsadas.has(TECLA.IZQUIERDA)) -
    Number(teclasPulsadas.has(TECLA.DERECHA));
  estado.angulo += giro * CONTROL.velocidadGiro * segundos;
  palo.colocar(bola.posicion, estado.angulo);

  if (!estado.cargando) return;

  if (!teclasPulsadas.has(TECLA.GOLPE)) {
    estado.tiempoSoltado += segundos;
    if (estado.tiempoSoltado >= CONTROL.margenSoltar) golpear();
    return;
  }

  // La potencia oscila entre 0 y 1 mientras se mantiene pulsado el espacio.
  estado.tiempoSoltado = 0;
  estado.potencia += estado.sentidoCarga * CONTROL.velocidadCarga * segundos;
  if (estado.potencia >= 1 || estado.potencia <= 0) {
    estado.potencia = THREE.MathUtils.clamp(estado.potencia, 0, 1);
    estado.sentidoCarga *= -1;
  }
  mostrarPotencia(estado.potencia);
  palo.preparar(estado.potencia);
}

function golpear() {
  estado.cargando = false;
  estado.fase = FASE.GOLPEANDO;
  estado.golpes += 1;
  estado.puntoTiro.copy(terreno.puntoEn(bola.posicion));
  actualizarMarcador();
  mostrarMensaje("");

  const direccion = new THREE.Vector3(
    Math.sin(estado.angulo),
    0,
    Math.cos(estado.angulo)
  );
  const rapidez = estado.potencia * CONTROL.rapidezMaxima;
  palo.golpear(() => {
    bola.golpear(direccion, rapidez);
    estado.tiempoQuieta = 0;
    estado.fase = FASE.RODANDO;
  });
}

function comprobarBola(segundos) {
  const rapidez = bola.rapidez();
  if (hoyo.contiene(bola.posicion, rapidez)) {
    embocar();
    return;
  }

  if (fueraDeLimites(bola.posicion)) {
    mostrarMensaje("¡Fuera! La bola vuelve a su sitio");
    bola.colocar(estado.puntoTiro);
    irABola();
    return;
  }

  estado.tiempoQuieta =
    rapidez < CONTROL.umbralParada ? estado.tiempoQuieta + segundos : 0;
  if (estado.tiempoQuieta > CONTROL.tiempoParada) {
    bola.detener();
    irABola();
  }
}

// La cámara viaja hasta la bola orientada hacia el hoyo; el apuntado también.
function irABola() {
  estado.fase = FASE.TRANSICION;
  estado.angulo = anguloHacia(bola.posicion, hoyo.posicion);
  camaraJuego.seguirBola(bola.posicion, estado.angulo, prepararTiro);
}

function embocar() {
  estado.fase = FASE.EMBOCADA;
  bola.retirar();
  const { x, y, z } = hoyo.posicion;
  new TWEEN.Tween(bola.posicion)
    .to({ x, y: y - BOLA.radio * 3, z }, ANIMACION.caidaBola)
    .easing(TWEEN.Easing.Quadratic.In)
    .onComplete(() => hoyo.celebrar(siguienteHoyo))
    .start();

  mostrarMensaje(
    estado.golpes === 1
      ? "¡Hoyo en uno!"
      : `¡Dentro en ${estado.golpes} golpes!`
  );
}

// Transición al siguiente hoyo: el hoyo desaparece, el terreno se transforma en uno
// nuevo mientras la cámara viaja a la nueva salida, y reaparecen hoyo y bola.
function siguienteHoyo() {
  const mapa = generarMapa(aleatorio);
  bola.malla.visible = false;
  palo.mostrar(false);

  hoyo.ocultar(() => {
    terreno.transformarA(mapa, ANIMACION.cambioTerreno, () => {
      estado.totalAnterior += estado.golpes;
      estado.numeroHoyo += 1;
      colocarHoyo();
      hoyo.aparecer();
      bola.aparecer();
      mostrarMensaje("");
      prepararTiro();
    });

    // La salida nueva ya se conoce: la cámara viaja a la vez que el terreno cambia.
    const { x, z } = mapa.salida;
    const salida = new THREE.Vector3(x, alturaMapa(mapa, x, z) + BOLA.radio, z);
    camaraJuego.irASalida(
      salida,
      anguloHacia(mapa.salida, mapa.hoyo),
      ANIMACION.cambioTerreno
    );
  });
}

// Coloca bola y hoyo del mapa actual y reinicia el contador del hoyo.
function colocarHoyo() {
  estado.golpes = 0;
  estado.cargando = false;
  actualizarMarcador();
  bola.colocar(terreno.puntoEn(terreno.mapa.salida));
  hoyo.colocar(terreno.puntoEn(terreno.mapa.hoyo));
  estado.angulo = anguloHacia(bola.posicion, hoyo.posicion);
}

function prepararTiro() {
  estado.fase = FASE.APUNTANDO;
  estado.potencia = 0;
  mostrarPotencia(0);
  palo.mostrar(true);
  palo.colocar(bola.posicion, estado.angulo);
}

// Tecla R: mismo terreno, se repite el hoyo desde la salida.
function reiniciarHoyo() {
  TWEEN.removeAll();
  mostrarMensaje("");
  colocarHoyo();
  camaraJuego.colocarTrasBola(bola.posicion, estado.angulo);
  prepararTiro();
}

// ---------- Utilidades ----------

function actualizarMarcador() {
  mostrarMarcador(
    estado.numeroHoyo,
    estado.golpes,
    estado.totalAnterior + estado.golpes
  );
}

// Ángulo alrededor del eje Y para mirar desde un punto hacia otro (+Z = ángulo 0).
function anguloHacia(desde, hacia) {
  return Math.atan2(hacia.x - desde.x, hacia.z - desde.z);
}
