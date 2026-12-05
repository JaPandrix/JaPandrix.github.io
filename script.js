import * as THREE from "three";

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

// ======================================================
// THREE.JS — AMBIENTE HOLOGRÁFICO
// ======================================================

const threeCanvas = document.querySelector("#three-canvas");

let scene;
let camera;
let renderer;
let particles;
let crystal;
let crystalSecondary;
let animationFrame;

const mouse = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0
};

function initializeThree() {
  if (!threeCanvas) return;

  try {
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    camera.position.z = 45;

    renderer = new THREE.WebGLRenderer({
      canvas: threeCanvas,
      alpha: true,
      antialias: false,
      powerPreference: "low-power"
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.25)
    );

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    renderer.setClearColor(0x000000, 0);

    const particleCount = 900;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const colorOptions = [
      new THREE.Color("#65f5ff"),
      new THREE.Color("#55aaff"),
      new THREE.Color("#bd8aff")
    ];

    for (let i = 0; i < particleCount; i++) {
      const index = i * 3;

      positions[index] = (Math.random() - 0.5) * 100;
      positions[index + 1] = (Math.random() - 0.5) * 65;
      positions[index + 2] = (Math.random() - 0.5) * 60;

      const color = colorOptions[
        Math.floor(Math.random() * colorOptions.length)
      ];

      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    particleGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    particles = new THREE.Points(
      particleGeometry,
      particleMaterial
    );

    scene.add(particles);

    const crystalGeometry = new THREE.IcosahedronGeometry(8, 1);

    const crystalMaterial = new THREE.MeshBasicMaterial({
      color: 0x65f5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45
    });

    crystal = new THREE.Mesh(
      crystalGeometry,
      crystalMaterial
    );

    crystal.position.set(18, 3, -12);
    scene.add(crystal);

    const secondaryGeometry = new THREE.OctahedronGeometry(5, 1);

    const secondaryMaterial = new THREE.MeshBasicMaterial({
      color: 0xbd8aff,
      wireframe: true,
      transparent: true,
      opacity: 0.35
    });

    crystalSecondary = new THREE.Mesh(
      secondaryGeometry,
      secondaryMaterial
    );

    crystalSecondary.position.set(-22, -9, -18);
    scene.add(crystalSecondary);

    animateThree();
  } catch (error) {
    console.error("[Three.js] Falha ao inicializar:", error);
  }
}

function animateThree() {
  animationFrame = requestAnimationFrame(animateThree);

  mouse.x += (mouse.targetX - mouse.x) * 0.035;
  mouse.y += (mouse.targetY - mouse.y) * 0.035;

  if (!prefersReducedMotion) {
    if (particles) {
      particles.rotation.y += 0.00035;
      particles.rotation.x += 0.00012;
    }

    if (crystal) {
      crystal.rotation.x += 0.002;
      crystal.rotation.y += 0.003;
    }

    if (crystalSecondary) {
      crystalSecondary.rotation.x -= 0.002;
      crystalSecondary.rotation.y += 0.002;
    }
  }

  camera.position.x = mouse.x * 2.5;
  camera.position.y = -mouse.y * 2.5;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}

function resizeThree() {
  if (!renderer || !camera) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.25)
  );
}

initializeThree();

window.addEventListener("resize", resizeThree);

// ======================================================
// ======================================================
// ÁTOMO 3D VFX — IMPLEMENTAÇÃO BASEADA EM "Exemplo Three.JS.txt"
// Mantém o canvas #atom-canvas e a interação por arraste do portfólio.
// ======================================================

const atomCanvas = document.querySelector("#atom-canvas");

let atomRenderer;
let atomScene;
let atomCamera;
let atomGroup;
let atomAnimationFrame;
let atomResizeObserver;
let atomPaused = false;
let atomIsDragging = false;
let atomPointer = { x: 0, y: 0 };
let atomRotation = { x: 0, y: 0 };
let atomTargetRotation = { x: 0, y: 0 };

const ATOM_CONFIG = {
  // Núcleo: quantidade de micropartículas e dimensão
  nucleusParticles: 450,
  nucleusRadius: 1.8,
  nucleusParticleSize: 0.19,
  nucleusPulse: 0.035,

  // Orbitais: quantidade de pontos decorativos e velocidade dos elétrons
  orbitParticleCount: 160,
  electronTrailLength: 34,
  orbitOpacity: 0.19,
  electronSize: 0.34,

  // Bloom: mantenha Strength baixo para evitar superexposição.
  bloomStrength: 0.38,
  bloomRadius: 0.22,
  bloomThreshold: 0.62,

  // Reduza para deixar o átomo menor dentro da área do hero.
  cameraZ: 18,
  particlePixelRatio: 1.25
};

let nucleusParticles;
let nucleusBasePositions = [];
let electronSystems = [];
let ambientParticles;
let atomClock;

