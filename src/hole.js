// Hoyo con mástil y banderín animado.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { HOYO, COLORES, ANIMACION } from "./config";

const ALTO_BANDERIN = 0.3;
const LARGO_BANDERIN = 0.5;
const VUELTAS_CELEBRACION = 2;

export class Hoyo {
  constructor(escena) {
    this.grupo = new THREE.Group();
    this.posicion = this.grupo.position;

    // Disco oscuro desplazado hacia la cámara para evitar parpadeo con el terreno.
    const agujero = new THREE.Mesh(
      new THREE.CircleGeometry(HOYO.radio, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: COLORES.hoyo,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );

    const mastil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, HOYO.alturaMastil, 8),
      new THREE.MeshStandardMaterial({ color: COLORES.mastil })
    );
    mastil.position.y = HOYO.alturaMastil / 2;
    mastil.castShadow = true;

    const triangulo = new THREE.Shape()
      .moveTo(0, 0)
      .lineTo(LARGO_BANDERIN, ALTO_BANDERIN / 2)
      .lineTo(0, ALTO_BANDERIN)
      .closePath();
    const banderin = new THREE.Mesh(
      new THREE.ShapeGeometry(triangulo),
      new THREE.MeshStandardMaterial({
        color: COLORES.bandera,
        side: THREE.DoubleSide,
      })
    );
    banderin.castShadow = true;

    // El grupo del banderín tiene su origen en el eje del mástil, así gira alrededor de él.
    this.bandera = new THREE.Group();
    this.bandera.add(banderin);
    this.alturaBandera = HOYO.alturaMastil - ALTO_BANDERIN;

    this.grupo.add(agujero, mastil, this.bandera);
    escena.add(this.grupo);
    this.reiniciar();
  }

  // ¿Puede entrar la bola? Debe estar sobre el hoyo y no ir demasiado rápida.
  contiene(posicion, rapidez) {
    const distancia = Math.hypot(
      posicion.x - this.posicion.x,
      posicion.z - this.posicion.z
    );
    return distancia < HOYO.radio && rapidez < HOYO.velocidadMaxEntrada;
  }

  colocar(puntoSuelo) {
    this.posicion.copy(puntoSuelo);
    this.reiniciar();
  }

  // Animación corta: el banderín baja por el mástil y vuelve a subir girando.
  celebrar(alTerminar) {
    const bajar = new TWEEN.Tween(this.bandera.position)
      .to({ y: this.alturaBandera / 2 }, ANIMACION.bajarBandera)
      .easing(TWEEN.Easing.Quadratic.Out);
    const subir = new TWEEN.Tween(this.bandera.position)
      .to({ y: this.alturaBandera }, ANIMACION.subirBandera)
      .easing(TWEEN.Easing.Bounce.Out);
    const girar = new TWEEN.Tween(this.bandera.rotation)
      .to({ y: VUELTAS_CELEBRACION * 2 * Math.PI }, ANIMACION.girarBandera)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onComplete(alTerminar);

    bajar.chain(subir).start();
    girar.start();
  }

  // Desaparece encogiéndose (agujero, mástil y banderín).
  ocultar(alTerminar) {
    this.escalar(ANIMACION.escalaInvisible, TWEEN.Easing.Back.In, alTerminar);
  }

  aparecer() {
    this.escalar(1, TWEEN.Easing.Back.Out);
  }

  escalar(escala, easing, alTerminar) {
    new TWEEN.Tween(this.grupo.scale)
      .to({ x: escala, y: escala, z: escala }, ANIMACION.escalaHoyo)
      .easing(easing)
      .onComplete(alTerminar)
      .start();
  }

  reiniciar() {
    this.grupo.scale.setScalar(1);
    this.bandera.position.set(0, this.alturaBandera, 0);
    this.bandera.rotation.set(0, 0, 0);
  }
}
