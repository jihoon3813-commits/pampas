const CATALOG_PAGES = [
  { num: 1, title: '앞표지 · HDONE HOTEL & RESORT' },
  { num: 2, title: 'HDONE × OBLADI 마스터플랜' },
  { num: 3, title: '커뮤니티 & 프라이빗 하우징' },
  { num: 4, title: '오블라디 풀빌라' },
  { num: 5, title: '화보 (p.08~09)' },
  { num: 6, title: '프리미엄 약알칼리수 pH 7.4' },
  { num: 7, title: '미네랄 & 워터 연구' },
  { num: 8, title: '속초 팜파스 리조트' },
  { num: 9, title: '제주 팜파스 호텔' },
  { num: 10, title: '제주 팜파스 펜션' },
  { num: 11, title: 'HDONE × GACHIGA 전국 제휴 리조트·호텔' },
  { num: 12, title: '제주 제휴 호텔 & 멤버십 복지 서비스' },
  { num: 13, title: '뒷표지 · 회원 이용안내' }
];
const CATALOG_TOTAL = CATALOG_PAGES.length;
const CATALOG_MIN_ZOOM = 1;
const CATALOG_MAX_ZOOM = 3.5;

const catalogShell = document.getElementById('catalogShell');
const closeCatalogBtn = document.getElementById('closeCatalogBtn');
const catalogPrevBtn = document.getElementById('catalogPrevBtn');
const catalogNextBtn = document.getElementById('catalogNextBtn');
const catalogFloatPrevBtn = document.getElementById('catalogFloatPrevBtn');
const catalogFloatNextBtn = document.getElementById('catalogFloatNextBtn');
const catalogPageInput = document.getElementById('catalogPageInput');
const catalogSectionLabel = document.getElementById('catalogSectionLabel');
const catalogZoomOutBtn = document.getElementById('catalogZoomOutBtn');
const catalogZoomInBtn = document.getElementById('catalogZoomInBtn');
const catalogZoomResetBtn = document.getElementById('catalogZoomResetBtn');
const catalogThumbToggleBtn = document.getElementById('catalogThumbToggleBtn');
const catalogThumbsBar = document.getElementById('catalogThumbsBar');
const catalogThumbsTrack = document.getElementById('catalogThumbsTrack');
const catalogFullscreenBtn = document.getElementById('catalogFullscreenBtn');
const catalogViewport = document.getElementById('catalogViewport');
const catalogPageImage = document.getElementById('catalogPageImage');
const catalogLoader = document.getElementById('catalogLoader');
const catalogHintToast = document.getElementById('catalogHintToast');

let currentPage = 1;
let zoom = 1;
let panX = 0;
let panY = 0;
let loadSeq = 0;

const pad = (n) => String(n).padStart(2, '0');
const pageSrc = (n) => `./catalog/pages/page-${pad(n)}.webp`;
const thumbSrc = (n) => `./catalog/pages/thumb-${pad(n)}.webp`;

const getInitialPage = () => {
  const params = new URLSearchParams(window.location.search);
  const queryPage = parseInt(params.get('page'), 10);
  if (!isNaN(queryPage) && queryPage >= 1 && queryPage <= CATALOG_TOTAL) return queryPage;
  const hashMatch = window.location.hash.match(/page=(\d+)/);
  if (hashMatch) {
    const hashPage = parseInt(hashMatch[1], 10);
    if (!isNaN(hashPage) && hashPage >= 1 && hashPage <= CATALOG_TOTAL) return hashPage;
  }
  return 1;
};

const preloadPage = (n) => {
  if (n < 1 || n > CATALOG_TOTAL) return;
  const img = new Image();
  img.src = pageSrc(n);
};

const clampPan = () => {
  if (!catalogViewport || !catalogPageImage || zoom <= 1.001) {
    panX = 0;
    panY = 0;
    return;
  }
  const vpRect = catalogViewport.getBoundingClientRect();
  const baseW = catalogPageImage.offsetWidth || vpRect.width;
  const baseH = catalogPageImage.offsetHeight || vpRect.height;
  const maxX = Math.max(0, (baseW * zoom - vpRect.width) / 2);
  const maxY = Math.max(0, (baseH * zoom - vpRect.height) / 2);
  panX = Math.max(-maxX, Math.min(maxX, panX));
  panY = Math.max(-maxY, Math.min(maxY, panY));
};

