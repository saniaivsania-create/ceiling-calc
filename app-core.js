// ==========================================================================
// eMiMax потолки — ЯДРО ПРИЛОЖЕНИЯ (app-core.js)
// ==========================================================================

// --- НАСТРОЙКИ СЕРВЕРА ПОДПИСОК ---
const API_BASE_URL = "https://emimax.ru";
const TRIAL_DAYS = 7;
const SUPPORT_EMAIL = "Prilojeniea-p-k@mail.ru";

// --- КАСТОМНЫЙ PROMPT И CONFIRM (ВМЕСТО СТАНДАРТНЫХ БРАУЗЕРНЫХ) ---
let currentPromptCallback = null;
let currentConfirmCallback = null;

function showCustomPrompt(title, defaultVal, callback, isNumeric = false) {
    currentPromptCallback = callback;
    const modal = document.getElementById('customPromptModal');
    const titleEl = document.getElementById('promptTitle');
    const inputEl = document.getElementById('promptInput');
    
    if (modal && titleEl && inputEl) {
        titleEl.innerHTML = title;
        inputEl.value = defaultVal || '';
        inputEl.setAttribute('inputmode', isNumeric ? 'numeric' : 'text');
        inputEl.setAttribute('autocomplete', 'off'); 
        inputEl.style.textAlign = isNumeric ? 'center' : 'left';
        
        modal.style.display = 'flex';
        setTimeout(() => inputEl.focus(), 50);
        
        inputEl.onkeydown = function(e) {
            if (e.key === 'Enter') confirmCustomPrompt();
        };
    } else {
        let res = prompt(title.replace(/<[^>]*>?/gm, ''), defaultVal);
        if (res !== null) callback(res);
    }
}

function closeCustomPrompt() {
    const modal = document.getElementById('customPromptModal');
    if (modal) modal.style.display = 'none';
    
    if (currentPromptCallback) {
        let cb = currentPromptCallback;
        currentPromptCallback = null;
        cb(null); 
    }
}

function confirmCustomPrompt() {
    const inputEl = document.getElementById('promptInput');
    if (inputEl && currentPromptCallback) {
        let val = inputEl.value;
        let cb = currentPromptCallback; 
        currentPromptCallback = null;
        
        const modal = document.getElementById('customPromptModal');
        if (modal) modal.style.display = 'none';
        
        cb(val); 
    }
}

function showCustomConfirm(message, onConfirm) {
    currentConfirmCallback = onConfirm;
    const modal = document.getElementById('customConfirmModal');
    const msgEl = document.getElementById('confirmMessage');
    if (modal && msgEl) {
        msgEl.textContent = message;
        modal.style.display = 'flex';
    } else if (confirm(message) && typeof onConfirm === 'function') {
        onConfirm();
    }
}

function closeCustomConfirm(isConfirmed) {
    const modal = document.getElementById('customConfirmModal');
    if (modal) modal.style.display = 'none';
    const cb = currentConfirmCallback;
    currentConfirmCallback = null;
    if (isConfirmed && typeof cb === 'function') {
        cb();
    }
}

// --- УПРАВЛЕНИЕ ДЖОЙСТИКОМ (UI) ---
let isJoystickMode = false;

function openJoystickModeNow() {
    if (document.activeElement) document.activeElement.blur();
    
    isJoystickMode = true;
    if (typeof resetSketch === 'function') resetSketch();
    
    if (typeof points !== 'undefined') {
        points = [{ x: canvas.width / 2, y: canvas.height / 2, label: 'A' }];
        if (typeof isClosed !== 'undefined') isClosed = false;
        if (typeof drawSketch === 'function') drawSketch();
    }

    const panel = document.getElementById('joystickPanel');
    if (panel) {
        panel.style.display = 'flex';
        updateJoystickLabel();
        
        const inp = document.getElementById('joystickInput');
        if (inp) inp.value = '';
    }
    showToast('Режим рулетки: Введите длину и нажмите стрелку', 'success');
}

function startJoystickMode() {
    if (typeof points !== 'undefined' && points && points.length > 0) {
        showCustomConfirm('Текущий чертёж будет сброшен. Начать построение рулеткой?', openJoystickModeNow);
        return;
    }
    openJoystickModeNow();
}

function exitJoystickMode() {
    isJoystickMode = false;
    const panel = document.getElementById('joystickPanel');
    if (panel) panel.style.display = 'none';
    showToast('Выход из режима рулетки');
}

function updateJoystickLabel() {
    const labelEl = document.getElementById('joystickWallLabel');
    if (!labelEl || typeof points === 'undefined' || points.length === 0) return;
    
    let currentLabel = points[points.length - 1].label;
    let nextLabel = typeof getPointLabel === 'function' 
        ? getPointLabel(points.length) 
        : String.fromCharCode(65 + (points.length % 26));
        
    labelEl.innerText = `${currentLabel}-${nextLabel}:`;
}

// --- РЕГИСТРАЦИЯ ОФФЛАЙН РЕЖИМА (SERVICE WORKER) ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(() => console.log('Оффлайн-режим активен'))
            .catch((err) => console.log('Ошибка SW:', err));
    });
}

// --- УВЕДОМЛЕНИЯ (TOAST) ---
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast-msg ${type === 'error' ? 'toast-error' : (type === 'success' ? 'toast-success' : '')}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 250);
    }, 2600);
}

// --- УПРАВЛЕНИЕ РЕЖИМАМИ ОТОБРАЖЕНИЯ И ТЕМОЙ ---
let isTabMode = localStorage.getItem('_pz_view_mode') !== 'classic';

function applyViewMode() {
    const btn = document.getElementById('viewModeBtn');
    if (isTabMode) {
        document.body.classList.add('tab-mode');
        if (btn) btn.innerText = '📑 Вкладки';
    } else {
        document.body.classList.remove('tab-mode');
        if (btn) btn.innerText = '📜 Список';
    }
    setTimeout(() => {
        if (typeof resizeCanvas === 'function') resizeCanvas();
    }, 50);
}

function toggleViewMode() {
    isTabMode = !isTabMode;
    localStorage.setItem('_pz_view_mode', isTabMode ? 'tabs' : 'classic');
    applyViewMode();
    showToast(isTabMode ? 'Режим быстрых вкладок включён' : 'Классический длинный вид включён');
}

function switchTab(tabName) {
    if (document.activeElement) document.activeElement.blur();

    document.getElementById('tabSketch')?.classList.toggle('active', tabName === 'sketch');
    document.getElementById('tabParams')?.classList.toggle('active', tabName === 'params');
    document.getElementById('tabEstimate')?.classList.toggle('active', tabName === 'estimate');
    document.getElementById('tabSummary')?.classList.toggle('active', tabName === 'summary');
    document.getElementById('tabNote')?.classList.toggle('active', tabName === 'note');

    document.getElementById('navBtnSketch')?.classList.toggle('active', tabName === 'sketch');
    document.getElementById('navBtnParams')?.classList.toggle('active', tabName === 'params');
    document.getElementById('navBtnEstimate')?.classList.toggle('active', tabName === 'estimate');
    document.getElementById('navBtnSummary')?.classList.toggle('active', tabName === 'summary');
    document.getElementById('navBtnNote')?.classList.toggle('active', tabName === 'note');

    if (tabName === 'sketch') {
        setTimeout(() => {
            if (typeof resizeCanvas === 'function') resizeCanvas();
        }, 40);
    }
}

let isLightTheme = localStorage.getItem('_pz_theme') === 'light';

function applyTheme() {
    let themeBtn = document.getElementById('themeToggleBtn');
    if (isLightTheme) {
        document.body.classList.add('light-theme');
        if (themeBtn) themeBtn.innerText = '🌙 Ночь';
    } else {
        document.body.classList.remove('light-theme');
        if (themeBtn) themeBtn.innerText = '☀️ День';
    }
    if (typeof drawSketch === 'function') {
        drawSketch();
    }
}

