
import * as THREE from 'three';

// ==========================================
// CONFIGURATION
// ==========================================

const CONFIG = {
    particleCount: window.innerWidth < 768 ? 700 : 1500,
    particleArea: 35,
    rotationSpeed: 0.00015,
    mouseInfluence: 0.035,
    cardTilt: 8
};

const isMobile = window.matchMedia('(pointer: coarse)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ==========================================
// THREE.JS SCENE
// ==========================================

const canvas = document.querySelector('#three-canvas');

let scene, camera, renderer;
let particles, core, coreGlow;
let animationFrame;
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

function initThree() {
    if (!canvas) return;

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );

    camera.position.z = 12;

    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: !isMobile,
            powerPreference: 'high-performance'
        });
    } catch (error) {
        console.error('Three.js initialization failed:', error);
        return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Particle field
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(CONFIG.particleCount * 3);

    for (let i = 0; i < CONFIG.particleCount; i++) {
        const index = i * 3;

        positions[index] = (Math.random() - 0.5) * CONFIG.particleArea;
        positions[index + 1] = (Math.random() - 0.5) * CONFIG.particleArea;
        positions[index + 2] = (Math.random() - 0.5) * CONFIG.particleArea;
    }

    geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
        color: 0x00eaff,
        size: 0.035,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    particles = new THREE.Points(geometry, particleMaterial);
    scene.add(particles);

    // Main energy core
    const coreGeometry = new THREE.IcosahedronGeometry(2.1, 2);

    const coreMaterial = new THREE.MeshBasicMaterial({
        color: 0x246bff,
        wireframe: true,
        transparent: true,
        opacity: 0.32
    });

    core = new THREE.Mesh(coreGeometry, coreMaterial);
    core.position.set(5, 0, -3);
    scene.add(core);

    // Secondary energy shell
    const shellGeometry = new THREE.IcosahedronGeometry(2.8, 1);

    const shellMaterial = new THREE.MeshBasicMaterial({
        color: 0x9d4dff,
        wireframe: true,
        transparent: true,
        opacity: 0.13
    });

    coreGlow = new THREE.Mesh(shellGeometry, shellMaterial);
    coreGlow.position.copy(core.position);
    scene.add(coreGlow);

    // Ambient lighting
    scene.add(new THREE.AmbientLight(0x4466aa, 1.5));

    const pointLight = new THREE.PointLight(0x00eaff, 8, 30);
    pointLight.position.set(5, 3, 5);
    scene.add(pointLight);

    animateThree();
}

function animateThree() {
    if (!renderer || document.hidden) {
        animationFrame = null;
        return;
    }

    animationFrame = requestAnimationFrame(animateThree);

    const time = performance.now() * 0.001;

    targetX += (mouseX - targetX) * 0.035;
    targetY += (mouseY - targetY) * 0.035;

    if (particles) {
        particles.rotation.y += CONFIG.rotationSpeed;
        particles.rotation.x += CONFIG.rotationSpeed * 0.4;

        particles.position.x = targetX * CONFIG.mouseInfluence;
        particles.position.y = -targetY * CONFIG.mouseInfluence;
    }

    if (core) {
        core.rotation.x += 0.0015;
        core.rotation.y += 0.0025;
        core.rotation.z = Math.sin(time * 0.4) * 0.1;
        core.scale.setScalar(1 + Math.sin(time * 1.5) * 0.035);
    }

    if (coreGlow) {
        coreGlow.rotation.x -= 0.001;
        coreGlow.rotation.y -= 0.0015;
    }

    camera.position.x += (targetX * 0.4 - camera.position.x) * 0.015;
    camera.position.y += (-targetY * 0.3 - camera.position.y) * 0.015;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
}

function resizeThree() {
    if (!camera || !renderer) return;

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
}

if (!reducedMotion) {
    initThree();
}

window.addEventListener('resize', resizeThree);

// ==========================================
// MOUSE TRACKING
// ==========================================

const cursorGlow = document.querySelector('#cursor-glow');
const cursorDot = document.querySelector('#cursor-dot');

if (!isMobile) {
    window.addEventListener('mousemove', (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = (event.clientY / window.innerHeight) * 2 - 1;

        if (cursorGlow) {
            cursorGlow.style.left = `${event.clientX}px`;
            cursorGlow.style.top = `${event.clientY}px`;
        }

        if (cursorDot) {
            cursorDot.style.left = `${event.clientX}px`;
            cursorDot.style.top = `${event.clientY}px`;
        }
    });
}

// ==========================================
// CURSOR HOVER EFFECT
// ==========================================

document.querySelectorAll('a, button, .interactive-card').forEach(element => {
    element.addEventListener('mouseenter', () => {
        document.body.classList.add('cursor-hover');
    });

    element.addEventListener('mouseleave', () => {
        document.body.classList.remove('cursor-hover');
    });
});

// ==========================================
// 3D CARD TILT + LIGHT FOLLOW
// ==========================================

if (!isMobile && !reducedMotion) {
    document.querySelectorAll('.interactive-card').forEach(card => {
        card.addEventListener('mousemove', (event) => {
            const rect = card.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -CONFIG.cardTilt;
            const rotateY = ((x - centerX) / centerX) * CONFIG.cardTilt;

            card.style.transform =
                `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform =
                'perspective(900px) rotateX(0deg) rotateY(0deg)';
        });
    });
}

// ==========================================
// MAGNETIC BUTTONS
// ==========================================

if (!isMobile && !reducedMotion) {
    document.querySelectorAll('.magnetic').forEach(button => {
        button.addEventListener('mousemove', (event) => {
            const rect = button.getBoundingClientRect();

            const x = event.clientX - rect.left - rect.width / 2;
            const y = event.clientY - rect.top - rect.height / 2;

            button.style.transform =
                `translate(${x * 0.12}px, ${y * 0.18}px)`;
        });

        button.addEventListener('mouseleave', () => {
            button.style.transform = 'translate(0, 0)';
        });
    });
}

// ==========================================
// SCROLL REVEAL
// ==========================================

const revealElements = document.querySelectorAll(
    '.section-heading, .about-intro, .about-panel, .skill-card, .project-card, .contact-section > p'
);

revealElements.forEach(element => {
    element.classList.add('reveal');
});

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.12
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});

// ==========================================
// ACTIVE NAVIGATION
// ==========================================

const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav-link');

const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        navLinks.forEach(link => {
            link.classList.toggle(
                'active',
                link.getAttribute('href') === `#${entry.target.id}`
            );
        });
    });
}, {
    threshold: 0.35
});

sections.forEach(section => {
    sectionObserver.observe(section);
});

// ==========================================
// DOCUMENT VISIBILITY
// ==========================================

document.addEventListener('visibilitychange', () => {
    if (!renderer) return;

    if (document.hidden) {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }
    } else if (animationFrame === null && !reducedMotion) {
        animateThree();
    }
});

// ==========================================
// INITIALIZATION
// ==========================================

console.info(
    '%c FERNANDO SATO | INTERACTIVE PORTFOLIO ',
    'background:#050711;color:#00eaff;padding:10px;font-weight:bold;'
);

console.info('Three.js VFX system initialized.');