// Textura radial para partículas do exemplo.
function createAtomParticleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;

  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);

  gradient.addColorStop(0, "rgba(255,255,255,0.72)");
  gradient.addColorStop(0.3, "rgba(255,255,255,0.42)");
  gradient.addColorStop(0.7, "rgba(255,255,255,0.07)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createAtomVFX() {
  if (!atomCanvas) return;

  try {
    atomScene = new THREE.Scene();

    atomCamera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    atomCamera.position.set(0, 2.5, ATOM_CONFIG.cameraZ);

    atomRenderer = new THREE.WebGLRenderer({
      canvas: atomCanvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance"
    });

    atomRenderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, ATOM_CONFIG.particlePixelRatio)
    );
    atomRenderer.setClearColor(0x000000, 0);
    atomRenderer.outputColorSpace = THREE.SRGBColorSpace;
    atomRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    atomRenderer.toneMappingExposure = 0.82;

    atomGroup = new THREE.Group();
    atomScene.add(atomGroup);

    const particleTexture = createAtomParticleTexture();

    // --------------------------------------------------
    // NÚCLEO: nuvem densa de 600 partículas em movimento
    // --------------------------------------------------
    const nucleusCount = ATOM_CONFIG.nucleusParticles;
    const nucleusGeometry = new THREE.BufferGeometry();
    const nucleusPositions = new Float32Array(nucleusCount * 3);
    const nucleusColors = new Float32Array(nucleusCount * 3);

    const protonColor = new THREE.Color(0x65eaff);
    const neutronColor = new THREE.Color(0xb58cff);

    nucleusBasePositions = [];

    for (let i = 0; i < nucleusCount; i++) {
      // Distribuição volumétrica esférica
      const radius = Math.cbrt(Math.random()) * ATOM_CONFIG.nucleusRadius;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      const index = i * 3;
      nucleusPositions[index] = x;
      nucleusPositions[index + 1] = y;
      nucleusPositions[index + 2] = z;

      nucleusBasePositions.push({
        x, y, z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.3
      });

      const color = Math.random() > 0.5 ? protonColor : neutronColor;
      nucleusColors[index] = color.r;
      nucleusColors[index + 1] = color.g;
      nucleusColors[index + 2] = color.b;
    }

    nucleusGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(nucleusPositions, 3)
    );
    nucleusGeometry.setAttribute(
      "color",
      new THREE.BufferAttribute(nucleusColors, 3)
    );

    const nucleusMaterial = new THREE.PointsMaterial({
      size: ATOM_CONFIG.nucleusParticleSize,
      map: particleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    nucleusParticles = new THREE.Points(
      nucleusGeometry,
      nucleusMaterial
    );
    atomGroup.add(nucleusParticles);

    // --------------------------------------------------
    // TRÊS CONJUNTOS ORBITAIS COM ELÉTRONS E RASTROS
    // --------------------------------------------------
    const orbitConfigs = [
      {
        radiusX: 6.2, radiusZ: 3.1,
        rotX: 0.48, rotY: 0.18, rotZ: 0.38,
        speed: 1.25, color: 0x65eaff
      },
      {
        radiusX: 6.6, radiusZ: 3.3,
        rotX: -0.58, rotY: 0.46, rotZ: -0.48,
        speed: 1.05, color: 0x7dffc5
      },
      {
        radiusX: 6.0, radiusZ: 2.9,
        rotX: 0.12, rotY: -0.38, rotZ: 1.12,
        speed: 1.42, color: 0xb58cff
      }
    ];

    electronSystems = [];

    orbitConfigs.forEach((config) => {
      const orbitGroup = new THREE.Group();
      orbitGroup.rotation.set(
        config.rotX,
        config.rotY,
        config.rotZ
      );
      atomGroup.add(orbitGroup);

      // Anel formado por pontos, não por uma linha sólida.
      const ringCount = ATOM_CONFIG.orbitParticleCount;
      const ringGeometry = new THREE.BufferGeometry();
      const ringPositions = new Float32Array(ringCount * 3);

      for (let i = 0; i < ringCount; i++) {
        const angle = (i / ringCount) * Math.PI * 2;
        const jitter = (Math.random() - 0.5) * 0.22;

        ringPositions[i * 3] =
          Math.cos(angle) * (config.radiusX + jitter);

        ringPositions[i * 3 + 1] =
          (Math.random() - 0.5) * 0.14;

        ringPositions[i * 3 + 2] =
          Math.sin(angle) * (config.radiusZ + jitter);
      }

      ringGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(ringPositions, 3)
      );

      const ringMaterial = new THREE.PointsMaterial({
        size: 0.075,
        color: config.color,
        map: particleTexture,
        transparent: true,
        opacity: ATOM_CONFIG.orbitOpacity,
        blending: THREE.NormalBlending,
        depthWrite: false
      });

      orbitGroup.add(new THREE.Points(ringGeometry, ringMaterial));

      // Elétron e trilha de partículas
      const trailLength = ATOM_CONFIG.electronTrailLength;
      const trailGeometry = new THREE.BufferGeometry();
      const trailPositions = new Float32Array(trailLength * 3);
      const trailAlpha = new Float32Array(trailLength);

      trailGeometry.setAttribute(
        "position",
        new THREE.BufferAttribute(trailPositions, 3)
      );
      trailGeometry.setAttribute(
        "aAlpha",
        new THREE.BufferAttribute(trailAlpha, 1)
      );

      const trailMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        vertexShader: `
          attribute float aAlpha;
          varying float vAlpha;
          void main() {
            vAlpha = aAlpha;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (2.0 + 2.0 * aAlpha) * (220.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying float vAlpha;
          void main() {
            vec2 p = gl_PointCoord - vec2(0.5);
            float d = length(p);
            if (d > 0.5) discard;
            float alpha = (1.0 - smoothstep(0.05, 0.5, d)) * vAlpha * 0.42;
            gl_FragColor = vec4(vec3(0.72, 0.94, 1.0), alpha);
          }
        `
      });

      const electronTrail = new THREE.Points(
        trailGeometry,
        trailMaterial
      );
      orbitGroup.add(electronTrail);

      // Núcleo luminoso do elétron, sem sprite exagerado.
      const electron = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 16),
        new THREE.MeshBasicMaterial({
          color: config.color,
          transparent: true,
          opacity: 0.95
        })
      );
      orbitGroup.add(electron);

      electronSystems.push({
        orbitGroup,
        trailGeometry,
        trailLength,
        radiusX: config.radiusX,
        radiusZ: config.radiusZ,
        speed: config.speed,
        angle: Math.random() * Math.PI * 2,
        electron
      });
    });

    // Poeira quântica discreta dentro do volume do átomo
    const ambientCount = 180;
    const ambientGeometry = new THREE.BufferGeometry();
    const ambientPositions = new Float32Array(ambientCount * 3);

    for (let i = 0; i < ambientPositions.length; i++) {
      ambientPositions[i] = (Math.random() - 0.5) * 18;
    }

    ambientGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(ambientPositions, 3)
    );

    const ambientMaterial = new THREE.PointsMaterial({
      size: 0.07,
      color: 0x8daec8,
      map: particleTexture,
      transparent: true,
      opacity: 0.22,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    ambientParticles = new THREE.Points(
      ambientGeometry,
      ambientMaterial
    );
    atomGroup.add(ambientParticles);

    // Renderização direta: preserva alpha/transparência real do canvas.

    // --------------------------------------------------
    // CONTROLE DE ARRASTE: mantém interação do portfólio
    // --------------------------------------------------
    atomCanvas.addEventListener("pointerdown", (event) => {
      atomIsDragging = true;
      atomPointer.x = event.clientX;
      atomPointer.y = event.clientY;

      if (atomCanvas.setPointerCapture) {
        atomCanvas.setPointerCapture(event.pointerId);
      }
    });

    atomCanvas.addEventListener("pointermove", (event) => {
      if (!atomIsDragging) return;

      atomTargetRotation.y +=
        (event.clientX - atomPointer.x) * 0.008;

      atomTargetRotation.x +=
        (event.clientY - atomPointer.y) * 0.008;

      atomPointer.x = event.clientX;
      atomPointer.y = event.clientY;
    });

    const stopDragging = () => {
      atomIsDragging = false;
    };

    atomCanvas.addEventListener("pointerup", stopDragging);
    atomCanvas.addEventListener("pointercancel", stopDragging);
    atomCanvas.addEventListener("lostpointercapture", stopDragging);

    // --------------------------------------------------
    // DIMENSIONAMENTO RESPONSIVO
    // --------------------------------------------------
    const resizeAtom = () => {
      if (!atomRenderer) return;

      const rect = atomCanvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);

      atomRenderer.setSize(width, height, false);

      atomCamera.aspect = width / height;
      atomCamera.updateProjectionMatrix();
    };

    if ("ResizeObserver" in window) {
      atomResizeObserver = new ResizeObserver(resizeAtom);
      atomResizeObserver.observe(atomCanvas);
    } else {
      window.addEventListener("resize", resizeAtom);
    }

    resizeAtom();

    atomClock = new THREE.Clock();
    animateAtom();

  } catch (error) {
    console.error("[Atom VFX] Falha ao inicializar:", error);
  }
}

