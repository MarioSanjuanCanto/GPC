
// Variables globales que van siempre
var renderer, scene, camera, cameraCenital;
var cameraControls;

const COLOR_FONDO = 0xf4f8fb;
const ALCANCE_VISTA_CENITAL = 180;

// 1-inicializa 
init();
// 2-Crea una escena
loadScene();
// 3-renderiza
render();

function init() {
  renderer = new THREE.WebGLRenderer();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(new THREE.Color(COLOR_FONDO));
  document.getElementById('container').appendChild(renderer.domElement);

  scene = new THREE.Scene();

  var aspectRatio = window.innerWidth / window.innerHeight;
  // No necesito un rango tan grande y asi el buffer de profundidad es mas preciso.
  // Esto ayuda a evitar parpadeos cuando dos superficies estan cerca.
  camera = new THREE.PerspectiveCamera(50, aspectRatio, 1, 2000);
  camera.position.set(300, 230, 300);

  cameraControls = new THREE.OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 110, 0);

  // Cámara ortográfica fija para la miniatura cenital.
  cameraCenital = new THREE.OrthographicCamera(
    -ALCANCE_VISTA_CENITAL,
    ALCANCE_VISTA_CENITAL,
    ALCANCE_VISTA_CENITAL,
    -ALCANCE_VISTA_CENITAL,
    0.1,
    1000
  );
  cameraCenital.position.set(0, 400, 0);
  cameraCenital.up.set(0, 0, -1);
  cameraCenital.lookAt(0, 0, 0);

  window.addEventListener('resize', updateAspectRatio);
}


function loadScene() {
  //______ 0 Suelo del robot ______
  const suelo = createGround(1000, 1000)
  suelo.name = "suelo";
  suelo.position.y = suelo.position.y - 0.7
  scene.add(suelo)

  //______ 1 Base del robot ______
  const base = createCylinder(50, 50, 15, 0x203d59, 32)
  base.name = "base";
  base.position.y = base.geometry.parameters.height / 2 + 0.1;
  scene.add(base)

  //______ 2 Brazo del robot ______

  //___ 2.1 Eje ___
  const arm = createCylinder(20, 20, 18, 0x6087a2, 32)
  arm.name = "ejeBrazo";
  arm.rotation.x = THREE.MathUtils.degToRad(90);
  arm.position.y = base.position.y
  scene.add(arm)

  //___ 2.2 Esparrago ___
  const esparrago = createPrism(18, 120, 12, 0x2c7fa3);
  esparrago.name = "esparrago";
  esparrago.position.y = arm.position.y + 120 / 2;
  scene.add(esparrago);

  //___ 2.3 Rotula ___
  const rotula = createSphere(20, 0x8cc4d5);
  rotula.name = "rotula";
  rotula.position.y = arm.position.y + 120
  scene.add(rotula);

  //______ 3 Anterazo del robot ______

  //___ 3.1 Eje ___
  const disco = createCylinder(22, 22, 6, 0x386483, 32)
  disco.name = "disco";
  const yDisco = esparrago.position.y + esparrago.geometry.parameters.height / 2;
  disco.position.set(rotula.position.x, yDisco, rotula.position.z)
  scene.add(disco)

  //___ 3.2 Nervios ___
  const nerve_1 = createPrism(4, 80, 4, 0x50a4bf)
  const nerve_2 = createPrism(4, 80, 4, 0x50a4bf)
  const nerve_3 = createPrism(4, 80, 4, 0x50a4bf)
  const nerve_4 = createPrism(4, 80, 4, 0x50a4bf)

  nerve_1.name = "nervio";
  nerve_2.name = "nervio";
  nerve_3.name = "nervio";
  nerve_4.name = "nervio";

  const yNervios = disco.position.y + disco.geometry.parameters.height / 2 + 80 / 2;
  const d = 8
  nerve_1.position.set(-d, yNervios, -d);
  nerve_2.position.set(d, yNervios, -d);
  nerve_3.position.set(-d, yNervios, d);
  nerve_4.position.set(d, yNervios, d);

  scene.add(nerve_1, nerve_2, nerve_3, nerve_4);

  //___ 3.3 Mano ___
  const mano = createCylinder(15, 15, 40, 0x527a97, 32)
  mano.name = "mano";
  // CylinderGeometry se crea sobre Y. La mano debe tener su eje longitudinal
  // en Z, porque P4 pide girar y abrir la pinza sobre el eje Z de la mano.
  mano.rotation.x = THREE.MathUtils.degToRad(90);
  mano.position.y = disco.position.y + 80
  scene.add(mano)


  //______ 4 Pinza del robot ______

  // Los dedos parten del eje de la mano. Con apertura 15 queda una unidad
  // de solape con el cilindro en cada extremo (20 - (6 + 15 - 2) = 1).
  const separacionInicial = 6;

  //___ 4.1 Pinza Izq ___
  const dedoIzq = new THREE.Group();
  dedoIzq.name = "dedoIzq";
  dedoIzq.add(createSoportePinza(0x8bd0e2), createCunaPinza(0x3e91b5));
  dedoIzq.position.set(0, mano.position.y, -separacionInicial);

  scene.add(dedoIzq);

  //___ 4.2 Pinza Der ___
  const dedoDer = new THREE.Group();
  dedoDer.name = "dedoDer";
  dedoDer.add(createSoportePinza(0x8bd0e2), createCunaPinza(0x3e91b5));
  dedoDer.position.set(0, mano.position.y, separacionInicial);
  // El segundo dedo es la transformación simétrica del primero.
  dedoDer.rotation.x = Math.PI;
  scene.add(dedoDer);


  // ____________ Agrupar todos elementos - lo del grafo ____________
  const yEje = arm.position.y;
  const yRotula = rotula.position.y;
  const yMano = mano.position.y;

  const robot = new THREE.Group();
  robot.name = "robot";
  scene.add(robot);
  robot.attach(base);

  const brazoGrupo = new THREE.Group();
  base.add(brazoGrupo);
  brazoGrupo.position.y = yEje - base.position.y;
  brazoGrupo.attach(arm);
  brazoGrupo.attach(esparrago);
  brazoGrupo.attach(rotula);

  const antebrazoGrupo = new THREE.Group();
  brazoGrupo.add(antebrazoGrupo);
  antebrazoGrupo.position.y = yRotula - yEje;
  antebrazoGrupo.attach(disco);
  for (const nervio of [nerve_1, nerve_2, nerve_3, nerve_4]) {
    antebrazoGrupo.attach(nervio);
  }

  const manoGrupo = new THREE.Group();
  antebrazoGrupo.add(manoGrupo);
  manoGrupo.position.y = yMano - yRotula;
  manoGrupo.attach(mano);
  manoGrupo.attach(dedoIzq);
  manoGrupo.attach(dedoDer);



}


