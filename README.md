# Golf 3D

Minijuego de golf (*putt*) hecho con [three.js](https://threejs.org/) (r152) para la práctica de **Animación** de Informática Gráfica. Integra el motor de física [ammo.js](https://github.com/kripken/ammo.js/) para el movimiento de la bola y la biblioteca [tween.js](https://github.com/tweenjs/tween.js) para las animaciones del palo, del banderín, de la cámara y del terreno. El objetivo es meter la bola en el hoyo con el menor número de golpes posible; al embocar, el terreno se transforma en uno nuevo y empieza el siguiente hoyo.

### Autor:
- [Sergio Rodríguez Rubio](https://github.com/SergioRodriguezEnt)

**Proyecto en CodeSandbox:** https://codesandbox.io/p/sandbox/ig-s11-forked-pj4v6h

**Vídeo de la ejecución:** https://youtu.be/0C8ApLjUIFI

![Demostración](readme-data/DEMO.gif)

------

## Estructura de la carpeta

```
/
|- src/                 #Código
|  |- index.html        #Página mínima que carga main.js
|  |- main.js           #Arranque, bucle de animación, entrada del jugador y fases de la partida
|  |- config.js         #Parámetros del juego: física, tamaños, colores y duraciones de animación
|  |- physics.js        #Mundo Ammo y utilidades; único módulo que usa Ammo directamente
|  |- map.js            #Generación de mapas: semilla, rejilla 7×7, Catmull-Rom, salida y hoyo
|  |- terrain.js        #Clase Terreno: malla, colores, cuerpo estático y morphing entre mapas
|  |- camera.js         #Clase CamaraJuego: seguimiento de la bola y transiciones de cámara
|  |- ball.js           #Clase Bola: malla y cuerpo dinámico
|  |- club.js           #Clase Palo: geometría, flecha de apuntado y animación de golpe
|  |- hole.js           #Clase Hoyo: agujero, mástil, banderín y sus animaciones
|  |- scene.js          #Escena, cámara, render, luces, cielo y controles de órbita
|  |- hud.js            #Interfaz en pantalla (elementos y estilos): marcador, potencia y mensajes
|- readme-data/         #GIF de demostración del README
|- .prettierrc          #Formato del código (Prettier)
|- package.json
|- README.md
```

### Configuración del proyecto

- Todos los parámetros ajustables, incluidas las duraciones de las animaciones, están centralizados en `config.js`; los valores que solo usa un módulo son constantes con nombre al principio de ese módulo.

## Recursos necesarios

El proyecto está pensado para CodeSandbox, que instala las dependencias de `package.json`:

- `three` 0.152.1
- `ammojs-typed` 1.0.2
- `@tweenjs/tween.js` 18.6.4
- `lil-gui` ^0.19.0
- `parcel-bundler` ^1.6.1 (desarrollo)

Para ejecutarlo en local: `npm install` y `npm start`.

------

## Controles

| Control | Acción |
|---|---|
| ← → | Apuntar |
| Espacio (mantener) | Cargar la potencia: la barra oscila entre 0 y 100 % y el palo se echa hacia atrás |
| Espacio (soltar) | Golpear |
| `R` | Reiniciar el hoyo actual (mismo terreno; los golpes de ese hoyo vuelven a 0) |
| Arrastrar con el ratón | Orbitar la cámara alrededor de la bola |
| Rueda | Acercar / alejar la cámara |

------

## Descripción del trabajo

### Terreno

- **Generación**: cada terreno parte de una rejilla aleatoria de 7×7 alturas, en la que cada valor es la altura en el centro de su celda. El resto de la superficie se obtiene por interpolación bicúbica Catmull-Rom: primero a lo largo de cada fila y después entre filas.
- **Variedad**: cada hoyo elige su propia amplitud de relieve (de suave a muy ondulado) y su altura media, para que los terrenos se diferencien claramente.
- **Bordes**: las celdas del anillo exterior quedan por encima del relieve interior, de modo que la bola no puede salir del campo.
- **Salida y hoyo**: posiciones aleatorias dentro de la zona de juego, separadas entre 12 y 20 m. El terreno se aplana alrededor de ambas.
- **Semilla**: los mapas se generan con un generador pseudoaleatorio con semilla interna (`PARTIDA.semilla`), así que la secuencia de hoyos es siempre la misma.
- **Color**: depende de la altura relativa al relieve del hoyo: verde oscuro en las zonas bajas, verde vivo en las medias, ocre en las altas y roca en los bordes. El green, más claro, rodea el hoyo.
- **Iluminación**: el terreno usa el modelo de Phong (`MeshPhongMaterial`) con sombreado suave y un brillo especular leve; el resto de objetos mantiene el estilo *low-poly*.

### Física (ammo.js)

- **Terreno**: cuerpo estático `btBvhTriangleMeshShape` construido con los mismos triángulos que la malla visible, de modo que lo que se ve coincide con lo que colisiona. En cada cambio de hoyo se elimina (liberando su memoria con `Ammo.destroy`) y se crea de nuevo.
- **Bola**: `btSphereShape` dinámico con fricción, fricción de rodadura y amortiguación, de forma que rueda, sigue las pendientes y acaba deteniéndose. El golpe se aplica con `applyCentralImpulse` (impulso = masa × rapidez).
- **Parada**: la bola se considera detenida cuando su rapidez se mantiene por debajo de un umbral durante un tiempo mínimo. En ese momento se bloquea poniendo a cero sus factores lineal y angular, para que no se deslice por pendientes suaves mientras el jugador apunta.
- **Paso de simulación**: fijo de 1/120 s, con subpasos.

### Palo, hoyo y cambio de hoyo

- **Palo**: mientras se carga la potencia, el palo se echa hacia atrás en proporción a ella, con un suavizado sinusoidal que lo frena en los extremos. Al soltar, golpea con `TWEEN.Easing.Elastic.InOut`, y el impulso se aplica a la bola en el instante en que la cabeza del palo pasa por ella.
- **Hoyo**: cuando la bola pasa sobre el hoyo a poca velocidad, se retira de la simulación física y cae dentro mediante un *tween*. A continuación, el banderín baja por el mástil y vuelve a subir girando.
- **Cambio de hoyo (*morphing*)**: el hoyo desaparece encogiéndose, y la altura y el color de cada vértice del terreno se interpolan hasta el nuevo mapa. A la vez, la cámara viaja a la nueva salida orientada hacia el nuevo hoyo. Al terminar se reconstruye el cuerpo físico del terreno, y el hoyo y la bola reaparecen.
- **Fuera de límites**: si la bola llegara a salir del campo, vuelve al punto desde el que se golpeó.

### Cámara e interfaz

- **Cámara**: `OrbitControls` con el desplazamiento (*pan*) deshabilitado. Cuando la bola se detiene, la cámara se traslada hasta ella y gira para quedar detrás, mirando al hoyo, conservando la distancia y la altura elegidas por el jugador. El apuntado también se reorienta hacia el hoyo. Al empezar cada hoyo, la cámara vuelve a su posición por defecto, y siempre se mantiene por encima del terreno.
- **Interfaz**: marcador (hoyo, golpes del hoyo y total acumulado), barra de potencia y mensajes.

### Animaciones (tween.js)

| Elemento | Animación | *Easing* |
|---|---|---|
| Palo | *backswing* ligado a la potencia → golpe | `Sinusoidal.InOut` → `Elastic.InOut` |
| Bola al embocar | caída al hoyo | `Quadratic.In` |
| Banderín | bajar → subir (encadenados) + giro en paralelo | `Quadratic.Out` → `Bounce.Out`, `Quadratic.InOut` |
| Cámara | traslación del objetivo y giro en coordenadas esféricas hacia el hoyo | `Cubic.InOut` |
| Terreno | *morphing* de alturas y colores de los vértices | `Cubic.InOut` |
| Hoyo y bola | desaparecer / aparecer escalando | `Back.In` / `Back.Out` |

### Fases de la partida

`apuntando → golpeando → rodando → transición → apuntando`. Si la bola entra en el hoyo: `rodando → embocada` (celebración y *morphing*) `→ apuntando` en el hoyo siguiente.

**Problemas observados y limitaciones:**
- **Teclas repetidas en la vista previa de CodeSandbox**: al mantener el espacio, algunos sistemas envían pares *keyup*/*keydown* repetidos. Si el golpe se lanzaba al soltar la tecla, salía al instante con una potencia mínima. Ahora el golpe solo se lanza cuando el espacio lleva un instante (0,1 s) suelto.
- **Foco de la vista previa**: las teclas solo llegan al juego si la vista previa tiene el foco; hay que hacer clic sobre ella antes de jugar. Si pierde el foco mientras se carga la potencia, la carga se cancela.
- **Estilos ignorados**: en CodeSandbox, el `index.html` de la vista previa no aplicaba los estilos de la página y la barra de potencia no se veía. Por eso `hud.js` crea los elementos y los estilos de la interfaz desde JavaScript.
- **Carga de Ammo**: el módulo de Ammo devuelve un objeto con método `then`, por lo que `await` se quedaría esperando indefinidamente. La carga se hace con `.then`.
- **El hoyo no es un agujero físico**: el terreno no tiene agujero; la bola entra cuando pasa sobre el hoyo a menos de 3 m/s. Si va más rápida, pasa por encima.
- **Cámara en laderas**: con relieves altos, la cámara podía quedar dentro de una ladera detrás de la bola. Ahora se mantiene siempre por encima del terreno, pero cuando la salida está en una hondonada la vista queda más picada y el banderín puede aparecer muy arriba en pantalla.

------

## Fuentes

### Documentación

- [Guion de la práctica de Animación (S11) de Informática Gráfica](https://github.com/otsedom/otsedom.github.io/tree/main/IG/S11) y sus ejemplos de tween.js y ammo.js
- [Documentación de three.js](https://threejs.org/docs/): `PlaneGeometry`, `MeshPhongMaterial`, `ShapeGeometry`, `CanvasTexture`, `DirectionalLight` (sombras), `Spherical`, `OrbitControls`
- [Ejemplos de three.js con ammo.js](https://threejs.org/examples/?q=ammo)
- [Guía de usuario de tween.js](https://github.com/tweenjs/tween.js/blob/main/docs/user_guide.md)
- [ammo.js](https://github.com/kripken/ammo.js/) y la documentación de [Bullet Physics](https://pybullet.org/Bullet/BulletFull/)
- [Catmull–Rom spline (Wikipedia)](https://en.wikipedia.org/wiki/Catmull%E2%80%93Rom_spline)
- [Generadores pseudoaleatorios en JavaScript: mulberry32 (bryc)](https://github.com/bryc/code/blob/master/jshash/PRNGs.md)

### Asistencia de IA

- [Física con ammo.js: mundo, terreno y bola (chat con Claude)](https://claude.ai/share/f64032bf-14dc-4723-ae80-49f77cda2c6e)
- [Generación de mapas: rejilla 7×7, Catmull-Rom y semilla (chat con Claude)](https://claude.ai/share/ad74e91d-393b-4578-8020-58e0582bf4db)
- [Funcionamiento del hoyo: detección, caída y celebración (chat con Claude)](https://claude.ai/share/ec477f3d-c19f-4d6a-a281-9fa349cd5dd9)