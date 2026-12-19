/**
 * Lightweight 2D ambient background canvas:
 * subtle, sparse pure-white twinkling sparkles over the lavender canvas.
 */
(function initAmbientSparkles() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  let canvas = document.getElementById('bgSparklesCanvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'bgSparklesCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;display:block;';
    document.body.prepend(canvas);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let particles = [];
  let rafId = null;
  let scrollY = window.scrollY || 0;

  function makeParticle(randomY) {
    const isStar = Math.random() < 0.7;
    return {
      isStar,
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 18,
      size: isStar ? 2.6 + Math.random() * 3.8 : 1.4 + Math.random() * 2.2,
      vy: 0.05 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.08,
      phase: Math.random() * Math.PI * 2,
      speed: 0.001 + Math.random() * 0.0018,
      baseAlpha: isStar ? 0.35 + Math.random() * 0.45 : 0.25 + Math.random() * 0.3,
      parallax: 0.03 + Math.random() * 0.06,
      rot: Math.random() * Math.PI * 0.5,
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = w < 640 ? 12 : 24;
    particles = [];
    for (let i = 0; i < target; i++) {
      particles.push(makeParticle(true));
    }
  }

  function drawWhiteStar(x, y, r, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
    glow.addColorStop(0, `rgba(255,255,255,${alpha * 0.55})`);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    const inner = r * 0.22;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const aMid = a + Math.PI / 4;
      const ox = Math.cos(a) * r;
      const oy = Math.sin(a) * r;
      const ix = Math.cos(aMid) * inner;
      const iy = Math.sin(aMid) * inner;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y -= p.vy;
      p.x += p.vx;
      if (p.y < -20) {
        particles[i] = makeParticle(false);
        continue;
      }
      if (p.x < -16) p.x = w + 16;
      if (p.x > w + 16) p.x = -16;

      const drawY = ((p.y - scrollY * p.parallax) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now * p.speed + p.phase));
      const alpha = p.baseAlpha * twinkle;

      if (p.isStar) {
        drawWhiteStar(p.x, drawY, p.size * (0.78 + twinkle * 0.38), alpha, p.rot);
      } else {
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, drawY, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener(
    'scroll',
    () => {
      scrollY = window.scrollY || 0;
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(frame);
    }
  });

  resize();
  rafId = requestAnimationFrame(frame);
})();
