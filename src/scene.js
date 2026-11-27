// Escena, cámara, render, luces y controles de órbita.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { CAMARA, COLORES } from "./config";

const ALTO_TEXTURA_CIELO = 256;
const EXTENSION_SOMBRAS = 18;
const NIEBLA = { inicio: 25, fin: 60 };

// Fondo con degradado vertical, dibujado en un canvas de 1 píxel de ancho.
function crearCielo() {
  const lienzo = document.createElement("canvas");
  lienzo.width = 1;
  lienzo.height = ALTO_TEXTURA_CIELO;
  const contexto = lienzo.getContext("2d");
  const degradado = contexto.createLinearGradient(0, 0, 0, lienzo.height);
  degradado.addColorStop(0, COLORES.cieloArriba);
  degradado.addColorStop(1, COLORES.cieloHorizonte);
  contexto.fillStyle = degradado;
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

function crearLuces(escena) {
  escena.add(new THREE.HemisphereLight(0xffffff, 0x3a5f2a, 0.6));

  const sol = new THREE.DirectionalLight(0xffffff, 1.2);
  sol.position.set(10, 20, 8);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, {
    left: -EXTENSION_SOMBRAS,
    right: EXTENSION_SOMBRAS,
    top: EXTENSION_SOMBRAS,
    bottom: -EXTENSION_SOMBRAS,
    far: 60,
  });
  escena.add(sol);
}

export function crearEscena() {
  const escena = new THREE.Scene();
  escena.background = crearCielo();
  escena.fog = new THREE.Fog(COLORES.cieloHorizonte, NIEBLA.inicio, NIEBLA.fin);
  crearLuces(escena);

  const camara = new THREE.PerspectiveCamera(
    CAMARA.fov,
    window.innerWidth / window.innerHeight,
    0.05,
    200
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  const controles = new OrbitControls(camara, renderer.domElement);
  controles.enablePan = false;
  controles.minDistance = CAMARA.distanciaMin;
  controles.maxDistance = CAMARA.distanciaMax;
  controles.maxPolarAngle = Math.PI / 2 - 0.1; // no dejar que la cámara pase bajo el horizonte

  window.addEventListener("resize", () => {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return { escena, camara, renderer, controles };
}
