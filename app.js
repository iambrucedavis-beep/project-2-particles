const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let width = window.innerWidth;
let height = window.innerHeight;
let mouse = { x: width / 2, y: height / 2 };
const particles = [];

const themes = {
  neon: {
    name: 'Neon',
    palette: ['#7c9cff', '#73d6c2', '#ff5fab', '#fef270', '#70f7ff'],
    ui: {
      bg: '#071121',
      panel: 'rgba(10, 16, 35, 0.92)',
      accent: '#7c9cff',
      accent2: '#73d6c2',
    },
    bloom: ['rgba(124, 156, 255, 0.18)', 'rgba(115, 214, 194, 0.12)'],
  },
  fire: {
    name: 'Fire',
    palette: ['#ff5935', '#ffb46b', '#ffd269', '#ff2f7a', '#ff8e4f'],
    ui: {
      bg: '#140901',
      panel: 'rgba(40, 13, 5, 0.92)',
      accent: '#ff8e4f',
      accent2: '#ff5935',
    },
    bloom: ['rgba(255, 115, 70, 0.18)', 'rgba(255, 196, 113, 0.1)'],
  },
  ocean: {
    name: 'Ocean',
    palette: ['#5bd4ff', '#34aaff', '#46e5cb', '#9ff2ff', '#c3f0ff'],
    ui: {
      bg: '#041a26',
      panel: 'rgba(5, 21, 34, 0.92)',
      accent: '#34aaff',
      accent2: '#46e5cb',
    },
    bloom: ['rgba(37, 134, 255, 0.12)', 'rgba(69, 238, 214, 0.09)'],
  },
};

let colorPalette = themes.neon.palette;

const defaultConfig = {
  particleCount: 120,
  speed: 1.0,
  interactionStrength: 0.08,
  particleSizeMin: 3,
  particleSizeMax: 9,
  colorMode: 'palette',
  interactionMode: 'attract',
  clickBehavior: 'spawn',
  theme: 'neon',
};

const config = { ...defaultConfig };

const touchState = {
  points: 0,
};

const touchMarkers = [];
const effectState = {
  ripples: [],
  shake: 0,
};

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * window.devicePixelRatio;
  canvas.height = height * window.devicePixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function getRandomColor() {
  if (config.colorMode === 'random') {
    return `hsl(${Math.floor(Math.random() * 360)}, 80%, 72%)`;
  }
  return colorPalette[Math.floor(Math.random() * colorPalette.length)];
}

function updateUIValues() {
  document.getElementById('particleCountValue').textContent = config.particleCount;
  document.getElementById('particleSpeedValue').textContent = config.speed.toFixed(1);
  document.getElementById('interactionStrengthValue').textContent = config.interactionStrength.toFixed(2);
  document.getElementById('particleSizeValue').textContent = `${config.particleSizeMin}–${config.particleSizeMax}`;
  document.getElementById('particleCount').value = config.particleCount;
  document.getElementById('particleSpeed').value = config.speed;
  document.getElementById('interactionStrength').value = config.interactionStrength;
  document.getElementById('particleSize').value = config.particleSizeMax;
  document.getElementById('colorMode').value = config.colorMode;
  document.getElementById('themeSelect').value = config.theme;
  document.getElementById('interactionMode').value = config.interactionMode;
  document.getElementById('clickBehavior').value = config.clickBehavior;
}

function refreshParticleColors() {
  if (config.colorMode === 'random') {
    particles.forEach((particle) => {
      particle.color = getRandomColor();
    });
  } else {
    particles.forEach((particle) => {
      particle.color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
    });
  }
}

window.addEventListener('resize', resizeCanvas);
window.addEventListener('mousemove', (event) => {
  mouse.x = event.clientX;
  mouse.y = event.clientY;
});

window.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  mouse.x = event.clientX;
  mouse.y = event.clientY;
  explodeParticles();
});

canvas.addEventListener('click', (event) => {
  mouse.x = event.clientX;
  mouse.y = event.clientY;
  if (config.clickBehavior === 'spawn') {
    spawnParticles(8);
  } else if (config.clickBehavior === 'explode') {
    explodeParticles();
  } else {
    resetParticles();
  }
});

canvas.addEventListener('dblclick', (event) => {
  mouse.x = event.clientX;
  mouse.y = event.clientY;
  resetParticles();
});

window.addEventListener('touchstart', (event) => {
  updateTouchMarkers(event.touches);
  touchState.points = event.touches.length;
  handleTouchMode();
  if (touchState.points === 3) {
    explodeParticles();
  }
});

window.addEventListener('touchmove', (event) => {
  const touch = event.touches[0];
  if (touch) {
    mouse.x = touch.clientX;
    mouse.y = touch.clientY;
  }
  updateTouchMarkers(event.touches);
  event.preventDefault();
}, { passive: false });