function toggleTheme() {
    isLightTheme = !isLightTheme;
    localStorage.setItem('_pz_theme', isLightTheme ? 'light' : 'dark');
    applyTheme();
}

let showWallDirections = false;
function toggleDirectionsMode() {
    showWallDirections = !showWallDirections;
    const container = document.getElementById('wallsInputsContainer');
    const buildBtn = document.getElementById('buildByDirBtn');
    if (container) container.classList.toggle('show-directions', showWallDirections);
    if (buildBtn) buildBtn.style.display = showWallDirections ? 'flex' : 'none';
    showToast(showWallDirections ? 'Показаны направления стен' : 'Компактный режим длин');
}

function stepValue(inputId, delta, minVal, maxVal) {
    const el = document.getElementById(inputId);
    if (!el) return;
    let current = parseFloat(el.value) || 0;
    let next = Math.round((current + delta) * 100) / 100;
    if (minVal !== undefined) next = Math.max(minVal, next);
    if (maxVal !== undefined) next = Math.min(maxVal, next);
    el.value = next;
    syncCurrentRoomState();
}

// ==========================================================================
// ПОДПИСКА eMiMax, 7-ДНЕВНЫЙ ТРИАЛ, ОФФЛАЙН-КЭШ И СЕРВЕР ЮKASSA
// ==========================================================================
const SECRET_SALT = "EMIMAX_2026_MAX_SUB";
const CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000; // 5 минут

function setCookie(name, val) {
    document.cookie = `${name}=${encodeURIComponent(String(val))}; max-age=315360000; path=/; SameSite=Lax`;
}

function getCookie(name) {
    let matches = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return matches ? decodeURIComponent(matches[1]) : null;
}

