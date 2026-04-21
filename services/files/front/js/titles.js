const TITLE_CATALOG = {
    force_sensitive: {
        id: 'force_sensitive',
        achievementId: 'awakening',
        label: 'Force Sensitive',
        tier: 'Initiate',
        className: 'title-initiate',
        icon: 'lightsaber'
    },
    first_striker: {
        id: 'first_striker',
        achievementId: 'first_strike',
        label: 'First Striker',
        tier: 'Veteran',
        className: 'title-initiate',
        icon: 'bolt'
    },
    the_cantina_patron: {
        id: 'the_cantina_patron',
        achievementId: 'cantina_patron',
        label: 'The Cantina Patron',
        tier: 'Initiate',
        className: 'title-initiate',
        icon: 'glasses'
    },
    rebel_scum: {
        id: 'rebel_scum',
        achievementId: 'rebel_alliance',
        label: 'Rebel Scum',
        tier: 'Veteran',
        className: 'title-veteran',
        icon: 'crest'
    },
    galactic_voice: {
        id: 'galactic_voice',
        achievementId: 'holo_net_broadcaster',
        label: 'Galactic Voice',
        tier: 'Master',
        className: 'title-master',
        icon: 'signal'
    }
};

function getTitleMeta(titleId) {
    return titleId ? TITLE_CATALOG[titleId] || null : null;
}

function createTitleIcon(iconName) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'title-badge-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');

    const createShape = (tag, attrs) => {
        const shape = document.createElementNS(svgNS, tag);
        Object.entries(attrs).forEach(([key, value]) => shape.setAttribute(key, value));
        svg.appendChild(shape);
    };

    switch (iconName) {
        case 'lightsaber':
            createShape('path', { d: 'M14.3 3.1 20.9 1l-2.1 6.6L8.1 18.3l-4.4 2 2-4.4L16.4 5.2z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M6.5 16.8 3.2 20.1', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round' });
            break;
        case 'bolt':
            createShape('path', { d: 'M13.5 1.8 4.5 13h6.3L9.2 22.2 19.7 9.6h-6.2z', fill: 'currentColor' });
            break;
        case 'glasses':
            createShape('path', { d: 'M5 9.5h5l-1 5.8H4.3zM14 9.5h5l.7 5.8H15z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M10 11.5c1.3-.8 2.7-.8 4 0M7 9.5 5.8 6.8M17 9.5l1.2-2.7', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' });
            break;
        case 'crest':
            createShape('path', { d: 'M12 2.4 19 5v5.7c0 4.3-2.8 8.1-7 10.9-4.2-2.8-7-6.6-7-10.9V5z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7', 'stroke-linejoin': 'round' });
            createShape('circle', { cx: '9.2', cy: '10', r: '2', fill: 'currentColor' });
            createShape('circle', { cx: '14.8', cy: '10', r: '2', fill: 'currentColor' });
            createShape('path', { d: 'M7 16c1-2 2.4-3 5-3s4 1 5 3', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round' });
            break;
        case 'signal':
            createShape('path', { d: 'M5 18.8h14M8 18.8l2.9-7.7h2.2l2.9 7.7M12 11.1V8.4', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
            createShape('path', { d: 'M8.6 7.7a4.8 4.8 0 0 1 6.8 0M6.1 5.2a8.3 8.3 0 0 1 11.8 0M3.7 2.8a11.7 11.7 0 0 1 16.6 0', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' });
            break;
        default:
            createShape('circle', { cx: '12', cy: '12', r: '7', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' });
            createShape('path', { d: 'M12 7v6l4 2', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
            break;
    }

    return svg;
}

function createTitleBadge(titleId, extraClass = '') {
    const title = getTitleMeta(titleId);
    if (!title) return null;

    const badge = document.createElement('span');
    badge.className = `title-badge ${title.className} ${extraClass}`.trim();
    badge.title = `${title.label} - ${title.tier}`;
    badge.setAttribute('aria-label', badge.title);
    badge.appendChild(createTitleIcon(title.icon));
    return badge;
}

window.TitleUI = {
    catalog: TITLE_CATALOG,
    get: getTitleMeta,
    createBadge: createTitleBadge
};
window.TitleConfig = TITLE_CATALOG;

window.createTitleBadge = createTitleBadge;
window.getTitleMeta = getTitleMeta;