const applyTransform = () => {
  if (!catalogPageImage || !catalogViewport) return;
  clampPan();
  catalogPageImage.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`;
  catalogViewport.classList.toggle('is-zoomed', zoom > 1.01);
  if (catalogZoomResetBtn) catalogZoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
  if (catalogZoomOutBtn) catalogZoomOutBtn.disabled = zoom <= CATALOG_MIN_ZOOM + 0.01;
  if (catalogZoomInBtn) catalogZoomInBtn.disabled = zoom >= CATALOG_MAX_ZOOM - 0.01;
};

const setZoom = (nextZoom, focusClientX = null, focusClientY = null) => {
  const prevZoom = zoom;
  const clamped = Math.max(CATALOG_MIN_ZOOM, Math.min(CATALOG_MAX_ZOOM, nextZoom));
  if (clamped <= 1.01) {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
    return;
  }
  if (focusClientX !== null && focusClientY !== null && catalogViewport) {
    const rect = catalogViewport.getBoundingClientRect();
    const offsetX = focusClientX - (rect.left + rect.width / 2);
    const offsetY = focusClientY - (rect.top + rect.height / 2);
    const ratio = clamped / prevZoom;
    panX = offsetX - (offsetX - panX) * ratio;
    panY = offsetY - (offsetY - panY) * ratio;
  }
  zoom = clamped;
  applyTransform();
};

const buildThumbs = () => {
  if (!catalogThumbsTrack) return;
  const frag = document.createDocumentFragment();
  CATALOG_PAGES.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'catalog-thumb-item';
    btn.setAttribute('data-page', String(p.num));
    btn.setAttribute('title', `${p.num}. ${p.title}`);
    btn.innerHTML = `<img src="${thumbSrc(p.num)}" alt="${p.num}페이지 미리보기" loading="lazy"><span class="catalog-thumb-num">${p.num}</span>`;
    btn.addEventListener('click', () => goToPage(p.num));
    frag.appendChild(btn);
  });
  catalogThumbsTrack.appendChild(frag);
};

const goToPage = (pageNum, { updateHash = true } = {}) => {
  const target = Math.max(1, Math.min(CATALOG_TOTAL, parseInt(pageNum, 10) || 1));
  currentPage = target;
  const meta = CATALOG_PAGES[target - 1];

  zoom = 1;
  panX = 0;
  panY = 0;
  applyTransform();

  if (catalogPageInput) catalogPageInput.value = String(target);
  if (catalogSectionLabel && meta) catalogSectionLabel.textContent = meta.title;
  document.title = `HDONE E-카탈로그 (${target}/${CATALOG_TOTAL})`;

  if (updateHash) {
    try {
      history.replaceState(null, '', `#page=${target}`);
    } catch {}
  }

  const atStart = target <= 1;
  const atEnd = target >= CATALOG_TOTAL;
  if (catalogPrevBtn) catalogPrevBtn.disabled = atStart;
  if (catalogFloatPrevBtn) catalogFloatPrevBtn.disabled = atStart;
  if (catalogNextBtn) catalogNextBtn.disabled = atEnd;
  if (catalogFloatNextBtn) catalogFloatNextBtn.disabled = atEnd;

  if (catalogThumbsTrack) {
    const thumbs = catalogThumbsTrack.querySelectorAll('.catalog-thumb-item');
    thumbs.forEach((el) => {
      const isActive = parseInt(el.getAttribute('data-page'), 10) === target;
      el.classList.toggle('active', isActive);
      if (isActive) {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  }

  if (catalogPageImage) {
    const seq = ++loadSeq;
    const src = pageSrc(target);
    catalogPageImage.alt = `HDONE 카탈로그 ${target}페이지 - ${meta ? meta.title : ''}`;
    if (catalogLoader) catalogLoader.classList.add('visible');
    catalogPageImage.classList.add('is-loading');

    const loaderImg = new Image();
    loaderImg.onload = () => {
      if (seq !== loadSeq) return;
      catalogPageImage.src = src;
      catalogPageImage.classList.remove('is-loading');
      if (catalogLoader) catalogLoader.classList.remove('visible');
    };
    loaderImg.onerror = () => {
      if (seq !== loadSeq) return;
      catalogPageImage.classList.remove('is-loading');
      if (catalogLoader) catalogLoader.classList.remove('visible');
    };
    loaderImg.src = src;
  }

  preloadPage(target + 1);
  preloadPage(target - 1);
};

// Navigation controls
if (catalogPrevBtn) catalogPrevBtn.addEventListener('click', () => goToPage(currentPage - 1));
if (catalogFloatPrevBtn) catalogFloatPrevBtn.addEventListener('click', () => goToPage(currentPage - 1));
if (catalogNextBtn) catalogNextBtn.addEventListener('click', () => goToPage(currentPage + 1));
if (catalogFloatNextBtn) catalogFloatNextBtn.addEventListener('click', () => goToPage(currentPage + 1));

if (catalogPageInput) {
  const commitPageInput = () => {
    const val = parseInt(catalogPageInput.value, 10);
    if (isNaN(val)) {
      catalogPageInput.value = String(currentPage);
    } else {
      goToPage(val);
    }
  };
  catalogPageInput.addEventListener('change', commitPageInput);
  catalogPageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPageInput();
      catalogPageInput.blur();
    }
  });
}

