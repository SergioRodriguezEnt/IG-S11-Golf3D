// Bola de golf: malla three.js asociada a un cuerpo dinámico esférico.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { BOLA, COLORES, ANIMACION } from "./config";
import {
  crearCuerpoEsfera,
  anadirCuerpo,
  quitarCuerpo,
  moverCuerpo,
  bloquearCuerpo,
  impulsarCuerpo,
  rapidezCuerpo,
} from "./physics";

export class Bola {
  constructor(escena) {
    this.malla = new THREE.Mesh(
      new THREE.SphereGeometry(BOLA.radio, 16, 12),
      new THREE.MeshStandardMaterial({ color: COLORES.bola, flatShading: true })
    );
    this.malla.castShadow = true;
    escena.add(this.malla);
    this.cuerpo = crearCuerpoEsfera(this.malla, BOLA.radio, BOLA.masa, BOLA);
    this.enSimulacion = true;
  }

  get posicion() {
    return this.malla.position;
  }

  rapidez() {
    return rapidezCuerpo(this.cuerpo);
  }

  // Coloca la bola en reposo sobre un punto de la superficie del terreno.
  colocar(puntoSuelo) {
    if (!this.enSimulacion) {
      anadirCuerpo(this.cuerpo, this.malla);
      this.enSimulacion = true;
    }
    this.malla.visible = true;
    this.malla.scale.setScalar(1);
    this.malla.position.copy(puntoSuelo).setY(puntoSuelo.y + BOLA.radio);
    moverCuerpo(this.cuerpo, this.malla.position);
    this.detener();
  }

  detener() {
    bloquearCuerpo(this.cuerpo, true);
  }

  golpear(direccion, rapidez) {
    bloquearCuerpo(this.cuerpo, false);
    impulsarCuerpo(
      this.cuerpo,
      direccion.clone().multiplyScalar(BOLA.masa * rapidez)
    );
  }

  // Aparece creciendo desde tamaño cero.
  aparecer() {
    this.malla.scale.setScalar(ANIMACION.escalaInvisible);
    new TWEEN.Tween(this.malla.scale)
      .to({ x: 1, y: 1, z: 1 }, ANIMACION.aparicionBola)
      .easing(TWEEN.Easing.Back.Out)
      .start();
  }

  // Saca la bola de la simulación para animarla libremente (caída al hoyo).
  retirar() {
    quitarCuerpo(this.cuerpo);
    this.enSimulacion = false;
  }
}
