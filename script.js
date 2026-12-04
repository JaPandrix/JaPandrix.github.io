import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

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
      antialias: true,
      powerPreference: "low-power"
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.7)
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
    Math.min(window.devicePixelRatio, 1.7)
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
let atomComposer;
let atomBloom;
let atomAnimationFrame;
let atomResizeObserver;
let atomPaused = false;
let atomIsDragging = false;
let atomPointer = { x: 0, y: 0 };
let atomRotation = { x: 0, y: 0 };
let atomTargetRotation = { x: 0, y: 0 };

const ATOM_CONFIG = {
  // Núcleo: quantidade de micropartículas e dimensão
  nucleusParticles: 600,
  nucleusRadius: 1.8,
  nucleusParticleSize: 0.19,
  nucleusPulse: 0.035,

  // Orbitais: quantidade de pontos decorativos e velocidade dos elétrons
  orbitParticleCount: 220,
  electronTrailLength: 34,
  orbitOpacity: 0.19,
  electronSize: 0.34,

  // Bloom: mantenha Strength baixo para evitar superexposição.
  bloomStrength: 0.38,
  bloomRadius: 0.22,
  bloomThreshold: 0.62,

  // Reduza para deixar o átomo menor dentro da área do hero.
  cameraZ: 18,
  particlePixelRatio: 1.5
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
      antialias: true,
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

    // --------------------------------------------------
    // BLOOM CONTROLADO — sem intensidade 1.8 do exemplo
    // --------------------------------------------------
    atomComposer = new EffectComposer(atomRenderer);
    atomComposer.addPass(new RenderPass(atomScene, atomCamera));

    atomBloom = new UnrealBloomPass(
      new THREE.Vector2(1, 1),
      ATOM_CONFIG.bloomStrength,
      ATOM_CONFIG.bloomRadius,
      ATOM_CONFIG.bloomThreshold
    );
    atomComposer.addPass(atomBloom);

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
      if (!atomRenderer || !atomComposer) return;

      const rect = atomCanvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);

      atomRenderer.setSize(width, height, false);
      atomComposer.setSize(width, height);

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

  // Renderiza com bloom sutil e isolado no canvas do átomo.
  atomComposer.render();
}

// Inicializa a nova composição atômica.
createAtomVFX();
// RASTRO DE PARTÍCULAS DO MOUSE
// ======================================================

const trailCanvas = document.querySelector("#vfx-trail");
const trailContext = trailCanvas?.getContext("2d");

const trailParticles = [];

const trailColors = [
  "#65f5ff",
  "#55aaff",
  "#bd8aff",
  "#ffffff"
];

let lastTrailTime = 0;
let lastPointerPosition = null;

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

  if (trailParticles.length > 240) {
    trailParticles.splice(0, trailParticles.length - 240);
  }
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
    trailContext.shadowBlur = 12;
    trailContext.shadowColor = particle.color;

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
  trailContext.shadowBlur = 0;

  requestAnimationFrame(updateTrail);
}

if (!isTouchDevice && !prefersReducedMotion) {
  resizeTrail();
  updateTrail();

  window.addEventListener("resize", resizeTrail);

  window.addEventListener("pointermove", (event) => {
    const now = performance.now();

    mouse.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
    mouse.targetY = (event.clientY / window.innerHeight - 0.5) * 2;

    if (now - lastTrailTime < 16) return;

    lastTrailTime = now;

    const x = event.clientX;
    const y = event.clientY;

    createParticle(x, y);

    if (lastPointerPosition) {
      const distance = Math.hypot(
        x - lastPointerPosition.x,
        y - lastPointerPosition.y
      );

      if (distance > 20) {
        createParticle(x, y);
      }
    }

    lastPointerPosition = { x, y };
  });

  window.addEventListener("pointerdown", (event) => {
    createBurst(event.clientX, event.clientY, 16);
  });
}

// ======================================================
// CURSOR PERSONALIZADO
// ======================================================

const cursorGlow = document.querySelector("#cursor-glow");
const cursorDot = document.querySelector("#cursor-dot");

let cursorX = 0;
let cursorY = 0;
let glowX = 0;
let glowY = 0;

if (!isTouchDevice && !prefersReducedMotion) {
  window.addEventListener("pointermove", (event) => {
    cursorX = event.clientX;
    cursorY = event.clientY;

    if (cursorDot) {
      cursorDot.style.left = `${cursorX}px`;
      cursorDot.style.top = `${cursorY}px`;
    }
  });

  function animateCursor() {
    glowX += (cursorX - glowX) * 0.18;
    glowY += (cursorY - glowY) * 0.18;

    if (cursorGlow) {
      cursorGlow.style.left = `${glowX}px`;
      cursorGlow.style.top = `${glowY}px`;
    }

    requestAnimationFrame(animateCursor);
  }

  animateCursor();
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