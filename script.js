/* ==========================================================================
   LÓGICA JAVASCRIPT - LIBRO CUMPLEAÑOS LUCAS ✨
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Estados del Libro: 'cover' (Portada 1 Hoja) -> 'open' (Abierto 2 Hojas) -> 'back-cover' (Contraportada 1 Hoja)
  let bookState = 'cover';
  let soundEnabled = true;
  let musicEnabled = false;
  let audioCtx = null;

  // Elementos DOM del Libro
  const flipBook = document.getElementById('flipBook');
  const bookCover = document.getElementById('bookCover');
  const openBookBtn = document.getElementById('openBookBtn');
  const toggleBookBtn = document.getElementById('toggleBookBtn');
  const toggleBookLabel = document.getElementById('toggleBookLabel');
  const bookStateBadge = document.getElementById('bookStateBadge');
  const stateText = document.getElementById('stateText');
  const reopenBookBtn = document.getElementById('reopenBookBtn');

  // Elementos de Audio
  const bgMusic = document.getElementById('bgMusic');
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  // Elementos Móviles
  const showLeftPageBtn = document.getElementById('showLeftPageBtn');
  const showRightPageBtn = document.getElementById('showRightPageBtn');
  const pageLeft = document.getElementById('pageLeft');
  const pageRight = document.getElementById('pageRight');

  // Modal de Fotos
  const photoModal = document.getElementById('photoModal');
  const modalImg = document.getElementById('modalImg');
  const modalCaption = document.getElementById('modalCaption');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalOverlay = document.getElementById('modalOverlay');

  /* ==========================================================================
     1. NAVEGACIÓN Y MAQUINA DE ESTADOS DEL LIBRO
     ========================================================================== */
  function updateBookState(newState) {
    bookState = newState;
    flipBook.className = `book state-${bookState}`;

    if (bookState === 'cover') {
      if (toggleBookLabel) toggleBookLabel.textContent = 'Abrir Libro';
      if (stateText) stateText.textContent = 'Portada (1 Hoja)';
      if (bookStateBadge) bookStateBadge.classList.remove('open-state');
    } else if (bookState === 'open') {
      if (toggleBookLabel) toggleBookLabel.textContent = 'Cerrar Libro';
      if (stateText) stateText.textContent = 'Libro Abierto (2 Hojas)';
      if (bookStateBadge) bookStateBadge.classList.add('open-state');

      // Inicializar vista móvil en Hoja de Fotos por defecto
      if (window.innerWidth <= 720) {
        setMobileActivePage('left');
      }

      // Iniciar música automáticamente al abrir por primera vez
      if (!musicEnabled) {
        startBackgroundMusic();
      }
    } else if (bookState === 'back-cover') {
      if (toggleBookLabel) toggleBookLabel.textContent = 'Volver a Abrir';
      if (stateText) stateText.textContent = 'Libro Cerrado';
      if (bookStateBadge) bookStateBadge.classList.remove('open-state');
    }

    if (soundEnabled) playPageTurnSound();
  }

  function handleMainAction() {
    if (bookState === 'cover') {
      updateBookState('open');
    } else if (bookState === 'open') {
      updateBookState('back-cover');
    } else {
      updateBookState('open');
    }
  }

  // Event Listeners para Abrir / Cerrar el Libro (Soporte Táctil Móvil + Clic)
  const bindAction = (element, callback) => {
    if (!element) return;
    let touchHandled = false;
    element.addEventListener('touchend', (e) => {
      touchHandled = true;
      e.stopPropagation();
      callback(e);
      setTimeout(() => { touchHandled = false; }, 400);
    });
    element.addEventListener('click', (e) => {
      if (touchHandled) return;
      e.stopPropagation();
      callback(e);
    });
  };

  bindAction(openBookBtn, () => updateBookState('open'));
  bindAction(toggleBookBtn, () => handleMainAction());
  bindAction(reopenBookBtn, () => updateBookState('open'));
  bindAction(bookCover, () => updateBookState('open'));

  // Permitir avanzar entre estados al tocar o hacer clic sobre el libro
  if (flipBook) {
    const handleBookTap = (e) => {
      if (e.target.closest('.photo-card') || e.target.closest('.modal') || e.target.closest('.nav-btn')) return;
      if (bookState === 'cover') {
        updateBookState('open');
      } else if (bookState === 'open') {
        updateBookState('back-cover');
      } else if (bookState === 'back-cover') {
        updateBookState('open');
      }
    };
    
    let bookTouchHandled = false;
    flipBook.addEventListener('touchend', (e) => {
      if (e.target.closest('.photo-card') || e.target.closest('.modal') || e.target.closest('.nav-btn')) return;
      bookTouchHandled = true;
      handleBookTap(e);
      setTimeout(() => { bookTouchHandled = false; }, 400);
    });

    flipBook.addEventListener('click', (e) => {
      if (bookTouchHandled) return;
      handleBookTap(e);
    });
  }

  /* ==========================================================================
     2. MÓVIL: SWITCHER DE HOJAS (FOTOS Y MENSAJE)
     ========================================================================== */
  function setMobileActivePage(pageSide) {
    if (pageSide === 'left') {
      pageLeft.classList.add('active-mobile-page');
      pageRight.classList.remove('active-mobile-page');
      showLeftPageBtn.classList.add('active');
      showRightPageBtn.classList.remove('active');
    } else {
      pageRight.classList.add('active-mobile-page');
      pageLeft.classList.remove('active-mobile-page');
      showRightPageBtn.classList.add('active');
      showLeftPageBtn.classList.remove('active');
    }
  }

  if (showLeftPageBtn) {
    showLeftPageBtn.addEventListener('click', () => {
      setMobileActivePage('left');
      if (soundEnabled) playPageTurnSound();
    });
  }

  if (showRightPageBtn) {
    showRightPageBtn.addEventListener('click', () => {
      setMobileActivePage('right');
      if (soundEnabled) playPageTurnSound();
    });
  }

  /* ==========================================================================
     3. CONTROL DE MÚSICA CONTINUA Y EFECTOS DE SONIDO DE PÁGINA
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

  // Sonido de papel volteando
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
      // Ignorar bloqueos de audio autoejecutado
    }
  }

  // Iniciar Música de Fondo Automáticamente con la primera interacción
  function startBackgroundMusic() {
    if (!bgMusic) return;
    bgMusic.play().then(() => {
      musicEnabled = true;
    }).catch(err => {
      // El navegador requerirá un clic en la pantalla para iniciar audio
    });
  }

  // Activar música de fondo en cualquier clic o toque inicial en la pantalla
  const handleFirstUserInteraction = () => {
    startBackgroundMusic();
    document.removeEventListener('click', handleFirstUserInteraction);
    document.removeEventListener('touchstart', handleFirstUserInteraction);
  };

  document.addEventListener('click', handleFirstUserInteraction);
  document.addEventListener('touchstart', handleFirstUserInteraction);

  // Evento de Pantalla Completa Multiplataforma (Nativo + Fallback iOS/Safari)
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  function toggleFullscreen(e) {
    if (e) {
      e.stopPropagation();
    }
    const doc = document;
    const docEl = document.documentElement;

    const requestFS = docEl.requestFullscreen || 
                      docEl.webkitRequestFullscreen || 
                      docEl.mozRequestFullScreen || 
                      docEl.msRequestFullscreen;

    const exitFS = doc.exitFullscreen || 
                   doc.webkitExitFullscreen || 
                   doc.mozCancelFullScreen || 
                   doc.msExitFullscreen;

    const fullscreenElement = doc.fullscreenElement || 
                              doc.webkitFullscreenElement || 
                              doc.mozFullScreenElement || 
                              doc.msFullscreenElement;

    if (!fullscreenElement && !document.body.classList.contains('is-pseudo-fullscreen')) {
      if (requestFS) {
        try {
          const res = requestFS.call(docEl);
          if (res && res.catch) {
            res.catch(() => {
              document.body.classList.toggle('is-pseudo-fullscreen');
            });
          }
        } catch (err) {
          document.body.classList.toggle('is-pseudo-fullscreen');
        }
      } else {
        document.body.classList.toggle('is-pseudo-fullscreen');
      }
    } else {
      if (fullscreenElement && exitFS) {
        try {
          exitFS.call(doc).catch(() => {});
        } catch (err) {}
      }
      document.body.classList.remove('is-pseudo-fullscreen');
    }
  }

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', toggleFullscreen);
  }

  /* ==========================================================================
     4. SISTEMA CANVAS DE ESTRELLAS Y DESTELLOS DE FONDO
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
     5. MODAL AMPLIADOR DE FOTOGRAFÍAS POLAROID
     ========================================================================== */
  const photoCards = document.querySelectorAll('.photo-card');

  photoCards.forEach(card => {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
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

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalOverlay) modalOverlay.addEventListener('click', closeModal);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && photoModal.classList.contains('active')) {
      closeModal();
    }
  });
});


