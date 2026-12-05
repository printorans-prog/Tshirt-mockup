import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const viewer = document.getElementById('viewer');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeeeeee);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 0.3, 4.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);
viewer.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 2;
controls.maxDistance = 8;

scene.add(new THREE.AmbientLight(0xffffff, 0.8));
const key = new THREE.DirectionalLight(0xffffff, 1.2);
key.position.set(3, 4, 5);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.5);
fill.position.set(-3, 2, -4);
scene.add(fill);

// Garment settings: body width, body height, sleeve length, hood on or off, collar on or off
const GARMENTS = {
  tshirt:    { w: 1.5, h: 1.9, sleeve: 0.45, hood: false, collar: false },
  oversized: { w: 1.9, h: 2.1, sleeve: 0.65, hood: false, collar: false },
  polo:      { w: 1.5, h: 1.9, sleeve: 0.45, hood: false, collar: true  },
  hoodie:    { w: 1.8, h: 2.0, sleeve: 0.95, hood: true,  collar: false }
};

let garmentGroup = null;
let fabricMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
let artMesh = null;
let artTexture = null;

function buildGarment(type) {
  if (garmentGroup) scene.remove(garmentGroup);
  const g = GARMENTS[type];
  garmentGroup = new THREE.Group();

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, 0.6, 8, 8, 4), fabricMaterial);
  garmentGroup.add(body);

  // Sleeves
  const sleeveGeo = new THREE.CylinderGeometry(0.28, 0.32, g.sleeve, 24);
  const left = new THREE.Mesh(sleeveGeo, fabricMaterial);
  left.rotation.z = Math.PI / 2.6;
  left.position.set(-(g.w / 2 + g.sleeve * 0.35), g.h / 2 - 0.35, 0);
  const right = left.clone();
  right.rotation.z = -Math.PI / 2.6;
  right.position.x = -left.position.x;
  garmentGroup.add(left, right);

  // Neck
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 12, 32), fabricMaterial);
  neck.rotation.x = Math.PI / 2;
  neck.position.set(0, g.h / 2, 0);
  garmentGroup.add(neck);

  // Polo collar
  if (g.collar) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.35), fabricMaterial);
    collar.position.set(0, g.h / 2 + 0.05, 0.15);
    garmentGroup.add(collar);
  }

  // Hood
  if (g.hood) {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), fabricMaterial);
    hood.scale.set(1, 0.8, 0.9);
    hood.position.set(0, g.h / 2 + 0.15, -0.3);
    garmentGroup.add(hood);
  }

  scene.add(garmentGroup);
  placeArtwork();
}

function placeArtwork() {
  if (artMesh) {
    garmentGroup.remove(artMesh);
    artMesh = null;
  }
  if (!artTexture) return;
  const type = document.getElementById('garment').value;
  const g = GARMENTS[type];
  const size = parseFloat(document.getElementById('size').value);
  const height = parseFloat(document.getElementById('height').value);
  const aspect = artTexture.image.width / artTexture.image.height;
  const mat = new THREE.MeshStandardMaterial({
    map: artTexture,
    transparent: true,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  artMesh = new THREE.Mesh(new THREE.PlaneGeometry(size * aspect, size), mat);
  artMesh.position.set(0, height, 0.31);
  garmentGroup.add(artMesh);
}

function resize() {
  const w = viewer.clientWidth;
  const h = viewer.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// Controls
document.getElementById('garment').addEventListener('change', e => buildGarment(e.target.value));

document.getElementById('color').addEventListener('input', e => {
  fabricMaterial.color.set(e.target.value);
});

document.getElementById('art').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  new THREE.TextureLoader().load(url, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    artTexture = tex;
    placeArtwork();
  });
});

document.getElementById('size').addEventListener('input', placeArtwork);
document.getElementById('height').addEventListener('input', placeArtwork);

document.getElementById('download').addEventListener('click', () => {
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = 'mockup.png';
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

resize();
buildGarment('tshirt');
animate();
