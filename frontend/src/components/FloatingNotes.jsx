import { useEffect, useRef } from 'react';

/* ── Symbols for the rain ─────────────────────────── */
const SYMBOLS = [
  '♥', '♥', '♥',            // hearts — most frequent
  '♡', '💕',
  '♪', '♫', '♩', '♬',      // music notes
  '✦', '✧', '⋆', '✶',      // sparkles
  '★', '☆',
];

/* ── Palette from image analysis ─────────────────── */
const COLORS = [
  'rgba(240,160,172,alpha)', // vinyl-label-lt (soft pink)
  'rgba(196, 72, 90,alpha)', // rose
  'rgba(232,149,122,alpha)', // cass-salmon
  'rgba(240, 80,112,alpha)', // cass-pink hot
  'rgba(240,104,120,alpha)', // cass-star
  'rgba(139, 90,158,alpha)', // purple-mid
  'rgba(240,112, 64,alpha)', // gold/orange
  'rgba(245,224,208,alpha)', // cream sparkle
  'rgba(155, 74, 42,alpha)', // copper
  'rgba(192, 56,104,alpha)', // shelf-rose
];

function randColor(alpha = 1) {
  const c = COLORS[Math.floor(Math.random() * COLORS.length)];
  return c.replace('alpha', alpha.toFixed(2));
}

function randBetween(min, max) {
  return Math.random() * (max - min) + min;
}

/* ── Mouse influence radius ──────────────────────── */
const INFLUENCE_RADIUS = 160;   // px — area around cursor
const INFLUENCE_STRENGTH = 3.5; // max push force at center

/* ── Single particle ─────────────────────────────── */
class Particle {
  constructor(canvas) {
    this.canvas = canvas;
    this.vx = 0; // velocity added by mouse push
    this.vy = 0;
    this.reset(true);
  }

  reset(initial = false) {
    const { width, height } = this.canvas;
    this.symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    this.x = randBetween(0, width);
    this.y = initial ? randBetween(-height, height) : randBetween(-80, -10);
    this.size = randBetween(9, 22);
    this.speedY = randBetween(0.6, 2.2);
    this.speedX = randBetween(-0.4, 0.4);
    this.opacity = randBetween(0.35, 0.9);
    this.color = randColor(this.opacity);
    this.rotation = randBetween(0, Math.PI * 2);
    this.rotSpeed = randBetween(-0.015, 0.015);
    this.wobble = randBetween(0, Math.PI * 2);
    this.wobbleSpeed = randBetween(0.01, 0.04);
    this.wobbleAmp = randBetween(0.3, 1.2);
    this.vx = 0;
    this.vy = 0;
  }

  update(mouseX, mouseY) {
    this.wobble += this.wobbleSpeed;
    this.rotation += this.rotSpeed;

    // ── Local mouse repulsion ──
    if (mouseX !== null && mouseY !== null) {
      const dx = this.x - mouseX;
      const dy = this.y - mouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < INFLUENCE_RADIUS && dist > 0.1) {
        // Strength falls off with distance (inverse-linear)
        const factor = (1 - dist / INFLUENCE_RADIUS) * INFLUENCE_STRENGTH;
        // Normalised direction away from cursor
        this.vx += (dx / dist) * factor;
        this.vy += (dy / dist) * factor * 0.4; // less vertical push
      }
    }

    // Friction / decay on mouse-induced velocity
    this.vx *= 0.92;
    this.vy *= 0.92;

    // Apply velocities
    this.x += this.speedX + Math.sin(this.wobble) * this.wobbleAmp + this.vx;
    this.y += this.speedY + this.vy;

    if (this.y > this.canvas.height + 30 || this.x < -40 || this.x > this.canvas.width + 40) {
      this.reset();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.globalAlpha = this.opacity;
    ctx.font = `${this.size}px serif`;
    ctx.fillStyle = this.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = this.color;
    ctx.shadowBlur = this.size * 0.8;
    ctx.fillText(this.symbol, 0, 0);
    ctx.restore();
  }
}

/* ── Component ───────────────────────────────────── */
const PARTICLE_COUNT = 90;

export default function FloatingNotes() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const particlesRef = useRef([]);
  const mouseRef = useRef({ x: null, y: null });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    /* ── Resize ── */
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    /* ── Create particles ── */
    particlesRef.current = Array.from({ length: PARTICLE_COUNT }, () => new Particle(canvas));

    /* ── Mouse position tracking ── */
    function onMouseMove(e) {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    }
    function onMouseLeave() {
      mouseRef.current.x = null;
      mouseRef.current.y = null;
    }
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseleave', onMouseLeave);

    /* ── Render loop ── */
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const { x: mx, y: my } = mouseRef.current;
      for (const p of particlesRef.current) {
        p.update(mx, my);
        p.draw(ctx);
      }
      animRef.current = requestAnimationFrame(render);
    }
    animRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <>
      <div className="app-bg" />
      <div className="app-horizon" />
      <canvas
        ref={canvasRef}
        id="particle-canvas"
        aria-hidden="true"
      />
    </>
  );
}
