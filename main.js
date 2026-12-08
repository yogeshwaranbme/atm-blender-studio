import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';

// ==========================================
// 1. RENDERER & 9:16 CAMERA SETUP
// ==========================================
const container = document.getElementById('shorts-frame');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd8d3c5);

const camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.1, 100);
camera.position.set(-0.3, 2.5, 8.2);
camera.lookAt(-0.3, 1.5, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(-0.3, 1.5, 0);

// ==========================================
// 2. LIGHTING (Warm Courtyard Daylight)
// ==========================================
const hemiLight = new THREE.HemisphereLight(0xfffdf5, 0x8d8275, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.85);
sunLight.position.set(5, 9, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 25;
const d = 7;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// ==========================================
// 3. PROCEDURAL TEXTURES (Tiles, Granite, Wall, Sign)
// ==========================================
function createTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#c5c9cc';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#70757a';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  return tex;
}

function createGraniteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7d7b78';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const shade = Math.random() > 0.5 ? '#52504e' : '#a8a6a1';
    ctx.fillStyle = shade;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPivotSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#123142';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#d9a72e';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#f2b718';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PIVOT', 256, 84);
  return new THREE.CanvasTexture(canvas);
}

// ==========================================
// 4. ENVIRONMENT ARCHITECTURE
// ==========================================
const envGroup = new THREE.Group();
scene.add(envGroup);

const lowerFloor = new THREE.Mesh(
  new THREE.BoxGeometry(16, 0.4, 12),
  new THREE.MeshStandardMaterial({ color: 0x7c6659, roughness: 0.85 })
);
lowerFloor.position.set(0, -0.2, 1);
lowerFloor.receiveShadow = true;
envGroup.add(lowerFloor);

const stepMat = new THREE.MeshStandardMaterial({ color: 0xc2c6c9, roughness: 0.7 });
const step1 = new THREE.Mesh(new THREE.BoxGeometry(16, 0.22, 5.5), stepMat);
step1.position.set(0, 0.11, -1.5);
step1.receiveShadow = true;
step1.castShadow = true;
envGroup.add(step1);

const patioFloor = new THREE.Mesh(
  new THREE.BoxGeometry(16, 0.22, 5),
  new THREE.MeshStandardMaterial({ map: createTileTexture(), roughness: 0.55 })
);
patioFloor.position.set(0, 0.33, -1.8);
patioFloor.receiveShadow = true;
patioFloor.castShadow = true;
envGroup.add(patioFloor);

const tealWall = new THREE.Mesh(
  new THREE.BoxGeometry(16, 1.35, 0.3),
  new THREE.MeshStandardMaterial({ color: 0x227c6c, roughness: 0.65 })
);
tealWall.position.set(0, 1.1, -3.6);
tealWall.receiveShadow = true;
envGroup.add(tealWall);

const creamWall = new THREE.Mesh(
  new THREE.BoxGeometry(16, 3.2, 0.3),
  new THREE.MeshStandardMaterial({ color: 0xeae4d3, roughness: 0.75 })
);
creamWall.position.set(0, 3.35, -3.6);
creamWall.receiveShadow = true;
envGroup.add(creamWall);

for (let y = 2.0; y <= 4.4; y += 0.4) {
  const groove = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.025, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xd6ceb8, roughness: 0.8 })
  );
  groove.position.set(0, y, -3.6);
  envGroup.add(groove);
}

const door = new THREE.Mesh(
  new THREE.BoxGeometry(1.45, 2.9, 0.12),
  new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.6 })
);
door.position.set(-1.65, 1.88, -3.44);
door.receiveShadow = true;
envGroup.add(door);

const doorKnob = new THREE.Mesh(
  new THREE.SphereGeometry(0.05, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xd9a72e, metalness: 0.8, roughness: 0.2 })
);
doorKnob.position.set(-1.1, 1.75, -3.35);
envGroup.add(doorKnob);

const tableGroup = new THREE.Group();
tableGroup.position.set(-0.95, 0.44, -2.6);
const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3e, roughness: 0.65 });
const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.75), woodMat);
tableTop.position.y = 1.05;
tableTop.castShadow = true;
tableGroup.add(tableTop);

