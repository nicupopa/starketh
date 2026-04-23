(function () {
    const ANDROID_LOCAL_BACKEND = 'http://startketh.ps8.pns.academy';
    const IOS_WIFI_BACKEND = 'http://startketh.ps8.pns.academy';
    const IOS_LAN_BACKEND = 'http://startketh.ps8.pns.academy';
    const IOS_HOTSPOT_BACKEND = 'http://startketh.ps8.pns.academy';
    const IOS_SIMULATOR_BACKEND = 'http://startketh.ps8.pns.academy';

    const BACKEND_PROBE_TIMEOUT_MS = 1600;

    let activeBackendOrigin = null;
    let backendDetectionPromise = null;

    function getUserAgent() {
        return (window.navigator && window.navigator.userAgent) || '';
    }

    function isAndroidWebViewUserAgent() {
        const userAgent = getUserAgent();
        return /Android/i.test(userAgent) && (/\bwv\b/i.test(userAgent) || /Version\/[\d.]+.*Chrome/i.test(userAgent));
    }

    function hasAndroidNativeBridge() {
        return Boolean(window.androidBridge);
    }

    function getCapacitorPlatform() {
        const capacitor = window.Capacitor;

        if (capacitor && typeof capacitor.getPlatform === 'function') {
            const platform = capacitor.getPlatform();
            if (platform && platform !== 'web') {
                return platform;
            }
        }

        if (
            capacitor &&
            typeof capacitor.isNativePlatform === 'function' &&
            capacitor.isNativePlatform() &&
            (hasAndroidNativeBridge() || isAndroidWebViewUserAgent())
        ) {
            return 'android';
        }

        if (hasAndroidNativeBridge() || isAndroidWebViewUserAgent()) {
            return 'android';
        }

        return 'web';
    }

    function normalizePath(path) {
        if (!path) return '';
        return path.startsWith('/') ? path : `/${path}`;
    }

    function trimTrailingSlash(value) {
        return String(value || '').replace(/\/+$/, '');
    }

    function normalizeOrigin(value) {
        return trimTrailingSlash(value);
    }

    function uniqueOrigins(origins) {
        const seen = new Set();
        return origins
            .map(normalizeOrigin)
            .filter(Boolean)
            .filter(origin => {
                if (seen.has(origin)) return false;
                seen.add(origin);
                return true;
            });
    }

    function getExtraIosOrigins() {
        if (Array.isArray(window.STARKETH_IOS_BACKEND_ORIGINS)) {
            return window.STARKETH_IOS_BACKEND_ORIGINS;
        }

        if (typeof window.STARKETH_IOS_BACKEND_ORIGINS === 'string') {
            return window.STARKETH_IOS_BACKEND_ORIGINS.split(',');
        }

        return [];
    }

    function getIosBackendOrigins() {
        return uniqueOrigins([
            window.STARKETH_IOS_BACKEND_ORIGIN,
            ...getExtraIosOrigins(),
            IOS_WIFI_BACKEND,
            IOS_LAN_BACKEND,
            IOS_HOTSPOT_BACKEND,
            IOS_SIMULATOR_BACKEND
        ]);
    }

    function getBackendOrigins() {
        const platform = getCapacitorPlatform();

        if (window.STARKETH_BACKEND_ORIGIN) {
            return [trimTrailingSlash(window.STARKETH_BACKEND_ORIGIN)];
        }

        if (platform === 'android') {
            return [ANDROID_LOCAL_BACKEND];
        }

        if (platform === 'ios') {
            return getIosBackendOrigins();
        }

        return [''];
    }

    function getBackendOrigin() {
        if (window.STARKETH_BACKEND_ORIGIN) {
            return trimTrailingSlash(window.STARKETH_BACKEND_ORIGIN);
        }

        const platform = getCapacitorPlatform();

        if (platform === 'android') {
            return ANDROID_LOCAL_BACKEND;
        }

        if (platform === 'ios') {
            const origins = getIosBackendOrigins();
            return activeBackendOrigin || origins[0] || '';
        }

        return '';
    }

    function probeBackendOrigin(origin) {
        if (!origin || typeof fetch !== 'function') {
            return Promise.reject(new Error('Backend probe unavailable'));
        }

        const supportsAbort = typeof AbortController !== 'undefined';
        const controller = supportsAbort ? new AbortController() : null;
        const timeoutId = supportsAbort
            ? window.setTimeout(() => controller.abort(), BACKEND_PROBE_TIMEOUT_MS)
            : null;

        const options = {
            method: 'GET',
            mode: 'no-cors',
            cache: 'no-store'
        };

        if (controller) {
            options.signal = controller.signal;
        }

        return fetch(`${origin}/`, options)
            .then(() => origin)
            .finally(() => {
                if (timeoutId) {
                    window.clearTimeout(timeoutId);
                }
            });
    }

    function detectBackendOrigin() {
        const platform = getCapacitorPlatform();

        if (window.STARKETH_BACKEND_ORIGIN || platform !== 'ios') {
            return Promise.resolve(getBackendOrigin());
        }

        if (backendDetectionPromise) {
            return backendDetectionPromise;
        }

        const origins = getIosBackendOrigins();
        if (!origins.length) {
            backendDetectionPromise = Promise.resolve('');
            return backendDetectionPromise;
        }

        console.log('[RUNTIME] iOS backend candidates:', origins.join(', '));

        backendDetectionPromise = new Promise(resolve => {
            let pending = origins.length;
            let resolved = false;

            origins.forEach(origin => {
                probeBackendOrigin(origin)
                    .then(reachableOrigin => {
                        if (resolved) return;
                        resolved = true;
                        activeBackendOrigin = reachableOrigin;
                        console.log('[RUNTIME] Selected iOS backend origin:', activeBackendOrigin);
                        resolve(activeBackendOrigin);
                    })
                    .catch(() => {
                        pending -= 1;
                        if (!resolved && pending === 0) {
                            activeBackendOrigin = origins[0];
                            console.warn('[RUNTIME] No iOS backend candidate responded. Falling back to:', activeBackendOrigin);
                            resolve(activeBackendOrigin);
                        }
                    });
            });
        });

        return backendDetectionPromise;
    }

    function ready(timeoutMs = BACKEND_PROBE_TIMEOUT_MS) {
        const detection = detectBackendOrigin();

        if (!timeoutMs || timeoutMs <= 0) {
            return detection;
        }

        return Promise.race([
            detection,
            new Promise(resolve => window.setTimeout(() => resolve(getBackendOrigin()), timeoutMs))
        ]);
    }

    function withBackendOrigin(path) {
        const normalizedPath = normalizePath(path);
        const origin = getBackendOrigin();
        return origin ? `${origin}${normalizedPath}` : normalizedPath;
    }

    const runtime = {
        getPlatform: getCapacitorPlatform,
        getBackendOrigins,
        getBackendOrigin,
        detectBackendOrigin,
        ready,
        apiUrl: withBackendOrigin,
        socketUrl: withBackendOrigin
    };

    window.StarkethRuntime = runtime;

    console.log(
        '[RUNTIME] Platform:',
        runtime.getPlatform(),
        '| Location:',
        window.location && window.location.origin ? window.location.origin : '(unknown)',
        '| Backend origin:',
        runtime.getBackendOrigin() || '(same-origin)'
    );

    detectBackendOrigin();
})();