// ======================================================
// LOOP DE ANIMAÇÃO
// ======================================================

function animateAtom() {
  if (atomPaused || !atomRenderer) return;

  atomAnimationFrame = requestAnimationFrame(animateAtom);
  const elapsedTime = atomClock.getElapsedTime();

  if (!prefersReducedMotion) {
    // Vibração controlada das micropartículas do núcleo.
    const positions = nucleusParticles.geometry.attributes.position.array;

    for (let i = 0; i < ATOM_CONFIG.nucleusParticles; i++) {
      const base = nucleusBasePositions[i];
      const pulse =
        Math.sin(elapsedTime * 3.2 * base.speed + base.phase) *
        ATOM_CONFIG.nucleusPulse;

      positions[i * 3] = base.x * (1 + pulse);
      positions[i * 3 + 1] = base.y * (1 + pulse);
      positions[i * 3 + 2] = base.z * (1 + pulse);
    }

    nucleusParticles.geometry.attributes.position.needsUpdate = true;
    nucleusParticles.rotation.y = elapsedTime * 0.22;
    nucleusParticles.rotation.z = elapsedTime * 0.11;

    // Movimento dos elétrons e dissipação gradual das trilhas.
    electronSystems.forEach((system) => {
      const angle = system.angle + elapsedTime * system.speed;
      const positions = system.trailGeometry.attributes.position.array;
      const alphas = system.trailGeometry.attributes.aAlpha.array;

      for (let i = 0; i < system.trailLength; i++) {
        const trailAngle = angle - i * 0.045;

        const x = Math.cos(trailAngle) * system.radiusX;
        const y = Math.sin(trailAngle * 2.5 + elapsedTime * 0.6) * 0.12;
        const z = Math.sin(trailAngle) * system.radiusZ;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        // Cada ponto perde opacidade até desaparecer.
        alphas[i] = Math.pow(1 - i / system.trailLength, 1.7) * 0.34;
      }

      system.trailGeometry.attributes.position.needsUpdate = true;
      system.trailGeometry.attributes.aAlpha.needsUpdate = true;

      const electronAngle = angle;
      system.electron.position.set(
        Math.cos(electronAngle) * system.radiusX,
        Math.sin(electronAngle * 2.5 + elapsedTime * 0.6) * 0.12,
        Math.sin(electronAngle) * system.radiusZ
      );
    });

    // Movimento da poeira quântica.
    if (ambientParticles) {
      ambientParticles.rotation.y = elapsedTime * 0.035;
      ambientParticles.rotation.x = Math.sin(elapsedTime * 0.12) * 0.08;
    }

    // Rotação automática; arraste manual tem prioridade.
    if (!atomIsDragging) {
      atomTargetRotation.y += 0.0008;
      atomTargetRotation.x += 0.00025;
    }

    atomRotation.x +=
      (atomTargetRotation.x - atomRotation.x) * 0.075;

    atomRotation.y +=
      (atomTargetRotation.y - atomRotation.y) * 0.075;

    atomGroup.rotation.set(
      atomRotation.x,
      atomRotation.y + Math.sin(elapsedTime * 0.18) * 0.08,
      0
    );
  }

  // Renderização direta mantém o canal alpha transparente.
  atomRenderer.render(atomScene, atomCamera);
}

