import * as THREE from 'three';

let scene, camera, renderer, agentMesh, groundMesh;
let worldObjects = [];

export function initWorld(canvasElement) {
  // Create scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);
  scene.fog = new THREE.Fog(0x1a1a2e, 20, 50);

  // Create camera
  camera = new THREE.PerspectiveCamera(
    60,
    canvasElement.clientWidth / canvasElement.clientHeight,
    0.1,
    1000
  );
  camera.position.set(0, 12, 20);
  camera.lookAt(0, 0, 0);

  // Create renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvasElement,
    antialias: true
  });
  renderer.setSize(canvasElement.clientWidth, canvasElement.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(10, 20, 10);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 50;
  directionalLight.shadow.camera.left = -30;
  directionalLight.shadow.camera.right = 30;
  directionalLight.shadow.camera.top = 30;
  directionalLight.shadow.camera.bottom = -30;
  scene.add(directionalLight);

  // Ground plane
  const groundGeometry = new THREE.PlaneGeometry(60, 60);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d4a3e,
    roughness: 0.8
  });
  groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Grid helper
  const gridHelper = new THREE.GridHelper(60, 30, 0x444444, 0x222222);
  scene.add(gridHelper);

  // Create agent mesh (a simple capsule-like shape)
  const agentGeometry = new THREE.Group();

  // Body
  const bodyGeometry = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 16);
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x4fc3f7,
    emissive: 0x1e88e5,
    emissiveIntensity: 0.2
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.6;
  body.castShadow = true;
  agentGeometry.add(body);

  // Head
  const headGeometry = new THREE.SphereGeometry(0.35, 16, 16);
  const headMaterial = new THREE.MeshStandardMaterial({
    color: 0x64b5f6,
    emissive: 0x1e88e5,
    emissiveIntensity: 0.3
  });
  const head = new THREE.Mesh(headGeometry, headMaterial);
  head.position.y = 1.5;
  head.castShadow = true;
  agentGeometry.add(head);

  // Eyes (direction indicators)
  const eyeGeometry = new THREE.SphereGeometry(0.08, 8, 8);
  const eyeMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.5
  });
  const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  leftEye.position.set(-0.15, 1.55, 0.25);
  agentGeometry.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
  rightEye.position.set(0.15, 1.55, 0.25);
  agentGeometry.add(rightEye);

  agentMesh = agentGeometry;
  scene.add(agentMesh);

  // Handle window resize
  window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
  const canvas = renderer.domElement;
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
}

export function addWorldObject(objectConfig) {
  let mesh;

  switch (objectConfig.type) {
    case 'tree':
      mesh = createTree(objectConfig);
      break;
    case 'rock':
      mesh = createRock(objectConfig);
      break;
    case 'artifact':
      mesh = createArtifact(objectConfig);
      break;
    case 'cube':
      mesh = createCube(objectConfig);
      break;
    default:
      mesh = createCube(objectConfig);
  }

  mesh.userData = objectConfig;
  scene.add(mesh);
  worldObjects.push({ config: objectConfig, mesh });

  return mesh;
}

function createTree(config) {
  const tree = new THREE.Group();

  // Trunk
  const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 2, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 1;
  trunk.castShadow = true;
  tree.add(trunk);

  // Foliage
  const foliageGeometry = new THREE.SphereGeometry(1.2, 8, 8);
  const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5a2d });
  const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
  foliage.position.y = 2.5;
  foliage.castShadow = true;
  tree.add(foliage);

  tree.position.set(config.position.x, 0, config.position.z);
  return tree;
}

function createRock(config) {
  const rockGeometry = new THREE.DodecahedronGeometry(0.8, 0);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x555555,
    roughness: 0.9
  });
  const rock = new THREE.Mesh(rockGeometry, rockMaterial);
  rock.position.set(config.position.x, 0.4, config.position.z);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

function createArtifact(config) {
  const artifactGroup = new THREE.Group();

  // Base
  const baseGeometry = new THREE.CylinderGeometry(0.3, 0.5, 0.2, 6);
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  base.position.y = 0.1;
  artifactGroup.add(base);

  // Crystal
  const crystalGeometry = new THREE.OctahedronGeometry(0.5);
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: 0xff00ff,
    emissive: 0xff00ff,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.8
  });
  const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
  crystal.position.y = 0.8;
  crystal.rotation.y = Math.PI / 4;
  artifactGroup.add(crystal);

  artifactGroup.position.set(config.position.x, 0, config.position.z);

  // Animate rotation
  artifactGroup.userData.rotate = true;

  return artifactGroup;
}

function createCube(config) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshStandardMaterial({
    color: config.color || 0x888888
  });
  const cube = new THREE.Mesh(geometry, material);
  cube.position.set(config.position.x, 0.5, config.position.z);
  cube.castShadow = true;
  cube.receiveShadow = true;
  return cube;
}

export function setAgentVisual(position, rotation) {
  if (agentMesh) {
    agentMesh.position.set(position.x, position.y, position.z);
    agentMesh.rotation.y = rotation.y;

    // Update camera to follow agent
    const cameraOffset = new THREE.Vector3(0, 12, 20);
    const targetPosition = new THREE.Vector3(position.x, 0, position.z);
    camera.position.x = targetPosition.x + cameraOffset.x * 0.3;
    camera.position.y = cameraOffset.y;
    camera.position.z = targetPosition.z + cameraOffset.z;
    camera.lookAt(targetPosition);
  }
}

export function renderFrame() {
  // Animate artifacts
  worldObjects.forEach(obj => {
    if (obj.mesh.userData.rotate) {
      obj.mesh.rotation.y += 0.01;
      obj.mesh.children[1].rotation.y += 0.02; // Crystal rotation
    }
  });

  renderer.render(scene, camera);
}

export function getScene() {
  return scene;
}

export function getWorldObjects() {
  return worldObjects;
}
