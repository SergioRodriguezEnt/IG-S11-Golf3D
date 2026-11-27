// Terreno: malla three.js + cuerpo físico estático generados a partir de un mapa.
// Permite transformarse (morphing) de un mapa a otro.
import * as THREE from "three";
import * as TWEEN from "@tweenjs/tween.js";
import { TERRENO, COLORES } from "./config";
import { alturaMapa, factorLlano } from "./map";
import { crearCuerpoMalla, eliminarCuerpo } from "./physics";

const PALETA = COLORES.paletaTerreno.map((parada) => ({
  altura: parada.altura,
  color: new THREE.Color(parada.color),
}));
const COLOR_GREEN = new THREE.Color(COLORES.green);

// Color de la paleta para una altura relativa (interpolación lineal entre paradas).
function colorPaleta(alturaRelativa, destino) {
  let indiceSiguiente = 1;
  while (
    indiceSiguiente < PALETA.length - 1 &&
    alturaRelativa > PALETA[indiceSiguiente].altura
  ) {
    indiceSiguiente++;
  }
  const anterior = PALETA[indiceSiguiente - 1];
  const siguiente = PALETA[indiceSiguiente];
  const factor =
    (alturaRelativa - anterior.altura) / (siguiente.altura - anterior.altura);
  return destino
    .copy(anterior.color)
    .lerp(siguiente.color, THREE.MathUtils.clamp(factor, 0, 1));
}

// Color según la altura relativa al relieve del mapa (0 = mínimo interior, 1 = máximo);
// el green rodea el hoyo.
function colorEn(mapa, x, y, z, destino) {
  const alturaRelativa =
    (y - (mapa.media - mapa.amplitud)) / (2 * mapa.amplitud);
  return colorPaleta(alturaRelativa, destino).lerp(
    COLOR_GREEN,
    1 - factorLlano(x, z, mapa.hoyo)
  );
}

function mezclarArrays(desde, hasta, factor, destino) {
  for (let i = 0; i < destino.length; i++)
    destino[i] = desde[i] + (hasta[i] - desde[i]) * factor;
}

export class Terreno {
  constructor(escena, mapa) {
    const { tamano, segmentos } = TERRENO;
    const geometria = new THREE.PlaneGeometry(
      tamano,
      tamano,
      segmentos,
      segmentos
    );
    geometria.rotateX(-Math.PI / 2);
    const vertices = geometria.attributes.position.count;
    geometria.setAttribute(
      "color",
      new THREE.BufferAttribute(new Float32Array(vertices * 3), 3)
    );

    // Phong con sombreado suave: normales interpoladas por vértice y brillo especular leve.
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      shininess: 25,
      specular: 0x222222,
    });
    this.malla = new THREE.Mesh(geometria, material);
    this.malla.receiveShadow = true;
    escena.add(this.malla);

    this.mapa = mapa;
    this.aplicarVertices(this.calcularVertices(mapa));
    this.cuerpo = crearCuerpoMalla(this.malla, TERRENO);
  }

  alturaEn(x, z) {
    return alturaMapa(this.mapa, x, z);
  }

  // Punto de la superficie (Vector3) bajo la posición {x, z}.
  puntoEn(posicion) {
    return new THREE.Vector3(
      posicion.x,
      this.alturaEn(posicion.x, posicion.z),
      posicion.z
    );
  }

  // Alturas y colores de cada vértice para un mapa dado.
  calcularVertices(mapa) {
    const posiciones = this.malla.geometry.attributes.position;
    const alturas = new Float32Array(posiciones.count);
    const colores = new Float32Array(posiciones.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < posiciones.count; i++) {
      const x = posiciones.getX(i);
      const z = posiciones.getZ(i);
      alturas[i] = alturaMapa(mapa, x, z);
      colorEn(mapa, x, alturas[i], z, color).toArray(colores, i * 3);
    }
    return { alturas, colores };
  }

  aplicarVertices({ alturas, colores }) {
    const geometria = this.malla.geometry;
    const { position: posiciones, color: atributoColor } = geometria.attributes;
    alturas.forEach((altura, i) => posiciones.setY(i, altura));
    atributoColor.array.set(colores);
    posiciones.needsUpdate = true;
    atributoColor.needsUpdate = true;
    geometria.computeVertexNormals();
    geometria.computeBoundingSphere();
  }

  // Morphing: interpola alturas y colores de cada vértice hasta el nuevo mapa.
  // Al terminar, sustituye el cuerpo físico por uno con la nueva forma.
  transformarA(mapa, duracion, alTerminar) {
    const inicio = this.calcularVertices(this.mapa);
    const fin = this.calcularVertices(mapa);
    const intermedio = {
      alturas: new Float32Array(inicio.alturas.length),
      colores: new Float32Array(inicio.colores.length),
    };
    const progreso = { fraccion: 0 };

    new TWEEN.Tween(progreso)
      .to({ fraccion: 1 }, duracion)
      .easing(TWEEN.Easing.Cubic.InOut)
      .onUpdate(() => {
        mezclarArrays(
          inicio.alturas,
          fin.alturas,
          progreso.fraccion,
          intermedio.alturas
        );
        mezclarArrays(
          inicio.colores,
          fin.colores,
          progreso.fraccion,
          intermedio.colores
        );
        this.aplicarVertices(intermedio);
      })
      .onComplete(() => {
        this.mapa = mapa;
        this.aplicarVertices(fin);
        eliminarCuerpo(this.cuerpo);
        this.cuerpo = crearCuerpoMalla(this.malla, TERRENO);
        alTerminar();
      })
      .start();
  }
}