// Zoom controls
if (catalogZoomInBtn) catalogZoomInBtn.addEventListener('click', () => setZoom(zoom + 0.35));
if (catalogZoomOutBtn) catalogZoomOutBtn.addEventListener('click', () => setZoom(zoom - 0.35));
if (catalogZoomResetBtn) catalogZoomResetBtn.addEventListener('click', () => setZoom(1));

// Thumbnail strip toggle
if (catalogThumbToggleBtn && catalogThumbsBar) {
  catalogThumbToggleBtn.addEventListener('click', () => {
    const isCollapsed = catalogThumbsBar.classList.toggle('collapsed');
    catalogThumbToggleBtn.classList.toggle('active', !isCollapsed);
    setTimeout(applyTransform, 50);
  });
}

// Fullscreen toggle
if (catalogFullscreenBtn && catalogShell) {
  catalogFullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      catalogShell.requestFullscreen().catch(() => {});
    }
  });
}

// Close window (with fallback to main page)
if (closeCatalogBtn) {
  closeCatalogBtn.addEventListener('click', () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    window.close();
    setTimeout(() => {
      if (!window.closed) {
        if (window.history.length > 1) window.history.back();
        else window.location.href = './index.html';
      }
    }, 120);
  });
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea') return;

  if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    goToPage(currentPage - 1);
  } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    goToPage(currentPage + 1);
  } else if (e.key === 'Home') {
    e.preventDefault();
    goToPage(1);
  } else if (e.key === 'End') {
    e.preventDefault();
    goToPage(CATALOG_TOTAL);
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    setZoom(zoom + 0.35);
  } else if (e.key === '-') {
    e.preventDefault();
    setZoom(zoom - 0.35);
  } else if (e.key === '0') {
    e.preventDefault();
    setZoom(1);
  }
});

// Wheel zoom, double-click zoom, mouse drag-to-pan, touch pinch/pan/swipe/double-tap
if (catalogViewport) {
  catalogViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setZoom(zoom + delta, e.clientX, e.clientY);
  }, { passive: false });

  catalogViewport.addEventListener('dblclick', (e) => {
    if (zoom > 1.05) setZoom(1);
    else setZoom(2.1, e.clientX, e.clientY);
  });

  let isMouseDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let panStartX = 0;
  let panStartY = 0;

  catalogViewport.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || zoom <= 1.01) return;
    isMouseDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    panStartX = panX;
    panStartY = panY;
    catalogViewport.classList.add('is-dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isMouseDragging) return;
    panX = panStartX + (e.clientX - dragStartX);
    panY = panStartY + (e.clientY - dragStartY);
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isMouseDragging) return;
    isMouseDragging = false;
    catalogViewport.classList.remove('is-dragging');
  });

  let touchMode = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchPanStartX = 0;
  let touchPanStartY = 0;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let lastTapTime = 0;

  const getTouchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  catalogViewport.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      touchMode = 'pinch';
      pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
      pinchStartZoom = zoom;
      catalogViewport.classList.add('is-pinching');
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      const now = Date.now();
      if (now - lastTapTime < 280) {
        lastTapTime = 0;
        if (zoom > 1.05) setZoom(1);
        else setZoom(2.1, t.clientX, t.clientY);
        touchMode = null;
        return;
      }
      lastTapTime = now;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchPanStartX = panX;
      touchPanStartY = panY;
      touchMode = zoom > 1.01 ? 'pan' : 'swipe';
      if (touchMode === 'pan') catalogViewport.classList.add('is-dragging');
    }
  }, { passive: true });

  catalogViewport.addEventListener('touchmove', (e) => {
    if (touchMode === 'pinch' && e.touches.length === 2 && pinchStartDist > 0) {
      e.preventDefault();
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      setZoom(pinchStartZoom * (dist / pinchStartDist), midX, midY);
    } else if (touchMode === 'pan' && e.touches.length === 1) {
      e.preventDefault();
      const t = e.touches[0];
      panX = touchPanStartX + (t.clientX - touchStartX);
      panY = touchPanStartY + (t.clientY - touchStartY);
      applyTransform();
    }
  }, { passive: false });

  catalogViewport.addEventListener('touchend', (e) => {
    if (touchMode === 'swipe' && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) goToPage(currentPage + 1);
        else goToPage(currentPage - 1);
      }
    }
    if (e.touches.length === 0) {
      touchMode = null;
      catalogViewport.classList.remove('is-dragging', 'is-pinching');
    }
  }, { passive: true });
}

window.addEventListener('resize', applyTransform);
window.addEventListener('hashchange', () => {
  const hashMatch = window.location.hash.match(/page=(\d+)/);
  if (hashMatch) goToPage(parseInt(hashMatch[1], 10), { updateHash: false });
});

// Initialize viewer
buildThumbs();
goToPage(getInitialPage());

if (catalogHintToast) {
  catalogHintToast.classList.add('visible');
  setTimeout(() => catalogHintToast.classList.remove('visible'), 3200);
}