[[-0.56, -0.3], [0.56, -0.3], [-0.56, 0.3], [0.56, 0.3]].forEach(([lx, lz]) => {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.08), woodMat);
  leg.position.set(lx, 0.525, lz);
  leg.castShadow = true;
  tableGroup.add(leg);
});
envGroup.add(tableGroup);

const tapGroup = new THREE.Group();
tapGroup.position.set(0.55, 2.35, -3.42);
const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a22a, metalness: 0.85, roughness: 0.25 });
const tapPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16), brassMat);
tapPipe.rotation.x = Math.PI / 2;
const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 16), brassMat);
tapSpout.position.set(0, -0.06, 0.09);
tapGroup.add(tapPipe, tapSpout);
envGroup.add(tapGroup);

const pivotSign = new THREE.Mesh(
  new THREE.BoxGeometry(1.3, 0.4, 0.06),
  new THREE.MeshStandardMaterial({ map: createPivotSignTexture(), roughness: 0.4 })
);
pivotSign.position.set(1.65, 3.25, -3.44);
envGroup.add(pivotSign);

// ==========================================
// 5. PROPS: GRANITE WASHING STONE & BLUE BUCKET
// ==========================================
const graniteMat = new THREE.MeshStandardMaterial({ map: createGraniteTexture(), roughness: 0.85 });
const stoneGroup = new THREE.Group();
stoneGroup.position.set(-1.1, 0, 1.35);

const stoneSlab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.24, 1.25), graniteMat);
stoneSlab.position.y = 0.92;
stoneSlab.castShadow = true;
stoneSlab.receiveShadow = true;
stoneGroup.add(stoneSlab);

const stoneLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.85), graniteMat);
stoneLeg1.position.set(-0.5, 0.41, 0);
stoneLeg1.castShadow = true;
const stoneLeg2 = stoneLeg1.clone();
stoneLeg2.position.x = 0.5;
stoneGroup.add(stoneLeg1, stoneLeg2);
scene.add(stoneGroup);

function createBucket() {
  const group = new THREE.Group();
  const bucketMat = new THREE.MeshStandardMaterial({
    color: 0x165be0,
    roughness: 0.35,
    side: THREE.DoubleSide
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 0.85, 32, 1, true), bucketMat);
  body.position.y = 0.425;
  body.castShadow = true;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), bucketMat);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = 0.01;

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 32),
    new THREE.MeshStandardMaterial({ color: 0x7cc4fa, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.68;

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.012, 8, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xb0b8c4, metalness: 0.85, roughness: 0.25 })
  );
  handle.position.y = 0.82;
  handle.rotation.x = Math.PI * 0.65;

  group.add(body, bottom, water, handle);
  return { group, water };
}

const floorBucket = createBucket();
floorBucket.group.position.set(0.88, 0, 1.65);
scene.add(floorBucket.group);

// ==========================================
// 6. ANIMATED CLOTH (DIP -> TWIST -> RED BALL)
// ==========================================
const clothGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.85, 24, 36);
const posAttr = clothGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const y = posAttr.getY(i);
  const angle = y * 4.2;
  const pinch = 0.65 + 0.45 * Math.sin(y * 5.0);
  const x = posAttr.getX(i) * pinch;
  const z = posAttr.getZ(i) * (2.0 - pinch);
  posAttr.setX(i, x * Math.cos(angle) - z * Math.sin(angle));
  posAttr.setZ(i, x * Math.sin(angle) + z * Math.cos(angle));
}
clothGeo.computeVertexNormals();

const whiteCloth = new THREE.Mesh(
  clothGeo,
  new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.85 })
);
whiteCloth.position.set(0.88, 1.35, 1.65);
whiteCloth.castShadow = true;
scene.add(whiteCloth);

const droplets = [];
const dropGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);
const dropMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let i = 0; i < 28; i++) {
  const d = new THREE.Mesh(dropGeo, dropMat);
  d.visible = false;
  scene.add(d);
  droplets.push(d);
}

const redBallGeo = new THREE.IcosahedronGeometry(0.24, 3);
const rPos = redBallGeo.attributes.position;
for (let i = 0; i < rPos.count; i++) {
  const vx = rPos.getX(i), vy = rPos.getY(i), vz = rPos.getZ(i);
  const n = 1 + 0.16 * Math.sin(vx * 18) * Math.cos(vy * 18) * Math.sin(vz * 18);
  rPos.setXYZ(i, vx * n, vy * n, vz * n);
}
redBallGeo.computeVertexNormals();
const redClothBall = new THREE.Mesh(
  redBallGeo,
  new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.85 })
);
redClothBall.visible = false;
redClothBall.castShadow = true;
scene.add(redClothBall);