window.addEventListener('touchend', (event) => {
  updateTouchMarkers(event.touches);
  touchState.points = event.touches.length;
  handleTouchMode();
});

function handleTouchMode() {
  if (touchState.points === 1) {
    config.interactionMode = 'attract';
  } else if (touchState.points === 2) {
    config.interactionMode = 'repel';
  } else if (touchState.points === 3) {
    config.interactionMode = 'swirl';
  }
  updateUIValues();
}

class Particle {
  constructor() {
    this.reset();
  }

  reset() {
    this.radius = randomBetween(config.particleSizeMin, config.particleSizeMax);
    this.pulseOffset = Math.random() * Math.PI * 2;
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.vx = (Math.random() - 0.5) * config.speed * 3;
    this.vy = (Math.random() - 0.5) * config.speed * 3;
    this.color = getRandomColor();
    this.maxSpeed = 1.8 + config.speed * 1.4;
  }

  draw() {
    const pulse = 1 + Math.sin(performance.now() * 0.007 + this.pulseOffset) * 0.18;
    const radius = this.radius * pulse;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = radius * 2.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.x - this.radius < 0) {
      this.x = this.radius;
      this.vx *= -1;
    } else if (this.x + this.radius > width) {
      this.x = width - this.radius;
      this.vx *= -1;
    }

    if (this.y - this.radius < 0) {
      this.y = this.radius;
      this.vy *= -1;
    } else if (this.y + this.radius > height) {
      this.y = height - this.radius;
      this.vy *= -1;
    }

    if (this.radius < config.particleSizeMin || this.radius > config.particleSizeMax) {
      this.radius = randomBetween(config.particleSizeMin, config.particleSizeMax);
    }

    const dx = mouse.x - this.x;
    const dy = mouse.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = 180;
    const minDistance = 48;

    if (distance < maxDistance && distance > 2) {
      const factor = (1 - distance / maxDistance) * config.interactionStrength;
      const nx = dx / distance;
      const ny = dy / distance;

      if (config.interactionMode === 'repel') {
        this.vx -= nx * factor * 1.2;
        this.vy -= ny * factor * 1.2;
      } else if (config.interactionMode === 'swirl') {
        this.vx += -ny * factor * 1.5;
        this.vy += nx * factor * 1.5;
      } else {
        this.vx += nx * factor;
        this.vy += ny * factor;
      }

      if (distance < minDistance && config.interactionMode !== 'repel') {
        this.vx -= nx * factor * 1.4;
        this.vy -= ny * factor * 1.4;
      }
    }

    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    const maxSpeed = 1.8 + config.speed * 1.4;
    if (speed > maxSpeed) {
      this.vx = (this.vx / speed) * maxSpeed;
      this.vy = (this.vy / speed) * maxSpeed;
    }
  }
}

function createParticles(count = config.particleCount) {
  while (particles.length < count) {
    particles.push(new Particle());
  }
  while (particles.length > count) {
    particles.pop();
  }
}

function spawnParticles(count = 5) {
  for (let i = 0; i < count; i += 1) {
    const particle = new Particle();
    particle.x = mouse.x;
    particle.y = mouse.y;
    particle.vx = (Math.random() - 0.5) * config.speed * 4;
    particle.vy = (Math.random() - 0.5) * config.speed * 4;
    particles.push(particle);
  }
  if (particles.length > 480) {
    particles.splice(0, particles.length - 480);
  }
}

function explodeParticles() {
  createExplosion();
}

function resetParticles() {
  particles.length = 0;
  createParticles();
}

function applyTheme(themeKey) {
  const theme = themes[themeKey] || themes.neon;
  colorPalette = theme.palette;
  document.documentElement.style.setProperty('--bg', theme.ui.bg);
  document.documentElement.style.setProperty('--panel', theme.ui.panel);
  document.documentElement.style.setProperty('--accent', theme.ui.accent);
  document.documentElement.style.setProperty('--accent-2', theme.ui.accent2);
  if (config.colorMode === 'palette') {
    refreshParticleColors();
  }
}

function updateTouchMarkers(touches) {
  touchMarkers.length = 0;
  for (let i = 0; i < touches.length; i += 1) {
    const touch = touches[i];
    touchMarkers.push({ x: touch.clientX, y: touch.clientY, radius: 24 + i * 6 });
  }
}

function getInteractionColor() {
  if (config.interactionMode === 'repel') {
    return 'rgba(255, 120, 80, 0.9)';
  }
  if (config.interactionMode === 'swirl') {
    return 'rgba(185, 115, 255, 0.9)';
  }
  return 'rgba(124, 156, 255, 0.9)';
}

