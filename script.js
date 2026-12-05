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
  } else if (renderer) {
    animateThree();
  }
});

console.info("[Portfolio] Interface holográfica inicializada.");

// ======================================================
// 3D EXPERIENCE — CUBO WIREFRAME EM TEMPO REAL (SVG)
// ======================================================

(() => {
  const svg = document.querySelector("#cube3d");
  if (!svg) return;

  const $ = (sel) => svg.querySelector(sel);
  const NS = "http://www.w3.org/2000/svg";
  const CX = 130, CY = 66, D = 4.2, TILT = -0.32;
  const V = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const F = [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]];
  const E = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  const FC = ["#65f5ff", "#bd8aff", "#55aaff", "#65f5ff", "#bd8aff", "#55aaff"];

  const mk = (tag, parent) => parent.appendChild(document.createElementNS(NS, tag));
  const faces = F.map((_, i) => { const p = mk("polygon", $("#c3d-faces")); p.setAttribute("fill", FC[i]); return p; });
  const edges = E.map(() => mk("line", $("#c3d-edges")));
  const verts = V.map(() => { const c = mk("circle", $("#c3d-verts")); c.setAttribute("r", "1.7"); return c; });

  const rot = ([x, y, z], ax, ay) => {
    let c = Math.cos(ay), s = Math.sin(ay);
    [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(ax); s = Math.sin(ax);
    [y, z] = [y * c - z * s, y * s + z * c];
    return [x, y, z];
  };
  const proj = ([x, y, z], k = 36) => {
    const f = D / (D + z);
    return [CX + x * k * f, CY + y * k * f, z];
  };
  const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const ringPts = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    return [Math.cos(a) * 2, 0, Math.sin(a) * 2];
  });
  const ringProj = ringPts.map((v) => proj(rot(v, TILT, 0), 34));
  $("#c3d-ring-b").setAttribute("points", ringProj.map(pt).join(" "));
  let ringFront = "";
  ringProj.forEach((p, i) => {
    const prevFront = i > 0 && ringProj[i - 1][2] <= 0;
    if (p[2] <= 0) ringFront += `${prevFront ? "L" : "M"}${pt(p)} `;
  });
  $("#c3d-ring-f").setAttribute("d", ringFront);

  const draw = (t) => {
    const ax = 0.5 + Math.sin(t * 0.0004) * 0.25;
    const ay = t * 0.0006;
    const R = V.map((v) => rot(v, ax, ay));
    const P = R.map((v) => proj(v));

    F.forEach((f, i) => {
      const [a, b, c] = [R[f[0]], R[f[1]], R[f[2]]];
      const nz = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
      const el = faces[i];
      el.setAttribute("points", f.map((k) => pt(P[k])).join(" "));
      el.setAttribute("fill-opacity", nz < 0 ? 0.1 + Math.min(0.22, Math.abs(nz) * 0.03) : 0.03);
    });

    E.forEach(([a, b], i) => {
      const z = (R[a][2] + R[b][2]) / 2;
      const e = edges[i];
      e.setAttribute("x1", P[a][0]); e.setAttribute("y1", P[a][1]);
      e.setAttribute("x2", P[b][0]); e.setAttribute("y2", P[b][1]);
      e.setAttribute("stroke-width", z < 0 ? 1.5 : 0.8);
      e.setAttribute("stroke-opacity", z < 0 ? 0.95 : 0.32);
    });
    verts.forEach((c, i) => {
      c.setAttribute("cx", P[i][0]); c.setAttribute("cy", P[i][1]);
      c.setAttribute("opacity", R[i][2] < 0 ? 1 : 0.35);
    });

    const oa = t * 0.0016;
    const o = proj(rot([Math.cos(oa) * 2, 0, Math.sin(oa) * 2], TILT, 0), 34);
    for (const id of ["#c3d-orb", "#c3d-orb-g"]) { $(id).setAttribute("cx", o[0]); $(id).setAttribute("cy", o[1]); }
    $("#c3d-orb").setAttribute("r", 2.2 + (1 - (o[2] + 2) / 4) * 1.4);

    $("#c3d-sh").setAttribute("rx", 40 + Math.abs(Math.sin(ay * 2)) * 8);

    [["x", [1, 0, 0]], ["y", [0, -1, 0]], ["z", [0, 0, 1]]].forEach(([n, v]) => {
      const r = rot(v, ax, ay);
      const x2 = 30 + r[0] * 14, y2 = 116 + r[1] * 14;
      const l = $(`#ax-${n}`);
      l.setAttribute("x1", 30); l.setAttribute("y1", 116); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
      const tx = $(`#ax-${n}t`);
      tx.setAttribute("x", x2 + (r[0] >= 0 ? 2 : -7)); tx.setAttribute("y", y2 + 2);
    });
  };

  if (prefersReducedMotion) { draw(1200); return; }

  let raf = 0, visible = true, frames = 0, last = performance.now();
  const fpsEl = $("#c3d-fps");
  const loop = (t) => {
    draw(t);
    frames++;
    if (t - last >= 700) {
      fpsEl.textContent = `${Math.min(60, Math.round((frames * 1000) / (t - last)))} FPS`;
      frames = 0; last = t;
    }
    raf = requestAnimationFrame(loop);
  };
  const toggle = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) { last = performance.now(); frames = 0; raf = requestAnimationFrame(loop); }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; toggle(); }).observe(svg);
  document.addEventListener("visibilitychange", toggle);
})();
