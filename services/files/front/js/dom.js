(function () {
    function byId(id) {
        return document.getElementById(id);
    }

    function qs(selector, root) {
        return (root || document).querySelector(selector);
    }

    function qsa(selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function addClick(id, action) {
        const element = byId(id);
        if (element) {
            element.addEventListener('click', action);
            return element;
        }

        console.error(`ERROR: Button with ID '${id}' not found!`);
        return null;
    }

    function setHidden(element, shouldHide) {
        if (!element) return;
        element.classList.toggle('hidden', Boolean(shouldHide));
    }

    window.DOM = {
        byId: byId,
        qs: qs,
        qsa: qsa,
        addClick: addClick,
        setHidden: setHidden
    };

    window.addListener = window.addListener || addClick;
})();