// Inicializa a nova composição atômica.
createAtomVFX();
// RASTRO DE PARTÍCULAS DO MOUSE
// ======================================================

const trailCanvas = document.querySelector("#vfx-trail");
const trailContext = trailCanvas?.getContext("2d");

const trailParticles = [];

const trailColors = [
  "#bd8aff",
  "#d9b8ff",
  "#ff9bf2",
  "#ffffff"
];

let lastTrailTime = 0;
let lastPointerPosition = null;
let trailRunning = false;

function startTrail() {
  if (trailRunning || !trailContext) return;
  trailRunning = true;
  requestAnimationFrame(updateTrail);
}

function resizeTrail() {
  if (!trailCanvas || !trailContext) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  trailCanvas.width = Math.round(window.innerWidth * dpr);
  trailCanvas.height = Math.round(window.innerHeight * dpr);

  trailCanvas.style.width = `${window.innerWidth}px`;
  trailCanvas.style.height = `${window.innerHeight}px`;

  trailContext.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createParticle(x, y, options = {}) {
  const burst = options.burst || false;

  const angle = Math.random() * Math.PI * 2;
  const speed = burst
    ? Math.random() * 5 + 1
    : Math.random() * 1.5 + 0.3;

  trailParticles.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: burst
      ? Math.random() * 3.5 + 1
      : Math.random() * 2.5 + 0.8,
    life: burst ? 1 : 0.8,
    decay: burst
      ? Math.random() * 0.025 + 0.018
      : Math.random() * 0.035 + 0.025,
    color: trailColors[
      Math.floor(Math.random() * trailColors.length)
    ],
    gravity: burst ? 0.025 : 0.008
  });

  if (trailParticles.length > 120) {
    trailParticles.splice(0, trailParticles.length - 120);
  }

  startTrail();
}

function createBurst(x, y, amount = 22) {
  for (let i = 0; i < amount; i++) {
    createParticle(x, y, { burst: true });
  }
}

