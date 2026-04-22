(function () {
    const ANDROID_LOCAL_BACKEND = 'http://10.0.2.2:80';
    const IOS_LOCAL_BACKEND = 'http://[2a04:cec0:11b1:80df:1c56:e76d:de03:d65]:80';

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

    function getBackendOrigin() {
        if (window.STARKETH_BACKEND_ORIGIN) {
            return trimTrailingSlash(window.STARKETH_BACKEND_ORIGIN);
        }

        const platform = getCapacitorPlatform();

        if (platform === 'android') {
            return ANDROID_LOCAL_BACKEND;
        }

        if (platform === 'ios') {
            return IOS_LOCAL_BACKEND;
        }

        return '';
    }

    function withBackendOrigin(path) {
        const normalizedPath = normalizePath(path);
        const origin = getBackendOrigin();
        return origin ? `${origin}${normalizedPath}` : normalizedPath;
    }

    const runtime = {
        getPlatform: getCapacitorPlatform,
        getBackendOrigin,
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
})();
