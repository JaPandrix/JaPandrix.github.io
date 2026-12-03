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
  if (!threeCanvas || prefersReducedMotion) return;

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

    // Partículas ambientais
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

    // Cristal geométrico principal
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

    // Cristal secundário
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

      // Reinicia a animação de impacto.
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
  if (!renderer) return;

  if (document.hidden) {
    cancelAnimationFrame(animationFrame);
  } else if (!prefersReducedMotion) {
    animateThree();
  }
});

console.info("[Portfolio] Interface holográfica inicializada.");