function updateTrail() {
  if (!trailContext) return;

  trailContext.clearRect(
    0,
    0,
    window.innerWidth,
    window.innerHeight
  );

  for (let i = trailParticles.length - 1; i >= 0; i--) {
    const particle = trailParticles[i];

    particle.x += particle.vx;
    particle.y += particle.vy;

    particle.vx *= 0.975;
    particle.vy *= 0.975;
    particle.vy += particle.gravity;

    particle.life -= particle.decay;

    if (particle.life <= 0) {
      trailParticles.splice(i, 1);
      continue;
    }

    trailContext.globalAlpha = Math.max(0, particle.life);
    trailContext.fillStyle = particle.color;

    trailContext.beginPath();

    trailContext.arc(
      particle.x,
      particle.y,
      particle.size * particle.life,
      0,
      Math.PI * 2
    );

    trailContext.fill();
  }

  trailContext.globalAlpha = 1;

  if (trailParticles.length) {
    requestAnimationFrame(updateTrail);
  } else {
    trailRunning = false;
  }
}

if (!isTouchDevice && !prefersReducedMotion) {
  resizeTrail();

  window.addEventListener("resize", resizeTrail);

  window.addEventListener("pointermove", (event) => {
    mouse.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
    mouse.targetY = (event.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener("pointerdown", (event) => {
    createBurst(event.clientX, event.clientY, 16);
  });
}

// ======================================================
// FADA (CURSOR) — estilo Navi, roxa
// ======================================================

const fairyCanvas = document.querySelector("#fairy-canvas");
const fairyCtx = fairyCanvas?.getContext("2d");

const fairyPointer = { x: -200, y: -200, lastMove: 0, seen: false };
const fairy = { x: -200, y: -200, vx: 0, vy: 0, angle: 0, flap: 0 };
const fairyDust = [];
const fairyTrail = [];
const fairyRings = [];
let fairyFocus = null;

const FAIRY_COLORS = ["#bd8aff", "#d9b8ff", "#ff9bf2", "#ffffff", "#9a73ff"];

function setFairyFocus(element) {
  fairyFocus = element;
  fairyRings.push({ x: fairy.x, y: fairy.y, r: 6, life: 1 });
}

function clearFairyFocus(element) {
  if (fairyFocus === element) fairyFocus = null;
}

function emitFairyDust(x, y, count, burst = false) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = burst ? Math.random() * 3.6 + 0.8 : Math.random() * 0.6 + 0.1;

    fairyDust.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s + (burst ? 0 : 0.15),
      size: Math.random() * 2.6 + 1,
      life: 1,
      decay: burst ? Math.random() * 0.02 + 0.014 : Math.random() * 0.018 + 0.012,
      color: FAIRY_COLORS[(Math.random() * FAIRY_COLORS.length) | 0],
      star: Math.random() < 0.45,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.2
    });
  }

  if (fairyDust.length > 150) fairyDust.splice(0, fairyDust.length - 150);
}

function drawFairyStar(ctx, x, y, r, rot) {
  ctx.beginPath();

  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.3;
    const a = rot + (i * Math.PI) / 4;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
  ctx.fill();
}