// ==========================================
// 7. WASHING MACHINE STAND & STEEL DRUM
// ==========================================
const machineGroup = new THREE.Group();
machineGroup.position.set(1.15, 0.44, -1.35);
scene.add(machineGroup);

const frameMat = new THREE.MeshStandardMaterial({ color: 0x15434c, roughness: 0.4, metalness: 0.55 });
const w = 1.25, h = 0.72, dFrame = 1.25, bar = 0.055;

[[-w / 2, -dFrame / 2], [w / 2, -dFrame / 2], [-w / 2, dFrame / 2], [w / 2, dFrame / 2]].forEach(([x, z]) => {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(bar, h, bar), frameMat);
  leg.position.set(x, h / 2 + 0.03, z);
  leg.castShadow = true;
  machineGroup.add(leg);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 })
  );
  foot.position.set(x, 0.02, z);
  machineGroup.add(foot);
});

[0.14, h].forEach((yPos) => {
  const fb1 = new THREE.Mesh(new THREE.BoxGeometry(w + bar, bar, bar), frameMat);
  fb1.position.set(0, yPos, dFrame / 2);
  const fb2 = fb1.clone();
  fb2.position.z = -dFrame / 2;

  const lr1 = new THREE.Mesh(new THREE.BoxGeometry(bar, bar, dFrame), frameMat);
  lr1.position.set(w / 2, yPos, 0);
  const lr2 = lr1.clone();
  lr2.position.x = -w / 2;
  machineGroup.add(fb1, fb2, lr1, lr2);
});

const motorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.68), frameMat);
motorPlate.position.set(0.18, 0.14, 0.18);
machineGroup.add(motorPlate);

const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.028, 16, 48), frameMat);
topRing.rotation.x = Math.PI / 2;
topRing.position.y = h;
machineGroup.add(topRing);

[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((ang) => {
  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), frameMat);
  strut.position.set(Math.cos(ang) * 0.62, h, Math.sin(ang) * 0.62);
  strut.rotation.y = -ang;
  machineGroup.add(strut);
});

const drumGroup = new THREE.Group();
drumGroup.position.set(0, 0.35, 0);
drumGroup.scale.set(0.001, 0.001, 0.001);
drumGroup.visible = false;
machineGroup.add(drumGroup);

const steelMat = new THREE.MeshStandardMaterial({
  color: 0xdce3ea,
  metalness: 0.82,
  roughness: 0.24,
  side: THREE.DoubleSide
});
const drumWall = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.78, 48, 1, true), steelMat);
drumWall.position.y = 0.39;
drumWall.castShadow = true;

const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 16, 48), steelMat);
drumRim.rotation.x = Math.PI / 2;
drumRim.position.y = 0.78;

const drumWater = new THREE.Mesh(
  new THREE.CircleGeometry(0.44, 48),
  new THREE.MeshStandardMaterial({ color: 0xa5d8ff, roughness: 0.1, transparent: true, opacity: 0.85 })
);
drumWater.rotation.x = -Math.PI / 2;
drumWater.position.y = 0.1;
drumGroup.add(drumWall, drumRim, drumWater);

const pourBucket = createBucket();
pourBucket.group.position.set(0.55, 1.95, -1.2);
pourBucket.group.rotation.z = -Math.PI * 0.62;
pourBucket.group.visible = false;
scene.add(pourBucket.group);

// ==========================================
// 8. MASTER TIMELINE (EXACT SHOT-BY-SHOT SEQUENCE)
// ==========================================
const badge1 = document.getElementById('badge-1');
const badge2 = document.getElementById('badge-2');
const badge3 = document.getElementById('badge-3');

function resetState() {
  [badge1, badge2, badge3].forEach((b) => b.classList.remove('visible'));
  camera.position.set(-0.3, 2.5, 8.2);
  controls.target.set(-0.3, 1.5, 0);

  whiteCloth.visible = true;
  whiteCloth.position.set(0.88, 1.35, 1.65);
  whiteCloth.rotation.set(0, 0, 0);
  whiteCloth.scale.set(1, 1, 1);

  redClothBall.visible = false;
  drumGroup.visible = false;
  drumGroup.scale.set(0.001, 0.001, 0.001);
  drumWater.position.y = 0.1;
  pourBucket.group.visible = false;
  droplets.forEach((d) => (d.visible = false));
}

