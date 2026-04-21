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

    function init() {
        console.log('[MOBILE] Platform:', getPlatform(), '| Native:', isNative());
    }

    window.MobileBridge = {
        init: init,
        getPlatform: getPlatform,
        isNative: isNative
    };

    init();
})();