function drawFairyWing(ctx, side, size, angle) {
  ctx.save();
  ctx.rotate(side * angle);

  const cx = side * size * 0.55;
  const g = ctx.createRadialGradient(side * size * 0.15, 0, 0, cx, 0, size * 0.7);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.5, "rgba(217,184,255,0.5)");
  g.addColorStop(1, "rgba(154,115,255,0)");

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, -size * 0.1, size * 0.55, size * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderFairy(now, dt) {
  const ctx = fairyCtx;
  const f = dt * 60;
  const t = now / 1000;

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  if (!fairyPointer.seen) return;

  // Alvo: orbita botões/links em foco; senão paira perto do ponteiro.
  const focus = fairyFocus && fairyFocus.isConnected ? fairyFocus : null;
  let tx;
  let ty;

  if (focus) {
    const r = focus.getBoundingClientRect();
    const a = t * 3.2;
    tx = r.left + r.width / 2 + Math.cos(a) * (r.width / 2 + 16);
    ty = r.top + r.height / 2 + Math.sin(a) * (r.height / 2 + 14);
  } else {
    const idle = Math.min((now - fairyPointer.lastMove) / 2500, 1);
    const wr = 22 + idle * 46;
    tx = fairyPointer.x + 26 + Math.cos(t * 1.9) * wr;
    ty = fairyPointer.y - 26 + Math.sin(t * 2.7) * wr * 0.7 + Math.sin(t * 6) * 3;
  }

  const stiff = focus ? 0.09 : 0.055;
  fairy.vx += (tx - fairy.x) * stiff * f;
  fairy.vy += (ty - fairy.y) * stiff * f;

  const damp = Math.pow(0.8, f);
  fairy.vx *= damp;
  fairy.vy *= damp;
  fairy.x += fairy.vx * f;
  fairy.y += fairy.vy * f;

  const speed = Math.hypot(fairy.vx, fairy.vy);
  const targetAngle = Math.max(-0.5, Math.min(0.5, fairy.vx * 0.04));
  fairy.angle += (targetAngle - fairy.angle) * 0.15 * f;
  fairy.flap += dt * (30 + speed * 1.5);

  // Poeira de fada
  const dustCount = (speed > 1.5 ? 1 : 0) + (speed > 7 ? 1 : 0) + (focus ? 1 : 0);
  emitFairyDust(fairy.x, fairy.y, dustCount);

  ctx.globalCompositeOperation = "lighter";

  // Rastro (cometa)
  fairyTrail.push({ x: fairy.x, y: fairy.y });
  if (fairyTrail.length > 12) fairyTrail.shift();

  ctx.lineCap = "round";
  for (let i = 1; i < fairyTrail.length; i++) {
    const k = i / fairyTrail.length;
    ctx.strokeStyle = `rgba(189,138,255,${k * 0.35})`;
    ctx.lineWidth = k * 5;
    ctx.beginPath();
    ctx.moveTo(fairyTrail[i - 1].x, fairyTrail[i - 1].y);
    ctx.lineTo(fairyTrail[i].x, fairyTrail[i].y);
    ctx.stroke();
  }

  // Partículas
  for (let i = fairyDust.length - 1; i >= 0; i--) {
    const p = fairyDust[i];

    p.x += p.vx * f;
    p.y += p.vy * f;
    p.vy += 0.02 * f;
    p.vx *= 0.97;
    p.rot += p.spin * f;
    p.life -= p.decay * f;

    if (p.life <= 0) {
      fairyDust.splice(i, 1);
      continue;
    }

    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;

    if (p.star) {
      drawFairyStar(ctx, p.x, p.y, p.size * 2.2 * p.life, p.rot);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.shadowBlur = 0;

  // Ondas de energia (foco / clique)
  for (let i = fairyRings.length - 1; i >= 0; i--) {
    const ring = fairyRings[i];

    ring.r += 2.2 * f;
    ring.life -= 0.035 * f;

    if (ring.life <= 0) {
      fairyRings.splice(i, 1);
      continue;
    }

    ctx.globalAlpha = ring.life * 0.7;
    ctx.strokeStyle = "#bd8aff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Corpo da fada
  ctx.save();
  ctx.translate(fairy.x, fairy.y);
  ctx.rotate(fairy.angle);

  const pulse = 0.85 + Math.sin(t * 9) * 0.15;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 38 * pulse);
  glow.addColorStop(0, "rgba(189,138,255,0.55)");
  glow.addColorStop(0.45, "rgba(120,80,255,0.18)");
  glow.addColorStop(1, "rgba(120,80,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 38 * pulse, 0, Math.PI * 2);
  ctx.fill();

  const flapSin = Math.sin(fairy.flap);
  for (const side of [-1, 1]) {
    drawFairyWing(ctx, side, 17, -0.55 + flapSin * 0.5);
    drawFairyWing(ctx, side, 11, 0.45 - flapSin * 0.4);
  }

  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.5, "rgba(233,216,255,0.85)");
  core.addColorStop(1, "rgba(189,138,255,0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

if (fairyCtx && !isTouchDevice && !prefersReducedMotion) {
  function resizeFairy() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    fairyCanvas.width = Math.round(window.innerWidth * dpr);
    fairyCanvas.height = Math.round(window.innerHeight * dpr);
    fairyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeFairy();
  window.addEventListener("resize", resizeFairy);

  window.addEventListener("pointermove", (event) => {
    fairyPointer.x = event.clientX;
    fairyPointer.y = event.clientY;
    fairyPointer.lastMove = performance.now();

    if (!fairyPointer.seen) {
      fairyPointer.seen = true;
      fairy.x = event.clientX + 40;
      fairy.y = event.clientY - 40;
    }
  });

  window.addEventListener("pointerdown", (event) => {
    emitFairyDust(event.clientX, event.clientY, 22, true);

    fairy.vx += (event.clientX - fairy.x) * 0.18;
    fairy.vy += (event.clientY - fairy.y) * 0.18;

    emitFairyDust(fairy.x, fairy.y, 14, true);
    fairyRings.push({ x: event.clientX, y: event.clientY, r: 4, life: 1 });
  });

  let fairyLast = performance.now();

  const fairyLoop = (now) => {
    const dt = Math.min((now - fairyLast) / 1000, 0.05);
    fairyLast = now;

    renderFairy(now, dt);
    requestAnimationFrame(fairyLoop);
  };

  requestAnimationFrame(fairyLoop);
}

// ======================================================
// INTERAÇÃO CRISTAL ENERGÉTICO
// ======================================================

const interactiveElements = document.querySelectorAll(
  ".interactive-card, .magnetic, .nav-link"
);

interactiveElements.forEach((element) => {
  element.addEventListener("pointerenter", (event) => {
    document.body.classList.add("cursor-hover");

    if (element.matches(".magnetic, .nav-link")) setFairyFocus(element);

    if (
      element.classList.contains("interactive-card") &&
      !isTouchDevice &&
      !prefersReducedMotion
    ) {
      element.classList.remove("crystal-hit");

      void element.offsetWidth;

      element.classList.add("crystal-hit");

      createBurst(event.clientX, event.clientY, 24);
    }
  });

  element.addEventListener("pointerleave", () => {
    document.body.classList.remove("cursor-hover");
    clearFairyFocus(element);
  });

  element.addEventListener("pointermove", (event) => {
    if (!element.classList.contains("interactive-card")) return;

    const rect = element.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    element.style.setProperty("--mouse-x", `${x}px`);
    element.style.setProperty("--mouse-y", `${y}px`);
  });

  element.addEventListener("animationend", (event) => {
    if (event.animationName === "crystal-impact") {
      element.classList.remove("crystal-hit");
    }
  });
});

// ======================================================
// EFEITO MAGNÉTICO NOS BOTÕES
// ======================================================

if (!isTouchDevice && !prefersReducedMotion) {
  document.querySelectorAll(".magnetic").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();

      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      element.style.transform =
        `translate(${x * 0.12}px, ${y * 0.12}px)`;
    });

    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

// ======================================================
// REVELAÇÃO DE ELEMENTOS NO SCROLL
// ======================================================

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    }
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => {
    element.classList.add("visible");
  });
}

