(function () {
    function getPlatform() {
        if (window.StarkethRuntime && typeof window.StarkethRuntime.getPlatform === 'function') {
            return window.StarkethRuntime.getPlatform();
        }

        if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
            return window.Capacitor.getPlatform();
        }

        return 'web';
    }

    function isNative() {
        return getPlatform() !== 'web';
    }

    function applyNativeClass() {
        const nativePlatform = isNative();

        if (!document.body) {
            document.addEventListener('DOMContentLoaded', applyNativeClass, { once: true });
            return nativePlatform;
        }

        if (nativePlatform) {
            document.body.classList.add('is-native');
        } else {
            document.body.classList.remove('is-native');
        }

        return nativePlatform;
    }

    function init() {
        const nativePlatform = applyNativeClass();
        console.log('[MOBILE] Platform:', getPlatform(), '| Native:', nativePlatform);
    }

    window.MobileBridge = {
        init: init,
        getPlatform: getPlatform,
        isNative: isNative,
        applyNativeClass: applyNativeClass
    };

    init();
})();