function sanitizeDeviceId(rawId) {
    const cleaned = String(rawId || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    return /^[A-Za-z0-9_-]{4,64}$/.test(cleaned) ? cleaned : '';
}

function getStoredDeviceIdSync() {
    return sanitizeDeviceId(localStorage.getItem('_pz_dev_id')) || sanitizeDeviceId(getCookie('_pz_dev_id'));
}

function saveDeviceIdToIndexedDB(id) {
    if (!window.indexedDB || !id) return;
    try {
        let req = indexedDB.open("ProZamerSecurityDB", 1);
        req.onupgradeneeded = (e) => {
            let db = e.target.result;
            if (!db.objectStoreNames.contains("sec")) db.createObjectStore("sec");
        };
        req.onsuccess = (e) => {
            try {
                let db = e.target.result;
                let tx = db.transaction("sec", "readwrite");
                tx.objectStore("sec").put(id, "device_id");
            } catch (err) {}
        };
    } catch (err) {}
}

function getDeviceIdFromIndexedDB() {
    return new Promise((resolve) => {
        if (!window.indexedDB) {
            resolve('');
            return;
        }
        let settled = false;
        const done = (val) => {
            if (!settled) {
                settled = true;
                resolve(sanitizeDeviceId(val));
            }
        };
        const timer = setTimeout(() => done(''), 1200);
        try {
            let req = indexedDB.open("ProZamerSecurityDB", 1);
            req.onupgradeneeded = (e) => {
                let db = e.target.result;
                if (!db.objectStoreNames.contains("sec")) db.createObjectStore("sec");
            };
            req.onsuccess = (e) => {
                try {
                    let db = e.target.result;
                    let tx = db.transaction("sec", "readonly");
                    let store = tx.objectStore("sec");
                    let getReq = store.get("device_id");
                    getReq.onsuccess = () => {
                        if (getReq.result) {
                            clearTimeout(timer);
                            done(getReq.result);
                            return;
                        }
                        let stateReq = store.get("state");
                        stateReq.onsuccess = () => {
                            clearTimeout(timer);
                            done(stateReq.result?.deviceId || '');
                        };
                        stateReq.onerror = () => {
                            clearTimeout(timer);
                            done('');
                        };
                    };
                    getReq.onerror = () => {
                        clearTimeout(timer);
                        done('');
                    };
                } catch (err) {
                    clearTimeout(timer);
                    done('');
                }
            };
            req.onerror = () => {
                clearTimeout(timer);
                done('');
            };
        } catch (err) {
            clearTimeout(timer);
            done('');
        }
    });
}

function persistDeviceId(id) {
    const valid = sanitizeDeviceId(id);
    if (!valid) return;
    deviceId = valid;
    localStorage.setItem('_pz_dev_id', valid);
    setCookie('_pz_dev_id', valid);
    saveDeviceIdToIndexedDB(valid);
    const devLabelEl = document.getElementById('deviceIdLabel');
    if (devLabelEl) devLabelEl.innerText = valid;
}

async function getCapacitorHardwareDeviceId() {
    try {
        const capDevice = window.Capacitor?.Plugins?.Device;
        if (!capDevice || typeof capDevice.getId !== 'function') return '';
        const res = await Promise.race([
            capDevice.getId(),
            new Promise((resolve) => setTimeout(() => resolve(null), 1500))
        ]);
        return sanitizeDeviceId(res?.identifier || '');
    } catch (err) {
        console.log('Capacitor Device.getId недоступен:', err);
        return '';
    }
}

let deviceId = getStoredDeviceIdSync() || '';
const devLabel = document.getElementById('deviceIdLabel');
if (devLabel && deviceId) devLabel.innerText = deviceId;

async function initDeviceId() {
    // 1. Сначала пробуем постоянный аппаратный ID Android через Capacitor (@capacitor/device)
    const hardwareId = await getCapacitorHardwareDeviceId();
    if (hardwareId) {
        persistDeviceId(hardwareId);
        return hardwareId;
    }

    // 2. Резервное восстановление из localStorage / Cookies / IndexedDB
    let resolvedId = getStoredDeviceIdSync();
    if (!resolvedId) {
        resolvedId = await getDeviceIdFromIndexedDB();
    }

    // 3. Генерация нового ID только если ни аппаратный ID, ни резервные хранилища его не содержат
    if (!resolvedId) {
        resolvedId = 'EMX-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    persistDeviceId(resolvedId);
    return resolvedId;
}

function generateSignature(expireTime, planType) {
    let raw = `${deviceId}_${expireTime}_${planType}_${SECRET_SALT}`;
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
        hash = ((hash << 5) - hash) + raw.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash).toString(16);
}

function syncIndexedDB(expireUntil, planType, trialStarted, lastTs) {
    if (!window.indexedDB) return;
    let req = indexedDB.open("ProZamerSecurityDB", 1);
    req.onupgradeneeded = (e) => {
        let db = e.target.result;
        if (!db.objectStoreNames.contains("sec")) db.createObjectStore("sec");
    };
    req.onsuccess = (e) => {
        let db = e.target.result;
        let tx = db.transaction("sec", "readwrite");
        let store = tx.objectStore("sec");
        store.put({
            deviceId: deviceId || '',
            expireUntil: expireUntil || 0,
            planType: planType || 'trial',
            trialStarted: trialStarted || 0,
            lastTs: lastTs || Date.now()
        }, "state");
        if (deviceId) {
            store.put(deviceId, "device_id");
        }
    };
}

let subExpireUntil = 0;
let subPlanType = 'trial'; // 'trial' | 'paid'
let trialStartedAt = parseInt(localStorage.getItem('_pz_trial_started') || getCookie('_pz_trial_started') || '0', 10);
let lastKnownTs = Math.max(
    parseInt(localStorage.getItem('_pz_last_ts') || '0', 10),
    parseInt(getCookie('_pz_last_ts') || '0', 10)
);
let isClockTampered = localStorage.getItem('_pz_clk_err') === '1' || getCookie('_pz_clk_err') === '1';

function checkClockIntegrity(extraLastTs = 0) {
    const now = Date.now();
    const lsTs = parseInt(localStorage.getItem('_pz_last_ts') || '0', 10);
    const ckTs = parseInt(getCookie('_pz_last_ts') || '0', 10);
    const lastSeenTimestamp = Math.max(lsTs, ckTs, lastKnownTs, extraLastTs || 0);

    if (lastSeenTimestamp > 0 && now < lastSeenTimestamp - CLOCK_ROLLBACK_TOLERANCE_MS) {
        isClockTampered = true;
        subExpireUntil = 0;
        localStorage.setItem('_pz_clk_err', '1');
        setCookie('_pz_clk_err', '1');
        saveSecurityState();
        updateAttemptsUI();
        return false;
    }

    if (!isClockTampered && now > lastSeenTimestamp) {
        lastKnownTs = now;
        localStorage.setItem('_pz_last_ts', String(now));
        setCookie('_pz_last_ts', String(now));
        syncIndexedDB(subExpireUntil, subPlanType, trialStartedAt, lastKnownTs);
    }

    return !isClockTampered;
}

function isSubscriptionActive() {
    if (!checkClockIntegrity()) return false;
    return Date.now() < subExpireUntil;
}

function requireActiveSubscription(actionLabel = 'этого действия') {
    if (isSubscriptionActive()) return true;
    showToast(`Для ${actionLabel} оформите подписку eMiMax`, 'error');
    openPaywallModal();
    return false;
}

function saveSecurityState() {
    let sig = generateSignature(subExpireUntil, subPlanType);
    localStorage.setItem('_pz_exp', String(subExpireUntil));
    localStorage.setItem('_pz_plan', subPlanType);
    localStorage.setItem('_pz_sig', sig);
    setCookie('_pz_exp', String(subExpireUntil));
    setCookie('_pz_plan', subPlanType);
    if (deviceId) {
        localStorage.setItem('_pz_dev_id', deviceId);
        setCookie('_pz_dev_id', deviceId);
    }
    if (trialStartedAt > 0) {
        localStorage.setItem('_pz_trial_started', String(trialStartedAt));
        setCookie('_pz_trial_started', String(trialStartedAt));
    }
    syncIndexedDB(subExpireUntil, subPlanType, trialStartedAt, lastKnownTs || Date.now());
}

function applyServerSubscription(expireUntilMs, planType = 'paid') {
    const now = Date.now();
    isClockTampered = false;
    localStorage.removeItem('_pz_clk_err');
    setCookie('_pz_clk_err', '0');
    lastKnownTs = now;
    localStorage.setItem('_pz_last_ts', String(now));
    setCookie('_pz_last_ts', String(now));

    subExpireUntil = Number(expireUntilMs) || 0;
    subPlanType = planType;
    saveSecurityState();
    updateAttemptsUI();
}

function loadSecurityState() {
    let lsExp = parseInt(localStorage.getItem('_pz_exp') || '0', 10);
    let ckExp = parseInt(getCookie('_pz_exp') || '0', 10);
    let savedPlan = localStorage.getItem('_pz_plan') || getCookie('_pz_plan') || 'trial';
    let savedSig = localStorage.getItem('_pz_sig');
    let candidateExp = Math.max(lsExp, ckExp);

    if (candidateExp > 0 && savedSig === generateSignature(candidateExp, savedPlan)) {
        subExpireUntil = candidateExp;
        subPlanType = savedPlan;
    } else if (!trialStartedAt && !API_BASE_URL) {
        // Первый локальный запуск (пока сервер не подключён) — выдаём 7 дней триала
        const now = Date.now();
        trialStartedAt = now;
        localStorage.setItem('_pz_trial_started', String(now));
        setCookie('_pz_trial_started', String(now));
        applyServerSubscription(now + TRIAL_DAYS * 24 * 60 * 60 * 1000, 'trial');
    } else {
        subExpireUntil = 0;
    }

    if (!checkClockIntegrity()) {
        subExpireUntil = 0;
    }

    if (window.indexedDB) {
        let req = indexedDB.open("ProZamerSecurityDB", 1);
        req.onupgradeneeded = (e) => {
            let db = e.target.result;
            if (!db.objectStoreNames.contains("sec")) db.createObjectStore("sec");
        };
        req.onsuccess = (e) => {
            let db = e.target.result;
            let tx = db.transaction("sec", "readonly");
            let getReq = tx.objectStore("sec").get("state");
            getReq.onsuccess = () => {
                if (getReq.result) {
                    let idbExp = getReq.result.expireUntil || 0;
                    let idbPlan = getReq.result.planType || 'trial';
                    let idbTrialStarted = parseInt(getReq.result.trialStarted || '0', 10);
                    let idbLastTs = parseInt(getReq.result.lastTs || '0', 10);

                    if (idbLastTs > 0 && !checkClockIntegrity(idbLastTs)) {
                        subExpireUntil = 0;
                        updateAttemptsUI();
                        return;
                    }

                    if (idbTrialStarted > 0 && (!trialStartedAt || idbTrialStarted < trialStartedAt)) {
                        trialStartedAt = idbTrialStarted;
                        localStorage.setItem('_pz_trial_started', String(trialStartedAt));
                        setCookie('_pz_trial_started', String(trialStartedAt));
                        if (subPlanType === 'trial') {
                            let originalTrialExp = trialStartedAt + TRIAL_DAYS * 24 * 60 * 60 * 1000;
                            if (subExpireUntil > originalTrialExp) {
                                subExpireUntil = originalTrialExp;
                            }
                        }
                    }

                    if (!isClockTampered && idbExp > subExpireUntil && savedSig === generateSignature(idbExp, idbPlan)) {
                        subExpireUntil = idbExp;
                        subPlanType = idbPlan;
                    }
                    saveSecurityState();
                    updateAttemptsUI();
                }
            };
        };
    }

    updateAttemptsUI();
    checkLastDayWarning();
}

function updateAttemptsUI() {
    const counter = document.getElementById('attemptsCounter');
    const banner = document.getElementById('subWarningBanner');
    const bannerText = document.getElementById('subWarningText');
    const paywallText = document.getElementById('paywallStatusText');

    if (isClockTampered) {
        if (counter) {
            counter.innerText = 'Сбой времени';
            counter.style.color = 'var(--danger)';
        }
        if (banner) banner.style.display = 'none';
        return;
    }

    const now = Date.now();
    const isActive = now < subExpireUntil;
    const daysLeft = isActive ? Math.ceil((subExpireUntil - now) / (1000 * 60 * 60 * 24)) : 0;
    const expDateStr = subExpireUntil > 0 ? new Date(subExpireUntil).toLocaleDateString('ru-RU') : '';

    if (counter) {
        if (isActive) {
            const label = subPlanType === 'trial' ? 'Пробный' : 'Подписка';
            counter.innerText = `${label}: ${daysLeft} дн.`;
            counter.style.color = daysLeft <= 3 ? '#d97706' : 'var(--success)';
        } else {
            counter.innerText = '🔒 Подписка';
            counter.style.color = 'var(--danger)';
        }
    }

    // Жёлтый баннер за 3 дня до окончания
    if (banner && bannerText) {
        if (isActive && daysLeft <= 3) {
            const what = subPlanType === 'trial' ? 'Пробный период' : 'Подписка';
            bannerText.innerText = daysLeft === 1
                ? `⏳ Сегодня последний день (${what.toLowerCase()})!`
                : `⏳ ${what}: осталось ${daysLeft} дн. (до ${expDateStr})`;
            banner.style.display = 'flex';
        } else if (!isActive) {
            bannerText.innerText = '🔒 Доступ истёк. Старые замеры открыты для просмотра.';
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }

    if (paywallText) {
        if (isActive) {
            const what = subPlanType === 'trial' ? 'Пробный период активен' : 'Подписка активна';
            paywallText.innerHTML = `${what} до <b>${expDateStr}</b> (осталось ${daysLeft} дн.). Можно продлить заранее через <b>ЮKassa</b> (СБП, карты, SberPay).`;
        } else {
            paywallText.innerHTML = `Срок доступа истёк. Старые замеры доступны для просмотра, а для новых замеров, расчёта смет и выгрузки оформите подписку через <b>ЮKassa</b> (СБП, карты, SberPay).`;
        }
    }
}

function checkLastDayWarning() {
    if (!isSubscriptionActive()) return;
    const daysLeft = Math.ceil((subExpireUntil - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysLeft === 1) {
        const todayKey = new Date().toISOString().slice(0, 10);
        if (localStorage.getItem('_pz_lastday_warn') !== todayKey) {
            localStorage.setItem('_pz_lastday_warn', todayKey);
            showToast('⏳ Сегодня последний день доступа — не забудьте продлить подписку!', 'error');
        }
    }
}

function openPaywallModal() {
    updateAttemptsUI();
    const devEl = document.getElementById('deviceIdLabel');
    if (devEl) devEl.innerText = deviceId;
    const modal = document.getElementById('paywallModal');
    if (modal) modal.style.display = 'flex';
}

function closePaywallModal() {
    const modal = document.getElementById('paywallModal');
    if (modal) modal.style.display = 'none';
}

function copyDeviceId() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(deviceId).then(() => {
            showToast(`ID скопирован: ${deviceId}`, 'success');
        }).catch(() => {
            showCustomPrompt('Скопируйте ID устройства:', deviceId, () => {});
        });
    } else {
        showCustomPrompt('Скопируйте ID устройства:', deviceId, () => {});
    }
}

async function checkSubscriptionStatus(isManual = false) {
    if (!deviceId) {
        await initDeviceId();
    }

    if (!API_BASE_URL) {
        updateAttemptsUI();
        if (isManual) showToast('Сервер оплаты ещё не подключён (режим локального теста)');
        return;
    }

    if (isManual) showToast('Проверяем статус подписки...');
    try {
        const resp = await fetch(`${API_BASE_URL}/status?device_id=${encodeURIComponent(deviceId)}`, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const data = await resp.json();

        if (data && data.expire_until) {
            applyServerSubscription(data.expire_until, data.plan_type || 'paid');
            if (isManual) {
                if (isSubscriptionActive()) {
                    showToast('Подписка активна!', 'success');
                    closePaywallModal();
                } else {
                    showToast('Активная подписка не найдена', 'error');
                }
            }
        }
    } catch (err) {
        console.log('Оффлайн или ошибка проверки подписки:', err);
        if (isManual) showToast('Нет связи с сервером. Проверьте интернет.', 'error');
    }
}

async function startSubscriptionPayment(planId) {
    if (!deviceId) {
        await initDeviceId();
    }

    if (!API_BASE_URL) {
        showToast('Оплата через ЮKassa заработает после подключения сервера (Этап 2)', 'info');
        return;
    }

    showToast('Создаём платёж в ЮKassa...');
    try {
        const resp = await fetch(`${API_BASE_URL}/create-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                device_id: deviceId,
                plan: planId
            })
        });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const data = await resp.json();

        if (data && data.confirmation_url) {
            window.open(data.confirmation_url, '_blank');
        } else {
            showToast('Не удалось получить ссылку на оплату', 'error');
        }
    } catch (err) {
        console.log('Ошибка создания платежа:', err);
        showToast('Ошибка связи с сервером оплаты', 'error');
    }
}

// ==========================================================================
// ПОДДЕРЖКА (ОТПРАВКА НА СЕРВЕР С РЕЗЕРВНЫМ MAILTO:)
// ==========================================================================
function ensureSupportModalExists() {
    let modal = document.getElementById('supportModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'supportModal';
    modal.className = 'modal-overlay';
    modal.style.cssText = 'display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; align-items:center; justify-content:center; padding:16px;';
    modal.innerHTML = `
        <div class="modal-content" style="width:100%; max-width:420px; background:var(--bg-card, #1e293b); color:var(--text-main, #f8fafc); border:1px solid var(--border, #334155); border-radius:14px; padding:18px; box-sizing:border-box;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                <h3 style="margin:0; font-size:17px; color:#f8fafc;">💬 Поддержка eMiMax</h3>
                <button type="button" class="btn" onclick="closeSupportModal()" style="padding:4px 10px;">✕</button>
            </div>
            <div style="font-size:12px; color:var(--text-muted, #94a3b8); margin-bottom:10px;">
                ID устройства: <b id="supportDeviceIdLabel"></b>
            </div>
            <input id="supportContact" type="text" placeholder="Телефон, Telegram или Email для ответа" maxlength="120"
                style="width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:10px; border-radius:8px; border:1px solid var(--border, #334155); background:var(--bg-input, #0f172a); color:var(--text-main, #f8fafc); font-size:14px;">
            <textarea id="supportMessage" rows="4" placeholder="Опишите вопрос или проблему..." maxlength="2000"
                style="width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:12px; border-radius:8px; border:1px solid var(--border, #334155); background:var(--bg-input, #0f172a); color:var(--text-main, #f8fafc); font-size:14px; resize:vertical;"></textarea>
            <div style="display:flex; gap:8px; justify-content:flex-end;">
                <button type="button" class="btn" onclick="closeSupportModal()">Отмена</button>
                <button type="button" id="supportSendBtn" class="btn btn-primary" onclick="sendSupportMessage()">Отправить</button>
            </div>
        </div>
    `;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeSupportModal();
    });
    document.body.appendChild(modal);
    return modal;
}

function openSupportModal() {
    if (document.activeElement) document.activeElement.blur();
    const modal = ensureSupportModalExists();
    const devEl = document.getElementById('supportDeviceIdLabel');
    if (devEl) devEl.innerText = deviceId || '—';

    modal.style.display = 'flex';
    const contactEl = document.getElementById('supportContact') || document.getElementById('supportContactInput');
    const msgEl = document.getElementById('supportMessage') || document.getElementById('supportMessageInput');
    setTimeout(() => {
        if (contactEl && !contactEl.value.trim()) {
            contactEl.focus();
        } else if (msgEl) {
            msgEl.focus();
        }
    }, 50);
}

function closeSupportModal() {
    const modal = document.getElementById('supportModal');
    if (modal) modal.style.display = 'none';
}

function openSupportMailtoFallback(contact, message) {
    const subject = `Поддержка eMiMax (${deviceId || 'без ID'})`;
    const body =
        `Обращение в поддержку eMiMax\n` +
        `ID устройства: ${deviceId || 'не указан'}\n` +
        `Контакт для ответа: ${contact || 'не указан'}\n\n` +
        `${message}`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

async function sendSupportMessage(event) {
    if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
    }

    if (!deviceId) {
        await initDeviceId();
    }

    const contactEl = document.getElementById('supportContact') || document.getElementById('supportContactInput');
    const msgEl = document.getElementById('supportMessage') || document.getElementById('supportMessageInput');
    const sendBtn = document.getElementById('supportSendBtn') || document.querySelector('#supportModal button[type="submit"]');

    const contact = (contactEl ? contactEl.value : '').trim().slice(0, 120);
    const message = (msgEl ? msgEl.value : '').trim().slice(0, 2000);

    if (message.length < 3) {
        showToast('Напишите сообщение (минимум 3 символа)', 'error');
        if (msgEl) msgEl.focus();
        return;
    }

    if (!API_BASE_URL || navigator.onLine === false) {
        showToast('Нет интернета — открываем почтовый клиент...', 'info');
        openSupportMailtoFallback(contact, message);
        closeSupportModal();
        return;
    }

    if (sendBtn) sendBtn.disabled = true;
    showToast('Отправляем сообщение в поддержку...');

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;

    try {
        const resp = await fetch(`${API_BASE_URL}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller ? controller.signal : undefined,
            body: JSON.stringify({
                device_id: deviceId || 'не указан',
                contact: contact || 'не указан',
                message
            })
        });

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.ok) {
            if (resp.status >= 400 && resp.status < 500 && data && data.error) {
                showToast(data.error, 'error');
                return;
            }
            throw new Error((data && data.error) || ('HTTP ' + resp.status));
        }

        if (msgEl) msgEl.value = '';
        closeSupportModal();
        showToast('Сообщение отправлено в поддержку!', 'success');
    } catch (err) {
        console.log('Ошибка отправки в поддержку, переход на mailto:', err);
        showToast('Нет связи с сервером — открываем почтовый клиент...', 'error');
        openSupportMailtoFallback(contact, message);
        closeSupportModal();
    } finally {
        if (timeoutId) clearTimeout(timeoutId);
        if (sendBtn) sendBtn.disabled = false;
    }
}

