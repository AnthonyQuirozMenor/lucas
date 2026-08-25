/* ==========================================================================
   LÓGICA JAVASCRIPT - LIBRO CUMPLEAÑOS LUCAS ✨
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Configuración e Inserción de Elementos
  const totalPages = 5;
  let currentPage = 1;

  // Estado de Audio
  let soundEnabled = true;
  let musicEnabled = false;
  let audioCtx = null;
  let musicOscillators = [];
  let musicInterval = null;

  // Elementos DOM
  const flipBook = document.getElementById('flipBook');
  const pages = document.querySelectorAll('.page');
  const dots = document.querySelectorAll('.dot');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  // Modal
  const photoModal = document.getElementById('photoModal');
  const modalImg = document.getElementById('modalImg');
  const modalCaption = document.getElementById('modalCaption');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalOverlay = document.getElementById('modalOverlay');

  /* ==========================================================================
     1. SISTEMA CANVAS DE ESTRELLAS Y DESTELLOS
     ========================================================================== */
  const canvas = document.getElementById('starCanvas');
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    initStars();
  });

  let stars = [];
  let sparkles = [];

  function initStars() {
    stars = [];
    const count = Math.floor((width * height) / 3000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.6 + 0.3,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        color: ['#ffffff', '#88d4f8', '#ffe58f', '#b388ff'][Math.floor(Math.random() * 4)]
      });
    }
  }

  function drawCanvas() {
    ctx.clearRect(0, 0, width, height);

    // Dibujar Estrellas
    stars.forEach(s => {
      s.alpha += s.twinkleSpeed;
      if (s.alpha > 1 || s.alpha < 0.2) {
        s.twinkleSpeed = -s.twinkleSpeed;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0.1, s.alpha);
      ctx.shadowBlur = s.radius * 4;
      ctx.shadowColor = s.color;
      ctx.fill();
      ctx.restore();
    });

    // Dibujar Destellos Dinámicos por movimiento de cursor
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const sp = sparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= 0.02;
      sp.size *= 0.96;

      if (sp.alpha <= 0) {
        sparkles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = sp.color;
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(drawCanvas);
  }

  initStars();
  drawCanvas();

  // Rastro de destellos al mover el cursor o tocar la pantalla
  function addSparkle(x, y) {
    if (Math.random() > 0.4) return;
    sparkles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      size: Math.random() * 3 + 1,
      alpha: 1,
      color: ['#ffffff', '#88d4f8', '#ffe58f', '#b388ff'][Math.floor(Math.random() * 4)]
    });
  }

  window.addEventListener('mousemove', e => addSparkle(e.clientX, e.clientY));
  window.addEventListener('touchmove', e => {
    if (e.touches[0]) addSparkle(e.touches[0].clientX, e.touches[0].clientY);
  });

  /* ==========================================================================
     2. NAVEGACIÓN Y VOLTEO DE PÁGINAS (FLIPBOOK)
     ========================================================================== */
  function updatePageDisplay(targetPage) {
    if (targetPage < 1 || targetPage > totalPages) return;

    const previousPage = currentPage;
    currentPage = targetPage;

    // Sonido de papel al voltear
    if (soundEnabled && previousPage !== currentPage) {
      playPageTurnSound();
    }

    // Actualizar Visibilidad y Animación
    pages.forEach(page => {
      const pageNum = parseInt(page.getAttribute('data-page'));
      page.classList.remove('active-page');

      if (pageNum === currentPage) {
        page.classList.add('active-page');
      }
    });

    // Actualizar Indicadores de Puntos
    dots.forEach((dot, index) => {
      if (index + 1 === currentPage) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });

    // Actualizar Estado de Botones
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
  }

  // Event Listeners para Botones
  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) updatePageDisplay(currentPage - 1);
  });

  nextBtn.addEventListener('click', () => {
    if (currentPage < totalPages) updatePageDisplay(currentPage + 1);
  });

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const target = parseInt(dot.getAttribute('data-target'));
      updatePageDisplay(target);
    });
  });

  // Habilitar clic en el prompt de la portada para avanzar
  const coverPrompt = document.querySelector('.cover-footer-prompt');
  if (coverPrompt) {
    coverPrompt.addEventListener('click', () => {
      updatePageDisplay(2);
    });
  }

  // Soporte de Teclado
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      if (currentPage < totalPages) updatePageDisplay(currentPage + 1);
    } else if (e.key === 'ArrowLeft') {
      if (currentPage > 1) updatePageDisplay(currentPage - 1);
    }
  });

  // Gestos de Deslizar (Swipe) para Móviles
  let touchStartX = 0;
  let touchEndX = 0;

  flipBook.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  flipBook.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const diff = touchEndX - touchStartX;
    if (Math.abs(diff) > 50) {
      if (diff < 0 && currentPage < totalPages) {
        // Deslizar a la izquierda -> Siguiente
        updatePageDisplay(currentPage + 1);
      } else if (diff > 0 && currentPage > 1) {
        // Deslizar a la derecha -> Anterior
        updatePageDisplay(currentPage - 1);
      }
    }
  }

  /* ==========================================================================
     3. SINTETIZADOR AUDIO WEB (EFECTOS DE SONIDO Y MÚSICA AMBIENTAL)
     ========================================================================== */
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // Sonido de papel volteando usando ruido blanco filtrado
  function playPageTurnSound() {
    try {
      const ctx = getAudioContext();
      const bufferSize = ctx.sampleRate * 0.25;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      filter.Q.setValueAtTime(1.5, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.25);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      whiteNoise.start();
      whiteNoise.stop(ctx.currentTime + 0.25);
    } catch (err) {
      // Ignorar si el navegador bloquea audio autoejecutado
    }
  }

  // Música ambiental suave (Synthesizer celestial en tono mayor)
  function toggleAmbientMusic() {
    musicEnabled = !musicEnabled;
    
    if (musicEnabled) {
      musicToggleBtn.classList.add('active');
      startCelestialMusic();
    } else {
      musicToggleBtn.classList.remove('active');
      stopCelestialMusic();
    }
  }

  function startCelestialMusic() {
    try {
      const ctx = getAudioContext();
      const chordNotes = [
        [261.63, 329.63, 392.00, 523.25], // C Major
        [220.00, 261.63, 329.63, 440.00], // A Minor
        [174.61, 220.00, 261.63, 349.23], // F Major
        [196.00, 246.94, 293.66, 392.00]  // G Major
      ];

      let chordIndex = 0;

      function playChordStep() {
        if (!musicEnabled) return;
        const notes = chordNotes[chordIndex];
        chordIndex = (chordIndex + 1) % chordNotes.length;

        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.type = 'sine';
          osc.frequency.value = freq;

          gain.gain.setValueAtTime(0, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 1);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.8);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(ctx.currentTime + i * 0.15);
          osc.stop(ctx.currentTime + 4);
        });
      }

      playChordStep();
      musicInterval = setInterval(playChordStep, 4000);
    } catch (e) {
      console.log('Audio init prevented:', e);
    }
  }

  function stopCelestialMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
  }

  // Controles de Audio
  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.classList.toggle('active', soundEnabled);
  });

  musicToggleBtn.addEventListener('click', toggleAmbientMusic);

  // Pantalla Completa
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  });

  /* ==========================================================================
     4. MODAL AMPLIADOR DE FOTOGRAFÍAS
     ========================================================================== */
  const photoCards = document.querySelectorAll('.photo-card');

  photoCards.forEach(card => {
    card.addEventListener('click', () => {
      const imgPath = card.getAttribute('data-img');
      const captionText = card.querySelector('.photo-caption')?.textContent || 'Recuerdo de Lucas';

      modalImg.src = imgPath;
      modalCaption.textContent = captionText;
      photoModal.classList.add('active');
      photoModal.setAttribute('aria-hidden', 'false');

      if (soundEnabled) playPageTurnSound();
    });
  });

  function closeModal() {
    photoModal.classList.remove('active');
    photoModal.setAttribute('aria-hidden', 'true');
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', closeModal);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && photoModal.classList.contains('active')) {
      closeModal();
    }
  });

  // Inicializar estado de botones
  updatePageDisplay(1);
});
