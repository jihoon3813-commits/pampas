/* -------------------------------------------------------------
 * HDONE Mobile App & Capacitor Native Integration Layer
 * - Mobile Bottom Dock
 * - MY Membership (Digital Card, Consult/Inquiry History, Account Deletion)
 * - Notification Center & FCM Push Registration
 * - Offline Screen Overlay
 * - Pull-to-Refresh
 * - Android Native Back Button, Status Bar, Splash Screen, Share, Browser
 * ------------------------------------------------------------- */

import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { PushNotifications } from '@capacitor/push-notifications';
import { Browser } from '@capacitor/browser';

const LOCAL_NOTIFS_KEY = 'hdone_local_notifications';
const PUSH_PREF_KEY = 'hdone_push_enabled';
const SHARE_URL = 'https://hdone.co.kr';

function initMobileApp() {
  const bridge = window.__hdoneApp;
  if (!bridge) return;

  const isNative = Capacitor.isNativePlatform();
  if (isNative) {
    document.body.classList.add('is-native-app');
    document.body.classList.add(`platform-${Capacitor.getPlatform()}`);
  }

  // DOM References
  const dock = document.getElementById('mobileBottomDock');
  const dockItems = dock ? Array.from(dock.querySelectorAll('.dock-item')) : [];
  const dockNotifBadge = document.getElementById('dockNotifBadge');
  const dockMyLabel = document.getElementById('dockMyLabel');

  const myPageModal = document.getElementById('myPageModal');
  const closeMyPageModalBtn = document.getElementById('closeMyPageModal');
  const myPageTabBtns = document.querySelectorAll('.mypage-tab-btn');
  const myPanelConsultations = document.getElementById('myPanelConsultations');
  const myPanelInquiries = document.getElementById('myPanelInquiries');
  const myPanelSettings = document.getElementById('myPanelSettings');
  const myConsultationsList = document.getElementById('myConsultationsList');
  const myInquiriesList = document.getElementById('myInquiriesList');
  const myConsultCount = document.getElementById('myConsultCount');
  const myInquiryCount = document.getElementById('myInquiryCount');
  const myPageNewConsultBtn = document.getElementById('myPageNewConsultBtn');
  const myPageNewInquiryBtn = document.getElementById('myPageNewInquiryBtn');
  const myPageShareBtn = document.getElementById('myPageShareBtn');
  const myPageLogoutBtn = document.getElementById('myPageLogoutBtn');
  const openDeleteAccountBtn = document.getElementById('openDeleteAccountBtn');
  const pushToggleCheckbox = document.getElementById('pushToggleCheckbox');

  const deleteAccountModal = document.getElementById('deleteAccountModal');
  const closeDeleteAccountModalBtn = document.getElementById('closeDeleteAccountModal');
  const cancelDeleteAccountBtn = document.getElementById('cancelDeleteAccountBtn');
  const deleteAccountForm = document.getElementById('deleteAccountForm');
  const deleteAccountPassword = document.getElementById('deleteAccountPassword');
  const confirmDeleteAccountBtn = document.getElementById('confirmDeleteAccountBtn');

  const notificationModal = document.getElementById('notificationModal');
  const closeNotificationModalBtn = document.getElementById('closeNotificationModal');
  const notificationList = document.getElementById('notificationList');
  const markAllReadBtn = document.getElementById('markAllReadBtn');

  const offlineOverlay = document.getElementById('offlineOverlay');
  const retryNetworkBtn = document.getElementById('retryNetworkBtn');

  const ptrIndicator = document.getElementById('ptrIndicator');

  const headerUserName = document.getElementById('headerUserName');
  const mobileUserName = document.getElementById('mobileUserName');

  // ==========================================
  // 1. Native StatusBar, SplashScreen & Exit Hook
  // ==========================================
  if (isNative) {
    StatusBar.setBackgroundColor({ color: '#000F26' }).catch(() => {});
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    setTimeout(() => {
      SplashScreen.hide().catch(() => {});
    }, 300);

    window.__hdoneExitNativeApp = () => {
      CapApp.exitApp();
    };
  }

  // ==========================================
  // 2. Network / Offline Detection Overlay
  // ==========================================
  const setOfflineState = (isOffline) => {
    if (!offlineOverlay) return;
    if (isOffline) {
      offlineOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    } else {
      offlineOverlay.classList.remove('active');
      bridge.syncBodyOverflow();
    }
  };

  setOfflineState(!navigator.onLine);
  window.addEventListener('offline', () => setOfflineState(true));
  window.addEventListener('online', () => {
    setOfflineState(false);
    refreshNotifications();
  });

  if (isNative) {
    Network.getStatus()
      .then((status) => setOfflineState(!status.connected))
      .catch(() => {});
    Network.addListener('networkStatusChange', (status) => {
      setOfflineState(!status.connected);
      if (status.connected) refreshNotifications();
    });
  }

  if (retryNetworkBtn) {
    retryNetworkBtn.addEventListener('click', async () => {
      let connected = navigator.onLine;
      if (isNative) {
        try {
          const status = await Network.getStatus();
          connected = status.connected;
        } catch (_) {}
      }
      if (connected) {
        setOfflineState(false);
        refreshNotifications();
      } else {
        retryNetworkBtn.textContent = '연결 상태를 다시 확인해 주세요';
        setTimeout(() => {
          retryNetworkBtn.textContent = '다시 연결 시도';
        }, 1600);
      }
    });
  }

  // ==========================================
  // 3. Helper Utilities (Member Number, Local Notifications)
  // ==========================================
  const generateMemberNo = (user) => {
    const seed = (user?.email || user?.id || 'HDONE').toString();
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 100000000;
    }
    const digits = String(Math.abs(hash)).padStart(8, '0');
    return `HD-${digits.slice(0, 4)}-${digits.slice(4, 8)}`;
  };

  const getLocalNotifications = () => {
    try {
      const raw = localStorage.getItem(LOCAL_NOTIFS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  };

  const saveLocalNotifications = (list) => {
    try {
      localStorage.setItem(LOCAL_NOTIFS_KEY, JSON.stringify(list.slice(0, 50)));
    } catch (_) {}
  };

  const addLocalNotification = (title, body, type = 'system') => {
    const list = getLocalNotifications();
    list.unshift({
      id: `local_${Date.now()}`,
      title,
      body,
      type,
      isRead: false,
      createdAt: new Date().toLocaleString()
    });
    saveLocalNotifications(list);
    updateNotifBadge(list);
  };

  const ensureWelcomeNotification = () => {
    const list = getLocalNotifications();
    if (list.length === 0) {
      saveLocalNotifications([
        {
          id: 'welcome_hdone',
          title: 'HDONE 모바일 멤버십에 오신 것을 환영합니다',
          body: '여행, 웨딩, 가족케어, 반려동물 장례까지 프리미엄 라이프 혜택을 간편하게 신청하고 진행 현황을 확인해 보세요.',
          type: 'system',
          isRead: false,
          createdAt: new Date().toLocaleDateString()
        }
      ]);
    }
  };

  const updateNotifBadge = (list) => {
    if (!dockNotifBadge) return;
    const unread = (list || []).filter((n) => !n.isRead).length;
    if (unread > 0) {
      dockNotifBadge.textContent = unread > 9 ? '9+' : String(unread);
      dockNotifBadge.style.display = 'inline-flex';
    } else {
      dockNotifBadge.style.display = 'none';
    }
  };

  const renderStatusBadgeClass = (status) => {
    if (!status) return '';
    if (status.includes('완료')) return 'status-done';
    if (status.includes('진행') || status.includes('처리')) return 'status-progress';
    return '';
  };

  // ==========================================
  // 4. MY Membership Modal & Records
  // ==========================================
  const switchMyPageTab = (tabName) => {
    myPageTabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mypage-tab') === tabName);
    });
    if (myPanelConsultations) myPanelConsultations.classList.toggle('active', tabName === 'consultations');
    if (myPanelInquiries) myPanelInquiries.classList.toggle('active', tabName === 'inquiries');
    if (myPanelSettings) myPanelSettings.classList.toggle('active', tabName === 'settings');
  };

  myPageTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchMyPageTab(btn.getAttribute('data-mypage-tab'));
    });
  });

  const renderMyRecords = (consultations, inquiries) => {
    const esc = bridge.escapeHtml;
    if (myConsultCount) myConsultCount.textContent = String(consultations.length);
    if (myInquiryCount) myInquiryCount.textContent = String(inquiries.length);

    if (myConsultationsList) {
      if (consultations.length === 0) {
        myConsultationsList.innerHTML = '<div class="mypage-empty">신청하신 상담 내역이 아직 없습니다.</div>';
      } else {
        myConsultationsList.innerHTML = consultations
          .map(
            (item) => `
          <div class="record-card">
            <div class="record-top">
              <span class="record-title">${esc(item.interestBenefit || '멤버십 상담')}</span>
              <span class="record-status ${renderStatusBadgeClass(item.status)}">${esc(item.status || '대기중')}</span>
            </div>
            <div class="record-body">희망 시간: ${esc(item.consultTime || '-')} · 연락처: ${esc(item.userPhone || '-')}</div>
            <div class="record-date">접수일시: ${esc(item.date || '-')}</div>
          </div>`
          )
          .join('');
      }
    }

    if (myInquiriesList) {
      if (inquiries.length === 0) {
        myInquiriesList.innerHTML = '<div class="mypage-empty">등록하신 1:1 문의 내역이 아직 없습니다.</div>';
      } else {
        myInquiriesList.innerHTML = inquiries
          .map(
            (item) => `
          <div class="record-card">
            <div class="record-top">
              <span class="record-title">1:1 문의</span>
              <span class="record-status ${renderStatusBadgeClass(item.status)}">${esc(item.status || '대기중')}</span>
            </div>
            <div class="record-body">${esc(item.message || '')}</div>
            <div class="record-date">접수일시: ${esc(item.date || '-')}</div>
          </div>`
          )
          .join('');
      }
    }
  };

  const loadMyRecords = async () => {
    const user = bridge.getAuthUser();
    if (!user) return;

    const normalizedUserPhone = (user.phone || '').replace(/[^0-9]/g, '');
    const localConsults = JSON.parse(localStorage.getItem('pampas_consultations') || '[]').filter((c) => {
      const p = (c.userPhone || '').replace(/[^0-9]/g, '');
      return !normalizedUserPhone || p === normalizedUserPhone || c.userName === user.name;
    });
    const localInquiries = JSON.parse(localStorage.getItem('pampas_inquiries') || '[]').filter((i) => {
      const p = (i.userPhone || '').replace(/[^0-9]/g, '');
      return !normalizedUserPhone || p === normalizedUserPhone || i.userName === user.name;
    });

    renderMyRecords(localConsults.slice().reverse(), localInquiries.slice().reverse());

    try {
      const res = await bridge.postToConvex('/getMyRecords', {
        phone: user.phone || '',
        name: user.name || ''
      });
      if (res && res.success) {
        const remoteConsults = Array.isArray(res.consultations) ? res.consultations : [];
        const remoteInquiries = Array.isArray(res.inquiries) ? res.inquiries : [];
        if (remoteConsults.length > 0 || remoteInquiries.length > 0) {
          renderMyRecords(remoteConsults, remoteInquiries);
        }
      }
    } catch (err) {
      console.warn('My records sync notice:', err);
    }
  };

  const openMyPageModal = (defaultTab = 'consultations') => {
    const user = bridge.getAuthUser();
    if (!user) {
      bridge.openAuthModal('login', '로그인 후 MY 멤버십 및 상담 내역을 확인하실 수 있습니다.');
      return;
    }

    const dmcUserName = document.getElementById('dmcUserName');
    const dmcUserEmail = document.getElementById('dmcUserEmail');
    const dmcMemberNo = document.getElementById('dmcMemberNo');
    const dmcUserPhone = document.getElementById('dmcUserPhone');
    const dmcTier = document.getElementById('dmcTier');

    if (dmcUserName) dmcUserName.textContent = `${user.name || '회원'}님`;
    if (dmcUserEmail) dmcUserEmail.textContent = user.email || '-';
    if (dmcMemberNo) dmcMemberNo.textContent = generateMemberNo(user);
    if (dmcUserPhone) dmcUserPhone.textContent = user.phone ? `연락처 ${user.phone}` : '연락처 미등록';
    if (dmcTier) dmcTier.textContent = user.email === 'guest' ? 'GUEST PREVIEW' : 'PREMIUM LIFE MEMBER';

    if (pushToggleCheckbox) {
      const isGuest = user.email === 'guest';
      pushToggleCheckbox.disabled = isGuest;
      const savedPref = localStorage.getItem(PUSH_PREF_KEY);
      pushToggleCheckbox.checked = !isGuest && savedPref !== 'false';
    }

    switchMyPageTab(defaultTab);
    if (myPageModal) {
      myPageModal.classList.add('active');
      bridge.registerOverlayOpen('myPageModal');
    }
    setActiveDock('mypage');
    loadMyRecords();
  };

  const closeMyPageModal = () => {
    if (myPageModal) bridge.closeOverlayById('myPageModal');
  };

  if (closeMyPageModalBtn) closeMyPageModalBtn.addEventListener('click', closeMyPageModal);
  if (myPageModal) {
    myPageModal.addEventListener('click', (e) => {
      if (e.target === myPageModal) closeMyPageModal();
    });
  }

  if (myPageNewConsultBtn) {
    myPageNewConsultBtn.addEventListener('click', () => {
      closeMyPageModal();
      bridge.openConsultModal();
    });
  }

  if (myPageNewInquiryBtn) {
    myPageNewInquiryBtn.addEventListener('click', () => {
      closeMyPageModal();
      bridge.openInquiryModal();
    });
  }

  if (myPageLogoutBtn) {
    myPageLogoutBtn.addEventListener('click', () => {
      closeMyPageModal();
      bridge.handleLogout();
    });
  }

  if (headerUserName) {
    headerUserName.setAttribute('title', 'MY 멤버십 열기');
    headerUserName.addEventListener('click', () => openMyPageModal('consultations'));
  }
  if (mobileUserName) {
    mobileUserName.addEventListener('click', () => {
      bridge.closeOverlayById('navMenu');
      openMyPageModal('consultations');
    });
  }

  // ==========================================
  // 5. Account Deletion Modal (Google Play Required)
  // ==========================================
  const openDeleteAccountModal = () => {
    const user = bridge.getAuthUser();
    if (!user) return;
    if (user.email === 'guest') {
      window.showCustomAlert('안내', '<p>체험용 게스트 계정은 탈퇴할 수 없습니다. 일반 회원가입 계정으로 이용해 주세요.</p>');
      return;
    }
    if (deleteAccountForm) deleteAccountForm.reset();
    if (deleteAccountModal) {
      deleteAccountModal.classList.add('active');
      bridge.registerOverlayOpen('deleteAccountModal');
    }
  };

  const closeDeleteAccountModal = () => {
    if (deleteAccountModal) bridge.closeOverlayById('deleteAccountModal');
  };

  if (openDeleteAccountBtn) openDeleteAccountBtn.addEventListener('click', openDeleteAccountModal);
  if (closeDeleteAccountModalBtn) closeDeleteAccountModalBtn.addEventListener('click', closeDeleteAccountModal);
  if (cancelDeleteAccountBtn) cancelDeleteAccountBtn.addEventListener('click', closeDeleteAccountModal);
  if (deleteAccountModal) {
    deleteAccountModal.addEventListener('click', (e) => {
      if (e.target === deleteAccountModal) closeDeleteAccountModal();
    });
  }

  if (deleteAccountForm) {
    deleteAccountForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = bridge.getAuthUser();
      if (!user) return;

      const password = deleteAccountPassword ? deleteAccountPassword.value : '';
      if (!password) return;

      if (confirmDeleteAccountBtn) {
        confirmDeleteAccountBtn.disabled = true;
        confirmDeleteAccountBtn.textContent = '삭제 처리 중...';
      }

      try {
        const res = await bridge.postToConvex('/deleteAccount', {
          email: user.email,
          password
        });

        if (res && res.success) {
          // Remove from local cache as well
          try {
            const localUsers = JSON.parse(localStorage.getItem('hdone_local_users') || '[]');
            const filtered = localUsers.filter((u) => (u.email || '').toLowerCase() !== (user.email || '').toLowerCase());
            localStorage.setItem('hdone_local_users', JSON.stringify(filtered));
          } catch (_) {}

          closeDeleteAccountModal();
          closeMyPageModal();
          bridge.clearAuthUser();
          bridge.updateAuthUI();
          window.showCustomAlert('회원탈퇴 완료', '<p>계정 및 모든 개인정보가 안전하게 영구 삭제되었습니다.<br>그동안 HDONE을 이용해 주셔서 감사합니다.</p>');
        } else {
          window.showCustomAlert('회원탈퇴 실패', `<p>${bridge.escapeHtml((res && res.message) || '비밀번호가 일치하지 않습니다.')}</p>`);
        }
      } catch (err) {
        console.error('Account deletion error:', err);
        window.showCustomAlert('오류 안내', '<p>서버 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.</p>');
      } finally {
        if (confirmDeleteAccountBtn) {
          confirmDeleteAccountBtn.disabled = false;
          confirmDeleteAccountBtn.textContent = '영구 탈퇴';
        }
      }
    });
  }

  // ==========================================
  // 6. Native Share (Capacitor Share / Web Share / Clipboard)
  // ==========================================
  const shareMembership = async () => {
    const shareData = {
      title: 'HDONE | 프리미엄 라이프 케어 멤버십',
      text: '여행, 웨딩, 가족케어, 반려동물 장례까지! HDONE 프리미엄 라이프 케어 멤버십 혜택을 확인해 보세요.',
      url: SHARE_URL
    };

    try {
      if (isNative) {
        await Share.share({
          title: shareData.title,
          text: shareData.text,
          url: shareData.url,
          dialogTitle: 'HDONE 멤버십 공유하기'
        });
        return;
      }
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        window.showCustomAlert('공유 링크 복사 완료', '<p>HDONE 멤버십 소개 링크가 클립보드에 복사되었습니다.</p>');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      console.warn('Share fallback:', err);
    }
    window.showCustomAlert('공유 안내', `<p>아래 주소를 복사하여 지인에게 공유해 보세요.<br><strong>${SHARE_URL}</strong></p>`);
  };

  if (myPageShareBtn) myPageShareBtn.addEventListener('click', shareMembership);

  // ==========================================
  // 7. Notifications Center & Push Notifications (FCM)
  // ==========================================
  const renderNotifications = (list) => {
    const esc = bridge.escapeHtml;
    updateNotifBadge(list);
    if (!notificationList) return;
    if (!list || list.length === 0) {
      notificationList.innerHTML = '<div class="mypage-empty">새로운 알림이 없습니다.</div>';
      return;
    }
    notificationList.innerHTML = list
      .map(
        (n) => `
      <div class="record-card ${n.isRead ? '' : 'unread'}">
        <div class="record-top">
          <span class="record-title">${esc(n.title)}</span>
          ${n.isRead ? '' : '<span class="record-status status-progress">NEW</span>'}
        </div>
        <div class="record-body">${esc(n.body)}</div>
        <div class="record-date">${esc(n.createdAt || '')}</div>
      </div>`
      )
      .join('');
  };

  const refreshNotifications = async () => {
    ensureWelcomeNotification();
    const localList = getLocalNotifications();
    const user = bridge.getAuthUser();

    if (!user || !user.email) {
      renderNotifications(localList);
      return;
    }

    try {
      const res = await bridge.postToConvex('/getNotifications', { email: user.email });
      if (res && res.success && Array.isArray(res.notifications) && res.notifications.length > 0) {
        const merged = [...res.notifications, ...localList];
        renderNotifications(merged);
        return;
      }
    } catch (_) {}
    renderNotifications(localList);
  };

  const openNotificationModal = () => {
    if (notificationModal) {
      notificationModal.classList.add('active');
      bridge.registerOverlayOpen('notificationModal');
    }
    setActiveDock('notifications');
    refreshNotifications();
  };

  const closeNotificationModal = () => {
    if (notificationModal) bridge.closeOverlayById('notificationModal');
  };

  if (closeNotificationModalBtn) closeNotificationModalBtn.addEventListener('click', closeNotificationModal);
  if (notificationModal) {
    notificationModal.addEventListener('click', (e) => {
      if (e.target === notificationModal) closeNotificationModal();
    });
  }

  if (markAllReadBtn) {
    markAllReadBtn.addEventListener('click', async () => {
      const list = getLocalNotifications().map((n) => ({ ...n, isRead: true }));
      saveLocalNotifications(list);
      const user = bridge.getAuthUser();
      if (user && user.email) {
        bridge.postToConvex('/markAllNotificationsRead', { email: user.email }).catch(() => {});
      }
      renderNotifications(list);
    });
  }

  // Record in-app notification when user submits consultation or inquiry
  window.addEventListener('hdone:record-saved', (e) => {
    const detail = e.detail || {};
    const user = bridge.getAuthUser();
    const title = detail.type === 'consultation' ? '멤버십 상담 신청 접수 완료' : '1:1 문의 접수 완료';
    const body =
      detail.type === 'consultation'
        ? `[${detail.payload?.interestBenefit || '상담'}] 신청이 접수되었습니다. 전담 매니저가 곧 연락드리겠습니다.`
        : '1:1 문의가 정상적으로 접수되었습니다. 확인 후 빠르게 답변드리겠습니다.';

    addLocalNotification(title, body, detail.type || 'system');
    if (user && user.email) {
      bridge
        .postToConvex('/createNotification', {
          email: user.email,
          title,
          body,
          type: detail.type || 'system'
        })
        .catch(() => {});
    }
  });

  // FCM Push Notification Registration (Native Android/iOS)
  const FCM_TOKEN_KEY = 'hdone_fcm_token';

  const syncPushTokenToServer = (tokenValue) => {
    const token = tokenValue || localStorage.getItem(FCM_TOKEN_KEY);
    if (!token) return;
    const user = bridge.getAuthUser();
    if (!user || user.email === 'guest') return;
    bridge
      .postToConvex('/registerPushToken', {
        email: user.email,
        token,
        platform: Capacitor.getPlatform()
      })
      .catch((err) => {
        console.warn('Push token sync notice:', err);
      });
  };

  const registerNativePush = async () => {
    if (!isNative) return;
    const user = bridge.getAuthUser();
    if (!user || user.email === 'guest') return;
    if (localStorage.getItem(PUSH_PREF_KEY) === 'false') return;
    try {
      if (Capacitor.getPlatform() === 'android') {
        await PushNotifications.createChannel({
          id: 'hdone_general',
          name: 'HDONE 멤버십 알림',
          description: '상담 진행 현황, 1:1 문의 답변 및 멤버십 혜택 알림',
          importance: 4,
          visibility: 1,
          vibration: true
        }).catch(() => {});
      }

      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === 'prompt') {
        perm = await PushNotifications.requestPermissions();
      }
      if (perm.receive !== 'granted') return;

      await PushNotifications.register();
    } catch (err) {
      console.warn('Push registration notice:', err);
    }
  };

  const unregisterNativePush = async () => {
    if (!isNative) return;
    try {
      if (typeof PushNotifications.unregister === 'function') {
        await PushNotifications.unregister();
      }
    } catch (_) {}
  };

  if (isNative) {
    PushNotifications.addListener('registration', (token) => {
      if (token && token.value) {
        try {
          localStorage.setItem(FCM_TOKEN_KEY, token.value);
        } catch (_) {}
        syncPushTokenToServer(token.value);
      }
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.error('FCM registration error:', err);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      addLocalNotification(
        notification.title || 'HDONE 알림',
        notification.body || '새로운 알림이 도착했습니다.',
        'promo'
      );
    });

    PushNotifications.addListener('pushNotificationActionPerformed', () => {
      openNotificationModal();
    });

    registerNativePush();
  }

  if (pushToggleCheckbox) {
    pushToggleCheckbox.addEventListener('change', async (e) => {
      const enabled = e.target.checked;
      localStorage.setItem(PUSH_PREF_KEY, String(enabled));
      if (enabled && isNative) {
        await registerNativePush();
      } else if (!enabled && isNative) {
        await unregisterNativePush();
      }
    });
  }

  // ==========================================
  // 8. Mobile Bottom Dock Navigation
  // ==========================================
  const setActiveDock = (action) => {
    dockItems.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-dock-action') === action);
    });
  };

  dockItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.getAttribute('data-dock-action');
      if (action === 'home') {
        setActiveDock('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (action === 'services') {
        setActiveDock('services');
        bridge.navigateToSection('#benefits');
      } else if (action === 'consult') {
        setActiveDock('consult');
        bridge.openConsultModal();
      } else if (action === 'notifications') {
        openNotificationModal();
      } else if (action === 'mypage') {
        openMyPageModal('consultations');
      }
    });
  });

  const syncDockAuthLabel = () => {
    const user = bridge.getAuthUser();
    if (dockMyLabel) {
      dockMyLabel.textContent = user ? 'MY' : '로그인';
    }
    refreshNotifications();
    if (isNative) {
      if (user && user.email !== 'guest') {
        registerNativePush();
        syncPushTokenToServer();
      } else {
        unregisterNativePush();
      }
    }
  };

  window.addEventListener('hdone:auth-changed', syncDockAuthLabel);
  syncDockAuthLabel();

  // ==========================================
  // 9. Android Hardware/Gesture Back Button (Capacitor App)
  // ==========================================
  if (isNative) {
    CapApp.addListener('backButton', () => {
      const exitModal = document.getElementById('exitConfirmModal');

      // If exit modal is already open -> exit app immediately
      if (exitModal && exitModal.classList.contains('active')) {
        CapApp.exitApp();
        return;
      }

      // Close topmost active modal/drawer
      const topOverlay = bridge.getTopActiveOverlayId();
      if (topOverlay) {
        bridge.closeOverlayById(topOverlay, { fromPopstate: true });
        return;
      }

      // If scrolled down significantly, scroll smoothly back to top first
      if (window.scrollY > 300) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveDock('home');
        return;
      }

      // Otherwise show exit confirmation modal
      if (exitModal) {
        exitModal.classList.add('active');
        bridge.syncBodyOverflow();
      } else {
        CapApp.exitApp();
      }
    });
  }

  // ==========================================
  // 10. Pull-to-Refresh (Mobile Touch at Top)
  // ==========================================
  if (ptrIndicator) {
    let startY = 0;
    let pulling = false;
    let pullDistance = 0;
    const THRESHOLD = 72;

    window.addEventListener(
      'touchstart',
      (e) => {
        if (window.scrollY <= 0 && !bridge.getTopActiveOverlayId() && e.touches.length === 1) {
          startY = e.touches[0].clientY;
          pulling = true;
          pullDistance = 0;
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchmove',
      (e) => {
        if (!pulling) return;
        const deltaY = e.touches[0].clientY - startY;
        if (deltaY > 10 && window.scrollY <= 0) {
          pullDistance = Math.min(deltaY * 0.55, 100);
          ptrIndicator.classList.add('visible');
          ptrIndicator.style.transform = `translate(-50%, ${Math.max(12, pullDistance - 24)}px)`;
          const textEl = ptrIndicator.querySelector('.ptr-text');
          if (textEl) {
            textEl.textContent = pullDistance >= THRESHOLD ? '놓아서 새로고침' : '당겨서 새로고침';
          }
        } else {
          pulling = false;
          ptrIndicator.classList.remove('visible');
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'touchend',
      async () => {
        if (!pulling) return;
        pulling = false;
        if (pullDistance >= THRESHOLD) {
          ptrIndicator.classList.add('refreshing');
          const textEl = ptrIndicator.querySelector('.ptr-text');
          if (textEl) textEl.textContent = '최신 정보 불러오는 중...';
          await refreshNotifications();
          await loadMyRecords();
          setTimeout(() => {
            ptrIndicator.classList.remove('refreshing', 'visible');
            ptrIndicator.style.transform = 'translate(-50%, -100%)';
          }, 550);
        } else {
          ptrIndicator.classList.remove('visible');
          ptrIndicator.style.transform = 'translate(-50%, -100%)';
        }
      },
      { passive: true }
    );
  }

  // ==========================================
  // 11. External Links Safe Handling in Native WebView
  // ==========================================
  if (isNative) {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      // Keep tel:, sms:, mailto:, hash links, and relative links handled natively
      if (href.startsWith('#') || href.startsWith('tel:') || href.startsWith('sms:') || href.startsWith('mailto:') || href.startsWith('./') || href.startsWith('/')) {
        return;
      }
      if (/^https?:\/\//i.test(href)) {
        e.preventDefault();
        Browser.open({ url: href }).catch(() => {
          window.open(href, '_blank', 'noopener,noreferrer');
        });
      }
    });
  }
}

if (window.__hdoneApp) {
  initMobileApp();
} else {
  window.addEventListener('hdone:app-ready', initMobileApp, { once: true });
}