// --- МУЛЬТИ-КОМНАТНЫЙ РЕЖИМ ---
function createDefaultRoom(title = 'Комната 1') {
    return {
        title,
        points: [],
        isClosed: false,
        scale: 2.5,
        walls: [],
        innerElements: [],
        customDiagonals: [],
        hatchSubtractArea: true,
        useHatchAngles: false,
        countHatchAngles: 0,
        priceHatchAngle: 150,
        countInsert: 0,
        useInsert: false,
        countLights: 4,
        countChandeliers: 1,
        countCornice: 3.0,
        countPipes: 1,
        countLightLines: 0,
        countTrack: 0,
        countNiche: 0,
        countShadow: 0,
        customName1: 'Брус под гардину',
        customPrice1: 0,
        customName2: 'Обход короба',
        customPrice2: 0,
        lastTotal: 0
    };
}

let rooms = [createDefaultRoom('Зал / Комната 1')];
let activeRoomIdx = 0;

function calculateHatchAngles(elementsList) {
    let total = 0;
    if (elementsList && Array.isArray(elementsList)) {
        elementsList.forEach(el => {
            if (el.type === 'rect') {
                total += 4;
            } else if (el.type === 'poly' && el.pts) {
                total += el.pts.length;
            }
        });
    }
    return total;
}

