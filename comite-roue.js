(() => {
  const members = Array.isArray(window.COMITE_DATA) ? window.COMITE_DATA : [];
  const wheelRing = document.getElementById('wheelRing');
  const wheelStage = document.getElementById('wheelStage');
  const directoryView = document.getElementById('directoryView');
  const btnWheel = document.getElementById('btnWheel');
  const btnDir = document.getElementById('btnDir');
  const countBadge = document.getElementById('memberCount');

  // Overlay elements
  const backdrop = document.getElementById('focusBackdrop');
  const focusCard = document.getElementById('focusCard');
  const focusPhoto = document.getElementById('focusPhoto');
  const focusName = document.getElementById('focusName');
  const focusRole = document.getElementById('focusRole');
  const focusSummary = document.getElementById('focusSummary');
  const focusBio = document.getElementById('focusBio');
  const stepBadge = document.getElementById('stepBadge');
  const ctaHint = document.getElementById('ctaHint');

  if (countBadge) countBadge.textContent = `${members.length} membres (format 931×931)`;

  // 3D Wheel state
  let angle = 0;
  let velocity = 0.0022;
  let isHovering = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragMoved = false;

  // 3-click state: 0 = wheel, 1 = summary, 2 = full bio
  let clickStage = 0;
  let activeMember = null;

  const cards = [];

  function buildWheel() {
    wheelRing.innerHTML = '';
    cards.length = 0;
    members.forEach((m, idx) => {
      const el = document.createElement('div');
      el.className = 'member-card';
      el.innerHTML = `
        <div class="member-tooltip">
          <strong>${m.nom}</strong>
          <span>${m.fonction}</span>
        </div>
        <div class="member-card-inner">
          <img src="${m.photo}" alt="${m.nom}" loading="lazy" />
        </div>
      `;
      el.addEventListener('mouseenter', () => { isHovering = true; });
      el.addEventListener('mouseleave', () => { isHovering = false; });
      el.addEventListener('click', (e) => {
        if (dragMoved) return;
        e.stopPropagation();
        openMemberSummary(m);
      });
      wheelRing.appendChild(el);
      cards.push({ el, idx });
    });
  }

  function buildDirectory() {
    directoryView.innerHTML = '';
    members.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'dir-card';
      card.innerHTML = `
        <img src="${m.photo}" alt="${m.nom}" loading="lazy" />
        <h4>${m.nom}</h4>
        <p>${m.fonction}</p>
      `;
      card.addEventListener('click', () => openMemberSummary(m));
      directoryView.appendChild(card);
    });
  }

  function openMemberSummary(member) {
    activeMember = member;
    clickStage = 1;
    focusPhoto.src = member.photo;
    focusPhoto.alt = member.nom;
    focusName.textContent = member.nom;
    focusRole.textContent = member.fonction;
    focusSummary.textContent = member.resume;
    focusBio.textContent = `${member.bio}\n\nMembre actif du Cercle International du Château de Miremont — profil généré automatiquement depuis la base de données du comité.`;
    stepBadge.textContent = '1er clic · Aperçu';
    ctaHint.textContent = 'Cliquer sur la fiche pour la biographie complète →';
    focusCard.classList.remove('expanded');
    backdrop.classList.add('open');
  }

  function advanceClickStage() {
    if (clickStage === 1) {
      clickStage = 2;
      focusCard.classList.add('expanded');
      stepBadge.textContent = '2e clic · Biographie complète';
      ctaHint.textContent = 'Cliquer à nouveau pour revenir à la roue ↺';
    } else if (clickStage === 2) {
      closeOverlay();
    }
  }

  function closeOverlay() {
    clickStage = 0;
    activeMember = null;
    backdrop.classList.remove('open');
    focusCard.classList.remove('expanded');
  }

  focusCard.addEventListener('click', (e) => {
    e.stopPropagation();
    advanceClickStage();
  });

  backdrop.addEventListener('click', closeOverlay);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && clickStage > 0) closeOverlay();
  });

  // Drag & wheel rotation
  wheelStage.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 5) dragMoved = true;
    dragStartX = e.clientX;
    angle += dx * 0.0045;
  });
  window.addEventListener('pointerup', () => { isDragging = false; });
  wheelStage.addEventListener('wheel', (e) => {
    if (clickStage > 0) return;
    e.preventDefault();
    angle += (e.deltaY + e.deltaX) * 0.0008;
  }, { passive: false });

  // View toggle
  btnWheel.addEventListener('click', () => {
    btnWheel.classList.add('active');
    btnDir.classList.remove('active');
    wheelStage.classList.remove('hidden');
    directoryView.classList.remove('active');
  });
  btnDir.addEventListener('click', () => {
    btnDir.classList.add('active');
    btnWheel.classList.remove('active');
    wheelStage.classList.add('hidden');
    directoryView.classList.add('active');
  });

  // Animation loop: tilted elliptical 3D orbit (inspired by Image wheel.png)
  function render() {
    if (!isHovering && !isDragging && clickStage === 0) {
      angle += velocity;
    }
    const n = cards.length || 1;
    const rx = Math.min(window.innerWidth * 0.39, 440);
    const ry = Math.min(window.innerWidth * 0.13, 145);
    const tilt = -0.12; // subtle diagonal tilt

    for (let i = 0; i < n; i++) {
      const a = angle + (i / n) * Math.PI * 2;
      const x0 = Math.cos(a) * rx;
      const y0 = Math.sin(a) * ry;
      // Rotate ellipse slightly for elegance
      const x = x0 * Math.cos(tilt) - y0 * Math.sin(tilt);
      const y = x0 * Math.sin(tilt) + y0 * Math.cos(tilt);

      // Depth: sin(a) from -1 (back) to +1 (front)
      const depth = (Math.sin(a) + 1) / 2; // 0..1
      const scale = 0.56 + depth * 0.62;
      const opacity = 0.32 + depth * 0.68;
      const zIndex = Math.round(depth * 100);

      const el = cards[i].el;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = zIndex;
    }

    requestAnimationFrame(render);
  }

  buildWheel();
  buildDirectory();
  requestAnimationFrame(render);
})();