// ======================================================
// MINI-CENAS VFX DAS TAGS (AI & AUTOMATION / 3D EXPERIENCE)
// ======================================================

const tagScenes = [];
let lastTagTime = 1.5;

// --- AI & AUTOMATION: rede neural 2D com pulsos de dados ---
function createAiTagScene(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const layers = [3, 5, 4, 2];
  const layerColors = ["#65f5ff", "#55aaff", "#55aaff", "#bd8aff"];

  let w = 0;
  let h = 0;
  let nodes = [];
  let links = [];
  let startLinks = [];
  const pulses = [];
  let nextSpawn = 0;
  let lastT = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.getBoundingClientRect();

    w = rect.width;
    h = rect.height;
    if (!w || !h) return;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = 18;
    const padY = 14;

    nodes = [];
    links = [];
    pulses.length = 0;

    layers.forEach((count, layer) => {
      for (let i = 0; i < count; i++) {
        nodes.push({
          layer,
          x: padX + ((w - padX * 2) * layer) / (layers.length - 1),
          y: padY + ((h - padY * 2) * (i + 0.5)) / count,
          glow: 0,
          out: []
        });
      }
    });

    nodes.forEach((a) => {
      nodes.forEach((b) => {
        if (b.layer === a.layer + 1) {
          const link = { a, b };
          links.push(link);
          a.out.push(link);
        }
      });
    });

    startLinks = links.filter((l) => l.a.layer === 0);
  }

  function spawn(link) {
    pulses.push({ link, p: 0, speed: 0.7 + Math.random() * 0.6 });
  }

  function render(t) {
    if (!w || !h) return;

    const dt = Math.min(Math.max(t - lastT, 0), 0.05);
    lastT = t;

    ctx.clearRect(0, 0, w, h);

    if (t >= nextSpawn && startLinks.length) {
      spawn(startLinks[(Math.random() * startLinks.length) | 0]);
      nextSpawn = t + 0.22 + Math.random() * 0.25;
    }

    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.p += p.speed * dt;

      if (p.p >= 1) {
        p.link.b.glow = 1;
        const out = p.link.b.out;

        if (out.length && pulses.length < 28) {
          spawn(out[(Math.random() * out.length) | 0]);
        }

        pulses.splice(i, 1);
      }
    }

    // Varredura
    const sx = ((t * 0.35) % 1.2 - 0.1) * w;
    const sg = ctx.createLinearGradient(sx - 14, 0, sx + 14, 0);
    sg.addColorStop(0, "rgba(101,245,255,0)");
    sg.addColorStop(0.5, "rgba(101,245,255,0.16)");
    sg.addColorStop(1, "rgba(101,245,255,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 14, 0, 28, h);

    // Conexões
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(101,245,255,0.12)";
    ctx.beginPath();
    links.forEach(({ a, b }) => {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    ctx.stroke();

    // Pulsos de dados
    ctx.lineCap = "round";
    pulses.forEach((p) => {
      const { a, b } = p.link;
      const x = a.x + (b.x - a.x) * p.p;
      const y = a.y + (b.y - a.y) * p.p;
      const tp = Math.max(0, p.p - 0.2);
      const tx = a.x + (b.x - a.x) * tp;
      const ty = a.y + (b.y - a.y) * tp;

      ctx.strokeStyle = "rgba(189,138,255,0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Nós
    nodes.forEach((n) => {
      n.glow = Math.max(0, n.glow - dt * 2.2);
      const color = layerColors[n.layer];

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.18 + n.glow * 0.35;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 5 + n.glow * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 2.4 + n.glow * 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (n.glow > 0.1) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = color;
        ctx.globalAlpha = n.glow * 0.6;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 5 + (1 - n.glow) * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });

    ctx.shadowBlur = 0;
  }

  return { resize, render, visible: false };
}

// --- 3D EXPERIENCE: mini-cena Three.js com wireframe, shader e partículas ---
function createThreeTagScene(canvas) {
  let tagRenderer;

  try {
    tagRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch (error) {
    console.warn("Mini-cena 3D indisponível:", error);
    return null;
  }

  tagRenderer.setClearColor(0x000000, 0);

  const tagScene = new THREE.Scene();
  const tagCamera = new THREE.PerspectiveCamera(45, 1.75, 0.1, 50);
  tagCamera.position.z = 5.8;

  const group = new THREE.Group();
  tagScene.add(group);

  const ico = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 1),
    new THREE.MeshBasicMaterial({
      color: 0x65f5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.75
    })
  );

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0xbd8aff, wireframe: true })
  );

  // Casca com brilho (fresnel)
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 32, 32),
    new THREE.ShaderMaterial({
      uniforms: { glowColor: { value: new THREE.Color(0xbd8aff) } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float f = pow(1.0 - abs(dot(vNormal, vView)), 2.5);
          gl_FragColor = vec4(glowColor * f * 1.6, f);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  // Anel orbital com satélite
  const tilt = new THREE.Group();
  tilt.rotation.set(1.1, 0.3, 0);
  const spin = new THREE.Group();
  tilt.add(spin);

  spin.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(1.8, 0.012, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xbd8aff })
    )
  );

  const satellite = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  satellite.position.set(1.8, 0, 0);
  spin.add(satellite);

  // Partículas
  const count = 90;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const r = 2 + Math.random() * 0.6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }

  const pointsGeometry = new THREE.BufferGeometry();
  pointsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const points = new THREE.Points(
    pointsGeometry,
    new THREE.PointsMaterial({
      color: 0x65f5ff,
      size: 0.045,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  group.add(ico, core, shell, tilt, points);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    tagRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    tagRenderer.setSize(rect.width, rect.height, false);
    tagCamera.aspect = rect.width / rect.height;
    tagCamera.updateProjectionMatrix();
  }

  function render(t) {
    group.rotation.y = t * 0.5 + mouse.x * 0.4;
    group.rotation.x = Math.sin(t * 0.6) * 0.15 + mouse.y * 0.25;

    ico.rotation.x = t * 0.35;
    core.rotation.set(-t * 0.8, -t * 0.5, 0);
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.12);

    spin.rotation.z = t * 1.1;
    points.rotation.y = -t * 0.15;

    tagRenderer.render(tagScene, tagCamera);
  }

  return { resize, render, visible: false };
}