function syncCurrentRoomState() {
    let r = rooms[activeRoomIdx];
    if (!r) return;
    
    if (typeof points !== 'undefined') {
        r.points = points.map(p => ({ x: p.x, y: p.y, label: p.label }));
    }
    
    if (typeof isClosed !== 'undefined') r.isClosed = isClosed;
    if (typeof cmPerPixel !== 'undefined') r.scale = cmPerPixel;
    
    r.walls = Array.from(document.querySelectorAll('.wall-len')).map(i => i.value);

    if (typeof innerElements !== 'undefined') {
        r.innerElements = typeof structuredClone === 'function' ? structuredClone(innerElements) : JSON.parse(JSON.stringify(innerElements));
    }
    
    if (typeof customDiagonals !== 'undefined') {
        r.customDiagonals = typeof structuredClone === 'function' ? structuredClone(customDiagonals) : JSON.parse(JSON.stringify(customDiagonals));
    }

    const subCheckbox = document.getElementById('hatchSubtractArea');
    if (subCheckbox) {
        r.hatchSubtractArea = subCheckbox.checked;
    }

    const hatchAnglesCheckbox = document.getElementById('useHatchAnglesCheckbox');
    if (hatchAnglesCheckbox) {
        r.useHatchAngles = hatchAnglesCheckbox.checked;
    }
    
    let autoHatchAngles = calculateHatchAngles(r.innerElements);
    r.countHatchAngles = autoHatchAngles;
    const hatchAnglesCountEl = document.getElementById('countHatchAngles');
    if (hatchAnglesCountEl) {
        hatchAnglesCountEl.value = autoHatchAngles;
    }

    r.priceHatchAngle = parseFloat(document.getElementById('priceHatchAngle')?.value) || 150;
    
    r.countInsert = parseFloat(document.getElementById('countInsert')?.value) || 0;
    r.useInsert = document.getElementById('useInsertCheckbox')?.checked || false;
    r.countLights = parseFloat(document.getElementById('countLights')?.value) || 0;
    r.countChandeliers = parseFloat(document.getElementById('countChandeliers')?.value) || 0;
    r.countCornice = parseFloat(document.getElementById('countCornice')?.value) || 0;
    r.countPipes = parseFloat(document.getElementById('countPipes')?.value) || 0;

    r.countLightLines = parseFloat(document.getElementById('countLightLines')?.value) || 0;
    r.countTrack = parseFloat(document.getElementById('countTrack')?.value) || 0;
    r.countNiche = parseFloat(document.getElementById('countNiche')?.value) || 0;
    r.countShadow = parseFloat(document.getElementById('countShadow')?.value) || 0;
    r.customName1 = document.getElementById('customName1')?.value || '';
    r.customPrice1 = parseFloat(document.getElementById('customPrice1')?.value) || 0;
    r.customName2 = document.getElementById('customName2')?.value || '';
    r.customPrice2 = parseFloat(document.getElementById('customPrice2')?.value) || 0;

    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
}

