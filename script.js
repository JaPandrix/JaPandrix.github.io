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
// ÁTOMO 3D INTERATIVO — HERO
// ======================================================

const atomCanvas = document.querySelector("#atom-canvas");

let atomRenderer;
let atomScene;
let atomCamera;
let atomGroup;
let atomAnimationFrame;
let atomIsDragging = false;
let atomPointer = { x: 0, y: 0 };
let atomRotation = { x: 0, y: 0 };
let atomTargetRotation = { x: 0, y: 0 };

const atomElectrons = [];

function createAtom() {
  if (!atomCanvas) return;

  try {
    atomScene = new THREE.Scene();

    atomCamera = new THREE.PerspectiveCamera(
      42,
      1,
      0.1,
      100
    );

    atomCamera.position.z = 9;

    atomRenderer = new THREE.WebGLRenderer({
      canvas: atomCanvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power"
    });

    atomRenderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    atomRenderer.setSize(220, 220, false);
    atomRenderer.setClearColor(0x000000, 0);

    atomGroup = new THREE.Group();
    atomScene.add(atomGroup);

    // Núcleo central
    const nucleusGeometry = new THREE.SphereGeometry(0.48, 32, 32);

    const nucleusMaterial = new THREE.MeshBasicMaterial({
      color: 0x65f5ff
    });

    const nucleus = new THREE.Mesh(
      nucleusGeometry,
      nucleusMaterial
    );

    atomGroup.add(nucleus);

    // Brilho discreto do núcleo
    const nucleusGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture(),
        color: 0x65f5ff,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );

    nucleusGlow.scale.set(2.1, 2.1, 1);
    atomGroup.add(nucleusGlow);

    // Pequenas partículas no núcleo
    const protonColors = [0xffffff, 0x65f5ff, 0x9d8cff];

    for (let i = 0; i < 7; i++) {
      const proton = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 12),
        new THREE.MeshBasicMaterial({
          color: protonColors[i % protonColors.length]
        })
      );

      const angle = (i / 7) * Math.PI * 2;
      const radius = 0.25;

      proton.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        (Math.random() - 0.5) * 0.25
      );

      atomGroup.add(proton);
    }

    // Três órbitas em diferentes inclinações
    const orbitConfigurations = [
      { x: 0, y: 0, z: 0 },
      { x: Math.PI / 2.7, y: 0.2, z: 0.5 },
      { x: -Math.PI / 2.8, y: 0.4, z: -0.5 }
    ];

    orbitConfigurations.forEach((rotation, index) => {
      const orbitGroup = new THREE.Group();

      orbitGroup.rotation.set(
        rotation.x,
        rotation.y,
        rotation.z
      );

      const orbitGeometry = new THREE.BufferGeometry();
      const orbitPoints = [];

      const radius = 2.05;
      const segments = 180;

      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;

        orbitPoints.push(
          new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            0
          )
        );
      }

      orbitGeometry.setFromPoints(orbitPoints);

      const orbitMaterial = new THREE.LineBasicMaterial({
        color: index === 1 ? 0xbd8aff : 0x65f5ff,
        transparent: true,
        opacity: 0.68
      });

      const orbitLine = new THREE.Line(
        orbitGeometry,
        orbitMaterial
      );

      orbitGroup.add(orbitLine);

      // Elétron
      const electron = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 16, 16),
        new THREE.MeshBasicMaterial({
          color: index === 1 ? 0xbd8aff : 0xffffff
        })
      );

      const electronGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowTexture(),
          color: index === 1 ? 0xbd8aff : 0x65f5ff,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );

      electronGlow.scale.set(0.55, 0.55, 1);
      electron.add(electronGlow);

      orbitGroup.add(electron);
      atomGroup.add(orbitGroup);

      atomElectrons.push({
        group: orbitGroup,
        electron,
        radius,
        angle: index * 2.1,
        speed: index === 1 ? -0.018 : 0.015 + index * 0.004
      });
    });

    // Pontos decorativos orbitais
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = [];

    for (let i = 0; i < 45; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.5 + Math.random() * 0.6;

      starPositions.push(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        (Math.random() - 0.5) * 1.5
      );
    }

    starGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(starPositions, 3)
    );

    const starMaterial = new THREE.PointsMaterial({
      color: 0x65f5ff,
      size: 0.025,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending
    });

    atomGroup.add(
      new THREE.Points(starGeometry, starMaterial)
    );

    // Interação com o ponteiro
    atomCanvas.addEventListener("pointerdown", (event) => {
      atomIsDragging = true;
      atomPointer.x = event.clientX;
      atomPointer.y = event.clientY;
      atomCanvas.setPointerCapture(event.pointerId);
    });

    atomCanvas.addEventListener("pointermove", (event) => {
      if (!atomIsDragging) return;

      const deltaX = event.clientX - atomPointer.x;
      const deltaY = event.clientY - atomPointer.y;

      atomTargetRotation.y += deltaX * 0.009;
      atomTargetRotation.x += deltaY * 0.009;

      atomPointer.x = event.clientX;
      atomPointer.y = event.clientY;
    });

    const stopDragging = () => {
      atomIsDragging = false;
    };

    atomCanvas.addEventListener("pointerup", stopDragging);
    atomCanvas.addEventListener("pointercancel", stopDragging);
    atomCanvas.addEventListener("lostpointercapture", stopDragging);

    atomCanvas.addEventListener("pointerleave", () => {
      if (!atomIsDragging) {
        atomTargetRotation.x *= 0.98;
        atomTargetRotation.y *= 0.98;
      }
    });

    // Movimento automático e renderização
    function animateAtom() {
      atomAnimationFrame = requestAnimationFrame(animateAtom);

      if (!prefersReducedMotion) {
        atomElectrons.forEach((item) => {
          item.angle += item.speed;

          item.electron.position.set(
            Math.cos(item.angle) * item.radius,
            Math.sin(item.angle) * item.radius,
            0
          );
        });

        if (!atomIsDragging) {
          atomTargetRotation.y += 0.0018;
          atomTargetRotation.x += 0.0007;
        }

        atomRotation.x += (
          atomTargetRotation.x - atomRotation.x
        ) * 0.08;

        atomRotation.y += (
          atomTargetRotation.y - atomRotation.y
        ) * 0.08;

        atomGroup.rotation.x = atomRotation.x;
        atomGroup.rotation.y = atomRotation.y;
      }

      atomRenderer.render(atomScene, atomCamera);
    }

    animateAtom();

    // Ajuste responsivo
    const resizeAtom = () => {
      const rect = atomCanvas.getBoundingClientRect();

      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);

      atomRenderer.setSize(width, height, false);

      atomCamera.aspect = width / height;
      atomCamera.updateProjectionMatrix();
    };

    if ("ResizeObserver" in window) {
      const atomResizeObserver = new ResizeObserver(resizeAtom);
      atomResizeObserver.observe(atomCanvas);
    } else {
      window.addEventListener("resize", resizeAtom);
    }

    resizeAtom();

  } catch (error) {
    console.error("[Atom] Falha ao inicializar:", error);
  }
}

