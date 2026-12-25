const initAdmin = () => {
  // Elements
  const loginWrapper = document.getElementById('loginWrapper');
  const sidebarNode = document.getElementById('sidebarNode');
  const mainConsoleNode = document.getElementById('mainConsoleNode');
  
  const loginForm = document.getElementById('loginForm');
  const logoutBtn = document.getElementById('logoutBtn');
  
  const menuBtnList = document.getElementById('menuBtnList');
  const menuBtnInquiry = document.getElementById('menuBtnInquiry');
  const menuBtnPopup = document.getElementById('menuBtnPopup');
  const menuBtnPassword = document.getElementById('menuBtnPassword');
  const panelList = document.getElementById('panelList');
  const panelInquiry = document.getElementById('panelInquiry');
  const panelPopup = document.getElementById('panelPopup');
  const panelPassword = document.getElementById('panelPassword');
  const breadcrumbCurrent = document.getElementById('breadcrumbCurrent');
  
  const tableBody = document.getElementById('tableBody');
  const searchInput = document.getElementById('searchInput');
  const filterBenefit = document.getElementById('filterBenefit');
  const filterStatus = document.getElementById('filterStatus');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const pwdChangeForm = document.getElementById('pwdChangeForm');
  
  const kpiTotal = document.getElementById('kpiTotal');
  const kpiPending = document.getElementById('kpiPending');
  const kpiJoined = document.getElementById('kpiJoined');
  
  // Inquiry elements
  const inquiryTableBody = document.getElementById('inquiryTableBody');
  const inquirySearchInput = document.getElementById('inquirySearchInput');
  const filterInquiryStatus = document.getElementById('filterInquiryStatus');
  const clearAllInquiriesBtn = document.getElementById('clearAllInquiriesBtn');
  
  const kpiInquiryTotal = document.getElementById('kpiInquiryTotal');
  const kpiInquiryPending = document.getElementById('kpiInquiryPending');
  const kpiInquiryCompleted = document.getElementById('kpiInquiryCompleted');

  // Popup management elements
  const kpiPopupTotal = document.getElementById('kpiPopupTotal');
  const kpiPopupActive = document.getElementById('kpiPopupActive');
  const kpiPopupInactive = document.getElementById('kpiPopupInactive');
  const popupInfoBanner = document.getElementById('popupInfoBanner');
  const popupListContainer = document.getElementById('popupListContainer');
  const openNewPopupModalBtn = document.getElementById('openNewPopupModalBtn');

  const popupEditorModal = document.getElementById('popupEditorModal');
  const popupEditorTitle = document.getElementById('popupEditorTitle');
  const closePopupEditorBtn = document.getElementById('closePopupEditorBtn');
  const cancelPopupEditorBtn = document.getElementById('cancelPopupEditorBtn');
  const popupEditorForm = document.getElementById('popupEditorForm');
  const popupEditorError = document.getElementById('popupEditorError');
  const popupTitleInput = document.getElementById('popupTitleInput');
  const popupSourceTabUpload = document.getElementById('popupSourceTabUpload');
  const popupSourceTabUrl = document.getElementById('popupSourceTabUrl');
  const popupUploadPane = document.getElementById('popupUploadPane');
  const popupUrlPane = document.getElementById('popupUrlPane');
  const popupFileInput = document.getElementById('popupFileInput');
  const popupUploadZone = document.getElementById('popupUploadZone');
  const popupUploadFilename = document.getElementById('popupUploadFilename');
  const popupImageUrlInput = document.getElementById('popupImageUrlInput');
  const popupLinkUrlInput = document.getElementById('popupLinkUrlInput');
  const popupLinkTitleInput = document.getElementById('popupLinkTitleInput');
  const popupIsActiveInput = document.getElementById('popupIsActiveInput');
  const popupEditorPreviewImg = document.getElementById('popupEditorPreviewImg');
  const popupEditorPreviewPlaceholder = document.getElementById('popupEditorPreviewPlaceholder');
  const popupPreviewBadge = document.getElementById('popupPreviewBadge');
  const popupPreviewLinkHint = document.getElementById('popupPreviewLinkHint');
  const savePopupBtn = document.getElementById('savePopupBtn');

  const popupPreviewModal = document.getElementById('popupPreviewModal');
  const closePopupPreviewBtn = document.getElementById('closePopupPreviewBtn');
  const popupFullPreviewImg = document.getElementById('popupFullPreviewImg');
  const popupFullPreviewTitle = document.getElementById('popupFullPreviewTitle');
  const popupFullPreviewMeta = document.getElementById('popupFullPreviewMeta');

  const DEFAULT_POPUPS = [
    {
      _id: 'default-popup-1',
      title: '문자문의 팝업',
      imageUrl: 'https://res.cloudinary.com/lyjyvy54/image/upload/v1788754861/ChatGPT_Image_2026%EB%85%84_9%EC%9B%94_7%EC%9D%BC_%EC%98%A4%ED%9B%84_01_20_31_eyt8fk.png',
      linkUrl: 'sms:010-4485-8422',
      linkTitle: '문자문의 (010-4485-8422)',
      isActive: true,
      sortOrder: 1,
      legacySlideNum: 1,
      sourceType: 'url'
    },
    {
      _id: 'default-popup-2',
      title: '프로모션 2',
      imageUrl: 'https://res.cloudinary.com/dfkntvpmv/image/upload/v1783304539/ChatGPT_Image_2026%EB%85%84_7%EC%9B%94_6%EC%9D%BC_%EC%98%A4%EC%A0%84_11_17_54_slndfu.png',
      linkUrl: '',
      linkTitle: '',
      isActive: true,
      sortOrder: 2,
      legacySlideNum: 2,
      sourceType: 'url'
    }
  ];

  const liveTimeClock = document.getElementById('liveTimeClock');

  // Convex Integration Configuration
  const CONVEX_SITE_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_CONVEX_SITE_URL) 
    || 'https://modest-gnat-340.convex.site';

  let activeConsultations = [];
  let activeInquiries = [];
  let activePopups = [];
  let popupBackendAvailable = false;
  let editingPopupId = null;
  let popupSourceMode = 'upload';
  let selectedPopupFile = null;
  let previewObjectUrl = null;
  let popupSubmitting = false;

  async function fetchConsultations() {
    try {
      const res = await fetch(`${CONVEX_SITE_URL}/getConsultations`);
      if (res.ok) {
        const data = await res.json();
        activeConsultations = data.map(item => ({
          id: item._id,
          userName: item.userName,
          userPhone: item.userPhone,
          interestBenefit: item.interestBenefit,
          consultTime: item.consultTime,
          status: item.status || '대기중',
          date: item.date
        }));
        localStorage.setItem('pampas_consultations', JSON.stringify(activeConsultations));
      }
    } catch (e) {
      console.error('Error fetching consultations from Convex, falling back to local:', e);
      activeConsultations = JSON.parse(localStorage.getItem('pampas_consultations') || '[]');
    }
  }

  async function fetchInquiries() {
    try {
      const res = await fetch(`${CONVEX_SITE_URL}/getInquiries`);
      if (res.ok) {
        const data = await res.json();
        activeInquiries = data.map(item => ({
          id: item._id,
          userName: item.userName,
          userPhone: item.userPhone,
          message: item.message,
          status: item.status || '대기중',
          date: item.date
        }));
        localStorage.setItem('pampas_inquiries', JSON.stringify(activeInquiries));
      }
    } catch (e) {
      console.error('Error fetching inquiries from Convex, falling back to local:', e);
      activeInquiries = JSON.parse(localStorage.getItem('pampas_inquiries') || '[]');
    }
  }

  // Initialize admin password if not set
  if (!localStorage.getItem('pampas_admin_password')) {
    localStorage.setItem('pampas_admin_password', 'admin1234');
  }

  // Live clock updates
  function updateClock() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    liveTimeClock.textContent = `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  }
  setInterval(updateClock, 1000);
  updateClock();

  // Session Verification
  const isAdminSessionActive = sessionStorage.getItem('pampas_admin_logged_in') === 'true';
  if (isAdminSessionActive) {
    showDashboard();
  }

  // Form Handler: Login
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const storedPassword = localStorage.getItem('pampas_admin_password') || 'admin';

    if ((username === 'admin' && password === storedPassword) || (username === 'guest' && password === '1111')) {
      sessionStorage.setItem('pampas_admin_logged_in', 'true');
      showDashboard();
    } else {
      alert('아이디 또는 비밀번호가 올바르지 않습니다.');
    }
  });

  // Event Handler: Logout
  const handleLogout = () => {
    sessionStorage.removeItem('pampas_admin_logged_in');
    hideDashboard();
  };
  logoutBtn.addEventListener('click', handleLogout);
  
  const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener('click', handleLogout);
  }
  const mobileNavToggle = document.getElementById('mobileNavToggle');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const adminExitConfirmModal = document.getElementById('adminExitConfirmModal');
  const adminCancelExitBtn = document.getElementById('adminCancelExitBtn');
  const adminConfirmExitBtn = document.getElementById('adminConfirmExitBtn');

  let currentAdminTab = 'list';
  let adminPendingBack = 0;
  let adminIgnorePopstate = 0;
  let adminBackTimer = null;
  let adminGuardActivated = false;
  let adminConfirmedExit = false;

  const flushAdminBack = () => {
    adminBackTimer = null;
    if (adminPendingBack > 0) {
      const steps = adminPendingBack;
      adminPendingBack = 0;
      adminIgnorePopstate += steps;
      history.go(-steps);
    }
  };

  const scheduleAdminBack = () => {
    adminPendingBack += 1;
    if (!adminBackTimer) {
      adminBackTimer = setTimeout(flushAdminBack, 0);
    }
  };

  const pushOrReplaceAdminState = (stateObj) => {
    if (adminPendingBack > 0) {
      adminPendingBack -= 1;
      history.replaceState(stateObj, '', location.href);
    } else {
      history.pushState(stateObj, '', location.href);
    }
  };

  if (!history.state || (!history.state.__hdoneAdminRoot && !history.state.__hdoneAdminGuard && !history.state.__hdoneAdminTab && !history.state.__hdoneAdminSidebar)) {
    history.replaceState({ __hdoneAdminRoot: true }, '', location.href);
  }

  const ensureAdminActivatedGuard = () => {
    if (adminGuardActivated) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return;
    }
    adminGuardActivated = true;
    ['pointerup', 'touchend', 'click', 'keydown'].forEach(evtName => {
      window.removeEventListener(evtName, ensureAdminActivatedGuard, { capture: true });
    });
    if (history.state && history.state.__hdoneAdminRoot) {
      history.pushState({ __hdoneAdminGuard: true, tab: currentAdminTab }, '', location.href);
    }
  };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(evtName => {
    window.addEventListener(evtName, ensureAdminActivatedGuard, { capture: true, passive: true });
  });
  ensureAdminActivatedGuard();

  if (adminCancelExitBtn && adminExitConfirmModal) {
    adminCancelExitBtn.addEventListener('click', () => {
      adminExitConfirmModal.style.display = 'none';
      history.pushState({ __hdoneAdminGuard: true, tab: currentAdminTab }, '', location.href);
    });
    adminExitConfirmModal.addEventListener('click', (e) => {
      if (e.target === adminExitConfirmModal) {
        adminExitConfirmModal.style.display = 'none';
        history.pushState({ __hdoneAdminGuard: true, tab: currentAdminTab }, '', location.href);
      }
    });
  }

  if (adminConfirmExitBtn && adminExitConfirmModal) {
    adminConfirmExitBtn.addEventListener('click', () => {
      adminConfirmedExit = true;
      adminExitConfirmModal.style.display = 'none';
      history.back();
      setTimeout(() => { window.close(); }, 180);
    });
  }

  const closeMobileSidebar = ({ fromPopstate = false } = {}) => {
    const wasOpen = sidebarNode.classList.contains('open');
    sidebarNode.classList.remove('open');
    if (sidebarOverlay) sidebarOverlay.classList.remove('active');
    if (wasOpen && !fromPopstate && history.state && history.state.__hdoneAdminSidebar) {
      scheduleAdminBack();
    }
  };

  if (mobileNavToggle && sidebarOverlay) {
    const toggleMobileSidebar = () => {
      const isOpen = sidebarNode.classList.toggle('open');
      sidebarOverlay.classList.toggle('active');
      if (isOpen) {
        pushOrReplaceAdminState({ __hdoneAdminSidebar: true });
      } else if (history.state && history.state.__hdoneAdminSidebar) {
        scheduleAdminBack();
      }
    };

    mobileNavToggle.addEventListener('click', toggleMobileSidebar);
    sidebarOverlay.addEventListener('click', () => closeMobileSidebar());

    // Also close drawer when clicking a menu item
    document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
      item.addEventListener('click', () => closeMobileSidebar());
    });
  }

  window.addEventListener('popstate', (e) => {
    if (adminConfirmedExit) return;

    if (adminIgnorePopstate > 0) {
      adminIgnorePopstate -= 1;
      return;
    }

    if (adminExitConfirmModal && adminExitConfirmModal.style.display === 'flex') {
      adminExitConfirmModal.style.display = 'none';
      adminConfirmedExit = true;
      history.back();
      return;
    }

    if (sidebarNode && sidebarNode.classList.contains('open')) {
      closeMobileSidebar({ fromPopstate: true });
      return;
    }

    const state = e.state;
    if (state && state.__hdoneAdminTab) {
      switchTab(state.__hdoneAdminTab, { pushHistory: false });
      return;
    }

    if (state && state.__hdoneAdminGuard) {
      if (sidebarNode && sidebarNode.style.display !== 'none') {
        switchTab(state.tab || 'list', { pushHistory: false });
      }
      return;
    }

    if (adminExitConfirmModal) {
      adminExitConfirmModal.style.display = 'flex';
    }
  });


  async function showDashboard() {
    loginWrapper.style.opacity = '0';
    setTimeout(() => {
      loginWrapper.style.display = 'none';
    }, 300);
    
    sidebarNode.style.display = 'flex';
    mainConsoleNode.style.display = 'flex';
    await switchTab('list', { pushHistory: false });
  }

  function hideDashboard() {
    loginWrapper.style.display = 'flex';
    setTimeout(() => {
      loginWrapper.style.opacity = '1';
    }, 10);
    
    sidebarNode.style.display = 'none';
    mainConsoleNode.style.display = 'none';
    loginForm.reset();
  }

  // Tabs handling
  async function switchTab(tab, { pushHistory = true } = {}) {
    if (pushHistory && tab !== currentAdminTab) {
      pushOrReplaceAdminState({ __hdoneAdminTab: tab });
    }
    currentAdminTab = tab;
    menuBtnList.classList.remove('active');
    menuBtnInquiry.classList.remove('active');
    if (menuBtnPopup) menuBtnPopup.classList.remove('active');
    menuBtnPassword.classList.remove('active');
    
    panelList.classList.remove('active');
    panelInquiry.classList.remove('active');
    if (panelPopup) panelPopup.classList.remove('active');
    panelPassword.classList.remove('active');
    
    if (tab === 'list') {
      menuBtnList.classList.add('active');
      panelList.classList.add('active');
      breadcrumbCurrent.textContent = '상담신청 내역 관리';
      await fetchConsultations();
      renderRequests();
    } else if (tab === 'inquiry') {
      menuBtnInquiry.classList.add('active');
      panelInquiry.classList.add('active');
      breadcrumbCurrent.textContent = '1:1 문의 내역 관리';
      await fetchInquiries();
      renderInquiries();
    } else if (tab === 'popup') {
      if (menuBtnPopup) menuBtnPopup.classList.add('active');
      if (panelPopup) panelPopup.classList.add('active');
      breadcrumbCurrent.textContent = '팝업 관리';
      await fetchPopups();
      renderPopups();
    } else {
      menuBtnPassword.classList.add('active');
      panelPassword.classList.add('active');
      breadcrumbCurrent.textContent = '관리자 비밀번호 설정';
      pwdChangeForm.reset();
    }
  }

  menuBtnList.addEventListener('click', () => switchTab('list'));
  menuBtnInquiry.addEventListener('click', () => switchTab('inquiry'));
  if (menuBtnPopup) menuBtnPopup.addEventListener('click', () => switchTab('popup'));
  menuBtnPassword.addEventListener('click', () => switchTab('password'));

  // Render requests lists
  function renderRequests() {
    const list = activeConsultations;
    
    // Calculate and update KPIs
    kpiTotal.textContent = list.length;
    const pendingCount = list.filter(r => !r.status || r.status === '대기중' || r.status === 'pending').length;
    const joinedCount = list.filter(r => r.status === '가입완료').length;
    kpiPending.textContent = pendingCount;
    kpiJoined.textContent = joinedCount;

    // Apply filters
    const q = searchInput.value.toLowerCase().trim();
    const benefitVal = filterBenefit.value;
    const statusVal = filterStatus.value;

    const filtered = list.filter(item => {
      // Query Match (Name or Phone)
      const nameMatch = item.userName && item.userName.toLowerCase().includes(q);
      const phoneMatch = item.userPhone && item.userPhone.includes(q);
      const queryMatches = q === '' || nameMatch || phoneMatch;

      // Benefit Match
      let benefitMatches = true;
      if (benefitVal !== 'all') {
        benefitMatches = item.interestBenefit && item.interestBenefit.includes(benefitVal);
      }

      // Status Match
      let statusMatches = true;
      if (statusVal !== 'all') {
        let currentItemStatus = item.status || '대기중';
        if (currentItemStatus === 'pending') currentItemStatus = '대기중';
        if (currentItemStatus === 'completed') currentItemStatus = '가입완료';
        statusMatches = currentItemStatus === statusVal;
      }

      return queryMatches && benefitMatches && statusMatches;
    });

    tableBody.innerHTML = '';

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              <p class="empty-state-title">검색 및 조건에 일치하는 내역이 없습니다.</p>
              <p class="empty-state-desc">검색어나 선택한 필터 설정을 확인해보세요.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    // Status Colors Helper
    const getStatusColor = (status) => {
      switch(status) {
        case '상담진행중': return { bg: '#DBEAFE', fg: '#2563EB', border: '#BFDBFE' };
        case '가입완료': return { bg: '#D1FAE5', fg: '#059669', border: '#A7F3D0' };
        case '부재': return { bg: '#F3F4F6', fg: '#4B5563', border: '#E5E7EB' };
        case '예약콜': return { bg: '#F3E8FF', fg: '#7C3AED', border: '#E9D5FF' };
        case '접수취소': return { bg: '#FEE2E2', fg: '#DC2626', border: '#FECACA' };
        case '가입취소': return { bg: '#E2E8F0', fg: '#475569', border: '#CBD5E1' };
        case '대기중':
        case 'pending':
        default:
          return { bg: '#FEF3C7', fg: '#D97706', border: '#FDE68A' };
      }
    };

    // Render rows (reverse order - newest first)
    [...filtered].reverse().forEach(req => {
      const tr = document.createElement('tr');
      const reqTime = req.date ? req.date.split(',')[0] : 'N/A'; // Show short date
      
      let currentStatus = req.status || '대기중';
      if (currentStatus === 'pending') currentStatus = '대기중';
      if (currentStatus === 'completed') currentStatus = '가입완료';
      
      const colors = getStatusColor(currentStatus);

      tr.innerHTML = `
        <td style="color: var(--text-muted); font-size:12.5px;">${escapeHtml(reqTime)}</td>
        <td style="font-weight: 600; color: var(--text-dark);">${escapeHtml(req.userName)}</td>
        <td>${escapeHtml(req.userPhone)}</td>
        <td><span style="color: var(--color-primary-light); font-weight: 500;">${escapeHtml(req.interestBenefit)}</span></td>
        <td>${escapeHtml(req.consultTime)}</td>
        <td>
          <select class="status-select" data-id="${req.id}" style="background-color: ${colors.bg}; color: ${colors.fg}; border: 1px solid ${colors.border};">
            <option value="대기중" ${currentStatus === '대기중' ? 'selected' : ''}>대기중</option>
            <option value="상담진행중" ${currentStatus === '상담진행중' ? 'selected' : ''}>상담진행중</option>
            <option value="가입완료" ${currentStatus === '가입완료' ? 'selected' : ''}>가입완료</option>
            <option value="부재" ${currentStatus === '부재' ? 'selected' : ''}>부재</option>
            <option value="예약콜" ${currentStatus === '예약콜' ? 'selected' : ''}>예약콜</option>
            <option value="접수취소" ${currentStatus === '접수취소' ? 'selected' : ''}>접수취소</option>
            <option value="가입취소" ${currentStatus === '가입취소' ? 'selected' : ''}>가입취소</option>
          </select>
        </td>
        <td>
          <div class="action-btn-group">
            <button class="btn-icon-delete" data-id="${req.id}" title="내역 삭제">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    // Bind status select change listeners
    document.querySelectorAll('.status-select').forEach(select => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newStatus = e.target.value;
        await updateRequestStatus(id, newStatus);
      });
    });

    // Bind delete events
    document.querySelectorAll('.btn-icon-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const btnEl = e.target.closest('.btn-icon-delete');
        const id = btnEl.getAttribute('data-id');
        if (confirm('이 상담 신청 내역을 삭제하시겠습니까?')) {
          await deleteRequest(id);
        }
      });
    });
  }

  // Update status
  async function updateRequestStatus(id, newStatus) {
    try {
      await fetch(`${CONVEX_SITE_URL}/updateConsultationStatus`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
    } catch (e) {
      console.error('Error updating status in Convex:', e);
    }
    await fetchConsultations();
    renderRequests();
  }

  async function deleteRequest(id) {
    try {
      await fetch(`${CONVEX_SITE_URL}/deleteConsultation`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch (e) {
      console.error('Error deleting from Convex:', e);
    }
    await fetchConsultations();
    renderRequests();
  }

  // Event listener: Search and Filters
  searchInput.addEventListener('input', renderRequests);
  filterBenefit.addEventListener('change', renderRequests);
  filterStatus.addEventListener('change', renderRequests);

  // Event listener: Clear all entries
  clearAllBtn.addEventListener('click', async () => {
    if (confirm('정말로 전체 상담 신청 내역을 비우시겠습니까?\n이 작업은 되돌릴 수 없습니다.')) {
      try {
        await fetch(`${CONVEX_SITE_URL}/clearAllConsultations`, {
          method: 'DELETE'
        });
      } catch (e) {
        console.error('Error clearing consultations in Convex:', e);
      }
      await fetchConsultations();
      renderRequests();
    }
  });

  // ==========================================
  // 1:1 Inquiries Handling
  // ==========================================
  function renderInquiries() {
    const list = activeInquiries;
    
    // Calculate and update KPIs
    kpiInquiryTotal.textContent = list.length;
    const pendingCount = list.filter(r => !r.status || r.status === '대기중').length;
    const completedCount = list.filter(r => r.status === '답변완료').length;
    kpiInquiryPending.textContent = pendingCount;
    kpiInquiryCompleted.textContent = completedCount;

    // Apply filters
    const q = inquirySearchInput.value.toLowerCase().trim();
    const statusVal = filterInquiryStatus.value;

    const filtered = list.filter(item => {
      // Query Match (Name or Phone)
      const nameMatch = item.userName && item.userName.toLowerCase().includes(q);
      const phoneMatch = item.userPhone && item.userPhone.includes(q);
      const queryMatches = q === '' || nameMatch || phoneMatch;

      // Status Match
      let statusMatches = true;
      if (statusVal !== 'all') {
        const currentItemStatus = item.status || '대기중';
        statusMatches = currentItemStatus === statusVal;
      }

      return queryMatches && statusMatches;
    });

    inquiryTableBody.innerHTML = '';

    if (filtered.length === 0) {
      inquiryTableBody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              <p class="empty-state-title">검색 및 조건에 일치하는 문의 내역이 없습니다.</p>
              <p class="empty-state-desc">검색어나 선택한 필터 설정을 확인해보세요.</p>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    // Status Colors Helper for Inquiries
    const getInquiryStatusColor = (status) => {
      switch(status) {
        case '처리중': return { bg: '#DBEAFE', fg: '#2563EB', border: '#BFDBFE' };
        case '답변완료': return { bg: '#D1FAE5', fg: '#059669', border: '#A7F3D0' };
        case '접수취소': return { bg: '#FEE2E2', fg: '#DC2626', border: '#FECACA' };
        case '대기중':
        default:
          return { bg: '#FEF3C7', fg: '#D97706', border: '#FDE68A' };
      }
    };

    // Render rows (reverse order - newest first)
    [...filtered].reverse().forEach(req => {
      const tr = document.createElement('tr');
      const reqTime = req.date ? req.date.split(',')[0] : 'N/A';
      const currentStatus = req.status || '대기중';
      const colors = getInquiryStatusColor(currentStatus);

      tr.innerHTML = `
        <td style="color: var(--text-muted); font-size:12.5px;">${escapeHtml(reqTime)}</td>
        <td style="font-weight: 600; color: var(--text-dark);">${escapeHtml(req.userName)}</td>
        <td>${escapeHtml(req.userPhone)}</td>
        <td style="text-align: left; max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(req.message)}">
          ${escapeHtml(req.message)}
        </td>
        <td>
          <select class="inquiry-status-select" data-id="${req.id}" style="background-color: ${colors.bg}; color: ${colors.fg}; border: 1px solid ${colors.border}; padding: 6px 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; outline: none; font-family: inherit; width: 110px;">
            <option value="대기중" ${currentStatus === '대기중' ? 'selected' : ''}>대기중</option>
            <option value="처리중" ${currentStatus === '처리중' ? 'selected' : ''}>처리중</option>
            <option value="답변완료" ${currentStatus === '답변완료' ? 'selected' : ''}>답변완료</option>
            <option value="접수취소" ${currentStatus === '접수취소' ? 'selected' : ''}>접수취소</option>
          </select>
        </td>
        <td>
          <div class="action-btn-group">
            <button class="btn-icon-delete-inquiry" data-id="${req.id}" title="내역 삭제" style="background: none; border: none; color: #EF4444; cursor: pointer; padding: 6px; display: inline-flex; align-items: center; justify-content: center; transition: background-color 0.2s;">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      inquiryTableBody.appendChild(tr);
    });

    // Bind status select change listeners
    document.querySelectorAll('.inquiry-status-select').forEach(select => {
      select.addEventListener('change', async (e) => {
        const id = e.target.getAttribute('data-id');
        const newStatus = e.target.value;
        await updateInquiryStatus(id, newStatus);
      });
    });

    // Bind delete events
    document.querySelectorAll('.btn-icon-delete-inquiry').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const btnEl = e.target.closest('.btn-icon-delete-inquiry');
        const id = btnEl.getAttribute('data-id');
        if (confirm('이 1:1 문의 내역을 삭제하시겠습니까?')) {
          await deleteInquiry(id);
        }
      });
    });
  }

  async function updateInquiryStatus(id, newStatus) {
    try {
      await fetch(`${CONVEX_SITE_URL}/updateInquiryStatus`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
    } catch (e) {
      console.error('Error updating status in Convex:', e);
    }
    await fetchInquiries();
    renderInquiries();
  }

  async function deleteInquiry(id) {
    try {
      await fetch(`${CONVEX_SITE_URL}/deleteInquiry`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch (e) {
      console.error('Error deleting from Convex:', e);
    }
    await fetchInquiries();
    renderInquiries();
  }

  // Event listener: Inquiry Search and Filters
  inquirySearchInput.addEventListener('input', renderInquiries);
  filterInquiryStatus.addEventListener('change', renderInquiries);

  // Event listener: Clear all inquiries
  clearAllInquiriesBtn.addEventListener('click', async () => {
    if (confirm('정말로 전체 1:1 문의 내역을 비우시겠습니까?\n이 작업은 되돌릴 수 없습니다.')) {
      try {
        await fetch(`${CONVEX_SITE_URL}/clearAllInquiries`, {
          method: 'DELETE'
        });
      } catch (e) {
        console.error('Error clearing inquiries in Convex:', e);
      }
      await fetchInquiries();
      renderInquiries();
    }
  });

  // ==========================================
  // Popup Management Handling
  // ==========================================
  function isSafeDisplayUrl(url, allowSpecial = false) {
    if (!url) return false;
    const trimmed = String(url).trim();
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('https://') || lower.startsWith('http://') || trimmed.startsWith('/')) {
      return true;
    }
    if (allowSpecial && (lower.startsWith('sms:') || lower.startsWith('tel:') || lower.startsWith('mailto:') || trimmed.startsWith('#'))) {
      return true;
    }
    return false;
  }

  function updatePopupBanner() {
    if (!popupInfoBanner) return;
    if (popupBackendAvailable) {
      popupInfoBanner.classList.remove('warning');
      popupInfoBanner.innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
        <span>노출중인 팝업은 위 번호 순서대로 홈페이지 슬라이더에 실시간 반영됩니다. 권장 이미지 비율은 <strong>400 × 588 (세로형 약 2:3)</strong>이며, 썸네일을 클릭하면 크게 미리 볼 수 있습니다.</span>
      `;
    } else {
      popupInfoBanner.classList.add('warning');
      popupInfoBanner.innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
        <span><strong>서버 팝업 API 미연결:</strong> 현재 홈페이지에 올라가 있는 기본 팝업 2건을 표시하고 있습니다. 변경 내용을 실제 홈페이지에 저장하려면 Convex 백엔드 배포가 필요합니다.</span>
      `;
    }
  }

  async function fetchPopups() {
    try {
      const res = await fetch(`${CONVEX_SITE_URL}/getAllPopups`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || !Array.isArray(data.popups)) {
        throw new Error('Invalid popup response');
      }
      activePopups = data.popups;
      popupBackendAvailable = true;
    } catch (e) {
      console.warn('Popup fetch fallback (Convex endpoint unavailable):', e);
      popupBackendAvailable = false;
      activePopups = DEFAULT_POPUPS.map(item => ({ ...item }));
    }
    updatePopupBanner();
  }

  function renderPopups() {
    if (!popupListContainer) return;

    const total = activePopups.length;
    const activeCount = activePopups.filter(p => p.isActive).length;
    const inactiveCount = total - activeCount;

    if (kpiPopupTotal) kpiPopupTotal.textContent = total;
    if (kpiPopupActive) kpiPopupActive.textContent = activeCount;
    if (kpiPopupInactive) kpiPopupInactive.textContent = inactiveCount;

    popupListContainer.innerHTML = '';

    if (activePopups.length === 0) {
      popupListContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1; border: 1px dashed var(--border-color); background: #F8FAFC;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
          <p class="empty-state-title">등록된 팝업이 없습니다.</p>
          <p class="empty-state-desc">우측 상단 ‘새 팝업 등록’ 버튼을 눌러 첫 팝업을 추가해 보세요.</p>
        </div>
      `;
      return;
    }

    activePopups.forEach((popup, idx) => {
      const card = document.createElement('div');
      card.className = `popup-card${popup.isActive ? '' : ' is-hidden'}`;

      const safeImg = isSafeDisplayUrl(popup.imageUrl) ? popup.imageUrl : '';
      const hasLink = popup.linkUrl && isSafeDisplayUrl(popup.linkUrl, true);
      const sourceLabel = popup.legacySlideNum
        ? '기존 팝업'
        : (popup.sourceType === 'upload' || popup.storageId ? '파일 업로드' : '외부 URL');
      const sourceClass = popup.legacySlideNum
        ? 'legacy'
        : (popup.sourceType === 'upload' || popup.storageId ? 'upload' : '');

      const linkHtml = hasLink
        ? `링크: <a href="${escapeHtml(popup.linkUrl)}" target="${popup.linkUrl.startsWith('http') ? '_blank' : '_self'}" rel="noopener noreferrer" title="${escapeHtml(popup.linkUrl)}">${escapeHtml(popup.linkTitle || popup.linkUrl)}</a>`
        : '링크: 없음 (이미지 전용)';

      const updatedText = popup.updatedAt
        ? `수정일: ${new Date(popup.updatedAt).toLocaleDateString('ko-KR')}`
        : (popup.legacySlideNum ? '현재 홈페이지 기본 운영 중' : '');

      card.innerHTML = `
        <div class="popup-card-media" data-preview-id="${escapeHtml(popup._id)}" title="클릭하여 크게 미리보기">
          <div class="popup-card-frame">
            ${safeImg ? `<img src="${escapeHtml(safeImg)}" alt="${escapeHtml(popup.title)}">` : ''}
          </div>
          <span class="popup-card-order">#${idx + 1}</span>
          <span class="popup-card-status ${popup.isActive ? 'active' : 'inactive'}">${popup.isActive ? '노출중' : '숨김'}</span>
        </div>
        <div class="popup-card-body">
          <div class="popup-card-title-row">
            <h5 class="popup-card-title" title="${escapeHtml(popup.title)}">${escapeHtml(popup.title)}</h5>
            <span class="popup-source-tag ${sourceClass}">${sourceLabel}</span>
          </div>
          <div class="popup-card-meta">${linkHtml}</div>
          ${updatedText ? `<div class="popup-card-meta" style="font-size: 11px;">${escapeHtml(updatedText)}</div>` : ''}
        </div>
        <div class="popup-card-actions">
          <div class="popup-order-btns">
            <button type="button" class="btn-secondary-admin btn-popup-move" data-id="${escapeHtml(popup._id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="앞으로 이동">◀</button>
            <button type="button" class="btn-secondary-admin btn-popup-move" data-id="${escapeHtml(popup._id)}" data-dir="1" ${idx === activePopups.length - 1 ? 'disabled' : ''} title="뒤로 이동">▶</button>
          </div>
          <div class="popup-ctrl-btns">
            <button type="button" class="btn-secondary-admin btn-popup-toggle" data-id="${escapeHtml(popup._id)}" data-next="${popup.isActive ? 'false' : 'true'}">${popup.isActive ? '숨기기' : '노출하기'}</button>
            <button type="button" class="btn-secondary-admin btn-popup-edit" data-id="${escapeHtml(popup._id)}">수정</button>
            <button type="button" class="btn-popup-delete" data-id="${escapeHtml(popup._id)}">삭제</button>
          </div>
        </div>
      `;

      popupListContainer.appendChild(card);
    });

    popupListContainer.querySelectorAll('.popup-card-media').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-preview-id');
        const popup = activePopups.find(p => p._id === id);
        if (popup) openPopupFullPreview(popup);
      });
    });

    popupListContainer.querySelectorAll('.btn-popup-move').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const dir = parseInt(btn.getAttribute('data-dir'), 10);
        await movePopupOrder(id, dir);
      });
    });

    popupListContainer.querySelectorAll('.btn-popup-toggle').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const nextActive = btn.getAttribute('data-next') === 'true';
        await togglePopupActiveState(id, nextActive);
      });
    });

    popupListContainer.querySelectorAll('.btn-popup-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const popup = activePopups.find(p => p._id === id);
        if (popup) openPopupEditor(popup);
      });
    });

    popupListContainer.querySelectorAll('.btn-popup-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const popup = activePopups.find(p => p._id === id);
        if (!popup) return;
        if (!ensurePopupBackendReady()) return;
        if (confirm(`‘${popup.title}’ 팝업을 삭제하시겠습니까?\n홈페이지에서도 즉시 제외됩니다.`)) {
          await deletePopup(id);
        }
      });
    });
  }

  function ensurePopupBackendReady() {
    if (!popupBackendAvailable) {
      alert('Convex 팝업 API가 아직 배포되지 않아 변경 내용을 저장할 수 없습니다.\nConvex 배포 후 다시 시도해 주세요.');
      return false;
    }
    return true;
  }

  function clearPreviewObjectUrl() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  }

  function showPopupEditorError(msg) {
    if (!popupEditorError) return;
    if (!msg) {
      popupEditorError.textContent = '';
      popupEditorError.classList.remove('visible');
    } else {
      popupEditorError.textContent = msg;
      popupEditorError.classList.add('visible');
    }
  }

  function setPopupSourceMode(mode) {
    popupSourceMode = mode;
    if (popupSourceTabUpload) popupSourceTabUpload.classList.toggle('active', mode === 'upload');
    if (popupSourceTabUrl) popupSourceTabUrl.classList.toggle('active', mode === 'url');
    if (popupUploadPane) popupUploadPane.style.display = mode === 'upload' ? 'block' : 'none';
    if (popupUrlPane) popupUrlPane.style.display = mode === 'url' ? 'block' : 'none';
    updatePopupEditorPreview();
  }

  function updatePopupEditorPreview() {
    if (!popupEditorPreviewImg || !popupEditorPreviewPlaceholder) return;

    let previewSrc = '';
    if (popupSourceMode === 'upload' && selectedPopupFile) {
      clearPreviewObjectUrl();
      previewObjectUrl = URL.createObjectURL(selectedPopupFile);
      previewSrc = previewObjectUrl;
    } else if (popupSourceMode === 'url') {
      const urlVal = (popupImageUrlInput?.value || '').trim();
      if (isSafeDisplayUrl(urlVal)) previewSrc = urlVal;
    } else if (editingPopupId) {
      const editing = activePopups.find(p => p._id === editingPopupId);
      if (editing && isSafeDisplayUrl(editing.imageUrl)) {
        previewSrc = editing.imageUrl;
      }
    }

    if (previewSrc) {
      popupEditorPreviewImg.src = previewSrc;
      popupEditorPreviewImg.classList.add('visible');
      popupEditorPreviewPlaceholder.style.display = 'none';
    } else {
      popupEditorPreviewImg.removeAttribute('src');
      popupEditorPreviewImg.classList.remove('visible');
      popupEditorPreviewPlaceholder.style.display = 'block';
    }

    if (popupPreviewBadge) {
      const activeCount = activePopups.filter(p => p.isActive).length;
      const totalPreview = editingPopupId ? Math.max(activeCount, 1) : activeCount + 1;
      popupPreviewBadge.textContent = `1 / ${totalPreview}`;
    }

    if (popupPreviewLinkHint) {
      const linkVal = (popupLinkUrlInput?.value || '').trim();
      popupPreviewLinkHint.textContent = linkVal
        ? `클릭 시 이동: ${linkVal}`
        : '클릭 링크 없음 (이미지 전용 팝업)';
    }
  }

  function openPopupEditor(popup = null) {
    if (!popupEditorModal) return;
    editingPopupId = popup ? popup._id : null;
    selectedPopupFile = null;
    clearPreviewObjectUrl();
    showPopupEditorError('');
    if (popupFileInput) popupFileInput.value = '';
    if (popupUploadFilename) popupUploadFilename.textContent = '';

    if (popup) {
      if (popupEditorTitle) popupEditorTitle.textContent = '팝업 수정';
      if (savePopupBtn) savePopupBtn.textContent = '수정 저장';
      if (popupTitleInput) popupTitleInput.value = popup.title || '';
      if (popupImageUrlInput) popupImageUrlInput.value = popup.storageId ? '' : (popup.imageUrl || '');
      if (popupLinkUrlInput) popupLinkUrlInput.value = popup.linkUrl || '';
      if (popupLinkTitleInput) popupLinkTitleInput.value = popup.linkTitle || '';
      if (popupIsActiveInput) popupIsActiveInput.checked = Boolean(popup.isActive);
      setPopupSourceMode(popup.storageId ? 'upload' : 'url');
      if (popup.storageId && popupUploadFilename) {
        popupUploadFilename.textContent = '현재 업로드된 이미지 유지 중 (새 파일 선택 시 교체)';
      }
    } else {
      if (popupEditorTitle) popupEditorTitle.textContent = '새 팝업 등록';
      if (savePopupBtn) savePopupBtn.textContent = '팝업 저장';
      if (popupTitleInput) popupTitleInput.value = '';
      if (popupImageUrlInput) popupImageUrlInput.value = '';
      if (popupLinkUrlInput) popupLinkUrlInput.value = '';
      if (popupLinkTitleInput) popupLinkTitleInput.value = '';
      if (popupIsActiveInput) popupIsActiveInput.checked = true;
      setPopupSourceMode('upload');
    }

    updatePopupEditorPreview();
    popupEditorModal.classList.add('active');
  }

  function closePopupEditor() {
    if (!popupEditorModal) return;
    popupEditorModal.classList.remove('active');
    clearPreviewObjectUrl();
    selectedPopupFile = null;
    editingPopupId = null;
    showPopupEditorError('');
  }

  function openPopupFullPreview(popup) {
    if (!popupPreviewModal || !popupFullPreviewImg) return;
    if (!isSafeDisplayUrl(popup.imageUrl)) return;
    popupFullPreviewImg.src = popup.imageUrl;
    if (popupFullPreviewTitle) popupFullPreviewTitle.textContent = popup.title || '';
    if (popupFullPreviewMeta) {
      popupFullPreviewMeta.textContent = popup.linkUrl
        ? `링크: ${popup.linkUrl}`
        : (popup.isActive ? '노출중' : '숨김');
    }
    popupPreviewModal.classList.add('active');
  }

  function closePopupFullPreview() {
    if (popupPreviewModal) popupPreviewModal.classList.remove('active');
  }

  function handleSelectedPopupFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showPopupEditorError('이미지 파일(PNG, JPG, WEBP, GIF 등)만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showPopupEditorError('이미지 파일 크기는 최대 10MB 이하만 가능합니다.');
      return;
    }
    showPopupEditorError('');
    selectedPopupFile = file;
    if (popupUploadFilename) {
      const sizeKb = Math.round(file.size / 1024);
      const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)}MB` : `${sizeKb}KB`;
      popupUploadFilename.textContent = `선택됨: ${file.name} (${sizeLabel})`;
    }
    updatePopupEditorPreview();
  }

  async function uploadPopupImageToConvex(file) {
    const urlRes = await fetch(`${CONVEX_SITE_URL}/generatePopupUploadUrl`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    const urlData = await urlRes.json().catch(() => ({}));
    if (!urlRes.ok || !urlData.uploadUrl) {
      throw new Error(urlData.message || '이미지 업로드 URL 발급에 실패했습니다.');
    }

    const uploadRes = await fetch(urlData.uploadUrl, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file
    });
    if (!uploadRes.ok) {
      throw new Error('이미지 파일 업로드에 실패했습니다.');
    }
    const uploadResult = await uploadRes.json();
    if (!uploadResult.storageId) {
      throw new Error('업로드된 파일 ID를 받지 못했습니다.');
    }
    return uploadResult.storageId;
  }

  async function savePopupForm(e) {
    e.preventDefault();
    if (popupSubmitting) return;
    showPopupEditorError('');

    if (!ensurePopupBackendReady()) return;

    const title = (popupTitleInput?.value || '').trim();
    const linkUrl = (popupLinkUrlInput?.value || '').trim();
    const linkTitle = (popupLinkTitleInput?.value || '').trim();
    const isActive = Boolean(popupIsActiveInput?.checked);

    if (!title) {
      showPopupEditorError('팝업 제목을 입력해 주세요.');
      return;
    }
    if (linkUrl && !isSafeDisplayUrl(linkUrl, true)) {
      showPopupEditorError('링크는 https://, http://, sms:, tel:, mailto:, /, # 형식만 사용할 수 있습니다.');
      return;
    }

    const existing = editingPopupId ? activePopups.find(p => p._id === editingPopupId) : null;

    if (popupSourceMode === 'upload') {
      if (!selectedPopupFile && !(existing && existing.storageId)) {
        showPopupEditorError('업로드할 이미지 파일을 선택해 주세요. (또는 이미지 URL 입력 탭을 사용하세요.)');
        return;
      }
    } else {
      const imageUrl = (popupImageUrlInput?.value || '').trim();
      if (!isSafeDisplayUrl(imageUrl)) {
        showPopupEditorError('유효한 이미지 URL(https://...)을 입력해 주세요.');
        return;
      }
    }

    popupSubmitting = true;
    const originalBtnText = savePopupBtn ? savePopupBtn.textContent : '팝업 저장';
    if (savePopupBtn) {
      savePopupBtn.disabled = true;
      savePopupBtn.textContent = selectedPopupFile ? '이미지 업로드 중...' : '저장 중...';
    }

    try {
      let storageId = undefined;
      let imageUrl = undefined;
      let clearStorage = false;

      if (popupSourceMode === 'upload' && selectedPopupFile) {
        storageId = await uploadPopupImageToConvex(selectedPopupFile);
      } else if (popupSourceMode === 'url') {
        imageUrl = (popupImageUrlInput?.value || '').trim();
        if (existing && existing.storageId) {
          clearStorage = true;
        }
      }

      if (editingPopupId) {
        const res = await fetch(`${CONVEX_SITE_URL}/updatePopup`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingPopupId,
            title,
            imageUrl,
            storageId,
            clearStorage,
            linkUrl,
            linkTitle,
            isActive
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || '팝업 수정에 실패했습니다.');
        }
      } else {
        const res = await fetch(`${CONVEX_SITE_URL}/createPopup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            imageUrl,
            storageId,
            linkUrl,
            linkTitle,
            isActive
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || '팝업 등록에 실패했습니다.');
        }
      }

      closePopupEditor();
      await fetchPopups();
      renderPopups();
    } catch (err) {
      console.error('Save popup failed:', err);
      showPopupEditorError(err.message || '저장 중 오류가 발생했습니다.');
    } finally {
      popupSubmitting = false;
      if (savePopupBtn) {
        savePopupBtn.disabled = false;
        savePopupBtn.textContent = originalBtnText;
      }
    }
  }

  async function togglePopupActiveState(id, isActive) {
    if (!ensurePopupBackendReady()) return;
    try {
      const res = await fetch(`${CONVEX_SITE_URL}/togglePopupActive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || '노출 상태 변경에 실패했습니다.');
      }
      await fetchPopups();
      renderPopups();
    } catch (e) {
      alert(e.message || '노출 상태 변경 중 오류가 발생했습니다.');
    }
  }

  async function movePopupOrder(id, dir) {
    if (!ensurePopupBackendReady()) return;
    const idx = activePopups.findIndex(p => p._id === id);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= activePopups.length) return;

    const reordered = [...activePopups];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, item);

    try {
      const res = await fetch(`${CONVEX_SITE_URL}/reorderPopups`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map(p => p._id) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || '순서 변경에 실패했습니다.');
      }
      await fetchPopups();
      renderPopups();
    } catch (e) {
      alert(e.message || '순서 변경 중 오류가 발생했습니다.');
    }
  }

  async function deletePopup(id) {
    try {
      const res = await fetch(`${CONVEX_SITE_URL}/deletePopup`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || '팝업 삭제에 실패했습니다.');
      }
      await fetchPopups();
      renderPopups();
    } catch (e) {
      alert(e.message || '팝업 삭제 중 오류가 발생했습니다.');
    }
  }

  if (openNewPopupModalBtn) {
    openNewPopupModalBtn.addEventListener('click', () => openPopupEditor(null));
  }
  if (closePopupEditorBtn) {
    closePopupEditorBtn.addEventListener('click', closePopupEditor);
  }
  if (cancelPopupEditorBtn) {
    cancelPopupEditorBtn.addEventListener('click', closePopupEditor);
  }
  if (popupEditorModal) {
    popupEditorModal.addEventListener('click', (e) => {
      if (e.target === popupEditorModal) closePopupEditor();
    });
  }
  if (popupSourceTabUpload) {
    popupSourceTabUpload.addEventListener('click', () => setPopupSourceMode('upload'));
  }
  if (popupSourceTabUrl) {
    popupSourceTabUrl.addEventListener('click', () => setPopupSourceMode('url'));
  }
  if (popupUploadZone && popupFileInput) {
    popupUploadZone.addEventListener('click', () => popupFileInput.click());
    popupUploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      popupUploadZone.classList.add('dragover');
    });
    popupUploadZone.addEventListener('dragleave', () => {
      popupUploadZone.classList.remove('dragover');
    });
    popupUploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      popupUploadZone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleSelectedPopupFile(file);
    });
    popupFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleSelectedPopupFile(file);
    });
  }
  if (popupImageUrlInput) {
    popupImageUrlInput.addEventListener('input', updatePopupEditorPreview);
  }
  if (popupLinkUrlInput) {
    popupLinkUrlInput.addEventListener('input', updatePopupEditorPreview);
  }
  if (popupEditorForm) {
    popupEditorForm.addEventListener('submit', savePopupForm);
  }
  if (closePopupPreviewBtn) {
    closePopupPreviewBtn.addEventListener('click', closePopupFullPreview);
  }
  if (popupPreviewModal) {
    popupPreviewModal.addEventListener('click', (e) => {
      if (e.target === popupPreviewModal) closePopupFullPreview();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (popupPreviewModal && popupPreviewModal.classList.contains('active')) {
        closePopupFullPreview();
      } else if (popupEditorModal && popupEditorModal.classList.contains('active')) {
        closePopupEditor();
      }
    }
  });

  // Change Password Form
  pwdChangeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const currPwd = document.getElementById('currPwd').value.trim();
    const newPwd = document.getElementById('newPwd').value.trim();
    const confirmPwd = document.getElementById('confirmPwd').value.trim();
    const storedPwd = localStorage.getItem('pampas_admin_password');

    if (currPwd !== storedPwd) {
      alert('현재 비밀번호가 일치하지 않습니다.');
      return;
    }

    if (newPwd !== confirmPwd) {
      alert('새 비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    if (newPwd.length < 4) {
      alert('비밀번호는 최소 4자 이상이어야 합니다.');
      return;
    }

    localStorage.setItem('pampas_admin_password', newPwd);
    alert('비밀번호가 성공적으로 변경되었습니다.');
    pwdChangeForm.reset();
    switchTab('list');
  });

  function escapeHtml(text) {
    if (!text) return '';
    return text.toString()
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