function initTagScenes() {
  const definitions = [
    ["#tag-ai-canvas", createAiTagScene],
    ["#tag-3d-canvas", createThreeTagScene]
  ];

  definitions.forEach(([selector, factory]) => {
    const canvas = document.querySelector(selector);
    if (!canvas) return;

    let scene = null;

    try {
      scene = factory(canvas);
    } catch (error) {
      console.warn("Falha na mini-cena:", selector, error);
    }

    if (!scene) return;

    scene.resize();
    scene.render(lastTagTime);
    tagScenes.push(scene);

    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        scene.resize();
        scene.render(lastTagTime);
      }).observe(canvas);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        scene.visible = entry.isIntersecting;
      }).observe(canvas);
    } else {
      scene.visible = true;
    }
  });

  if (!tagScenes.length || prefersReducedMotion) return;

  let tagPrev = 0;

  const tagLoop = (now) => {
    requestAnimationFrame(tagLoop);

    if (now - tagPrev < 33) return;
    tagPrev = now;
    lastTagTime = now / 1000;

    tagScenes.forEach((scene) => {
      if (scene.visible) scene.render(lastTagTime);
    });
  };

  requestAnimationFrame(tagLoop);
}

initTagScenes();

// ======================================================
// NAVEGAÇÃO ATIVA
// ======================================================

const sections = document.querySelectorAll("main section[id]");
const navigationLinks = document.querySelectorAll(".nav-link");

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        navigationLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;

          link.classList.toggle("active", active);
        });
      });
    },
    {
      rootMargin: "-35% 0px -55% 0px"
    }
  );

  sections.forEach((section) => {
    sectionObserver.observe(section);
  });
}

// ======================================================
// ANO AUTOMÁTICO
// ======================================================

const currentYear = document.querySelector("#current-year");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// ======================================================
// DESEMPENHO E VISIBILIDADE
// ======================================================

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(animationFrame);
    cancelAnimationFrame(atomAnimationFrame);
    atomPaused = true;
  } else {
    if (renderer) animateThree();

    if (atomRenderer && atomPaused) {
      atomPaused = false;
      atomClock?.start();
      animateAtom();
    }
  }
});

console.info("[Portfolio] Interface holográfica e átomo 3D inicializados.");