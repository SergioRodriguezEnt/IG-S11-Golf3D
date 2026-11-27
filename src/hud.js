// Interfaz en pantalla: marcador, barra de potencia, mensajes y ayuda.
// Crea sus propios elementos y estilos para no depender del index.html.

const ESTILOS = `
  body { margin: 0; overflow: hidden; font-family: system-ui, sans-serif; }
  canvas { display: block; }
  .hud { position: absolute; color: #fff; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
         pointer-events: none; user-select: none; }
  #hud-panel { top: 16px; left: 16px; font-size: 18px; }
  #hud-barra { width: 200px; height: 12px; margin: 8px 0; border: 2px solid #fff;
               border-radius: 6px; overflow: hidden; background: rgba(0, 0, 0, 0.25); }
  #hud-potencia { width: 0; height: 100%; background: linear-gradient(90deg, #ffe066, #e63946); }
  #hud-mensaje { font-size: 24px; font-weight: bold; }
  #hud-ayuda { bottom: 16px; left: 16px; font-size: 14px; }
`;

function crearHud() {
  const estilo = document.createElement("style");
  estilo.textContent = ESTILOS;
  document.head.appendChild(estilo);

  const panel = document.createElement("div");
  panel.id = "hud-panel";
  panel.className = "hud";
  panel.innerHTML = `
    <div id="hud-marcador"></div>
    <div id="hud-barra"><div id="hud-potencia"></div></div>
    <div id="hud-mensaje"></div>`;

  const ayuda = document.createElement("div");
  ayuda.id = "hud-ayuda";
  ayuda.className = "hud";
  ayuda.textContent =
    "← → apuntar · Espacio (mantener y soltar) golpear · R reiniciar";

  document.body.append(panel, ayuda);
  return {
    marcador: panel.querySelector("#hud-marcador"),
    potencia: panel.querySelector("#hud-potencia"),
    mensaje: panel.querySelector("#hud-mensaje"),
  };
}

const elementos = crearHud();

export function mostrarMarcador(hoyo, golpes, total) {
  elementos.marcador.textContent = `Hoyo ${hoyo} · Golpes: ${golpes} · Total: ${total}`;
}

export function mostrarPotencia(potencia) {
  elementos.potencia.style.width = `${Math.round(potencia * 100)}%`;
}

export function mostrarMensaje(texto) {
  elementos.mensaje.textContent = texto;
}
