// Cámara de juego: sigue a la bola con transiciones suaves y orientada hacia el hoyo.
// Trabaja sobre la cámara y los OrbitControls creados en scene.js.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { CAMARA, ANIMACION } from "./config";

const EJE_VERTICAL = new THREE.Vector3(0, 1, 0);

// Desplazamiento por defecto respecto a la bola para mirar en la dirección angulo.
// CAMARA.desplazamiento está definido para un tiro hacia -Z (ángulo π).
function desplazamientoTrasBola(angulo) {
  const { x, y, z } = CAMARA.desplazamiento;
  return new THREE.Vector3(x, y, z).applyAxisAngle(
    EJE_VERTICAL,
    angulo - Math.PI
  );
}

// Vista por defecto (coordenadas esféricas respecto a la bola) para mirar en la dirección angulo.
function vistaTrasBola(angulo) {
  return new THREE.Spherical().setFromVector3(desplazamientoTrasBola(angulo));
}

// Ángulo equivalente a destino que queda a menos de media vuelta de origen.
function anguloMasCercano(origen, destino) {
  return (
    origen +
    THREE.MathUtils.euclideanModulo(destino - origen + Math.PI, 2 * Math.PI) -
    Math.PI
  );
}

export class CamaraJuego {
  constructor(camara, controles, terreno) {
    this.camara = camara;
    this.controles = controles;
    this.terreno = terreno;
  }

  // Llamar en cada fotograma, después de los tweens.
  actualizar() {
    this.controles.update();
    this.mantenerSobreTerreno();
  }

  // Coloca la cámara al instante detrás de la posición, mirando en la dirección angulo.
  colocarTrasBola(posicion, angulo) {
    this.controles.target.copy(posicion);
    this.camara.position.copy(posicion).add(desplazamientoTrasBola(angulo));
    this.controles.enabled = true;
  }

  // Viaja hasta la bola y se orienta en la dirección angulo, conservando la distancia y
  // la altura que haya elegido el jugador con el ratón.
  seguirBola(posicion, angulo, alTerminar) {
    const vista = this.vistaActual();
    vista.theta = vistaTrasBola(angulo).theta;
    this.viajar(posicion, vista, ANIMACION.transicionCamara, alTerminar);
  }

  // Viaja hasta la salida de un hoyo nuevo con la vista por defecto.
  irASalida(posicion, angulo, duracion) {
    this.viajar(posicion, vistaTrasBola(angulo), duracion);
  }

  // Posición de la cámara respecto a su objetivo, en coordenadas esféricas.
  vistaActual() {
    const desplazamiento = this.camara.position
      .clone()
      .sub(this.controles.target);
    return new THREE.Spherical().setFromVector3(desplazamiento);
  }

  // Traslada el objetivo hasta destino y gira la cámara hasta la vista final interpolando
  // en coordenadas esféricas, para que no se acerque a la bola a mitad de camino.
  viajar(destino, vistaFinal, duracion, alTerminar) {
    const { camara, controles } = this;
    const vistaInicial = this.vistaActual();
    vistaFinal.theta = anguloMasCercano(vistaInicial.theta, vistaFinal.theta);
    const objetivoInicial = controles.target.clone();
    const objetivoFinal = destino.clone();
    const vista = new THREE.Spherical();
    const progreso = { fraccion: 0 };
    controles.enabled = false;

    new TWEEN.Tween(progreso)
      .to({ fraccion: 1 }, duracion)
      .easing(TWEEN.Easing.Cubic.InOut)
      .onUpdate(() => {
        const { lerp } = THREE.MathUtils;
        const { fraccion } = progreso;
        controles.target.lerpVectors(objetivoInicial, objetivoFinal, fraccion);
        vista.set(
          lerp(vistaInicial.radius, vistaFinal.radius, fraccion),
          lerp(vistaInicial.phi, vistaFinal.phi, fraccion),
          lerp(vistaInicial.theta, vistaFinal.theta, fraccion)
        );
        camara.position.setFromSpherical(vista).add(controles.target);
      })
      .onComplete(() => {
        controles.enabled = true;
        if (alTerminar) alTerminar();
      })
      .start();
  }

  // Con relieves altos la cámara podría quedar dentro de una ladera: se eleva si hace falta.
  mantenerSobreTerreno() {
    const { position } = this.camara;
    const alturaMinima =
      this.terreno.alturaEn(position.x, position.z) + CAMARA.alturaMinimaSuelo;
    if (position.y < alturaMinima) {
      position.y = alturaMinima;
      this.camara.lookAt(this.controles.target);
    }
  }
}