function drawTouchMarkers() {
  touchMarkers.forEach((marker, index) => {
    const alpha = 0.3 + (index * 0.15);
    ctx.beginPath();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.arc(marker.x, marker.y, marker.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.6})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawCursorAura() {
  const auraColor = getInteractionColor();
  ctx.beginPath();
  ctx.strokeStyle = auraColor;
  ctx.lineWidth = 2.5;
  ctx.arc(mouse.x, mouse.y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = auraColor.replace('0.9', '0.14');
  ctx.arc(mouse.x, mouse.y, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawRipples() {
  effectState.ripples = effectState.ripples.filter((ripple) => ripple.alpha > 0.01);
  effectState.ripples.forEach((ripple) => {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 255, 255, ${ripple.alpha})`;
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.3)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ripple.radius += ripple.speed;
    ripple.alpha *= 0.94;
  });
}

function createExplosion() {
  effectState.ripples.push({
    x: mouse.x,
    y: mouse.y,
    radius: 24,
    speed: 11,
    alpha: 0.7,
  });
  effectState.ripples.push({
    x: mouse.x,
    y: mouse.y,
    radius: 12,
    speed: 7,
    alpha: 0.5,
  });
  effectState.shake = 20;
  particles.forEach((particle) => {
    const dx = particle.x - mouse.x;
    const dy = particle.y - mouse.y;
    const angle = Math.atan2(dy, dx);
    const distance = Math.max(20, Math.sqrt(dx * dx + dy * dy));
    const force = randomBetween(4.8, 11.5) * (1 + Math.max(0, 140 - distance) / 140);
    particle.vx = Math.cos(angle) * force * (0.9 + Math.random() * 0.9);
    particle.vy = Math.sin(angle) * force * (0.9 + Math.random() * 0.9);
    particle.color = getRandomColor();
  });
}

function clearCanvas() {
  ctx.fillStyle = 'rgba(11, 18, 32, 0.16)';
  ctx.fillRect(0, 0, width, height);
}

function drawBackground() {
  const theme = themes[config.theme] || themes.neon;
  const gradient = ctx.createRadialGradient(width * 0.7, height * 0.2, 0, width * 0.7, height * 0.2, width * 0.7);
  gradient.addColorStop(0, theme.bloom[0]);
  gradient.addColorStop(1, theme.bloom[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function animate() {
  ctx.save();
  if (effectState.shake > 0) {
    const shakeX = (Math.random() - 0.5) * effectState.shake;
    const shakeY = (Math.random() - 0.5) * effectState.shake;
    ctx.translate(shakeX, shakeY);
    effectState.shake *= 0.88;
    if (effectState.shake < 0.5) effectState.shake = 0;
  }

  clearCanvas();
  drawBackground();
  drawTouchMarkers();
  drawCursorAura();

  particles.forEach((particle) => {
    particle.update();
    particle.draw();
  });

  drawRipples();
  ctx.restore();
  requestAnimationFrame(animate);
}

function attachControlListeners() {
  const particleCountInput = document.getElementById('particleCount');
  const particleSpeedInput = document.getElementById('particleSpeed');
  const interactionStrengthInput = document.getElementById('interactionStrength');
  const particleSizeInput = document.getElementById('particleSize');
  const colorModeInput = document.getElementById('colorMode');
  const themeSelectInput = document.getElementById('themeSelect');
  const interactionModeInput = document.getElementById('interactionMode');
  const clickBehaviorInput = document.getElementById('clickBehavior');

  particleCountInput.addEventListener('input', (event) => {
    config.particleCount = Number(event.target.value);
    updateUIValues();
    createParticles();
  });

  particleSpeedInput.addEventListener('input', (event) => {
    config.speed = Number(event.target.value);
    updateUIValues();
  });

  interactionStrengthInput.addEventListener('input', (event) => {
    config.interactionStrength = Number(event.target.value);
    updateUIValues();
  });

  particleSizeInput.addEventListener('input', (event) => {
    config.particleSizeMax = Number(event.target.value);
    config.particleSizeMin = Math.max(2, config.particleSizeMax - 6);
    updateUIValues();
  });

  colorModeInput.addEventListener('change', (event) => {
    config.colorMode = event.target.value;
    refreshParticleColors();
  });

  interactionModeInput.addEventListener('change', (event) => {
    config.interactionMode = event.target.value;
  });

  themeSelectInput.addEventListener('change', (event) => {
    config.theme = event.target.value;
    applyTheme(config.theme);
  });

  clickBehaviorInput.addEventListener('change', (event) => {
    config.clickBehavior = event.target.value;
  });

  const resetButton = document.getElementById('resetSettings');
  resetButton.addEventListener('click', resetSettings);
}

function resetSettings() {
  Object.assign(config, defaultConfig);
  applyTheme(config.theme);
  updateUIValues();
  createParticles();
  refreshParticleColors();
}

resizeCanvas();
applyTheme(config.theme);
createParticles();
attachControlListeners();
updateUIValues();
animate();
