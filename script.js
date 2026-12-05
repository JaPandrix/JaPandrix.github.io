const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
const canUseDesktopFX = !isTouchDevice && !prefersReducedMotion;

// ======================================================
// RASTRO DE PARTÍCULAS DO MOUSE
// ======================================================

const trailCanvas = document.querySelector("#vfx-trail");
const trailContext = trailCanvas?.getContext("2d");

const trailParticles = [];
const trailColors = ["#65f5ff", "#55aaff", "#bd8aff", "#ffffff"];

let trailRunning = false;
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
    color: trailColors[Math.floor(Math.random() * trailColors.length)],
    gravity: burst ? 0.025 : 0.008
  });

  if (trailParticles.length > 240) {
    trailParticles.splice(0, trailParticles.length - 240);
  }

  startTrail();
}

function createBurst(x, y, amount = 22) {
  for (let i = 0; i < amount; i++) {
    createParticle(x, y, { burst: true });
  }
}

// O loop só roda enquanto houver partículas vivas.
function startTrail() {
  if (trailRunning || !trailContext) return;

  trailRunning = true;
  requestAnimationFrame(updateTrail);
}

function updateTrail() {
  if (!trailContext) return;

  trailContext.clearRect(0, 0, window.innerWidth, window.innerHeight);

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

  if (trailParticles.length > 0) {
    requestAnimationFrame(updateTrail);
  } else {
    trailRunning = false;
  }
}

// ======================================================
// CURSOR PERSONALIZADO + RASTRO (um único listener)
// ======================================================

const cursorGlow = document.querySelector("#cursor-glow");
const cursorDot = document.querySelector("#cursor-dot");

let cursorX = 0;
let cursorY = 0;
let glowX = 0;
let glowY = 0;
let cursorReady = false;
let cursorRunning = false;

function animateCursor() {
  glowX += (cursorX - glowX) * 0.18;
  glowY += (cursorY - glowY) * 0.18;

  if (cursorGlow) {
    cursorGlow.style.left = `${glowX}px`;
    cursorGlow.style.top = `${glowY}px`;
  }

  // Para o loop quando o anel alcança o ponteiro.
  if (Math.abs(cursorX - glowX) > 0.1 || Math.abs(cursorY - glowY) > 0.1) {
    requestAnimationFrame(animateCursor);
  } else {
    cursorRunning = false;
  }
}

if (canUseDesktopFX) {
  resizeTrail();
  window.addEventListener("resize", resizeTrail);

  window.addEventListener("pointermove", (event) => {
    const x = event.clientX;
    const y = event.clientY;

    // Cursor
    cursorX = x;
    cursorY = y;

    if (!cursorReady) {
      // Evita o "voo" inicial a partir do canto (0,0).
      glowX = x;
      glowY = y;
      cursorReady = true;
    }

    document.body.classList.add("cursor-ready");

    if (cursorDot) {
      cursorDot.style.left = `${x}px`;
      cursorDot.style.top = `${y}px`;
    }

    if (!cursorRunning) {
      cursorRunning = true;
      requestAnimationFrame(animateCursor);
    }

    // Rastro
    const now = performance.now();
    if (now - lastTrailTime < 16) return;
    lastTrailTime = now;

    createParticle(x, y);

    if (lastPointerPosition) {
      const distance = Math.hypot(
        x - lastPointerPosition.x,
        y - lastPointerPosition.y
      );

      if (distance > 20) createParticle(x, y);
    }

    lastPointerPosition = { x, y };
  }, { passive: true });

  window.addEventListener("pointerdown", (event) => {
    createBurst(event.clientX, event.clientY, 16);
  });

  // Esconde o cursor customizado ao sair da janela.
  document.documentElement.addEventListener("pointerleave", () => {
    document.body.classList.remove("cursor-ready");
    lastPointerPosition = null;
  });
}

// ======================================================
// INTERAÇÃO CRISTAL ENERGÉTICO
// ======================================================

const interactiveElements = document.querySelectorAll(
  ".interactive-card, .magnetic, .nav-link"
);

let hoverCount = 0;

interactiveElements.forEach((element) => {
  element.addEventListener("pointerenter", (event) => {
    hoverCount++;
    document.body.classList.add("cursor-hover");

    if (element.classList.contains("interactive-card") && canUseDesktopFX) {
      element.classList.remove("crystal-hit");
      void element.offsetWidth;
      element.classList.add("crystal-hit");

      createBurst(event.clientX, event.clientY, 24);
    }
  });

  element.addEventListener("pointerleave", () => {
    hoverCount = Math.max(0, hoverCount - 1);

    // Mantém o estado se ainda estiver dentro de outro elemento interativo.
    if (hoverCount === 0) {
      document.body.classList.remove("cursor-hover");
    }
  });

  element.addEventListener("pointermove", (event) => {
    if (!element.classList.contains("interactive-card")) return;

    const rect = element.getBoundingClientRect();

    element.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
    element.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
  });

  element.addEventListener("animationend", (event) => {
    if (event.animationName === "crystal-impact") {
      element.classList.remove("crystal-hit");
    }
  });
});

// ======================================================
// EFEITO MAGNÉTICO NOS BOTÕES
// Usa variáveis CSS (--mag-x/--mag-y) para não sobrescrever
// o transform do :hover definido no style.css.
// ======================================================

if (canUseDesktopFX) {
  document.querySelectorAll(".magnetic").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();

      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      element.style.setProperty("--mag-x", `${x * 0.12}px`);
      element.style.setProperty("--mag-y", `${y * 0.12}px`);
    });

    element.addEventListener("pointerleave", () => {
      element.style.removeProperty("--mag-x");
      element.style.removeProperty("--mag-y");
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

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("visible"));
}

// ======================================================
// NAVEGAÇÃO ATIVA
// ======================================================

const sections = document.querySelectorAll("main section[id]");
const navigationLinks = document.querySelectorAll(".nav-link");

function setActiveLink(id) {
  navigationLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${id}`;

    link.classList.toggle("active", active);

    if (active) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

if ("IntersectionObserver" in window && sections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );

  sections.forEach((section) => sectionObserver.observe(section));

  // Última seção curta nunca cruza a faixa do observer: ativa ao chegar no fim.
  window.addEventListener("scroll", () => {
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;

    if (atBottom) setActiveLink(sections[sections.length - 1].id);
  }, { passive: true });
}

// ======================================================
// ANO AUTOMÁTICO
// ======================================================

const currentYear = document.querySelector("#current-year");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// ======================================================
// VFX 3D (Three.js) — carregado por último e isolado.
// Falha de CDN/WebGL não afeta o restante da página.
// ======================================================

import("./vfx.js").catch((error) => {
  console.warn("[VFX] Three.js indisponível:", error);
  document.documentElement.classList.add("no-webgl");
});
