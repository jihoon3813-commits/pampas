/* -------------------------------------------------------------
 * PAMPAS Premium Membership Website Script (v2 - AMEX Layout)
 * JavaScript for Interactive Components and Card Tilt Effect
 * ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {

  // Convex Endpoint (Separated by Vite build mode: dev -> modest-gnat-340, prod -> unique-panda-155)
  const IS_DEV_MODE = (import.meta.env?.VITE_APP_ENV || import.meta.env?.MODE) === 'development';
  const CONVEX_SITE_URL = (
    import.meta.env?.VITE_CONVEX_SITE_URL ||
    (IS_DEV_MODE ? 'https://modest-gnat-340.convex.site' : 'https://unique-panda-155.convex.site')
  ).replace(/\/+$/, '');

  const postToConvex = async (endpoint, body) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(`${CONVEX_SITE_URL}${endpoint}`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(body),
        credentials: 'omit'
      });
      if (!res.ok) {
        throw new Error(`서버 응답 오류 (${res.status})`);
      }
      const data = await res.json();
      return data;
    } catch (err) {
      console.warn(`Fetch notice for ${CONVEX_SITE_URL}${endpoint}:`, err);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  // Helper to save consultation data to localStorage and Convex (Guest stays local-only)
  const saveConsultation = async (userName, userPhone, interestBenefit, consultTime) => {
    const currentUser = (() => {
      try { return JSON.parse(localStorage.getItem('hdone_auth_user') || 'null'); } catch { return null; }
    })();
    const isGuestPreview = currentUser?.email === 'guest';
    const payload = {
      userName,
      userPhone,
      interestBenefit,
      consultTime,
      status: isGuestPreview ? '체험 저장' : '대기중',
      date: new Date().toLocaleString()
    };
    
    try {
      const list = JSON.parse(localStorage.getItem('pampas_consultations') || '[]');
      list.push({ ...payload, id: Date.now() });
      localStorage.setItem('pampas_consultations', JSON.stringify(list));
    } catch (e) {
      console.error('Error saving consultation locally:', e);
    }

    if (!isGuestPreview) {
      postToConvex('/submitConsultation', payload).catch(e => {
        console.warn('Convex consultation sync notice:', e);
      });
    }
    window.dispatchEvent(new CustomEvent('hdone:record-saved', { detail: { type: 'consultation', payload, preview: isGuestPreview } }));
  };

  // Helper to save 1:1 inquiry data to localStorage and Convex (Guest stays local-only)
  const saveInquiry = async (userName, userPhone, message) => {
    const currentUser = (() => {
      try { return JSON.parse(localStorage.getItem('hdone_auth_user') || 'null'); } catch { return null; }
    })();
    const isGuestPreview = currentUser?.email === 'guest';
    const payload = {
      userName,
      userPhone,
      message,
      status: isGuestPreview ? '체험 저장' : '대기중',
      date: new Date().toLocaleString()
    };

    try {
      const list = JSON.parse(localStorage.getItem('pampas_inquiries') || '[]');
      list.push({ ...payload, id: Date.now() });
      localStorage.setItem('pampas_inquiries', JSON.stringify(list));
    } catch (e) {
      console.error('Error saving 1:1 inquiry locally:', e);
    }

    if (!isGuestPreview) {
      postToConvex('/submitInquiry', payload).catch(e => {
        console.warn('Convex inquiry sync notice:', e);
      });
    }
    window.dispatchEvent(new CustomEvent('hdone:record-saved', { detail: { type: 'inquiry', payload, preview: isGuestPreview } }));
  };

  // Helper to escape HTML characters
  const escapeHtml = (text) => {
    if (!text) return '';
    return text.toString()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  // ==========================================
  // Mobile Back Button, Modal History & Exit Guard Manager
  // ==========================================
  const exitConfirmModal = document.getElementById('exitConfirmModal');
  const cancelExitBtn = document.getElementById('cancelExitBtn');
  const confirmExitBtn = document.getElementById('confirmExitBtn');

  const overlayStack = [];
  let pendingHistoryBack = 0;
  let ignorePopstateCount = 0;
  let backFlushTimer = null;
  let guardUserActivated = false;
  let isConfirmedExit = false;

  const isOverlayActiveInDom = (id) => {
    const el = document.getElementById(id);
    if (!el) return false;
    return id === 'navMenu' ? el.classList.contains('open') : el.classList.contains('active');
  };

  const syncBodyOverflow = () => {
    const hasBlockingModal =
      (exitConfirmModal && exitConfirmModal.classList.contains('active')) ||
      overlayStack.some(id => id !== 'navMenu' && isOverlayActiveInDom(id));
    document.body.style.overflow = hasBlockingModal ? 'hidden' : '';
  };

  const flushHistoryBack = () => {
    backFlushTimer = null;
    if (pendingHistoryBack > 0) {
      const steps = pendingHistoryBack;
      pendingHistoryBack = 0;
      ignorePopstateCount += steps;
      history.go(-steps);
    }
  };

  const scheduleHistoryBack = () => {
    pendingHistoryBack += 1;
    if (!backFlushTimer) {
      backFlushTimer = setTimeout(flushHistoryBack, 0);
    }
  };

  const pushOrReplaceHistoryState = (stateObj, url = location.href) => {
    if (pendingHistoryBack > 0) {
      pendingHistoryBack -= 1;
      history.replaceState(stateObj, '', url);
    } else {
      history.pushState(stateObj, '', url);
    }
  };

  const registerOverlayOpen = (id) => {
    if (!id) return;
    if (!overlayStack.includes(id)) {
      overlayStack.push(id);
      if (guardUserActivated || !navigator.userActivation || navigator.userActivation.hasBeenActive) {
        pushOrReplaceHistoryState({ __hdoneOverlay: id, depth: overlayStack.length }, location.href);
      }
    }
    syncBodyOverflow();
  };

  const registerOverlayClose = (id, { fromPopstate = false } = {}) => {
    const idx = overlayStack.lastIndexOf(id);
    if (idx !== -1) {
      overlayStack.splice(idx, 1);
      if (!fromPopstate && history.state && history.state.__hdoneOverlay === id) {
        scheduleHistoryBack();
      }
    }
    syncBodyOverflow();
  };

  const closeOverlayById = (id, { fromPopstate = false } = {}) => {
    const el = document.getElementById(id);
    if (id === 'navMenu') {
      if (el) el.classList.remove('open');
      const toggleBtn = document.getElementById('menuToggle');
      if (toggleBtn) {
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-label', '메뉴 열기');
      }
    } else if (el) {
      el.classList.remove('active');
    }
    registerOverlayClose(id, { fromPopstate });
  };

  const navigateToSection = (hash) => {
    if (!hash || !hash.startsWith('#')) return;
    const targetEl = document.querySelector(hash);
    if (!targetEl) return;

    if (location.hash !== hash) {
      pushOrReplaceHistoryState({ __hdonePage: true, hash }, hash);
    }
    targetEl.scrollIntoView({ behavior: 'smooth' });
  };

  const ensureHistoryInitialized = () => {
    const currentHash = location.hash || '';
    if (!history.state || (!history.state.__hdoneRoot && !history.state.__hdoneGuard && !history.state.__hdonePage && !history.state.__hdoneOverlay)) {
      history.replaceState({ __hdoneRoot: true, hash: currentHash }, '', location.href);
    }
  };

  const ensureUserActivatedGuard = () => {
    if (guardUserActivated) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return;
    }
    guardUserActivated = true;

    ['pointerup', 'touchend', 'click', 'keydown'].forEach(evtName => {
      window.removeEventListener(evtName, ensureUserActivatedGuard, { capture: true });
    });

    const currentHash = location.hash || '';
    if (history.state && history.state.__hdoneRoot) {
      history.pushState({ __hdoneGuard: true, hash: currentHash }, '', location.href);
      overlayStack.forEach((id, idx) => {
        if (isOverlayActiveInDom(id)) {
          history.pushState({ __hdoneOverlay: id, depth: idx + 1 }, '', location.href);
        }
      });
    }
  };

  ensureHistoryInitialized();
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(evtName => {
    window.addEventListener(evtName, ensureUserActivatedGuard, { capture: true, passive: true });
  });
  ensureUserActivatedGuard();

  if (cancelExitBtn) {
    cancelExitBtn.addEventListener('click', () => {
      if (exitConfirmModal) exitConfirmModal.classList.remove('active');
      syncBodyOverflow();
      history.pushState({ __hdoneGuard: true, hash: location.hash || '' }, '', location.href);
    });
  }

  if (exitConfirmModal) {
    exitConfirmModal.addEventListener('click', (e) => {
      if (e.target === exitConfirmModal) {
        exitConfirmModal.classList.remove('active');
        syncBodyOverflow();
        history.pushState({ __hdoneGuard: true, hash: location.hash || '' }, '', location.href);
      }
    });
  }

  if (confirmExitBtn) {
    confirmExitBtn.addEventListener('click', () => {
      isConfirmedExit = true;
      if (exitConfirmModal) exitConfirmModal.classList.remove('active');
      syncBodyOverflow();
      if (typeof window.__hdoneExitNativeApp === 'function') {
        window.__hdoneExitNativeApp();
      } else {
        history.back();
      }
    });
  }

  window.addEventListener('popstate', (e) => {
    if (isConfirmedExit) return;

    if (ignorePopstateCount > 0) {
      ignorePopstateCount -= 1;
      return;
    }

    // If exit confirmation modal is already open and user presses Back again -> exit site
    if (exitConfirmModal && exitConfirmModal.classList.contains('active')) {
      exitConfirmModal.classList.remove('active');
      syncBodyOverflow();
      isConfirmedExit = true;
      history.back();
      return;
    }

    // 1. Close topmost open modal/popup/drawer
    while (overlayStack.length > 0) {
      const topId = overlayStack[overlayStack.length - 1];
      if (isOverlayActiveInDom(topId)) {
        closeOverlayById(topId, { fromPopstate: true });
        return;
      }
      overlayStack.pop();
    }

    const state = e.state;

    // 2. Navigate back to previous section/page state within homepage
    if (state && (state.__hdonePage || state.__hdoneGuard)) {
      const targetHash = state.hash || '';
      if (targetHash && targetHash.startsWith('#')) {
        const targetEl = document.querySelector(targetHash);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    // 3. Reached root -> ask user before leaving homepage
    if (exitConfirmModal) {
      exitConfirmModal.classList.add('active');
      syncBodyOverflow();
    }
  });

  // Custom alert modal display helper
  const customAlertModal = document.getElementById('customAlertModal');
  const customAlertTitle = document.getElementById('customAlertTitle');
  const customAlertContent = document.getElementById('customAlertContent');
  const closeCustomAlertBtn = document.getElementById('closeCustomAlertBtn');

  window.showCustomAlert = (title, detailsHtml) => {
    if (customAlertTitle && customAlertContent && customAlertModal) {
      customAlertTitle.textContent = title;
      customAlertContent.innerHTML = detailsHtml;
      customAlertModal.classList.add('active');
      registerOverlayOpen('customAlertModal');
    }
  };

  if (closeCustomAlertBtn && customAlertModal) {
    closeCustomAlertBtn.addEventListener('click', () => {
      closeOverlayById('customAlertModal');
    });
  }

  // ==========================================
  // Phone Number Auto-Hyphenation Utility
  // (010 휴대폰, 02 서울, 지역번호, 1588/1661 등 대표번호 완벽 지원)
  // ==========================================
  const formatPhoneNumber = (val) => {
    if (!val) return '';
    const num = val.toString().replace(/[^0-9]/g, '');

    // 15xx, 16xx, 18xx 등 8자리 공식/대표번호 (XXXX-XXXX)
    if (/^(15|16|18)[0-9]{2}/.test(num)) {
      if (num.length <= 4) return num;
      return `${num.slice(0, 4)}-${num.slice(4, 8)}`;
    }

    // 02 서울 지역번호 (9~10자리: 02-XXX-XXXX, 02-XXXX-XXXX)
    if (num.startsWith('02')) {
      if (num.length <= 2) return num;
      if (num.length <= 5) return `${num.slice(0, 2)}-${num.slice(2)}`;
      if (num.length <= 9) return `${num.slice(0, 2)}-${num.slice(2, 5)}-${num.slice(5, 9)}`;
      return `${num.slice(0, 2)}-${num.slice(2, 6)}-${num.slice(6, 10)}`;
    }

    // 050x 안심번호 (11~12자리: 050x-XXX-XXXX, 050x-XXXX-XXXX)
    if (num.startsWith('050')) {
      if (num.length <= 4) return num;
      if (num.length <= 7) return `${num.slice(0, 4)}-${num.slice(4)}`;
      if (num.length <= 11) return `${num.slice(0, 4)}-${num.slice(4, 7)}-${num.slice(7, 11)}`;
      return `${num.slice(0, 4)}-${num.slice(4, 8)}-${num.slice(8, 12)}`;
    }

    // 일반 3자리 국번 (010, 011, 031, 032, 033, 041, 042, 043, 051, 052, 053, 054, 055, 061, 062, 063, 064, 070 등)
    if (num.length <= 3) return num;
    if (num.length <= 6) return `${num.slice(0, 3)}-${num.slice(3)}`;
    if (num.length <= 10) return `${num.slice(0, 3)}-${num.slice(3, 6)}-${num.slice(6, 10)}`;
    return `${num.slice(0, 3)}-${num.slice(3, 7)}-${num.slice(7, 11)}`;
  };

  const applyPhoneInputMask = (input) => {
    if (!input) return;
    input.setAttribute('type', 'tel');
    input.setAttribute('inputmode', 'numeric');
    input.removeAttribute('pattern');
    input.setAttribute('maxlength', '14');
    input.addEventListener('input', (e) => {
      e.target.value = formatPhoneNumber(e.target.value);
    });
  };

  // ==========================================
  // Member Authentication & State Management
  // ==========================================
  const AUTH_STORAGE_KEY = 'hdone_auth_user';
  const LOCAL_USERS_KEY = 'hdone_local_users';

  const getLocalUsers = () => {
    try {
      const data = localStorage.getItem(LOCAL_USERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  };

  const saveLocalUser = (user) => {
    try {
      const users = getLocalUsers();
      users.push(user);
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Error saving local user:', e);
    }
  };

  const getAuthUser = () => {
    try {
      const data = localStorage.getItem(AUTH_STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  };

  const setAuthUser = (user) => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Error saving user to localStorage:', e);
    }
  };

  const clearAuthUser = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) {
      console.error('Error clearing user from localStorage:', e);
    }
  };

  const isLoggedIn = () => {
    return !!getAuthUser();
  };

  const updateAuthUI = () => {
    const user = getAuthUser();
    const isMember = !!user;

    const headerLoginBtn = document.getElementById('headerLoginBtn');
    const headerUserBadge = document.getElementById('headerUserBadge');
    const headerUserName = document.getElementById('headerUserName');

    const mobileLoginBtn = document.getElementById('mobileLoginBtn');
    const mobileUserBadge = document.getElementById('mobileUserBadge');
    const mobileUserName = document.getElementById('mobileUserName');

    if (isMember) {
      document.body.classList.remove('is-guest');
      document.body.classList.add('is-member');

      if (headerLoginBtn) headerLoginBtn.style.display = 'none';
      if (headerUserBadge) headerUserBadge.style.display = 'flex';
      if (headerUserName) headerUserName.textContent = `${user.name}님`;

      if (mobileLoginBtn) mobileLoginBtn.style.display = 'none';
      if (mobileUserBadge) mobileUserBadge.style.display = 'flex';
      if (mobileUserName) mobileUserName.textContent = `${user.name}님 환영합니다`;
    } else {
      document.body.classList.add('is-guest');
      document.body.classList.remove('is-member');

      if (headerLoginBtn) headerLoginBtn.style.display = 'inline-block';
      if (headerUserBadge) headerUserBadge.style.display = 'none';

      if (mobileLoginBtn) mobileLoginBtn.style.display = 'block';
      if (mobileUserBadge) mobileUserBadge.style.display = 'none';
    }
    window.dispatchEvent(new CustomEvent('hdone:auth-changed', { detail: { user } }));
  };

  // Auth Modal Elements & Controls
  const authModal = document.getElementById('authModal');
  const closeAuthModalBtn = document.getElementById('closeAuthModal');
  const tabLoginBtn = document.getElementById('tabLoginBtn');
  const tabRegisterBtn = document.getElementById('tabRegisterBtn');
  const authPanelLogin = document.getElementById('authPanelLogin');
  const authPanelRegister = document.getElementById('authPanelRegister');
  const authModalTitle = document.getElementById('authModalTitle');
  const authModalDesc = document.getElementById('authModalDesc');
  const switchToRegisterBtn = document.getElementById('switchToRegisterBtn');
  const switchToLoginBtn = document.getElementById('switchToLoginBtn');

  const switchAuthTab = (tab) => {
    if (tab === 'register') {
      if (tabRegisterBtn) tabRegisterBtn.classList.add('active');
      if (tabLoginBtn) tabLoginBtn.classList.remove('active');
      if (authPanelRegister) authPanelRegister.classList.add('active');
      if (authPanelLogin) authPanelLogin.classList.remove('active');
      if (authModalTitle) authModalTitle.textContent = 'HDONE 신규 회원가입';
      if (authModalDesc) authModalDesc.textContent = '회원가입 후 HDONE의 모든 프리미엄 라이프 혜택을 이용해 보세요.';
    } else {
      if (tabLoginBtn) tabLoginBtn.classList.add('active');
      if (tabRegisterBtn) tabRegisterBtn.classList.remove('active');
      if (authPanelLogin) authPanelLogin.classList.add('active');
      if (authPanelRegister) authPanelRegister.classList.remove('active');
      if (authModalTitle) authModalTitle.textContent = 'HDONE 멤버십 로그인';
      if (authModalDesc) authModalDesc.textContent = '로그인 후 모든 라이프 혜택과 멤버십 서비스를 이용하실 수 있습니다.';
    }
  };

  const openAuthModal = (tab = 'login', noticeMessage = '') => {
    if (!authModal) return;
    switchAuthTab(tab);
    if (noticeMessage && authModalDesc) {
      authModalDesc.textContent = noticeMessage;
    }
    authModal.classList.add('active');
    registerOverlayOpen('authModal');
  };

  const closeAuthModal = () => {
    if (!authModal) return;
    closeOverlayById('authModal');
  };

  if (closeAuthModalBtn) {
    closeAuthModalBtn.addEventListener('click', closeAuthModal);
  }
  // 로그인 모달 외부 배경을 클릭해도 모달이 닫히지 않도록 처리
  if (authModal) {
    authModal.addEventListener('click', (e) => {
      if (e.target === authModal) {
        e.stopPropagation();
      }
    });
  }
  if (tabLoginBtn) tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
  if (tabRegisterBtn) tabRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
  if (switchToRegisterBtn) switchToRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
  if (switchToLoginBtn) switchToLoginBtn.addEventListener('click', () => switchAuthTab('login'));

  // Header login/logout button events
  const headerLoginBtn = document.getElementById('headerLoginBtn');
  const mobileLoginBtn = document.getElementById('mobileLoginBtn');
  const headerLogoutBtn = document.getElementById('headerLogoutBtn');
  const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');

  if (headerLoginBtn) headerLoginBtn.addEventListener('click', () => openAuthModal('login'));
  if (mobileLoginBtn) {
    mobileLoginBtn.addEventListener('click', () => {
      closeOverlayById('navMenu');
      openAuthModal('login');
    });
  }

  const handleLogout = () => {
    clearAuthUser();
    updateAuthUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showCustomAlert('로그아웃 완료', '<p>안전하게 로그아웃되었습니다.</p>');
  };

  if (headerLogoutBtn) headerLogoutBtn.addEventListener('click', handleLogout);
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener('click', () => {
      closeOverlayById('navMenu');
      handleLogout();
    });
  }

  // Daum Postcode Address Search (WebView-safe In-App Embed Layer)
  const btnSearchAddress = document.getElementById('btnSearchAddress');
  const postcodeLayerModal = document.getElementById('postcodeLayerModal');
  const postcodeEmbedWrap = document.getElementById('postcodeEmbedWrap');
  const closePostcodeLayerBtn = document.getElementById('closePostcodeLayerBtn');

  const closePostcodeLayer = () => {
    if (postcodeLayerModal) {
      closeOverlayById('postcodeLayerModal');
    }
  };

  if (closePostcodeLayerBtn) {
    closePostcodeLayerBtn.addEventListener('click', closePostcodeLayer);
  }
  if (postcodeLayerModal) {
    postcodeLayerModal.addEventListener('click', (e) => {
      if (e.target === postcodeLayerModal) closePostcodeLayer();
    });
  }

  if (btnSearchAddress) {
    btnSearchAddress.addEventListener('click', () => {
      if (typeof daum === 'undefined' || !daum.Postcode) {
        showCustomAlert('주소 검색 안내', '<p>우편번호 검색 서비스를 불러오는 중입니다. 잠시 후 다시 시도해 주세요.</p>');
        return;
      }
      const handlePostcodeComplete = function(data) {
        let fullAddr = data.address;
        let extraAddr = '';

        if (data.addressType === 'R') {
          if (data.bname !== '' && /[동|로|가]$/g.test(data.bname)) {
            extraAddr += data.bname;
          }
          if (data.buildingName !== '') {
            extraAddr += (extraAddr !== '' ? ', ' + data.buildingName : data.buildingName);
          }
          if (extraAddr !== '') {
            fullAddr += ` (${extraAddr})`;
          }
        }

        const regZipcode = document.getElementById('regZipcode');
        const regAddress = document.getElementById('regAddress');
        const regDetailAddress = document.getElementById('regDetailAddress');

        if (regZipcode) regZipcode.value = data.zonecode;
        if (regAddress) regAddress.value = fullAddr;
        closePostcodeLayer();
        if (regDetailAddress) regDetailAddress.focus();
      };

      if (postcodeLayerModal && postcodeEmbedWrap) {
        postcodeEmbedWrap.innerHTML = '';
        postcodeLayerModal.classList.add('active');
        registerOverlayOpen('postcodeLayerModal');
        new daum.Postcode({
          oncomplete: handlePostcodeComplete,
          width: '100%',
          height: '100%'
        }).embed(postcodeEmbedWrap);
      } else {
        new daum.Postcode({ oncomplete: handlePostcodeComplete }).open();
      }
    });
  }

  // Handle Login Form Submit
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;

      const submitBtn = document.getElementById('submitLoginBtn');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = '로그인 중...';

      try {
        let data = null;
        try {
          data = await postToConvex('/login', { email, password });
        } catch (fetchErr) {
          console.warn('Convex login network issue, attempting local fallback:', fetchErr);
          const localUsers = getLocalUsers();
          const found = localUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
          if (found && found.password === password) {
            data = { success: true, user: found };
          } else if (email.toLowerCase() === 'guest' && password === '1111') {
            data = {
              success: true,
              user: {
                id: 'guest_default',
                email: 'guest',
                name: '게스트',
                phone: '010-0000-0000',
                address: '서울특별시 강남구',
                detailAddress: 'HDONE 갤러리 게스트룸',
                role: 'user'
              }
            };
          } else if (found) {
            data = { success: false, message: '아이디 또는 비밀번호가 올바르지 않습니다.' };
          } else {
            throw fetchErr;
          }
        }

        // If server returned failure but it's the predefined guest account
        if ((!data || !data.success) && email.toLowerCase() === 'guest' && password === '1111') {
          data = {
            success: true,
            user: {
              id: 'guest_default',
              email: 'guest',
              name: '게스트',
              phone: '010-0000-0000',
              address: '서울특별시 강남구',
              detailAddress: 'HDONE 갤러리 게스트룸',
              role: 'user'
            }
          };
        }

        if (data && data.success && data.user) {
          setAuthUser(data.user);
          updateAuthUI();
          closeAuthModal();
          loginForm.reset();
          showCustomAlert('로그인 성공', `<p><strong>${escapeHtml(data.user.name)}</strong>님, 환영합니다!<br>HDONE의 모든 멤버십 혜택과 서비스를 자유롭게 이용하실 수 있습니다.</p>`);
        } else {
          showCustomAlert('로그인 실패', `<p>${escapeHtml(data?.message || '아이디 또는 비밀번호가 올바르지 않습니다.')}</p>`);
        }
      } catch (err) {
        console.error('Login error:', err);
        showCustomAlert('통신 오류', '<p>로그인 서버와 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.</p>');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  // Handle Register Form Submit
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const password = document.getElementById('regPassword').value;
      const passwordConfirm = document.getElementById('regPasswordConfirm').value;
      const phone = document.getElementById('regPhone').value.trim();
      const zipcode = document.getElementById('regZipcode') ? document.getElementById('regZipcode').value.trim() : '';
      const address = document.getElementById('regAddress') ? document.getElementById('regAddress').value.trim() : '';
      const detailAddress = document.getElementById('regDetailAddress') ? document.getElementById('regDetailAddress').value.trim() : '';

      if (password.length < 6) {
        showCustomAlert('비밀번호 오류', '<p>비밀번호는 최소 6자 이상으로 설정해 주세요.</p>');
        return;
      }
      if (password !== passwordConfirm) {
        showCustomAlert('비밀번호 불일치', '<p>입력하신 비밀번호와 비밀번호 확인이 일치하지 않습니다.</p>');
        return;
      }

      const submitBtn = document.getElementById('submitRegisterBtn');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = '가입 진행 중...';

      try {
        let data = null;
        try {
          data = await postToConvex('/register', { email, password, name, phone, zipcode, address, detailAddress });
        } catch (fetchErr) {
          console.warn('Convex register network issue, attempting local fallback:', fetchErr);
          const localUsers = getLocalUsers();
          if (localUsers.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            data = { success: false, message: '이미 가입된 이메일 주소입니다.' };
          } else {
            const newUser = {
              id: 'local_' + Date.now(),
              email,
              password,
              name,
              phone,
              zipcode,
              address,
              detailAddress,
              role: 'user'
            };
            saveLocalUser(newUser);
            data = { success: true, user: newUser };
          }
        }

        if (data && data.success && data.user) {
          setAuthUser(data.user);
          updateAuthUI();
          closeAuthModal();
          registerForm.reset();
          showCustomAlert('회원가입 완료', `<p><strong>${escapeHtml(data.user.name)}</strong>님의 회원가입이 성공적으로 완료되었습니다.<br>HDONE 프리미엄 멤버십에 오신 것을 진심으로 환영합니다!</p>`);
        } else {
          showCustomAlert('회원가입 실패', `<p>${escapeHtml(data?.message || '회원가입 처리 중 오류가 발생했습니다.')}</p>`);
        }
      } catch (err) {
        console.error('Register error:', err);
        showCustomAlert('통신 오류', '<p>회원가입 서버와 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.</p>');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  // Initialize Auth state on startup
  updateAuthUI();

  // ==========================================
  // 0. Header Scroll Effect
  // ==========================================
  const header = document.getElementById('header');
  const handleScrollHeader = () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };
  window.addEventListener('scroll', handleScrollHeader);
  handleScrollHeader(); // Initialize once on load

  // ==========================================
  // 1. Mobile Menu Toggle & Protected Menu Navigation
  // ==========================================
  const menuToggle = document.getElementById('menuToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      menuToggle.classList.toggle('open');
      menuToggle.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
      if (isOpen) {
        registerOverlayOpen('navMenu');
      } else {
        registerOverlayClose('navMenu');
      }
    });
  }

  // Close mobile menu and verify authentication before entering menus
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      // Benefits section is publicly viewable
      if (href === '#benefits' || href === '#hero') {
        e.preventDefault();
        closeOverlayById('navMenu');
        navigateToSection(href);
        return;
      }

      if (!isLoggedIn()) {
        e.preventDefault();
        e.stopPropagation();
        closeOverlayById('navMenu');
        openAuthModal('login', '로그인 상태에서만 메뉴에 접속하실 수 있습니다. 먼저 로그인해 주세요.');
        return;
      }
      e.preventDefault();
      closeOverlayById('navMenu');
      navigateToSection(href);
    });
  });

  // Track section navigation for non-nav hash links (e.g., logo, hero buttons)
  document.querySelectorAll('a[href^="#"]:not(.nav-link):not(.open-consult-modal):not(.legal-link)').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      if (anchor.closest('#hero .hero-actions') && href !== '#benefits' && !isLoggedIn()) {
        return;
      }
      e.preventDefault();
      navigateToSection(href);
    });
  });

  // ==========================================
  // 2. Premium 3D Card Tilt Effect
  // ==========================================
  const cardContainer = document.querySelector('.luxury-card-container');
  const tiltCard = document.getElementById('tiltCard');

  if (cardContainer && tiltCard) {
    cardContainer.addEventListener('mousemove', (e) => {
      const rect = cardContainer.getBoundingClientRect();
      
      // Calculate mouse position relative to card container center
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      
      // Max rotation angles (degrees)
      const maxRotateX = 18;
      const maxRotateY = 18;
      
      // Calculate rotation based on percentage offset from center
      const rotateX = -(y / (rect.height / 2)) * maxRotateX;
      const rotateY = (x / (rect.width / 2)) * maxRotateY;
      
      // Apply transforms
      tiltCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    // Reset card when mouse leaves
    cardContainer.addEventListener('mouseleave', () => {
      tiltCard.style.transition = 'transform 0.5s cubic-bezier(0.25, 0.8, 0.25, 1)';
      tiltCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
      
      // Remove temporary transition so it returns to instant tracking on next hover
      setTimeout(() => {
        tiltCard.style.transition = 'none';
      }, 500);
    });

    cardContainer.addEventListener('mouseenter', () => {
      tiltCard.style.transition = 'none'; // Instant response on enter
    });
  }

  // ==========================================
  // 3. Interactive Scenario Switcher
  // ==========================================
  const scenarioItems = document.querySelectorAll('.scenario-item');
  const bgLayers = document.querySelectorAll('.scenarios-bg-layer');

  scenarioItems.forEach(item => {
    item.addEventListener('mouseenter', () => {
      const scenario = item.getAttribute('data-scenario');
      
      // Deactivate all items
      scenarioItems.forEach(i => i.classList.remove('active'));
      // Deactivate all background layers
      bgLayers.forEach(l => l.classList.remove('active'));
      
      // Activate current
      item.classList.add('active');
      const targetBg = document.getElementById(`bg-${scenario}`);
      if (targetBg) {
        targetBg.classList.add('active');
      }
    });
  });

  // ==========================================
  // 4. Consultation Form Submission & Validation
  // ==========================================
  const consultForm = document.getElementById('consultationForm');
  if (consultForm) {
    consultForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const userName = document.getElementById('userName').value.trim();
      const userPhone = document.getElementById('userPhone').value.trim();
      const interestBenefit = document.getElementById('interestBenefit');
      const interestBenefitText = interestBenefit.options[interestBenefit.selectedIndex].text;
      const consultTime = document.getElementById('consultTime');
      const consultTimeText = consultTime.options[consultTime.selectedIndex].text;

      const cleanPhone = userPhone.replace(/[^0-9]/g, '');
      if (cleanPhone.length < 7 || cleanPhone.length > 12) {
        alert('올바른 연락처 번호를 입력해주세요.');
        return;
      }

      // Save to localStorage
      saveConsultation(userName, userPhone, interestBenefitText, consultTimeText);

      const detailsHtml = `
        <div style="margin-bottom: 12px; font-weight: 600; color: #0F172A; font-size: 14px; border-bottom: 1px solid #E2E8F0; padding-bottom: 10px;">상담 신청이 정상적으로 접수되었습니다.</div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>신청자</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userName)}님</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>연락처</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userPhone)}</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>관심 혜택</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(interestBenefitText)}</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;"><span>희망 시간</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(consultTimeText)}</span></div>
        <div style="color: #64748B; font-size: 12px; margin-top: 10px; text-align: center;">신속히 안내해 드리겠습니다. 감사합니다.</div>
      `;
      window.showCustomAlert('상담 접수 완료', detailsHtml);
      
      consultForm.reset();
    });
  }

  // ==========================================
  // 5. FAQ Accordion Handler
  // ==========================================
  const faqItems = document.querySelectorAll('.faq-item-v2');
  
  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger-v2');
    const panel = item.querySelector('.faq-panel-v2');
    
    trigger.addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      
      // Close all other items
      faqItems.forEach(otherItem => {
        if (otherItem !== item) {
          otherItem.classList.remove('active');
          otherItem.querySelector('.faq-panel-v2').style.maxHeight = null;
        }
      });
      
      // Toggle current item
      if (isActive) {
        item.classList.remove('active');
        panel.style.maxHeight = null;
      } else {
        item.classList.add('active');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  // ==========================================
  // 6. Modal Popups (Consultation & 1:1 Inquiry)
  // ==========================================
  const consultModal = document.getElementById('consultModal');
  const inquiryModal = document.getElementById('inquiryModal');
  const serviceDetailModal = document.getElementById('serviceDetailModal');
  
  const openConsultBtns = document.querySelectorAll('.open-consult-modal');
  const openInquiryBtn = document.getElementById('open1to1Modal');
  
  const closeConsultBtn = document.getElementById('closeConsultModal');
  const closeInquiryBtn = document.getElementById('closeInquiryModal');

  // Open Consultation Modal
  openConsultBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!isLoggedIn()) {
        openAuthModal('login', '로그인 후 상담 신청 및 서비스 이용이 가능합니다. 먼저 로그인해 주세요.');
        return;
      }
      if (consultModal) {
        consultModal.classList.add('active');
        registerOverlayOpen('consultModal');
      }
    });
  });

  // Open 1:1 Inquiry Modal
  if (openInquiryBtn && inquiryModal) {
    openInquiryBtn.addEventListener('click', () => {
      if (!isLoggedIn()) {
        openAuthModal('login', '로그인 후 1:1 문의가 가능합니다. 먼저 로그인해 주세요.');
        return;
      }
      inquiryModal.classList.add('active');
      registerOverlayOpen('inquiryModal');
    });
  }

  // Close Consultation Modal
  if (closeConsultBtn && consultModal) {
    closeConsultBtn.addEventListener('click', () => {
      closeOverlayById('consultModal');
    });
  }

  // Close 1:1 Inquiry Modal
  if (closeInquiryBtn && inquiryModal) {
    closeInquiryBtn.addEventListener('click', () => {
      closeOverlayById('inquiryModal');
    });
  }

  // Close modals on clicking overlay background
  [consultModal, inquiryModal, serviceDetailModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeOverlayById(modal.id);
        }
      });
    }
  });

  // ==========================================
  // 6b. Service Details Modal Popup & Tabs
  // ==========================================
  const openServiceDetailBtn = document.getElementById('openServiceDetailModal');
  const closeServiceDetailBtn = document.getElementById('closeServiceDetailModal');
  const serviceTabBtns = document.querySelectorAll('.service-tab-btn');
  const serviceTabPanels = document.querySelectorAll('.service-tab-panel');

  // Open Service Detail Modal
  if (openServiceDetailBtn && serviceDetailModal) {
    openServiceDetailBtn.addEventListener('click', () => {
      if (!isLoggedIn()) {
        openAuthModal('login', '로그인 후 서비스 상세 내역을 확인하실 수 있습니다. 먼저 로그인해 주세요.');
        return;
      }
      serviceDetailModal.classList.add('active');
      registerOverlayOpen('serviceDetailModal');
    });
  }

  // Open Service Detail Modal with a specific tab
  const openTabInModal = (tabName) => {
    if (!isLoggedIn()) {
      openAuthModal('login', '로그인 후 서비스 상세 내역을 확인하실 수 있습니다. 먼저 로그인해 주세요.');
      return;
    }
    if (serviceDetailModal) {
      serviceDetailModal.classList.add('active');
      registerOverlayOpen('serviceDetailModal');
      
      // Find the tab button with the matching data-tab
      const targetBtn = Array.from(serviceTabBtns).find(btn => btn.getAttribute('data-tab') === tabName);
      if (targetBtn) {
        // Trigger tab switch
        targetBtn.click();
      }
    }
  };

  // Add click listeners to any elements with data-open-service-tab
  document.querySelectorAll('[data-open-service-tab]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const tabName = el.getAttribute('data-open-service-tab');
      openTabInModal(tabName);
    });
  });

  // Close Service Detail Modal
  if (closeServiceDetailBtn && serviceDetailModal) {
    closeServiceDetailBtn.addEventListener('click', () => {
      closeOverlayById('serviceDetailModal');
    });
  }

  // Tab switching inside Service Detail Modal
  serviceTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      
      // Deactivate all tab buttons and panels
      serviceTabBtns.forEach(b => b.classList.remove('active'));
      serviceTabPanels.forEach(p => p.classList.remove('active'));
      
      // Activate clicked tab button and corresponding panel
      btn.classList.add('active');
      const targetPanel = document.getElementById(`tab-panel-${targetTab}`);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });

  // Modal Service Consult Button - close this modal and let consult modal open
  const modalServiceConsultBtn = document.getElementById('modalServiceConsultBtn');
  if (modalServiceConsultBtn) {
    modalServiceConsultBtn.addEventListener('click', () => {
      if (serviceDetailModal) {
        closeOverlayById('serviceDetailModal');
      }
    });
  }

  // Hero section action buttons click protection
  const heroActionBtns = document.querySelectorAll('#hero .hero-actions a');
  heroActionBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const href = btn.getAttribute('href');
      if (href === '#benefits') {
        return; // Allow viewing public sections
      }
      if (!isLoggedIn()) {
        e.preventDefault();
        openAuthModal('login', '로그인 후 HDONE 멤버십 서비스를 이용하실 수 있습니다.');
      }
    });
  });

  // Member Lock Banner click handler
  const memberLockBanner = document.getElementById('memberLockBanner');
  if (memberLockBanner) {
    memberLockBanner.querySelectorAll('.open-auth-modal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const mode = btn.getAttribute('data-auth-mode') || 'login';
        openAuthModal(mode);
      });
    });
  }

  // Protected Content Wrapper click handler (intercepts any clicks from non-logged-in users)
  const protectedContentWrapper = document.getElementById('protectedContentWrapper');
  if (protectedContentWrapper) {
    protectedContentWrapper.addEventListener('click', (e) => {
      if (!isLoggedIn()) {
        e.preventDefault();
        e.stopPropagation();
        openAuthModal('login', '로그인 후 전체 서비스와 상세 혜택을 이용하실 수 있습니다.');
      }
    });
  }

  // Floating Action Buttons Protection
  const floatingConsultBtn = document.querySelector('.floating-btn.btn-consult');
  if (floatingConsultBtn) {
    floatingConsultBtn.addEventListener('click', (e) => {
      if (!isLoggedIn()) {
        e.preventDefault();
        e.stopPropagation();
        openAuthModal('login', '로그인 후 상담 신청이 가능합니다.');
      }
    });
  }
  const floatingMallBtn = document.querySelector('.floating-btn.btn-mall');
  if (floatingMallBtn) {
    floatingMallBtn.addEventListener('click', (e) => {
      if (!isLoggedIn()) {
        e.preventDefault();
        e.stopPropagation();
        openAuthModal('login', '회원 전용 쇼핑몰은 로그인 후 이용 가능합니다.');
      }
    });
  }

  // ==========================================
  // 7. Phone Input Auto-Hyphenation & Mobile Keyboard
  // (010, 02 등 지역번호, 1588 등 공식대표번호 자동 하이픈)
  // ==========================================
  const phoneInputIds = ['userPhone', 'modalUserPhone', 'inquiryPhone', 'regPhone'];
  phoneInputIds.forEach(id => {
    const input = document.getElementById(id);
    if (input) {
      applyPhoneInputMask(input);
    }
  });

  // ==========================================
  // 8. Modal Forms Submit Handlers
  // ==========================================
  const modalConsultForm = document.getElementById('modalConsultForm');
  if (modalConsultForm) {
    modalConsultForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const userName = document.getElementById('modalUserName').value.trim();
      const userPhone = document.getElementById('modalUserPhone').value.trim();
      const interestBenefit = document.getElementById('modalInterestBenefit');
      const interestBenefitText = interestBenefit.options[interestBenefit.selectedIndex].text;
      const consultTime = document.getElementById('modalConsultTime');
      const consultTimeText = consultTime.options[consultTime.selectedIndex].text;

      const cleanPhone = userPhone.replace(/[^0-9]/g, '');
      if (cleanPhone.length < 7 || cleanPhone.length > 12) {
        alert('올바른 연락처 번호를 입력해주세요.');
        return;
      }

      // Save to localStorage
      saveConsultation(userName, userPhone, interestBenefitText, consultTimeText);

      const detailsHtml = `
        <div style="margin-bottom: 12px; font-weight: 600; color: #0F172A; font-size: 14px; border-bottom: 1px solid #E2E8F0; padding-bottom: 10px;">상담 신청이 정상적으로 접수되었습니다.</div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>신청자</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userName)}님</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>연락처</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userPhone)}</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>관심 혜택</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(interestBenefitText)}</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 12px;"><span>희망 시간</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(consultTimeText)}</span></div>
        <div style="color: #64748B; font-size: 12px; margin-top: 10px; text-align: center;">신속히 안내해 드리겠습니다. 감사합니다.</div>
      `;
      closeOverlayById('consultModal');
      window.showCustomAlert('상담 접수 완료', detailsHtml);
      modalConsultForm.reset();
    });
  }

  const modalInquiryForm = document.getElementById('modalInquiryForm');
  if (modalInquiryForm) {
    modalInquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const userName = document.getElementById('inquiryName').value.trim();
      const userPhone = document.getElementById('inquiryPhone').value.trim();
      const message = document.getElementById('inquiryMessage').value.trim();

      const cleanInquiryPhone = userPhone.replace(/[^0-9]/g, '');
      if (cleanInquiryPhone.length < 7 || cleanInquiryPhone.length > 12) {
        alert('올바른 연락처 번호를 입력해주세요.');
        return;
      }

      // Save 1:1 inquiry to localStorage
      saveInquiry(userName, userPhone, message);

      const detailsHtml = `
        <div style="margin-bottom: 12px; font-weight: 600; color: #0F172A; font-size: 14px; border-bottom: 1px solid #E2E8F0; padding-bottom: 10px;">1:1 문의가 정상적으로 접수되었습니다.</div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>문의자</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userName)}님</span></div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;"><span>연락처</span><span style="font-weight: 600; color: #0F172A;">${escapeHtml(userPhone)}</span></div>
        <div style="margin-bottom: 12px; text-align: left; margin-top: 10px;">
          <span style="display: block; margin-bottom: 6px; color: #64748B; font-size: 12px;">문의 내용</span>
          <div style="background: #F8FAFC; padding: 10px; border: 1px solid #E2E8F0; font-size: 12.5px; color: #334155; line-height: 1.5; max-height: 80px; overflow-y: auto;">
            ${escapeHtml(message.slice(0, 50))}${message.length > 50 ? '...' : ''}
          </div>
        </div>
        <div style="color: #64748B; font-size: 12px; margin-top: 10px; text-align: center;">빠른 시일 내에 답변드리겠습니다. 감사합니다.</div>
      `;
      closeOverlayById('inquiryModal');
      window.showCustomAlert('1:1 문의 접수 완료', detailsHtml);
      modalInquiryForm.reset();
    });
  }

  // ==========================================
  // 9. Slanted Alternative Benefits Hover Accordion
  // ==========================================
  const altPanels = document.querySelectorAll('.alt-panel');
  if (altPanels.length > 0) {
    altPanels.forEach(panel => {
      panel.addEventListener('mouseenter', () => {
        altPanels.forEach(p => p.classList.remove('active'));
        panel.classList.add('active');
      });

      panel.addEventListener('click', (e) => {
        if (!isLoggedIn()) {
          e.preventDefault();
          e.stopPropagation();
          openAuthModal('register', '회원가입 후 HDONE의 모든 프리미엄 라이프 혜택을 이용해 보세요.');
          return;
        }
        if (panel.getAttribute('data-catalog-open') === 'true') {
          e.preventDefault();
          openCatalogModal(1);
          return;
        }
        const panelHref = panel.getAttribute('data-href');
        if (panelHref && !e.target.closest('a')) {
          window.open(panelHref, '_blank', 'noopener,noreferrer');
        }
      });

      if (panel.getAttribute('data-catalog-open') === 'true') {
        panel.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            panel.click();
          }
        });
      }
    });
  }

  // ==========================================
  // 10. Scroll to Middle Plan Card on Mobile
  // ==========================================
  const scrollToMiddlePlan = () => {
    const plansGrid = document.querySelector('.plans-grid');
    if (plansGrid && window.innerWidth <= 768) {
      const cards = plansGrid.querySelectorAll('.plan-card');
      if (cards.length >= 2) {
        const middleCard = cards[1]; // Family Life card (Recommended)
        const offsetLeft = middleCard.offsetLeft || 0;
        const cardWidth = middleCard.offsetWidth || (plansGrid.offsetWidth * 0.82);
        const scrollPosition = offsetLeft - (plansGrid.offsetWidth - cardWidth) / 2;
        plansGrid.scrollTo({
          left: scrollPosition,
          behavior: 'auto'
        });
      }
    }
  };

  const plansGrid = document.querySelector('.plans-grid');
  const indicatorDots = document.querySelectorAll('.indicator-dot');

  if (plansGrid && indicatorDots.length > 0) {
    // Listen to scroll to update active dot reactively
    plansGrid.addEventListener('scroll', () => {
      const scrollLeft = plansGrid.scrollLeft;
      const gridWidth = plansGrid.offsetWidth;
      const cards = plansGrid.querySelectorAll('.plan-card');
      if (cards.length > 0) {
        let minDiff = Infinity;
        let activeIdx = 0;
        cards.forEach((card, idx) => {
          const cardCenter = card.offsetLeft + card.offsetWidth / 2;
          const viewportCenter = scrollLeft + gridWidth / 2;
          const diff = Math.abs(cardCenter - viewportCenter);
          if (diff < minDiff) {
            minDiff = diff;
            activeIdx = idx;
          }
        });
        
        indicatorDots.forEach((dot, idx) => {
          if (idx === activeIdx) {
            dot.classList.add('active');
          } else {
            dot.classList.remove('active');
          }
        });
      }
    });

    // Make dots clickable for smooth navigation
    indicatorDots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        const cards = plansGrid.querySelectorAll('.plan-card');
        if (cards[idx]) {
          const scrollPosition = cards[idx].offsetLeft - (plansGrid.offsetWidth - cards[idx].offsetWidth) / 2;
          plansGrid.scrollTo({
            left: scrollPosition,
            behavior: 'smooth'
          });
        }
      });
    });
  }

  // ==========================================
  // 11. Promotion Popup Modal with Slider
  // ==========================================
  const promoModal = document.getElementById('promoModal');
  const promoCarousel = document.getElementById('promoCarousel');
  const promoPrevBtn = document.getElementById('promoPrevBtn');
  const promoNextBtn = document.getElementById('promoNextBtn');
  const promoCloseBtn = document.getElementById('closePromoModalBtn');
  const promoTopCloseBtn = document.getElementById('promoTopCloseBtn');
  const dontShow7DaysCheckbox = document.getElementById('dontShow7DaysCheckbox');
  const promoDotsContainer = document.getElementById('promoDots');
  const promoBadge = document.getElementById('promoBadge');

  const allPromoSlideEls = document.querySelectorAll('.promo-slide');
  let activeSlideIndices = []; // Indices of visible slides
  let currentPromoSlide = 0;

  // Check if a specific slide is blocked
  const isSlideBlocked = (slideNum) => {
    const expiry = localStorage.getItem(`dontShowPromo${slideNum}Until`);
    if (expiry) {
      const now = new Date().getTime();
      return now < parseInt(expiry, 10);
    }
    return false;
  };

  // Initial check
  const initPromoModal = () => {
    if (!promoModal || !promoCarousel) return;

    activeSlideIndices = [];
    allPromoSlideEls.forEach((slide, idx) => {
      const slideNum = idx + 1;
      if (isSlideBlocked(slideNum)) {
        slide.classList.add('closed');
      } else {
        slide.classList.remove('closed');
        activeSlideIndices.push(idx);
      }
    });

    if (activeSlideIndices.length === 0) {
      if (promoModal) promoModal.classList.remove('active');
      return;
    }

    currentPromoSlide = 0;
    updatePromoCarousel();
  };

  const updatePromoIndicators = () => {
    if (activeSlideIndices.length <= 1) {
      if (promoBadge) promoBadge.style.display = 'none';
      if (promoDotsContainer) promoDotsContainer.style.display = 'none';
      if (promoPrevBtn) promoPrevBtn.style.display = 'none';
      if (promoNextBtn) promoNextBtn.style.display = 'none';
      return;
    }

    if (promoBadge) {
      promoBadge.style.display = 'block';
      promoBadge.textContent = `${currentPromoSlide + 1} / ${activeSlideIndices.length}`;
    }
    if (promoDotsContainer) promoDotsContainer.style.display = 'flex';
    if (promoPrevBtn) promoPrevBtn.style.display = 'flex';
    if (promoNextBtn) promoNextBtn.style.display = 'flex';

    // Rebuild or sync dots
    if (promoDotsContainer) {
      promoDotsContainer.innerHTML = '';
      activeSlideIndices.forEach((_, idx) => {
        const dot = document.createElement('span');
        dot.className = `promo-dot ${idx === currentPromoSlide ? 'active' : ''}`;
        dot.setAttribute('data-slide', idx);
        dot.addEventListener('click', () => {
          currentPromoSlide = idx;
          updatePromoCarousel();
        });
        promoDotsContainer.appendChild(dot);
      });
    }
  };

  const showPromoModal = () => {
    if (promoModal && activeSlideIndices.length > 0) {
      promoModal.classList.add('active');
      registerOverlayOpen('promoModal');
    }
  };

  const updatePromoCarousel = () => {
    if (!promoCarousel) return;
    const count = activeSlideIndices.length;
    if (count === 0) return;

    // Arrange visible slides in flex order
    activeSlideIndices.forEach((origIdx, activePos) => {
      const el = allPromoSlideEls[origIdx];
      if (el) el.style.order = activePos;
    });

    const activeIndex = activeSlideIndices[currentPromoSlide];
    // Translate based on active position
    promoCarousel.style.transform = `translateX(-${currentPromoSlide * 100}%)`;
    updatePromoIndicators();
  };

  const closeCurrentSlideOnly = () => {
    if (activeSlideIndices.length === 0) return;

    const origSlideIdx = activeSlideIndices[currentPromoSlide];
    const slideNum = origSlideIdx + 1;

    // Save 7-day setting if checked
    if (dontShow7DaysCheckbox && dontShow7DaysCheckbox.checked) {
      const expiryDate = new Date().getTime() + 7 * 24 * 60 * 60 * 1000;
      localStorage.setItem(`dontShowPromo${slideNum}Until`, expiryDate.toString());
    }

    if (dontShow7DaysCheckbox) dontShow7DaysCheckbox.checked = false;

    // Close this slide element
    const elToClose = allPromoSlideEls[origSlideIdx];
    if (elToClose) elToClose.classList.add('closed');

    // Remove from active list
    activeSlideIndices.splice(currentPromoSlide, 1);

    if (activeSlideIndices.length === 0) {
      closeOverlayById('promoModal');
    } else {
      if (currentPromoSlide >= activeSlideIndices.length) {
        currentPromoSlide = activeSlideIndices.length - 1;
      }
      updatePromoCarousel();
    }
  };

  const nextPromoSlide = () => {
    if (activeSlideIndices.length > 1) {
      currentPromoSlide = (currentPromoSlide + 1) % activeSlideIndices.length;
      updatePromoCarousel();
    }
  };

  const prevPromoSlide = () => {
    if (activeSlideIndices.length > 1) {
      currentPromoSlide = (currentPromoSlide - 1 + activeSlideIndices.length) % activeSlideIndices.length;
      updatePromoCarousel();
    }
  };

  if (promoPrevBtn && promoNextBtn) {
    promoPrevBtn.addEventListener('click', prevPromoSlide);
    promoNextBtn.addEventListener('click', nextPromoSlide);
  }

  if (promoCloseBtn) {
    promoCloseBtn.addEventListener('click', closeCurrentSlideOnly);
  }

  if (promoTopCloseBtn) {
    promoTopCloseBtn.addEventListener('click', closeCurrentSlideOnly);
  }



  // Touch Swipe for Mobile
  let touchStartX = 0;
  let touchEndX = 0;

  const handleGesture = () => {
    if (activeSlides.length <= 1) return;
    const swipeDistance = touchEndX - touchStartX;
    const minSwipeDistance = 50;
    
    if (swipeDistance < -minSwipeDistance) {
      nextPromoSlide();
    } else if (swipeDistance > minSwipeDistance) {
      prevPromoSlide();
    }
  };

  const promoWrapper = document.querySelector('.promo-carousel-wrapper');
  if (promoWrapper) {
    promoWrapper.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    promoWrapper.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      handleGesture();
    }, { passive: true });
  }

  // ==========================================
  // 12. Legal Modals Handler
  // ==========================================
  const legalModal = document.getElementById('legalModal');
  const closeLegalModalBtn = document.getElementById('closeLegalModal');
  const legalLinks = document.querySelectorAll('.legal-link');
  const legalTabBtns = document.querySelectorAll('[data-legal]');
  const legalPanels = document.querySelectorAll('[id^="legal-panel-"]');

  const openLegalModal = (tabName) => {
    if (!legalModal) return;
    legalModal.classList.add('active');
    registerOverlayOpen('legalModal');

    // Switch tab active states
    legalTabBtns.forEach(btn => {
      if (btn.getAttribute('data-legal') === tabName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Switch panels active states
    legalPanels.forEach(panel => {
      if (panel.id === `legal-panel-${tabName}`) {
        panel.classList.add('active');
      } else {
        panel.classList.remove('active');
      }
    });
  };

  const closeLegalModal = () => {
    if (legalModal) {
      closeOverlayById('legalModal');
    }
  };

  // Wire up footer links to open corresponding tabs
  legalLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const text = link.textContent.trim();
      let tabName = 'terms';
      if (text === '개인정보처리방침') {
        tabName = 'privacy';
      } else if (text === '이메일무단수집거부') {
        tabName = 'email';
      }
      openLegalModal(tabName);
    });
  });

  if (closeLegalModalBtn) {
    closeLegalModalBtn.addEventListener('click', closeLegalModal);
  }

  // Tab switching inside Legal Modal
  legalTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-legal');
      legalTabBtns.forEach(b => b.classList.remove('active'));
      legalPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetPanel = document.getElementById(`legal-panel-${tabName}`);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });

  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) {
        closeLegalModal();
      }
    });
  }

  // ==========================================
  // Catalog PDF WebView Modal Controller
  // ==========================================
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

  const catalogModal = document.getElementById('catalogViewerModal');
  const catalogShell = document.getElementById('catalogShell');
  const catalogBackdrop = document.getElementById('catalogBackdrop');
  const closeCatalogModalBtn = document.getElementById('closeCatalogModalBtn');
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

  let catalogCurrentPage = 1;
  let catalogZoom = 1;
  let catalogPanX = 0;
  let catalogPanY = 0;
  let catalogThumbsBuilt = false;
  let catalogHintShown = false;
  let catalogHintTimer = null;
  let catalogLoadSeq = 0;

  const catalogPad = (n) => String(n).padStart(2, '0');
  const catalogPageSrc = (n) => `./catalog/pages/page-${catalogPad(n)}.webp`;
  const catalogThumbSrc = (n) => `./catalog/pages/thumb-${catalogPad(n)}.webp`;

  const preloadCatalogPage = (n) => {
    if (n < 1 || n > CATALOG_TOTAL) return;
    const img = new Image();
    img.src = catalogPageSrc(n);
  };

  const clampCatalogPan = () => {
    if (!catalogViewport || !catalogPageImage || catalogZoom <= 1.001) {
      catalogPanX = 0;
      catalogPanY = 0;
      return;
    }
    const vpRect = catalogViewport.getBoundingClientRect();
    const baseW = catalogPageImage.offsetWidth || vpRect.width;
    const baseH = catalogPageImage.offsetHeight || vpRect.height;
    const maxX = Math.max(0, (baseW * catalogZoom - vpRect.width) / 2);
    const maxY = Math.max(0, (baseH * catalogZoom - vpRect.height) / 2);
    catalogPanX = Math.max(-maxX, Math.min(maxX, catalogPanX));
    catalogPanY = Math.max(-maxY, Math.min(maxY, catalogPanY));
  };

  const applyCatalogTransform = () => {
    if (!catalogPageImage || !catalogViewport) return;
    clampCatalogPan();
    catalogPageImage.style.transform = `translate3d(${catalogPanX}px, ${catalogPanY}px, 0) scale(${catalogZoom})`;
    catalogViewport.classList.toggle('is-zoomed', catalogZoom > 1.01);
    if (catalogZoomResetBtn) {
      catalogZoomResetBtn.textContent = `${Math.round(catalogZoom * 100)}%`;
    }
    if (catalogZoomOutBtn) catalogZoomOutBtn.disabled = catalogZoom <= CATALOG_MIN_ZOOM + 0.01;
    if (catalogZoomInBtn) catalogZoomInBtn.disabled = catalogZoom >= CATALOG_MAX_ZOOM - 0.01;
  };

  const setCatalogZoom = (nextZoom, focusClientX = null, focusClientY = null) => {
    const prevZoom = catalogZoom;
    const clamped = Math.max(CATALOG_MIN_ZOOM, Math.min(CATALOG_MAX_ZOOM, nextZoom));
    if (clamped <= 1.01) {
      catalogZoom = 1;
      catalogPanX = 0;
      catalogPanY = 0;
      applyCatalogTransform();
      return;
    }
    if (focusClientX !== null && focusClientY !== null && catalogViewport) {
      const rect = catalogViewport.getBoundingClientRect();
      const offsetX = focusClientX - (rect.left + rect.width / 2);
      const offsetY = focusClientY - (rect.top + rect.height / 2);
      const ratio = clamped / prevZoom;
      catalogPanX = offsetX - (offsetX - catalogPanX) * ratio;
      catalogPanY = offsetY - (offsetY - catalogPanY) * ratio;
    }
    catalogZoom = clamped;
    applyCatalogTransform();
  };

  const buildCatalogThumbs = () => {
    if (catalogThumbsBuilt || !catalogThumbsTrack) return;
    const frag = document.createDocumentFragment();
    CATALOG_PAGES.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catalog-thumb-item';
      btn.setAttribute('data-page', String(p.num));
      btn.setAttribute('title', `${p.num}. ${p.title}`);
      btn.innerHTML = `<img src="${catalogThumbSrc(p.num)}" alt="${p.num}페이지 미리보기" loading="lazy"><span class="catalog-thumb-num">${p.num}</span>`;
      btn.addEventListener('click', () => goToCatalogPage(p.num));
      frag.appendChild(btn);
    });
    catalogThumbsTrack.appendChild(frag);
    catalogThumbsBuilt = true;
  };

  const goToCatalogPage = (pageNum) => {
    const target = Math.max(1, Math.min(CATALOG_TOTAL, parseInt(pageNum, 10) || 1));
    catalogCurrentPage = target;
    const meta = CATALOG_PAGES[target - 1];

    // Reset zoom when changing pages
    catalogZoom = 1;
    catalogPanX = 0;
    catalogPanY = 0;
    applyCatalogTransform();

    if (catalogPageInput) catalogPageInput.value = String(target);
    if (catalogSectionLabel && meta) catalogSectionLabel.textContent = meta.title;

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
      const seq = ++catalogLoadSeq;
      const src = catalogPageSrc(target);
      catalogPageImage.alt = `HDONE 카탈로그 ${target}페이지 - ${meta ? meta.title : ''}`;
      if (catalogLoader) catalogLoader.classList.add('visible');
      catalogPageImage.classList.add('is-loading');

      const loaderImg = new Image();
      loaderImg.onload = () => {
        if (seq !== catalogLoadSeq) return;
        catalogPageImage.src = src;
        catalogPageImage.classList.remove('is-loading');
        if (catalogLoader) catalogLoader.classList.remove('visible');
      };
      loaderImg.onerror = () => {
        if (seq !== catalogLoadSeq) return;
        catalogPageImage.classList.remove('is-loading');
        if (catalogLoader) catalogLoader.classList.remove('visible');
      };
      loaderImg.src = src;
    }

    preloadCatalogPage(target + 1);
    preloadCatalogPage(target - 1);
  };

  const openCatalogModal = (startPage = 1) => {
    if (!catalogModal) return;
    buildCatalogThumbs();
    catalogModal.classList.add('active');
    registerOverlayOpen('catalogViewerModal');
    goToCatalogPage(startPage);

    if (!catalogHintShown && catalogHintToast) {
      catalogHintShown = true;
      catalogHintToast.classList.add('visible');
      clearTimeout(catalogHintTimer);
      catalogHintTimer = setTimeout(() => {
        catalogHintToast.classList.remove('visible');
      }, 3200);
    }
  };

  const closeCatalogModal = () => {
    if (document.fullscreenElement === catalogShell && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    if (catalogModal) closeOverlayById('catalogViewerModal');
  };

  if (closeCatalogModalBtn) closeCatalogModalBtn.addEventListener('click', closeCatalogModal);
  if (catalogBackdrop) catalogBackdrop.addEventListener('click', closeCatalogModal);
  if (catalogPrevBtn) catalogPrevBtn.addEventListener('click', () => goToCatalogPage(catalogCurrentPage - 1));
  if (catalogFloatPrevBtn) catalogFloatPrevBtn.addEventListener('click', () => goToCatalogPage(catalogCurrentPage - 1));
  if (catalogNextBtn) catalogNextBtn.addEventListener('click', () => goToCatalogPage(catalogCurrentPage + 1));
  if (catalogFloatNextBtn) catalogFloatNextBtn.addEventListener('click', () => goToCatalogPage(catalogCurrentPage + 1));

  if (catalogPageInput) {
    const commitPageInput = () => {
      const val = parseInt(catalogPageInput.value, 10);
      if (isNaN(val)) {
        catalogPageInput.value = String(catalogCurrentPage);
      } else {
        goToCatalogPage(val);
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

  if (catalogZoomInBtn) catalogZoomInBtn.addEventListener('click', () => setCatalogZoom(catalogZoom + 0.35));
  if (catalogZoomOutBtn) catalogZoomOutBtn.addEventListener('click', () => setCatalogZoom(catalogZoom - 0.35));
  if (catalogZoomResetBtn) catalogZoomResetBtn.addEventListener('click', () => setCatalogZoom(1));

  if (catalogThumbToggleBtn && catalogThumbsBar) {
    catalogThumbToggleBtn.addEventListener('click', () => {
      const isCollapsed = catalogThumbsBar.classList.toggle('collapsed');
      catalogThumbToggleBtn.classList.toggle('active', !isCollapsed);
      setTimeout(applyCatalogTransform, 50);
    });
  }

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

  // Keyboard shortcuts when catalog viewer is open
  document.addEventListener('keydown', (e) => {
    if (!catalogModal || !catalogModal.classList.contains('active')) return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea') return;

    if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      goToCatalogPage(catalogCurrentPage - 1);
    } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      goToCatalogPage(catalogCurrentPage + 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToCatalogPage(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToCatalogPage(CATALOG_TOTAL);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setCatalogZoom(catalogZoom + 0.35);
    } else if (e.key === '-') {
      e.preventDefault();
      setCatalogZoom(catalogZoom - 0.35);
    } else if (e.key === '0') {
      e.preventDefault();
      setCatalogZoom(1);
    }
  });

  // Wheel zoom, drag-to-pan, double-click zoom, pinch-to-zoom & swipe navigation
  if (catalogViewport) {
    catalogViewport.addEventListener('wheel', (e) => {
      if (!catalogModal || !catalogModal.classList.contains('active')) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      setCatalogZoom(catalogZoom + delta, e.clientX, e.clientY);
    }, { passive: false });

    catalogViewport.addEventListener('dblclick', (e) => {
      if (catalogZoom > 1.05) {
        setCatalogZoom(1);
      } else {
        setCatalogZoom(2.1, e.clientX, e.clientY);
      }
    });

    // Mouse drag to pan
    let isMouseDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let panStartX = 0;
    let panStartY = 0;

    catalogViewport.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || catalogZoom <= 1.01) return;
      isMouseDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      panStartX = catalogPanX;
      panStartY = catalogPanY;
      catalogViewport.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isMouseDragging) return;
      catalogPanX = panStartX + (e.clientX - dragStartX);
      catalogPanY = panStartY + (e.clientY - dragStartY);
      applyCatalogTransform();
    });

    window.addEventListener('mouseup', () => {
      if (!isMouseDragging) return;
      isMouseDragging = false;
      catalogViewport.classList.remove('is-dragging');
    });

    // Touch pinch-to-zoom, pan, swipe, and double-tap
    let touchMode = null; // 'swipe' | 'pan' | 'pinch'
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
        pinchStartZoom = catalogZoom;
        catalogViewport.classList.add('is-pinching');
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        const now = Date.now();
        if (now - lastTapTime < 280) {
          lastTapTime = 0;
          if (catalogZoom > 1.05) setCatalogZoom(1);
          else setCatalogZoom(2.1, t.clientX, t.clientY);
          touchMode = null;
          return;
        }
        lastTapTime = now;
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        touchPanStartX = catalogPanX;
        touchPanStartY = catalogPanY;
        touchMode = catalogZoom > 1.01 ? 'pan' : 'swipe';
        if (touchMode === 'pan') catalogViewport.classList.add('is-dragging');
      }
    }, { passive: true });

    catalogViewport.addEventListener('touchmove', (e) => {
      if (touchMode === 'pinch' && e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        setCatalogZoom(pinchStartZoom * (dist / pinchStartDist), midX, midY);
      } else if (touchMode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        const t = e.touches[0];
        catalogPanX = touchPanStartX + (t.clientX - touchStartX);
        catalogPanY = touchPanStartY + (t.clientY - touchStartY);
        applyCatalogTransform();
      }
    }, { passive: false });

    catalogViewport.addEventListener('touchend', (e) => {
      if (touchMode === 'swipe' && e.changedTouches.length === 1) {
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStartX;
        const dy = t.clientY - touchStartY;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) goToCatalogPage(catalogCurrentPage + 1);
          else goToCatalogPage(catalogCurrentPage - 1);
        }
      }
      if (e.touches.length === 0) {
        touchMode = null;
        catalogViewport.classList.remove('is-dragging', 'is-pinching');
      }
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    if (catalogModal && catalogModal.classList.contains('active')) {
      applyCatalogTransform();
    }
  });

  initPromoModal();

  window.addEventListener('load', () => {
    setTimeout(scrollToMiddlePlan, 150);
    setTimeout(showPromoModal, 800);
  });

  window.addEventListener('resize', scrollToMiddlePlan);

  // Expose safe bridge for mobile-app.js (Capacitor & Mobile App UX)
  window.__hdoneApp = {
    postToConvex,
    getAuthUser,
    clearAuthUser,
    updateAuthUI,
    openAuthModal,
    handleLogout,
    registerOverlayOpen,
    closeOverlayById,
    isOverlayActiveInDom,
    getTopActiveOverlayId: () => {
      for (let i = overlayStack.length - 1; i >= 0; i--) {
        if (isOverlayActiveInDom(overlayStack[i])) return overlayStack[i];
      }
      return null;
    },
    syncBodyOverflow,
    navigateToSection,
    escapeHtml,
    openConsultModal: () => {
      const btn = document.querySelector('.open-consult-modal');
      if (btn) btn.click();
    },
    openInquiryModal: () => {
      const btn = document.querySelector('.open-inquiry-modal');
      if (btn) btn.click();
    },
    openServiceDetailModal: () => {
      const btn = document.getElementById('openServiceDetailModal');
      if (btn) btn.click();
    },
    openCatalogModal: (page = 1) => openCatalogModal(page)
  };
  window.dispatchEvent(new CustomEvent('hdone:app-ready'));

});

