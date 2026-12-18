/* BaatuLabs — interactions et motion (vanilla JS, sans dépendance) */
(() => {
  'use strict';

  const doc = document.documentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDocPage = document.body.classList.contains('doc-body');
  const getMotionOff = () => doc.dataset.motion === 'off' || reduceQuery.matches;

  /* ---------- Menu mobile ---------- */
  const header = document.querySelector('.site-header');
  const nav = document.getElementById('site-nav');
  const menuBtn = document.querySelector('.menu-toggle');

  function setMenu(open) {
    if (!menuBtn || !nav || !header) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('is-open', open);
    if (!isDocPage) header.classList.toggle('is-scrolled', open || window.scrollY > 24);
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
    const desktopQuery = window.matchMedia('(min-width: 60.0625em)');
    desktopQuery.addEventListener('change', (event) => { if (event.matches) setMenu(false); });
  }

  /* ---------- Header au scroll + barre de progression ---------- */
  const progressBar = document.getElementById('scroll-progress-bar');
  let scrollTicking = false;

  function updateScrollUI() {
    scrollTicking = false;
    const y = window.scrollY || doc.scrollTop;
    if (header && !isDocPage) {
      header.classList.toggle('is-scrolled', y > 24 || header.classList.contains('is-open'));
    }
    if (progressBar) {
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  updateScrollUI();

  /* ---------- Révélation au scroll ---------- */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  function revealAll() {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  if (reduceQuery.matches || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const revealIO = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    revealEls.forEach((el) => revealIO.observe(el));
  }

  /* ---------- Effet magnétique des boutons ---------- */
  if (finePointer) {
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (event) => {
        if (getMotionOff()) return;
        const rect = btn.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
        const y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
        btn.style.setProperty('--tx', `${(x * 6).toFixed(1)}px`);
        btn.style.setProperty('--ty', `${(y * 4).toFixed(1)}px`);
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--tx', '0px');
        btn.style.setProperty('--ty', '0px');
      });
    });

    /* ---------- Cartes services : spotlight + inclinaison ---------- */
    document.querySelectorAll('.service-card').forEach((card) => {
      let frame = null;
      let lastEvent = null;

      const apply = () => {
        frame = null;
        if (!lastEvent) return;
        if (getMotionOff()) return;
        const rect = card.getBoundingClientRect();
        const x = lastEvent.clientX - rect.left;
        const y = lastEvent.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -5;
        const ry = ((x / rect.width) - 0.5) * 5;
        card.style.setProperty('--mx', `${x.toFixed(1)}px`);
        card.style.setProperty('--my', `${y.toFixed(1)}px`);
        card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      };

      card.addEventListener('pointermove', (event) => {
        lastEvent = event;
        if (!frame) frame = requestAnimationFrame(apply);
      });
      card.addEventListener('pointerleave', () => {
        lastEvent = null;
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Rotateur d'accroches (hero) ---------- */
  const rotator = document.getElementById('rotator');
  const phrases = [
    'Ils répondent aux clients.',
    'Ils prennent les commandes.',
    'Ils émettent les factures.'
  ];
  let rotIndex = 0;
  let rotTimer = null;
  let rotBusy = false;
  let heroVisible = true;
  let heroEl = document.querySelector('.hero');

  function rotatePhrase() {
    if (!rotator || rotBusy || getMotionOff() || document.hidden) return;
    rotBusy = true;
    rotator.classList.add('is-out');
    window.setTimeout(() => {
      rotIndex = (rotIndex + 1) % phrases.length;
      rotator.textContent = phrases[rotIndex];
      rotator.classList.remove('is-out');
      rotator.classList.add('is-pre');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          rotator.classList.remove('is-pre');
          rotBusy = false;
        });
      });
    }, 300);
  }

  function startRotator() {
    if (rotTimer || !rotator || getMotionOff() || !heroVisible || document.hidden) return;
    rotTimer = window.setInterval(rotatePhrase, 4200);
  }
  function stopRotator() {
    if (rotTimer) window.clearInterval(rotTimer);
    rotTimer = null;
    rotBusy = false;
    if (rotator) {
      rotator.classList.remove('is-out', 'is-pre');
      rotator.textContent = phrases[rotIndex];
    }
  }

  /* ---------- Particules du hero (canvas) ---------- */
  const canvas = document.getElementById('particles');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  let particles = [];
  let particleRaf = null;
  let cW = 0;
  let cH = 0;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cW = Math.max(1, rect.width);
    cH = Math.max(1, rect.height);
    canvas.width = Math.round(cW * dpr);
    canvas.height = Math.round(cH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = cW < 640 ? 20 : 36;
    const colors = ['255,253,248', '81,208,246', '255,253,248', '255,160,130'];
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * cW,
      y: Math.random() * cH,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      r: Math.random() * 1.6 + 0.6,
      a: Math.random() * 0.42 + 0.18,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
  }

  function renderParticles() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cW, cH);
    const linkDist = cW < 640 ? 90 : 132;
    const linkDist2 = linkDist * linkDist;

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -12) p.x = cW + 12; else if (p.x > cW + 12) p.x = -12;
      if (p.y < -12) p.y = cH + 12; else if (p.y > cH + 12) p.y = -12;

      for (let j = i + 1; j < particles.length; j += 1) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < linkDist2) {
          const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.2;
          ctx.strokeStyle = `rgba(140,198,255,${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${p.a.toFixed(3)})`;
      ctx.fill();
    }
  }

  function particleLoop() {
    renderParticles();
    particleRaf = requestAnimationFrame(particleLoop);
  }

  function startParticles() {
    if (!ctx || particleRaf || getMotionOff() || !heroVisible || document.hidden) return;
    particleRaf = requestAnimationFrame(particleLoop);
  }
  function stopParticles() {
    if (particleRaf) cancelAnimationFrame(particleRaf);
    particleRaf = null;
  }

  if (ctx) {
    resizeCanvas();
    renderParticles();
    if (!getMotionOff()) startParticles();

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeCanvas();
        if (!particleRaf) renderParticles();
      }, 150);
    });

    if (heroEl && 'IntersectionObserver' in window) {
      const heroIO = new IntersectionObserver((entries) => {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible) {
          startParticles();
          startRotator();
        } else {
          stopParticles();
          stopRotator();
        }
      }, { threshold: 0.04 });
      heroIO.observe(heroEl);
    }
  }
  startRotator();

  /* ---------- Démo Babacar ---------- */
  const demo = document.getElementById('demo');
  const steps = Array.from(document.querySelectorAll('#steps .step'));
  const demoSteps = demo ? Array.from(demo.querySelectorAll('.demo-step')) : [];
  const replayBtn = document.getElementById('replay-demo');
  let demoTimers = [];

  function clearDemoTimers() {
    demoTimers.forEach((id) => window.clearTimeout(id));
    demoTimers = [];
  }
  function activateStep(n) {
    steps.forEach((step) => step.classList.toggle('is-active', Number(step.dataset.step) === n));
  }
  function completeStep(n) {
    const step = steps.find((item) => Number(item.dataset.step) === n);
    if (step) {
      step.classList.remove('is-active');
      step.classList.add('is-done');
    }
  }
  function resetDemo() {
    clearDemoTimers();
    if (!demo) return;
    demoSteps.forEach((step) => step.classList.remove('is-on', 'is-typing'));
    demo.querySelectorAll('.wave.is-live').forEach((wave) => wave.classList.remove('is-live'));
    steps.forEach((step) => step.classList.remove('is-active', 'is-done'));
  }
  function showDemoStatic() {
    clearDemoTimers();
    if (!demo) return;
    demo.classList.remove('demo--armed');
    demoSteps.forEach((step) => {
      step.classList.remove('is-typing');
      step.classList.add('is-on');
    });
    demo.querySelectorAll('.wave.is-live').forEach((wave) => wave.classList.remove('is-live'));
    steps.forEach((step, index) => {
      step.classList.add('is-done');
      step.classList.toggle('is-active', index === steps.length - 1);
    });
  }
  function runDemo() {
    if (!demo) return;
    clearDemoTimers();
    resetDemo();
    demo.classList.add('demo--armed');
    const at = (delay, fn) => demoTimers.push(window.setTimeout(fn, delay));

    at(280, () => {
      activateStep(1);
      demoSteps[0] && demoSteps[0].classList.add('is-on');
      const wave = demoSteps[0] && demoSteps[0].querySelector('.wave');
      if (wave) wave.classList.add('is-live');
    });
    at(1900, () => {
      completeStep(1);
      activateStep(2);
      if (demoSteps[1]) demoSteps[1].classList.add('is-on', 'is-typing');
    });
    at(3100, () => {
      if (demoSteps[1]) {
        demoSteps[1].classList.remove('is-typing');
        const wave = demoSteps[1].querySelector('.wave');
        if (wave) wave.classList.add('is-live');
      }
    });
    at(4600, () => {
      if (demoSteps[1]) {
        const wave = demoSteps[1].querySelector('.wave');
        if (wave) wave.classList.remove('is-live');
      }
      completeStep(2);
      activateStep(3);
      if (demoSteps[2]) demoSteps[2].classList.add('is-on');
    });
    at(6400, () => {
      completeStep(3);
      activateStep(4);
      if (demoSteps[3]) demoSteps[3].classList.add('is-on');
    });
    at(8000, () => {
      steps.forEach((step, index) => {
        step.classList.add('is-done');
        step.classList.toggle('is-active', index === steps.length - 1);
      });
    });
  }

  if (demo) {
    if (getMotionOff()) {
      showDemoStatic();
    } else if ('IntersectionObserver' in window) {
      const demoIO = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && demo.dataset.played !== 'true') {
            demo.dataset.played = 'true';
            if (getMotionOff()) showDemoStatic(); else runDemo();
            observer.disconnect();
          }
        });
      }, { threshold: 0.3 });
      demoIO.observe(demo);
    } else {
      showDemoStatic();
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (getMotionOff()) {
          showDemoStatic();
          return;
        }
        demo.dataset.played = 'true';
        runDemo();
      });
    }
  }

  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener('change', () => {
      if (reduceQuery.matches) {
        stopParticles();
        stopRotator();
        revealAll();
        showDemoStatic();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopParticles();
      stopRotator();
    } else if (!getMotionOff()) {
      startParticles();
      startRotator();
    }
  });

  /* ---------- Bouton pause / reprise des animations ---------- */
  const motionToggle = document.querySelector('.motion-toggle');

  function syncMotionUI() {
    if (!motionToggle) return;
    const off = doc.dataset.motion === 'off';
    motionToggle.setAttribute('aria-pressed', String(off));
    const label = off ? 'Relancer les animations' : 'Mettre les animations en pause';
    motionToggle.setAttribute('aria-label', label);
    motionToggle.setAttribute('title', label);
  }

  if (motionToggle) {
    syncMotionUI();
    motionToggle.addEventListener('click', () => {
      const wasOff = doc.dataset.motion === 'off';
      if (wasOff) delete doc.dataset.motion; else doc.dataset.motion = 'off';
      try { localStorage.setItem('baatu-motion', wasOff ? 'on' : 'off'); } catch (error) { /* stockage indisponible */ }
      syncMotionUI();
      revealAll();

      if (doc.dataset.motion === 'off') {
        stopParticles();
        stopRotator();
        showDemoStatic();
      } else if (!reduceQuery.matches) {
        startParticles();
        startRotator();
        if (demo && demo.dataset.played === 'true') {
          const rect = demo.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) runDemo();
        }
      }
    });
  }
})();