function loadRoomIntoUI(idx) {
    activeRoomIdx = idx;
    let r = rooms[activeRoomIdx];
    if (!r) return;

    // Сбрасываем режим коробов, блокировку и режим диагоналей при смене/создании комнаты
    if (typeof isSketchLocked !== 'undefined') isSketchLocked = false;
    if (typeof editMode !== 'undefined') editMode = 'room';
    if (typeof activeBindSource !== 'undefined') activeBindSource = null;
    if (typeof diagStartPointIdx !== 'undefined') diagStartPointIdx = null;
    if (typeof activeDrawingPoly !== 'undefined') activeDrawingPoly = [];
    if (typeof selectedInnerIdx !== 'undefined') selectedInnerIdx = null;
    if (typeof showDiagonalsList !== 'undefined') showDiagonalsList = false;

    document.getElementById('layerSwitchBtn')?.classList.remove('fab-active');
    document.getElementById('lockSketchBtn')?.classList.remove('fab-active');
    document.getElementById('diagToggleBtn')?.classList.remove('fab-active');
    const sketchLockSvg = document.getElementById('sketchLockSvg');
    if (sketchLockSvg) {
        sketchLockSvg.innerHTML = `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>`;
    }
    const wallsContainer = document.getElementById('wallsInputsContainer');
    const diagContainer = document.getElementById('diagonalsInputsContainer');
    if (wallsContainer) wallsContainer.style.display = 'block';
    if (diagContainer) diagContainer.style.display = 'none';

    if (typeof points !== 'undefined') {
        points = (r.points || []).map(p => ({ x: p.x, y: p.y, label: p.label || '' }));
    }
    if (typeof isClosed !== 'undefined') isClosed = !!r.isClosed;
    if (typeof cmPerPixel !== 'undefined') cmPerPixel = r.scale || 2.5;
    if (typeof historyState !== 'undefined') historyState = [];
    
    if (typeof zoomLevel !== 'undefined') zoomLevel = 1.0;
    if (typeof panOffset !== 'undefined') panOffset = { x: 0, y: 0 };

    if (typeof innerElements !== 'undefined') {
        innerElements = typeof structuredClone === 'function' ? structuredClone(r.innerElements || []) : JSON.parse(JSON.stringify(r.innerElements || []));
        if (typeof renderInnerElementsList === 'function') renderInnerElementsList();
    }
    
    if (typeof customDiagonals !== 'undefined') {
        customDiagonals = typeof structuredClone === 'function' ? structuredClone(r.customDiagonals || []) : JSON.parse(JSON.stringify(r.customDiagonals || []));
    }

    const subCheckbox = document.getElementById('hatchSubtractArea');
    if (subCheckbox) {
        subCheckbox.checked = r.hatchSubtractArea !== undefined ? !!r.hatchSubtractArea : true;
    }

    const hatchAnglesCheckbox = document.getElementById('useHatchAnglesCheckbox');
    if (hatchAnglesCheckbox) {
        hatchAnglesCheckbox.checked = !!r.useHatchAngles;
    }
    const hatchAnglesCountEl = document.getElementById('countHatchAngles');
    if (hatchAnglesCountEl) {
        hatchAnglesCountEl.value = calculateHatchAngles(r.innerElements);
    }
    const priceHatchAngleEl = document.getElementById('priceHatchAngle');
    if (priceHatchAngleEl) {
        priceHatchAngleEl.value = r.priceHatchAngle !== undefined ? r.priceHatchAngle : 150;
    }

    if (document.getElementById('countInsert')) document.getElementById('countInsert').value = r.countInsert ?? 0;
    if (document.getElementById('useInsertCheckbox')) document.getElementById('useInsertCheckbox').checked = !!r.useInsert;
    if (document.getElementById('countLights')) document.getElementById('countLights').value = r.countLights ?? 4;
    if (document.getElementById('countChandeliers')) document.getElementById('countChandeliers').value = r.countChandeliers ?? 1;
    if (document.getElementById('countCornice')) document.getElementById('countCornice').value = r.countCornice ?? 3.0;
    if (document.getElementById('countPipes')) document.getElementById('countPipes').value = r.countPipes ?? 1;

    if (document.getElementById('countLightLines')) document.getElementById('countLightLines').value = r.countLightLines ?? 0;
    if (document.getElementById('countTrack')) document.getElementById('countTrack').value = r.countTrack ?? 0;
    if (document.getElementById('countNiche')) document.getElementById('countNiche').value = r.countNiche ?? 0;
    if (document.getElementById('countShadow')) document.getElementById('countShadow').value = r.countShadow ?? 0;
    if (document.getElementById('customName1')) document.getElementById('customName1').value = r.customName1 ?? 'Брус под гардину';
    if (document.getElementById('customPrice1')) document.getElementById('customPrice1').value = r.customPrice1 ?? 0;
    if (document.getElementById('customName2')) document.getElementById('customName2').value = r.customName2 ?? 'Обход короба';
    if (document.getElementById('customPrice2')) document.getElementById('customPrice2').value = r.customPrice2 ?? 0;

    const presetCorners = document.getElementById('presetCornersCount');
    if (presetCorners && typeof points !== 'undefined' && points && points.length >= 3) {
        presetCorners.value = points.length;
    }

    if (typeof rebuildWallInputs === 'function') rebuildWallInputs();
    if (typeof rebuildDiagonalInputs === 'function') rebuildDiagonalInputs();
    
    if (r.walls && r.walls.length > 0) {
        let wallInputs = document.querySelectorAll('.wall-len');
        r.walls.forEach((val, i) => {
            if (wallInputs[i]) wallInputs[i].value = val;
        });
    }

    renderRoomsBar();
    if (typeof updateHint === 'function') updateHint();
    if (typeof fitToScreen === 'function') fitToScreen(false);
}

function renderRoomsBar() {
    const bar = document.getElementById('roomsBar');
    const badge = document.getElementById('roomsCountBadge');
    if (!bar) return;
    if (badge) badge.innerText = `Комнат: ${rooms.length}`;

    let html = rooms.map((r, idx) => `
        <button class="room-tab ${idx === activeRoomIdx ? 'active' : ''}" onclick="switchRoom(${idx})">
            <span>${r.title}</span>
        </button>
    `).join('');

    html += `<button class="room-btn-act" onclick="addNewRoom()">+ Помещение</button>`;
    if (rooms.length > 1) {
        html += `<button class="room-btn-act" onclick="renameCurrentRoom()" title="Переименовать">✏️</button>`;
        html += `<button class="room-btn-act" style="color: var(--danger);" onclick="deleteCurrentRoom()" title="Удалить комнату">🗑️</button>`;
    }
    bar.innerHTML = html;
}

function switchRoom(idx) {
    if (idx === activeRoomIdx) return;
    syncCurrentRoomState();
    loadRoomIntoUI(idx);
    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
}

function addNewRoom() {
    syncCurrentRoomState();
    const presets = ['Спальня', 'Кухня', 'Коридор', 'Детская', 'Санузел', 'Балкон'];
    let nextName = presets[(rooms.length - 1) % presets.length] || `Комната ${rooms.length + 1}`;
    rooms.push(createDefaultRoom(nextName));
    loadRoomIntoUI(rooms.length - 1);
    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
    showToast(`Добавлено помещение: ${nextName}`, 'success');
}

function renameCurrentRoom() {
    let curr = rooms[activeRoomIdx];
    showCustomPrompt('Название помещения:', curr.title, (newTitle) => {
        if (newTitle && newTitle.trim()) {
            curr.title = newTitle.trim();
            renderRoomsBar();
            if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
        }
    });
}

function deleteCurrentRoom() {
    if (rooms.length <= 1) return;
    let curr = rooms[activeRoomIdx];
    showCustomConfirm(`Удалить помещение "${curr.title}" из заказа?`, () => {
        rooms.splice(activeRoomIdx, 1);
        loadRoomIntoUI(Math.max(0, activeRoomIdx - 1));
        if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
        showToast('Помещение удалено');
    });
}

let currentLoadedProjectId = null;

function getNoteStorageKey() {
    return currentLoadedProjectId ? `_pz_note_${currentLoadedProjectId}` : '_pz_note_draft';
}

function getChecklistStorageKey() {
    return currentLoadedProjectId ? `_pz_chk_${currentLoadedProjectId}` : '_pz_chk_draft';
}

function startNewProject() {
    if (!requireActiveSubscription('создания нового замера')) return;

    currentLoadedProjectId = null;
    document.getElementById('clientName').value = '';
    document.getElementById('clientAddress').value = '';
    document.getElementById('clientPhone').value = '';
    document.getElementById('clientDate').value = '';

    const noteEl = document.getElementById('zamerNotebook');
    if (noteEl) noteEl.value = '';
    localStorage.setItem(getNoteStorageKey(), '');
    checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST));
    localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checklistData));
    renderChecklist();

    rooms = [createDefaultRoom('Зал / Комната 1')];
    if (typeof resetSketch === 'function') resetSketch();
    loadRoomIntoUI(0);
    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
    showToast('Создан новый замер', 'success');
}

// --- БАЗА КЛИЕНТОВ (СОХРАНЕНИЕ / ОБНОВЛЕНИЕ / ЗАГРУЗКА ПО ID) ---
function directDial(phoneNum) {
    if (!phoneNum) return;
    let clean = phoneNum.replace(/[^\d+]/g, '');
    window.location.href = `tel:${clean}`;
}

function openTelegramClient(rawPhone) {
    if (!rawPhone) return;
    let clean = rawPhone.replace(/\D/g, '');
    if (clean.length === 11 && clean.startsWith('8')) {
        clean = '7' + clean.slice(1);
    }
    window.location.href = `tg://resolve?domain=${clean}`;
    setTimeout(() => {
        if (!document.hidden) {
            window.open(`https://t.me/+${clean}`, '_blank');
        }
    }, 700);
}

