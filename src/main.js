import 'bootstrap/dist/css/bootstrap.min.css';
import './style.css';

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const container = document.querySelector('#canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b16);

const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);
camera.position.set(3, 2, 5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0.7, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(container.clientWidth, container.clientHeight),
  0.55,
  0.45,
  0.15
);
composer.addPass(bloomPass);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
keyLight.position.set(4, 6, 4);
scene.add(keyLight);

const accentLight = new THREE.PointLight(0x00e5ff, 3.2, 12);
accentLight.position.set(-3, 2.5, 3);
scene.add(accentLight);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(3.4, 80),
  new THREE.MeshStandardMaterial({
    color: 0x07111f,
    roughness: 0.7,
    metalness: 0.2
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.04;
scene.add(floor);

const loader = new GLTFLoader();

let products = [];
let currentModel = null;
let currentProductId = 'neowatch';
let animationEnabled = true;
let wireframeEnabled = false;
let lightEnabled = true;
let materialMode = 0;
let detailViewEnabled = false;

const clock = new THREE.Clock();
const cyanPulseShader = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(0x00e5ff) },
    uColorB: { value: new THREE.Color(0x7c4dff) }
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNormal;

    void main() {
      vUv = uv;
      vNormal = normal;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColorA;
    uniform vec3 uColorB;

    varying vec2 vUv;
    varying vec3 vNormal;

    void main() {
      float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
      float scan = smoothstep(0.0, 1.0, vUv.y) * pulse;
      vec3 color = mix(uColorA, uColorB, scan);
      float glow = 0.7 + pulse * 0.5;

      gl_FragColor = vec4(color * glow, 1.0);
    }
  `
});

const productName = document.querySelector('#productName');
const productTagline = document.querySelector('#productTagline');
const productDescription = document.querySelector('#productDescription');
const productMaterials = document.querySelector('#productMaterials');
const productInteraction = document.querySelector('#productInteraction');
const productImage = document.querySelector('#productImage');

function createTechMaterial(color, metalness = 0.4, roughness = 0.35) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness
  });
}

function createScreenMaterial(color = 0x00e5ff) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.6,
    metalness: 0.1,
    roughness: 0.18
  });
}

function createNeoWatchFallback() {
  const group = new THREE.Group();
  group.name = 'NeoWatch temporary model';

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.22, 1.55),
    createTechMaterial(0x111827, 0.75, 0.22)
  );
  body.position.y = 0.75;
  group.add(body);

  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.04, 1.22),
    createScreenMaterial(0x00e5ff)
  );
  screen.position.set(0, 0.89, 0);
  group.add(screen);

  const topStrap = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 1.35),
    createTechMaterial(0x050816, 0.2, 0.55)
  );
  topStrap.position.set(0, 0.68, -1.45);
  group.add(topStrap);

  const bottomStrap = topStrap.clone();
  bottomStrap.position.z = 1.45;
  group.add(bottomStrap);

  const sideButton = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.13, 0.36),
    createTechMaterial(0x7c4dff, 0.5, 0.3)
  );
  sideButton.position.set(0.72, 0.78, 0);
  group.add(sideButton);

  return group;
}

function createNeoLensFallback() {
  const group = new THREE.Group();
  group.name = 'NeoLens temporary model';

  const frameMaterial = createTechMaterial(0x111827, 0.6, 0.28);
  const lensMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x9adfff,
    transparent: true,
    opacity: 0.33,
    roughness: 0.04,
    metalness: 0,
    transmission: 0.25
  });
  const hudMaterial = createScreenMaterial(0x00e5ff);

  const leftLens = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 18, 64), frameMaterial);
  leftLens.position.set(-0.52, 0.9, 0);
  group.add(leftLens);

  const rightLens = leftLens.clone();
  rightLens.position.x = 0.52;
  group.add(rightLens);

  const leftGlass = new THREE.Mesh(new THREE.CircleGeometry(0.36, 48), lensMaterial);
  leftGlass.position.set(-0.52, 0.9, 0.01);
  group.add(leftGlass);

  const rightGlass = leftGlass.clone();
  rightGlass.position.x = 0.52;
  group.add(rightGlass);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.08), frameMaterial);
  bridge.position.set(0, 0.9, 0);
  group.add(bridge);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.25), frameMaterial);
  leftArm.position.set(-0.98, 0.9, -0.58);
  leftArm.rotation.y = 0.2;
  group.add(leftArm);

  const rightArm = leftArm.clone();
  rightArm.position.x = 0.98;
  rightArm.rotation.y = -0.2;
  group.add(rightArm);

  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.08), createScreenMaterial(0x7c4dff));
  sensor.position.set(0, 1.25, 0.08);
  group.add(sensor);

  const hud = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), hudMaterial);
  hud.position.set(0.52, 0.9, 0.08);
  group.add(hud);

  return group;
}

function createNeoHubFallback() {
  const group = new THREE.Group();
  group.name = 'NeoHub temporary model';

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.82, 1.7, 64),
    createTechMaterial(0x111827, 0.45, 0.38)
  );
  body.position.y = 0.86;
  group.add(body);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.045, 20, 90),
    createScreenMaterial(0x00e5ff)
  );
  ring.position.y = 1.78;
  ring.rotation.x = Math.PI / 2;
  ring.name = 'AI glowing ring';
  group.add(ring);

  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.3, 0.04),
    createScreenMaterial(0x7c4dff)
  );
  screen.position.set(0, 1.1, 0.75);
  group.add(screen);

  for (let i = 0; i < 8; i += 1) {
    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.018, 0.035),
      createTechMaterial(0x94a3b8, 0.8, 0.26)
    );
    grille.position.set(0, 0.45 + i * 0.055, 0.78);
    group.add(grille);
  }

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 0.12, 64),
    createTechMaterial(0x050816, 0.55, 0.3)
  );
  base.position.y = 0.06;
  group.add(base);

  return group;
}

function createFallbackModel(productId) {
  if (productId === 'neolens') return createNeoLensFallback();
  if (productId === 'neohub') return createNeoHubFallback();
  return createNeoWatchFallback();
}

function removeCurrentModel() {
  if (!currentModel) return;

  scene.remove(currentModel);

  currentModel.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();

      if (Array.isArray(child.material)) {
        child.material.forEach((material) => material.dispose());
      } else {
        child.material?.dispose();
      }
    }
  });

  currentModel = null;
}

function normaliseModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();

  box.getSize(size);
  box.getCenter(center);

  const maxDimension = Math.max(size.x, size.y, size.z);
  const scale = maxDimension > 0 ? 2.4 / maxDimension : 1;

  model.scale.setScalar(scale);

  const scaledCenter = center.clone().multiplyScalar(scale);
  model.position.sub(scaledCenter);

  const newBox = new THREE.Box3().setFromObject(model);
  const yOffset = -newBox.min.y + 0.02;
  model.position.y += yOffset;

  model.traverse((child) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;

    if (
      child.name.toLowerCase().includes('airing') ||
      child.name.toLowerCase().includes('ring')
    ) {
      child.material = cyanPulseShader;
    }

    child.material.wireframe = wireframeEnabled;
  }
});
}

function applyWireframe() {
  if (!currentModel) return;

  currentModel.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material.wireframe = wireframeEnabled;
    }
  });
}

function loadProductModel(product) {
  removeCurrentModel();

  loader.load(
    product.model,
    (gltf) => {
      currentModel = gltf.scene;
      normaliseModel(currentModel);
      scene.add(currentModel);
      applyWireframe();
    },
    undefined,
    () => {
      currentModel = createFallbackModel(product.id);
      normaliseModel(currentModel);
      scene.add(currentModel);
      applyWireframe();
      console.warn(`${product.model} not found yet. Temporary model is displayed.`);
    }
  );
}

function updateProductInformation(product) {
  productName.textContent = product.name;
  productTagline.textContent = product.tagline;
  productDescription.textContent = product.description;
  productMaterials.textContent = product.materials;
  productInteraction.textContent = product.interaction;

  productImage.style.display = 'block';
  productImage.src = product.image;
  productImage.alt = `${product.name} product image`;

  productImage.onerror = () => {
    productImage.style.display = 'none';
  };
}

function setActiveButton(productId) {
  document.querySelectorAll('.model-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.product === productId);
  });
}

function setProduct(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  currentProductId = productId;
  materialMode = 0;
  detailViewEnabled = false;

  setActiveButton(productId);
  updateProductInformation(product);
  loadProductModel(product);
  setCameraView('reset');
}

function setCameraView(view) {
  if (view === 'front') camera.position.set(0, 1.4, 5);
  if (view === 'side') camera.position.set(5, 1.4, 0);
  if (view === 'top') camera.position.set(0, 6, 0.001);
  if (view === 'reset') camera.position.set(3, 2, 5);

  controls.target.set(0, 0.75, 0);
  controls.update();
}

function changeMaterialMode() {
  materialMode = (materialMode + 1) % 3;

  if (!currentModel) return;

  currentModel.traverse((child) => {
    if (!child.isMesh || !child.material) return;

    if (materialMode === 0) {
      child.material.color?.set(0xffffff);
    }

    if (materialMode === 1) {
      child.material.color?.offsetHSL(0.08, 0.15, 0.04);
    }

    if (materialMode === 2) {
      child.material.color?.set(0x00e5ff);
    }
  });
}

function toggleDetailView() {
  detailViewEnabled = !detailViewEnabled;

  if (detailViewEnabled) {
    camera.position.set(1.2, 1.1, 2.2);
  } else {
    camera.position.set(3, 2, 5);
  }

  controls.target.set(0, 0.85, 0);
  controls.update();
}

document.querySelectorAll('.model-btn').forEach((button) => {
  button.addEventListener('click', () => {
    setProduct(button.dataset.product);
  });
});

document.querySelector('#startAnimation').addEventListener('click', () => {
  animationEnabled = true;
});

document.querySelector('#stopAnimation').addEventListener('click', () => {
  animationEnabled = false;
});

document.querySelector('#toggleWireframe').addEventListener('click', () => {
  wireframeEnabled = !wireframeEnabled;
  applyWireframe();
});

document.querySelector('#changeMaterial').addEventListener('click', () => {
  changeMaterialMode();
});

document.querySelector('#toggleLight').addEventListener('click', () => {
  lightEnabled = !lightEnabled;
  keyLight.visible = lightEnabled;
  accentLight.visible = lightEnabled;
});

document.querySelector('#detailView').addEventListener('click', () => {
  toggleDetailView();
});

document.querySelector('#frontView').addEventListener('click', () => {
  setCameraView('front');
});

document.querySelector('#sideView').addEventListener('click', () => {
  setCameraView('side');
});

document.querySelector('#topView').addEventListener('click', () => {
  setCameraView('top');
});

document.querySelector('#resetCamera').addEventListener('click', () => {
  setCameraView('reset');
});

async function loadProductData() {
  const response = await fetch('./data/products.json');
  const data = await response.json();

  products = data.products;
  setProduct('neowatch');
}

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  cyanPulseShader.uniforms.uTime.value = elapsed;

  if (currentModel && animationEnabled) {
    if (currentProductId === 'neowatch') {
      currentModel.rotation.y += 0.012;
      currentModel.scale.y = 1 + Math.sin(elapsed * 3) * 0.015;
    }

    if (currentProductId === 'neolens') {
      currentModel.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
      currentModel.position.y = Math.sin(elapsed * 1.8) * 0.05 + 0.1;
    }

    if (currentProductId === 'neohub') {
      currentModel.rotation.y += 0.008;
      currentModel.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.025);
    }
  }

  accentLight.intensity = lightEnabled ? 2.6 + Math.sin(elapsed * 2) * 0.8 : 0;

  controls.update();
  composer.render();
}

function resizeRenderer() {
  const width = container.clientWidth;
  const height = container.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
  composer.setSize(width, height);
  bloomPass.setSize(width, height);
}

window.addEventListener('resize', resizeRenderer);

loadProductData();
animate();