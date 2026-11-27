// Mundo físico (Ammo.js). Es el único módulo que usa Ammo directamente.
import cargarAmmo from "ammojs-typed";
import { FISICA } from "./config";

const DESACTIVACION_DESHABILITADA = 4;
const MARGEN_COLISION_TERRENO = 0.01;

let Ammo;
let mundo;
let transformAuxiliar;
let vectorAuxiliar;
const sincronizados = new Map(); // cuerpo físico -> malla three.js que lo representa
const recursos = new Map(); // cuerpo físico -> objetos Ammo que hay que liberar con él

// Carga Ammo y crea el mundo. Se usa .then (no await) porque el módulo de Ammo es "thenable".
export function iniciarFisica() {
  return new Promise((resolver) => {
    cargarAmmo().then((libreria) => {
      Ammo = libreria;
      const configuracion = new Ammo.btDefaultCollisionConfiguration();
      mundo = new Ammo.btDiscreteDynamicsWorld(
        new Ammo.btCollisionDispatcher(configuracion),
        new Ammo.btDbvtBroadphase(),
        new Ammo.btSequentialImpulseConstraintSolver(),
        configuracion
      );
      mundo.setGravity(new Ammo.btVector3(0, FISICA.gravedad, 0));
      transformAuxiliar = new Ammo.btTransform();
      vectorAuxiliar = new Ammo.btVector3(0, 0, 0);
      resolver();
    });
  });
}

// Avanza la simulación y copia la posición y orientación de cada cuerpo a su malla.
export function actualizarFisica(segundos) {
  mundo.stepSimulation(segundos, FISICA.subpasosMax, FISICA.paso);
  sincronizados.forEach((malla, cuerpo) => {
    cuerpo.getMotionState().getWorldTransform(transformAuxiliar);
    const origen = transformAuxiliar.getOrigin();
    const rotacion = transformAuxiliar.getRotation();
    malla.position.set(origen.x(), origen.y(), origen.z());
    malla.quaternion.set(
      rotacion.x(),
      rotacion.y(),
      rotacion.z(),
      rotacion.w()
    );
  });
}

// extras: objetos Ammo adicionales que deben liberarse junto con el cuerpo.
function crearCuerpo(malla, forma, masa, material, extras = []) {
  const transform = new Ammo.btTransform();
  transform.setIdentity();
  transform.setOrigin(
    new Ammo.btVector3(malla.position.x, malla.position.y, malla.position.z)
  );
  const inercia = new Ammo.btVector3(0, 0, 0);
  if (masa > 0) forma.calculateLocalInertia(masa, inercia);

  const estadoMovimiento = new Ammo.btDefaultMotionState(transform);
  const informacion = new Ammo.btRigidBodyConstructionInfo(
    masa,
    estadoMovimiento,
    forma,
    inercia
  );
  const cuerpo = new Ammo.btRigidBody(informacion);
  cuerpo.setFriction(material.friccion);
  cuerpo.setRestitution(material.restitucion);
  cuerpo.setRollingFriction(material.rodadura);

  recursos.set(cuerpo, [
    informacion,
    estadoMovimiento,
    forma,
    inercia,
    transform,
    ...extras,
  ]);
  const esDinamico = masa > 0;
  anadirCuerpo(cuerpo, esDinamico ? malla : null);
  return cuerpo;
}

// Cuerpo estático con los mismos triángulos que la malla que se dibuja.
export function crearCuerpoMalla(malla, material) {
  const posiciones = malla.geometry.attributes.position;
  const indices = malla.geometry.index.array;
  const triangulos = new Ammo.btTriangleMesh();
  const vertices = [
    new Ammo.btVector3(),
    new Ammo.btVector3(),
    new Ammo.btVector3(),
  ];

  for (let i = 0; i < indices.length; i += 3) {
    vertices.forEach((vertice, esquina) => {
      const indice = indices[i + esquina];
      vertice.setValue(
        posiciones.getX(indice),
        posiciones.getY(indice),
        posiciones.getZ(indice)
      );
    });
    triangulos.addTriangle(vertices[0], vertices[1], vertices[2], false);
  }
  vertices.forEach((vertice) => Ammo.destroy(vertice));

  const forma = new Ammo.btBvhTriangleMeshShape(triangulos, true, true);
  forma.setMargin(MARGEN_COLISION_TERRENO);
  return crearCuerpo(malla, forma, 0, material, [triangulos]);
}

export function crearCuerpoEsfera(malla, radio, masa, material) {
  const cuerpo = crearCuerpo(
    malla,
    new Ammo.btSphereShape(radio),
    masa,
    material
  );
  cuerpo.setDamping(
    material.amortiguacionLineal,
    material.amortiguacionAngular
  );
  cuerpo.setActivationState(DESACTIVACION_DESHABILITADA);
  return cuerpo;
}

// Si se indica malla, su posición se sincroniza con el cuerpo en cada paso.
export function anadirCuerpo(cuerpo, malla) {
  mundo.addRigidBody(cuerpo);
  if (malla) sincronizados.set(cuerpo, malla);
}

export function quitarCuerpo(cuerpo) {
  mundo.removeRigidBody(cuerpo);
  sincronizados.delete(cuerpo);
}

// Saca el cuerpo del mundo y libera su memoria en Ammo.
export function eliminarCuerpo(cuerpo) {
  quitarCuerpo(cuerpo);
  Ammo.destroy(cuerpo);
  recursos.get(cuerpo).forEach((objeto) => Ammo.destroy(objeto));
  recursos.delete(cuerpo);
}

export function moverCuerpo(cuerpo, posicion) {
  transformAuxiliar.setIdentity();
  vectorAuxiliar.setValue(posicion.x, posicion.y, posicion.z);
  transformAuxiliar.setOrigin(vectorAuxiliar);
  cuerpo.setWorldTransform(transformAuxiliar);
  cuerpo.getMotionState().setWorldTransform(transformAuxiliar);
}

// Un cuerpo bloqueado no se mueve aunque actúe la gravedad.
export function bloquearCuerpo(cuerpo, bloquear) {
  const factor = bloquear ? 0 : 1;
  vectorAuxiliar.setValue(factor, factor, factor);
  cuerpo.setLinearFactor(vectorAuxiliar);
  cuerpo.setAngularFactor(vectorAuxiliar);
  vectorAuxiliar.setValue(0, 0, 0);
  cuerpo.setLinearVelocity(vectorAuxiliar);
  cuerpo.setAngularVelocity(vectorAuxiliar);
}

export function impulsarCuerpo(cuerpo, impulso) {
  vectorAuxiliar.setValue(impulso.x, impulso.y, impulso.z);
  cuerpo.activate();
  cuerpo.applyCentralImpulse(vectorAuxiliar);
}

export function rapidezCuerpo(cuerpo) {
  const velocidad = cuerpo.getLinearVelocity();
  return Math.hypot(velocidad.x(), velocidad.y(), velocidad.z());
}
