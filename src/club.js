// Palo (putter) con flecha de apuntado y animación de golpe.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { PALO, BOLA, COLORES, ANIMACION } from "./config";

const LONGITUD_FLECHA = 1.5;
const SEPARACION_BOLA = 0.06; // entre la bola y el centro de la cabeza del palo

export class Palo {
  constructor(escena) {
    // grupo: se sitúa en la bola y gira con el apuntado (+Z local = dirección de tiro).
    this.grupo = new THREE.Group();

    // pivote: empuñadura del palo, eje de giro del péndulo.
    this.pivote = new THREE.Group();
    this.pivote.position.set(0, PALO.largo, -(BOLA.radio + SEPARACION_BOLA));
    this.grupo.add(this.pivote);

    const varilla = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, PALO.largo, 8),
      new THREE.MeshStandardMaterial({
        color: COLORES.varilla,
        metalness: 0.6,
        roughness: 0.4,
      })
    );
    varilla.position.y = -PALO.largo / 2;

    const cabeza = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.08, 0.08),
      new THREE.MeshStandardMaterial({
        color: COLORES.cabeza,
        flatShading: true,
      })
    );
    cabeza.position.y = -PALO.largo;

    varilla.castShadow = true;
    cabeza.castShadow = true;
    this.pivote.add(varilla, cabeza);

    this.flecha = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, BOLA.radio),
        new THREE.Vector3(0, 0, LONGITUD_FLECHA),
      ]),
      new THREE.LineBasicMaterial({
        color: COLORES.flecha,
        transparent: true,
        opacity: 0.7,
      })
    );
    this.grupo.add(this.flecha);

    escena.add(this.grupo);
  }

  colocar(posicion, angulo) {
    this.grupo.position.copy(posicion);
    this.grupo.rotation.y = angulo;
  }

  mostrar(visible) {
    this.grupo.visible = visible;
    this.flecha.visible = visible;
    this.pivote.rotation.x = 0;
  }

  // Backswing mientras se carga: el palo se echa atrás según la potencia (0..1).
  // El suavizado sinusoidal frena el palo en los extremos, como haría una persona.
  preparar(potencia) {
    this.pivote.rotation.x =
      PALO.anguloAtrasMax * TWEEN.Easing.Sinusoidal.InOut(potencia);
  }

  // Golpe con Elastic.InOut desde la posición de backswing actual.
  // alImpactar se llama una sola vez, cuando la cabeza pasa por la bola (ángulo 0).
  golpear(alImpactar) {
    this.flecha.visible = false;
    let haImpactado = false;

    new TWEEN.Tween(this.pivote.rotation)
      .to({ x: PALO.anguloSeguimiento }, ANIMACION.golpe)
      .easing(TWEEN.Easing.Elastic.InOut)
      .onUpdate(() => {
        if (!haImpactado && this.pivote.rotation.x <= 0) {
          haImpactado = true;
          alImpactar();
        }
      })
      .onComplete(() => (this.grupo.visible = false))
      .start();
  }
}