// Textura radial para o brilho suave
function createGlowTexture() {
  const canvas = document.createElement("canvas");

  canvas.width = 128;
  canvas.height = 128;

  const context = canvas.getContext("2d");

  const gradient = context.createRadialGradient(
    64, 64, 2,
    64, 64, 64
  );

  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.2, "rgba(101,245,255,0.35)");
  gradient.addColorStop(0.55, "rgba(101,245,255,0.09)");
  gradient.addColorStop(1, "rgba(101,245,255,0)");

  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);

  return new THREE.CanvasTexture(canvas);
}

createAtom();

// ======================================================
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
  } else {
    if (renderer) animateThree();
    if (atomRenderer) createAtomResume();
  }
});

// Reinicia a animação do átomo sem reconstruir a cena
function createAtomResume() {
  if (!atomRenderer || !atomScene || !atomCamera) return;

  function resumeAtom() {
    atomAnimationFrame = requestAnimationFrame(resumeAtom);

    if (!prefersReducedMotion) {
      atomElectrons.forEach((item) => {
        item.angle += item.speed;

        item.electron.position.set(
          Math.cos(item.angle) * item.radius,
          Math.sin(item.angle) * item.radius,
          0
        );
      });

      if (!atomIsDragging) {
        atomTargetRotation.y += 0.0018;
        atomTargetRotation.x += 0.0007;
      }

      atomRotation.x += (
        atomTargetRotation.x - atomRotation.x
      ) * 0.08;

      atomRotation.y += (
        atomTargetRotation.y - atomRotation.y
      ) * 0.08;

      atomGroup.rotation.x = atomRotation.x;
      atomGroup.rotation.y = atomRotation.y;
    }

    atomRenderer.render(atomScene, atomCamera);
  }

  resumeAtom();
}

console.info("[Portfolio] Interface holográfica e átomo 3D inicializados.");