function getStoredProjects() {
    let saved = JSON.parse(localStorage.getItem('pro_projects') || '[]');
    let modified = false;
    saved.forEach((p, idx) => {
        if (!p.id) {
            p.id = 'proj_' + (Date.now() + idx);
            modified = true;
        }
    });
    if (modified) {
        localStorage.setItem('pro_projects', JSON.stringify(saved));
    }
    return saved;
}

function saveProject() {
    if (!requireActiveSubscription('сохранения замера')) return;

    syncCurrentRoomState();
    let name = document.getElementById('clientName').value.trim();
    let address = document.getElementById('clientAddress').value.trim();
    let phone = document.getElementById('clientPhone').value.trim();
    let dateVal = document.getElementById('clientDate').value;
    if (!name) {
        showToast('Введите имя клиента для сохранения!', 'error');
        return;
    }

    let saved = getStoredProjects();
    let existingIdx = currentLoadedProjectId ? saved.findIndex(p => p.id === currentLoadedProjectId) : -1;
    let noteText = document.getElementById('zamerNotebook')?.value || '';

    let projectData = {
        id: existingIdx !== -1 ? currentLoadedProjectId : ('proj_' + Date.now()),
        name,
        address,
        phone,
        dateVal: dateVal || new Date().toLocaleDateString(),
        points: typeof points !== 'undefined' ? points : [],
        closed: typeof isClosed !== 'undefined' ? isClosed : true,
        scale: typeof cmPerPixel !== 'undefined' ? cmPerPixel : 2.5,
        walls: Array.from(document.querySelectorAll('.wall-len')).map(i => i.value),
        rooms: rooms,
        notebook: noteText,
        checklist: JSON.parse(JSON.stringify(checklistData)),
        date: new Date().toLocaleDateString()
    };

    if (existingIdx !== -1) {
        saved[existingIdx] = projectData;
        showToast(`Замер клиента "${name}" обновлён!`, 'success');
    } else {
        saved.push(projectData);
        currentLoadedProjectId = projectData.id;
        showToast(`Замер клиента "${name}" сохранён!`, 'success');
    }

    localStorage.setItem(getNoteStorageKey(), noteText);
    localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checklistData));

    localStorage.setItem('pro_projects', JSON.stringify(saved));
    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
}

function openProjectsModal() {
    renderProjectsList();
    document.getElementById('projectsModal').style.display = 'flex';
}

function closeProjectsModal() {
    document.getElementById('projectsModal').style.display = 'none';
}

function renderProjectsList() {
    const listEl = document.getElementById('savedProjectsList');
    const searchQ = (document.getElementById('projectSearchInput').value || '').toLowerCase();
    let saved = getStoredProjects();

    if (searchQ) {
        saved = saved.filter(p => 
            (p.name && p.name.toLowerCase().includes(searchQ)) ||
            (p.address && p.address.toLowerCase().includes(searchQ)) ||
            (p.phone && p.phone.toLowerCase().includes(searchQ))
        );
    }

    if (saved.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding: 20px 0; font-size: 13px;">Список клиентов пуст или ничего не найдено</div>`;
        return;
    }

    listEl.innerHTML = saved.map((p, idx) => {
        let safeName = p.name ? p.name.replace(/</g, "&lt;").replace(/>/g, "&gt;") : 'Без имени';
        let safeAddress = p.address ? p.address.replace(/</g, "&lt;").replace(/>/g, "&gt;") : 'Без адреса';
        
        let phoneHtml = p.phone ? `<span style="color: var(--accent);">📞 ${p.phone}</span>` : '';
        let dateHtml = p.dateVal ? `<span>📅 ${p.dateVal}</span>` : '';
        
        let rawDigits = p.phone ? p.phone.replace(/\D/g, '') : '';
        let tgPhone = rawDigits;
        if (tgPhone.length === 11 && tgPhone.startsWith('8')) {
            tgPhone = '7' + tgPhone.slice(1);
        }

        let callBtn = p.phone ? `<button class="btn btn-primary" onclick="directDial('${p.phone}')" style="padding: 7px 9px;" title="Позвонить">📞</button>` : '';
        let tgBtn = tgPhone ? `<button class="btn" onclick="openTelegramClient('${tgPhone}')" style="padding: 7px 9px; background:#0284c7; color:#fff;" title="Написать в Telegram">✈️ TG</button>` : '';
        let maxBtn = tgPhone ? `<a href="https://max.ru/${tgPhone}" target="_blank" class="btn" style="padding: 7px 9px; background:#2563eb; color:#fff; text-decoration:none;" title="Написать в MAX">💬 MAX</a>` : '';

        return `
        <div class="saved-item">
            <div class="saved-item-info">
                <span class="saved-item-name">${idx + 1}. ${safeName}</span>
                <span class="saved-item-sub">📍 ${safeAddress}</span>
                <div style="display: flex; gap: 8px; font-size: 11px; margin-top: 2px;">
                    ${phoneHtml} ${dateHtml}
                </div>
            </div>
            <div style="display: flex; gap: 4px; align-items: center;">
                ${callBtn}
                ${tgBtn}
                ${maxBtn}
                <button class="btn btn-primary" onclick="loadSavedProject('${p.id}')" style="padding: 7px 9px;" title="Загрузить чертёж">📂</button>
                <button class="btn btn-danger" onclick="deleteSavedProject('${p.id}')" style="padding: 7px 9px;" title="Удалить">🗑️</button>
            </div>
        </div>
    `}).join('');
}

function loadSavedProject(projId) {
    let saved = getStoredProjects();
    let proj = saved.find(p => p.id === projId);
    if (!proj) return;

    currentLoadedProjectId = proj.id;
    document.getElementById('clientName').value = proj.name;
    document.getElementById('clientAddress').value = proj.address || '';
    document.getElementById('clientPhone').value = proj.phone || '';
    document.getElementById('clientDate').value = proj.dateVal || '';

    const noteEl = document.getElementById('zamerNotebook');
    let clientNote = proj.notebook !== undefined ? proj.notebook : (localStorage.getItem(getNoteStorageKey()) || '');
    if (noteEl) noteEl.value = clientNote;
    localStorage.setItem(getNoteStorageKey(), clientNote);

    let rawChk = localStorage.getItem(getChecklistStorageKey());
    if (proj.checklist && Array.isArray(proj.checklist)) {
        checklistData = JSON.parse(JSON.stringify(proj.checklist));
    } else if (rawChk) {
        try { checklistData = JSON.parse(rawChk); } catch (e) { checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST)); }
    } else {
        checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST));
    }
    localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checklistData));
    renderChecklist();

    if (proj.rooms && Array.isArray(proj.rooms) && proj.rooms.length > 0) {
        rooms = proj.rooms;
        loadRoomIntoUI(0);
    } else {
        rooms = [createDefaultRoom('Комната 1')];
        rooms[0].points = proj.points || [];
        rooms[0].isClosed = proj.closed !== undefined ? proj.closed : true;
        rooms[0].scale = proj.scale || 2.5;
        rooms[0].walls = proj.walls || [];
        rooms[0].innerElements = proj.innerElements || [];
        rooms[0].customDiagonals = proj.customDiagonals || [];
        loadRoomIntoUI(0);
    }

    closeProjectsModal();
    if (typeof saveProjectToLocalStorage === 'function') saveProjectToLocalStorage();
    showToast(`Загружен клиент: ${proj.name}`, 'success');
}

function deleteSavedProject(projId) {
    let saved = getStoredProjects();
    let proj = saved.find(p => p.id === projId);
    if (!proj) return;

    showCustomConfirm(`Удалить замер клиента "${proj.name}"?`, () => {
        if (currentLoadedProjectId === projId) {
            currentLoadedProjectId = null;
        }
        localStorage.removeItem(`_pz_note_${projId}`);
        localStorage.removeItem(`_pz_chk_${projId}`);
        saved = saved.filter(p => p.id !== projId);
        localStorage.setItem('pro_projects', JSON.stringify(saved));
        renderProjectsList();
        showToast('Замер удалён');
    });
}