const masterTimeline = gsap.timeline({
  onStart: resetState
});

masterTimeline
  .call(() => badge1.classList.add('visible'), null, 0.2)
  .to(whiteCloth.position, { y: 0.95, duration: 0.5, ease: 'power2.inOut' }, 0.4)
  .to(whiteCloth.position, { y: 1.45, duration: 0.5, ease: 'power2.out' }, 0.9)
  .call(() => badge2.classList.add('visible'), null, 1.0)

  .to(whiteCloth.position, { x: -0.65, y: 1.75, z: 1.35, duration: 0.6, ease: 'power2.inOut' }, 1.5)
  .to(whiteCloth.rotation, { z: Math.PI / 2, duration: 0.6, ease: 'power2.inOut' }, 1.5)
  .call(() => {
    badge3.classList.add('visible');
    droplets.forEach((d) => {
      d.visible = true;
      d.position.set(-0.65 + (Math.random() - 0.5) * 1.4, 1.65, 1.35 + (Math.random() - 0.5) * 0.3);
      gsap.to(d.position, {
        y: 0.95 + Math.random() * 0.3,
        duration: 0.65,
        ease: 'power1.in',
        onComplete: () => (d.visible = false)
      });
    });
  }, null, 2.1)
  .to(whiteCloth.rotation, { x: Math.PI * 3, duration: 0.9, ease: 'power1.inOut' }, 2.1)

  .to(whiteCloth.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.25 }, 3.0)
  .set(whiteCloth, { visible: false }, 3.25)
  .to(camera.position, { x: 2.05, y: 2.35, z: 0.45, duration: 1.1, ease: 'power2.inOut' }, 3.1)
  .to(controls.target, { x: 1.15, y: 0.85, z: -1.35, duration: 1.1, ease: 'power2.inOut' }, 3.1)

  .set(drumGroup, { visible: true }, 4.4)
  .to(drumGroup.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: 'back.out(1.7)' }, 4.4)

  .set(pourBucket.group, { visible: true, x: 0.1, y: 2.3 }, 5.1)
  .to(pourBucket.group.position, { x: 0.65, y: 1.85, duration: 0.5, ease: 'power2.out' }, 5.1)
  .to(drumWater.position, { y: 0.52, duration: 0.8, ease: 'power1.inOut' }, 5.4)
  .to(pourBucket.group.position, { x: -0.2, y: 2.6, duration: 0.45, ease: 'power2.in' }, 6.2)
  .set(pourBucket.group, { visible: false }, 6.65)

  .set(redClothBall, { visible: true, x: 0.85, y: 2.1, z: -1.35 }, 6.7)
  .to(redClothBall.position, { x: 1.15, y: 1.25, z: -1.35, duration: 0.55, ease: 'power2.in' }, 6.7)
  .to(redClothBall.rotation, { x: 2.5, z: 1.8, duration: 0.55 }, 6.7)
  .set(redClothBall, { visible: false }, 7.25);

// ==========================================
// 9. VIDEO RECORDER & RENDER LOOP
// ==========================================
let mediaRecorder;
let recordedChunks = [];
const recordBtn = document.getElementById('record-btn');
const playBtn = document.getElementById('play-btn');
const statusText = document.getElementById('status');

playBtn.addEventListener('click', () => {
  resetState();
  masterTimeline.restart();
});

recordBtn.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    recordBtn.textContent = 'Record 9:16 Video';
    recordBtn.classList.remove('recording');
    statusText.textContent = 'Saving...';
  } else {
    recordedChunks = [];
    const stream = renderer.domElement.captureStream(60);
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `pivot-pinion-washing-machine-${Date.now()}.webm`;
      a.click();
      statusText.textContent = 'Saved! Ready';
    };
    resetState();
    masterTimeline.restart();
    mediaRecorder.start();
    recordBtn.textContent = 'Stop & Download';
    recordBtn.classList.add('recording');
    statusText.textContent = 'Recording 9:16 (60 FPS)...';
  }
});

window.addEventListener('resize', () => {
  renderer.setSize(container.clientWidth, container.clientHeight);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