function createGround(h, w,) {
  const geometrySuelo = new THREE.PlaneGeometry(h, w);
  const materialSuelo = new THREE.MeshBasicMaterial({ color: 0xc7d7de, side: THREE.DoubleSide });
  const suelo = new THREE.Mesh(geometrySuelo, materialSuelo);

  suelo.rotation.x = -Math.PI / 2; // Plano XZ
  return suelo
}

function createCylinder(r_top, r_bottom, h, color, segments) {
  const geometry = new THREE.CylinderGeometry(r_top, r_bottom, h, segments);
  const material = new THREE.MeshBasicMaterial({ color: color });
  const cylinder = new THREE.Mesh(geometry, material);
  return cylinder
}

function createPrism(width, height, depth, color) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = new THREE.MeshBasicMaterial({ color: color });
  const prism = new THREE.Mesh(geometry, material);
  return prism;
}

function createSphere(radius, color, segments = 32) {
  const geometry = new THREE.SphereGeometry(radius, segments, 16);
  const material = new THREE.MeshBasicMaterial({ color: color });
  const sphere = new THREE.Mesh(geometry, material);
  return sphere;
}


function createSoportePinza(color) {
  // El soporte ocupa la primera mitad de los 38 de largo del dedo.
  const geometry = new THREE.BoxGeometry(19, 20, 4);
  const material = new THREE.MeshBasicMaterial({ color });
  const soporte = new THREE.Mesh(geometry, material);
  soporte.position.x = 19 / 2;
  return soporte;
}

function createCunaPinza(color) {
  // La cuña pasa de 20 × 4 a 10 × 2 y mantiene plana la cara de agarre (Z = 2).
  const A = [19, 10, 2], B = [19, -10, 2];
  const C = [38, -5, 2], D = [38, 5, 2];
  const E = [19, 10, -2], F = [19, -10, -2];
  const G = [38, -5, 0], H = [38, 5, 0];

  // Los vértices de cada triángulo están en sentido antihorario vistos
  // desde fuera. Así las normales apuntan al exterior y Three.js no elimina
  // las caras por back-face culling.
  const triangulos = [
    [A, B, C], [A, C, D], // frontal: +Z
    [E, H, G], [E, G, F], // trasera: -Z
    [A, E, F], [A, F, B], // unión con el soporte: -X
    [D, C, G], [D, G, H], // punta: +X
    [A, D, H], [A, H, E], // superior: +Y
    [B, F, G], [B, G, C]  // inferior: -Y
  ];

  const vertices = [];
  for (const [a, b, c] of triangulos) {
    vertices.push(...a, ...b, ...c);
  }

  // Como esta geometria la he creado a mano, tambien tengo que indicar como se
  // coloca la textura en cada triangulo. Cada pareja cubre una cara completa.
  const uvCaraUno = [
    0, 1,  0, 0,  1, 0,
    0, 1,  1, 0,  1, 1
  ];
  const uvCaraDos = [
    0, 1,  1, 1,  1, 0,
    0, 1,  1, 0,  0, 0
  ];

  const uvs = [
    ...uvCaraUno, // cara delantera
    ...uvCaraDos, // cara trasera
    ...uvCaraDos, // lado izquierdo
    ...uvCaraUno, // lado derecho
    ...uvCaraDos, // parte superior
    ...uvCaraDos  // parte inferior
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(uvs, 2)
  );
  geometry.computeVertexNormals();

  const material = new THREE.MeshBasicMaterial({ color });
  return new THREE.Mesh(geometry, material);
}



function updateAspectRatio() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

function update() {
  // Cambios para actualizar la camara segun mvto del raton
  cameraControls.update();
}

function render() {
  requestAnimationFrame(render);
  update();

  const width = window.innerWidth;
  const height = window.innerHeight;

  // Vista general: ocupa todo el canvas.
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, width, height);
  renderer.setClearColor(COLOR_FONDO);
  renderer.clear();
  renderer.render(scene, camera);

  // Vista cenital: cuadrado situado en la esquina superior izquierda.
  const miniSize = Math.floor(Math.min(width, height) / 4);
  const miniY = height - miniSize;

  renderer.setViewport(0, miniY, miniSize, miniSize);
  renderer.setScissor(0, miniY, miniSize, miniSize);
  renderer.setScissorTest(true);
  renderer.setClearColor(0xd9e3e8);
  renderer.clear();
  renderer.render(scene, cameraCenital);

  renderer.setScissorTest(false);
}