// --- ЧЕК-ЛИСТ МОНТАЖА И БЛОКНОТ ЗАМЕТОК ---
const DEFAULT_CHECKLIST = [
    { text: 'Гарпун / Полотно по накладной', checked: false },
    { text: 'Брус 50х50 и профиль под короба/люк', checked: false },
    { text: 'Вставка по периметру (белая / чёрная)', checked: false },
    { text: 'Багет стеновой / профили (ПК-5, парящий)', checked: false },
    { text: 'Закладные под люстру и светильники', checked: false },
    { text: 'Термокольца нужных диаметров и клей', checked: false },
    { text: 'Клеммники WAGO, провод ПВС, изолента', checked: false },
    { text: 'Саморезы, дюбели, буры, подвесы', checked: false },
    { text: 'Газовый баллон (заправлен) и пушка', checked: false }
];

let checklistData = [];

function syncClientNotesAndChecklist() {
    if (typeof saveProjectToLocalStorage === 'function') {
        saveProjectToLocalStorage();
    }
    if (!currentLoadedProjectId) return;
    let saved = getStoredProjects();
    let idx = saved.findIndex(p => p.id === currentLoadedProjectId);
    if (idx !== -1) {
        saved[idx].notebook = document.getElementById('zamerNotebook')?.value || '';
        saved[idx].checklist = JSON.parse(JSON.stringify(checklistData));
        localStorage.setItem('pro_projects', JSON.stringify(saved));
    }
}

function loadChecklist() {
    try {
        let raw = localStorage.getItem(getChecklistStorageKey());
        if (raw === null) {
            checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST));
            localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checklistData));
        } else {
            checklistData = JSON.parse(raw);
        }
    } catch (e) {
        checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST));
    }
    renderChecklist();
}

function saveChecklist() {
    localStorage.setItem(getChecklistStorageKey(), JSON.stringify(checklistData));
    syncClientNotesAndChecklist();
}

function renderChecklist() {
    const container = document.getElementById('checklistContainer');
    const badge = document.getElementById('checklistProgress');
    if (!container) return;

    let doneCount = checklistData.filter(item => item.checked).length;
    if (badge) badge.innerText = `Собрано: ${doneCount} из ${checklistData.length}`;

    if (checklistData.length === 0) {
        container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding: 18px 0; font-size: 12px;">Список пуст. Нажмите «Стандартный набор»</div>`;
        return;
    }

    container.innerHTML = checklistData.map((item, idx) => {
        let safeText = item.text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        return `
        <div class="checklist-item ${item.checked ? 'checked' : ''}">
            <label class="checklist-left">
                <input type="checkbox" class="checklist-checkbox" ${item.checked ? 'checked' : ''} onchange="toggleChecklistItem(${idx})">
                <span class="checklist-text">${safeText}</span>
            </label>
            <div class="checklist-actions">
                <button class="checklist-act-btn" onclick="editChecklistItem(${idx})" title="Изменить">✏️</button>
                <button class="checklist-act-btn" style="color:var(--danger);" onclick="deleteChecklistItem(${idx})" title="Удалить">✖</button>
            </div>
        </div>
    `}).join('');
}

function addChecklistItem() {
    const inp = document.getElementById('newChecklistItemInput');
    if (!inp) return;
    let text = inp.value.trim();
    if (!text) {
        showToast('Введите название пункта!', 'error');
        return;
    }
    checklistData.push({ text, checked: false });
    inp.value = '';
    saveChecklist();
    renderChecklist();
    showToast('Пункт добавлен в чек-лист', 'success');
}

function toggleChecklistItem(idx) {
    if (!checklistData[idx]) return;
    checklistData[idx].checked = !checklistData[idx].checked;
    saveChecklist();
    renderChecklist();
}

function editChecklistItem(idx) {
    if (!checklistData[idx]) return;
    showCustomPrompt('Изменить пункт чек-листа:', checklistData[idx].text, (newText) => {
        if (newText && newText.trim() !== '') {
            checklistData[idx].text = newText.trim();
            saveChecklist();
            renderChecklist();
        }
    });
}

function deleteChecklistItem(idx) {
    if (!checklistData[idx]) return;
    checklistData.splice(idx, 1);
    saveChecklist();
    renderChecklist();
}

function uncheckAllChecklist() {
    checklistData.forEach(item => item.checked = false);
    saveChecklist();
    renderChecklist();
    showToast('Все галочки сброшены');
}

function restoreDefaultChecklist() {
    const applyDefault = () => {
        checklistData = JSON.parse(JSON.stringify(DEFAULT_CHECKLIST));
        saveChecklist();
        renderChecklist();
        showToast('Стандартный набор восстановлен', 'success');
    };
    if (checklistData.length > 0) {
        showCustomConfirm('Вернуть стандартный список?', applyDefault);
        return;
    }
    applyDefault();
}

function clearAllChecklist() {
    if (checklistData.length === 0) return;
    showCustomConfirm('Очистить весь чек-лист?', () => {
        checklistData = [];
        saveChecklist();
        renderChecklist();
        showToast('Чек-лист очищен');
    });
}

function saveNotebook() {
    let text = document.getElementById('zamerNotebook').value;
    localStorage.setItem(getNoteStorageKey(), text);
    syncClientNotesAndChecklist();
    showToast('Блокнот сохранён!', 'success');
}

function autoSaveNotebook() {
    localStorage.setItem(getNoteStorageKey(), document.getElementById('zamerNotebook').value);
    syncClientNotesAndChecklist();
}

// --- БЭКАП И ВОССТАНОВЛЕНИЕ БАЗЫ КЛИЕНТОВ ---
function backupDatabase() {
    let saved = localStorage.getItem('pro_projects') || '[]';
    let blob = new Blob([saved], { type: "application/json" });
    let a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `База_Замеров_${new Date().toLocaleDateString().replace(/\./g, '-')}.json`;
    a.click();
    showToast('База клиентов успешно сохранена в файл!', 'success');
}

function triggerRestoreDatabase() {
    document.getElementById('restoreDbInput').click();
}

function restoreDatabase(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            const isValid = Array.isArray(data) && data.every(item =>
                item &&
                typeof item === 'object' &&
                (typeof item.id === 'string' || typeof item.id === 'number') &&
                typeof item.name === 'string' &&
                (Array.isArray(item.rooms) || Array.isArray(item.points))
            );
            if (isValid) {
                localStorage.setItem('pro_projects', JSON.stringify(data));
                renderProjectsList();
                showToast('База клиентов успешно восстановлена!', 'success');
            } else {
                showToast('Повреждённый или неверный файл базы!', 'error');
            }
        } catch (err) {
            showToast('Ошибка при чтении файла', 'error');
        }
        event.target.value = '';
    };
    reader.readAsText(file);
}

// --- ЕДИНАЯ СТАРТОВАЯ ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ ---
window.addEventListener('DOMContentLoaded', async () => {
    await initDeviceId();
    loadSecurityState();
    checkSubscriptionStatus(false);
    if (typeof loadUserPrices === 'function') loadUserPrices();
    applyViewMode();
    applyTheme();
    renderRoomsBar();

    const hasDraft = typeof loadProjectFromLocalStorage === 'function' ? loadProjectFromLocalStorage() : false;
    if (!hasDraft) {
        loadChecklist();
        const noteEl = document.getElementById('zamerNotebook');
        if (noteEl) noteEl.value = localStorage.getItem(getNoteStorageKey()) || '';
    }
});
