(function () {
    const achievements = [
        { id: 'awakening', name: 'Awakening', description: 'Create an account and log in for the first time.', tier: 'Padawan' },
        { id: 'cantina_patron', name: 'Cantina Patron', description: 'Play your very first match.', tier: 'Padawan' },
        { id: 'rebel_alliance', name: 'Rebel Alliance', description: 'Add your first friend to your Friends List.', tier: 'Padawan' },
        { id: 'holo_net_broadcaster', name: 'Holo-Net Broadcaster', description: 'Send your first message in the Global Chat.', tier: 'Padawan' },
        { id: 'first_strike', name: 'First Strike', description: 'Win your first match.', tier: 'Padawan' },
        { id: 'combat_training', name: 'Combat Training', description: 'Play 10 matches total.', tier: 'Jedi Knight' },
        { id: 'the_force_is_strong', name: 'The Force is Strong', description: 'Reach the Silver Tier (1200+ ELO).', tier: 'Jedi Knight' },
        { id: 'punch_it_chewie', name: 'Punch It, Chewie!', description: 'Win a match in under 60 seconds.', tier: 'Jedi Knight' },
        { id: 'duel_of_the_fates', name: 'Duel of the Fates', description: 'Play a private match against someone on your Friends List.', tier: 'Jedi Knight' },
        { id: 'smugglers_run', name: 'Smuggler\'s Run', description: 'Log in and play at least one game for 3 consecutive days.', tier: 'Jedi Knight' },
        { id: 'never_tell_me_the_odds', name: 'Never Tell Me the Odds', description: 'Win 3 games in a row.', tier: 'Jedi Master' },
        { id: 'clone_wars_veteran', name: 'Clone Wars Veteran', description: 'Play 50 matches total.', tier: 'Jedi Master' },
        { id: 'high_ground', name: 'High Ground', description: 'Reach the Gold Tier (1500+ ELO).', tier: 'Jedi Master' },
        { id: 'trench_run', name: 'Trench Run', description: 'Win a grueling match that lasts longer than 2 minutes.', tier: 'Jedi Master' },
        { id: 'jedi_council_member', name: 'Jedi Council Member', description: 'Play at least one game a day for 7 consecutive days.', tier: 'Jedi Master' },
        { id: 'the_chosen_one', name: 'The Chosen One', description: 'Win 10 games in a row.', tier: 'Galactic Legend' },
        { id: 'sith_slayer', name: 'Sith Slayer', description: 'Defeat a player who is in the Gold Tier while you are only in Silver or Bronze.', tier: 'Galactic Legend' },
        { id: 'force_ghost', name: 'Force Ghost', description: 'Play 100 matches total.', tier: 'Galactic Legend' },
        { id: 'one_with_the_force', name: 'One With the Force', description: 'Win a game with a flawless victory or without using a specific power-up.', tier: 'Galactic Legend' },
        { id: 'execute_order_66', name: 'Execute Order 66', description: 'Find the hidden Easter egg.', tier: 'Galactic Legend' }
    ];

    const listId = 'achievements-list';
    const progressId = 'achievements-progress';
    const panelId = 'achievements-panel';
    const tooltipId = 'achievement-tooltip';
    const tooltipOffsetX = 18;
    const tooltipOffsetY = 22;
    let listenersBound = false;

    const titleRewardByAchievement = {
        awakening: 'force_sensitive',
        first_strike: 'first_striker',
        cantina_patron: 'the_cantina_patron',
        rebel_alliance: 'rebel_scum',
        holo_net_broadcaster: 'galactic_voice'
    };

    function getElement(id) {
        return document.getElementById(id);
    }

    function getCurrentAchievements() {
        return Array.isArray(window.currentAchievements) ? window.currentAchievements : [];
    }

    function isAchievementUnlocked(achievementId) {
        return getCurrentAchievements().includes(achievementId);
    }

    function getUnlockedCount() {
        return achievements.filter((achievement) => isAchievementUnlocked(achievement.id)).length;
    }

    function getInitials(name) {
        return name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word.charAt(0).toUpperCase())
            .join('');
    }

    function isNativeAchievementLayout() {
        return !!(document.body && document.body.classList.contains('is-native'));
    }

    function ensureTooltip() {
        let tooltip = getElement(tooltipId);
        if (tooltip) return tooltip;

        tooltip = document.createElement('div');
        tooltip.id = tooltipId;
        tooltip.className = 'achievement-tooltip';
        tooltip.setAttribute('role', 'tooltip');
        tooltip.setAttribute('aria-hidden', 'true');
        document.body.appendChild(tooltip);
        return tooltip;
    }

    function showTooltip(description) {
        const tooltip = ensureTooltip();
        tooltip.innerText = description;
        tooltip.classList.add('visible');
        tooltip.setAttribute('aria-hidden', 'false');
    }

    function moveTooltip(event) {
        const tooltip = ensureTooltip();
        const viewportPadding = 16;
        const rect = tooltip.getBoundingClientRect();
        const scrollX = window.pageXOffset;
        const scrollY = window.pageYOffset;

        let left = event.pageX + tooltipOffsetX;
        let top = event.pageY + tooltipOffsetY;

        const maxLeft = scrollX + window.innerWidth - rect.width - viewportPadding;
        const maxTop = scrollY + window.innerHeight - rect.height - viewportPadding;

        if (left > maxLeft) {
            left = event.pageX - rect.width - tooltipOffsetX;
        }

        if (top > maxTop) {
            top = event.pageY - rect.height - tooltipOffsetY;
        }

        tooltip.style.left = `${Math.max(scrollX + viewportPadding, left)}px`;
        tooltip.style.top = `${Math.max(scrollY + viewportPadding, top)}px`;
    }

    function hideTooltip() {
        const tooltip = getElement(tooltipId);
        if (!tooltip) return;

        tooltip.classList.remove('visible');
        tooltip.setAttribute('aria-hidden', 'true');
    }

    function getTitleReward(achievementId) {
        const titleId = titleRewardByAchievement[achievementId];
        if (!titleId || !window.TitleUI || typeof window.TitleUI.get !== 'function') return null;
        return window.TitleUI.get(titleId);
    }

    async function equipTitle(titleId, button) {
        if (!window.currentAccessToken) return;

        const originalText = button ? button.textContent : '';
        if (button) {
            button.disabled = true;
            button.textContent = 'EQUIPPING';
        }

        try {
            if (window.StarkethRuntime && typeof window.StarkethRuntime.ready === 'function') {
                await window.StarkethRuntime.ready(1200);
            }

            const titleUrl = window.StarkethRuntime && typeof window.StarkethRuntime.apiUrl === 'function'
                ? window.StarkethRuntime.apiUrl('/api/auth/equip-title')
                : '/api/auth/equip-title';
            const response = await fetch(titleUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${window.currentAccessToken}`
                },
                credentials: 'include',
                body: JSON.stringify({ titleId })
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Unable to equip title');
            }

            window.currentTitleId = data.equippedTitleId || titleId;
            if (typeof Auth !== 'undefined' && typeof Auth.updateUI === 'function') {
                Auth.updateUI();
            }
            renderAchievements();

            const leaderboardPanel = document.getElementById('leaderboard-panel');
            if (
                leaderboardPanel &&
                leaderboardPanel.classList.contains('open') &&
                typeof openLeaderboardPanel === 'function'
            ) {
                openLeaderboardPanel();
            }
        } catch (err) {
            console.error('[ACHIEVEMENTS] Failed to equip title:', err);
            if (button) {
                button.textContent = 'FAILED';
                window.setTimeout(() => {
                    button.textContent = originalText || 'EQUIP';
                    button.disabled = false;
                }, 1200);
            }
        }
    }

    function createAchievementItem(achievement) {
        const unlocked = isAchievementUnlocked(achievement.id);
        const titleReward = getTitleReward(achievement.id);
        const isEquippedTitle = !!(titleReward && window.currentTitleId === titleReward.id);
        const nativeLayout = isNativeAchievementLayout();
        const item = document.createElement('div');
        item.className = `achievement-card ${unlocked ? 'unlocked' : 'locked'}`;
        item.tabIndex = 0;
        item.dataset.achievementId = achievement.id;

        const iconSlot = document.createElement('div');
        iconSlot.className = `achievement-icon-slot ${unlocked ? 'achievement-icon-slot--unlocked' : 'achievement-icon-slot--locked'}`;

        if (nativeLayout && titleReward && window.TitleUI && typeof window.TitleUI.createBadge === 'function') {
            const iconBadge = window.TitleUI.createBadge(titleReward.id, 'title-badge--achievement-icon');
            if (iconBadge) iconSlot.appendChild(iconBadge);
        } else if (nativeLayout) {
            const fallbackIcon = document.createElement('span');
            fallbackIcon.className = 'achievement-generic-icon';
            fallbackIcon.setAttribute('aria-hidden', 'true');
            iconSlot.appendChild(fallbackIcon);
        } else {
            const initials = document.createElement('span');
            initials.className = 'achievement-icon-text';
            initials.textContent = getInitials(achievement.name);
            iconSlot.appendChild(initials);
        }

        if (!unlocked) {
            const lockBadge = document.createElement('span');
            lockBadge.className = 'achievement-lock-badge';
            lockBadge.setAttribute('aria-hidden', 'true');

            const lockIcon = document.createElement('span');
            lockIcon.className = 'achievement-lock-badge-icon';
            lockBadge.appendChild(lockIcon);

            iconSlot.appendChild(lockBadge);
        }

        const copy = document.createElement('div');
        copy.className = 'achievement-copy';

        const title = document.createElement('h3');
        title.className = 'achievement-title';
        title.textContent = achievement.name;

        const status = document.createElement('p');
        status.className = 'achievement-status';
        status.textContent = `${achievement.tier} - ${unlocked ? 'Done' : 'Locked'}`;

        copy.appendChild(title);
        copy.appendChild(status);

        if (unlocked && titleReward) {
            const titleRewardRow = document.createElement('div');
            titleRewardRow.className = 'achievement-title-reward';

            if (!nativeLayout && window.TitleUI && typeof window.TitleUI.createBadge === 'function') {
                const rewardBadge = window.TitleUI.createBadge(titleReward.id, 'title-badge--achievement');
                if (rewardBadge) titleRewardRow.appendChild(rewardBadge);
            }

            const equipButton = document.createElement('button');
            equipButton.type = 'button';
            equipButton.className = 'achievement-equip-btn';
            if (isEquippedTitle && nativeLayout) {
                const checkmarkIcon = document.createElement('span');
                checkmarkIcon.className = 'achievement-equipped-checkmark';
                checkmarkIcon.setAttribute('aria-hidden', 'true');
                equipButton.appendChild(checkmarkIcon);
                equipButton.setAttribute('aria-label', `Equipped title: ${titleReward.name}`);
                equipButton.setAttribute('title', 'Equipped');
            } else {
                equipButton.textContent = isEquippedTitle ? 'EQUIPPED' : 'EQUIP';
                equipButton.setAttribute('aria-label', isEquippedTitle ? `Equipped title: ${titleReward.name}` : `Equip title: ${titleReward.name}`);
                equipButton.setAttribute('title', isEquippedTitle ? 'Equipped' : 'Equip title');
            }
            equipButton.disabled = isEquippedTitle;
            equipButton.classList.toggle('is-equipped', isEquippedTitle);
            equipButton.addEventListener('click', (event) => {
                event.stopPropagation();
                hideTooltip();
                equipTitle(titleReward.id, equipButton);
            });

            titleRewardRow.appendChild(equipButton);
            copy.appendChild(titleRewardRow);
        }

        item.appendChild(iconSlot);
        item.appendChild(copy);

        item.addEventListener('mouseenter', (event) => {
            showTooltip(achievement.description);
            moveTooltip(event);
        });

        item.addEventListener('mousemove', (event) => {
            moveTooltip(event);
        });

        item.addEventListener('mouseleave', hideTooltip);

        item.addEventListener('focus', () => {
            const rect = item.getBoundingClientRect();
            showTooltip(achievement.description);
            moveTooltip({
                pageX: rect.left + window.pageXOffset + rect.width / 2,
                pageY: rect.top + window.pageYOffset
            });
        });

        item.addEventListener('blur', hideTooltip);

        return item;
    }

    function renderAchievements() {
        const list = getElement(listId);
        const progress = getElement(progressId);
        if (!list) return;

        list.innerHTML = '';
        achievements.forEach((achievement) => {
            list.appendChild(createAchievementItem(achievement));
        });

        if (progress) {
            progress.textContent = `${getUnlockedCount()} / ${achievements.length} unlocked`;
        }
    }

    function bindListeners() {
        if (listenersBound) return;
        listenersBound = true;

        const list = getElement(listId);
        if (list) {
            list.addEventListener('scroll', hideTooltip);
        }

        window.addEventListener('resize', hideTooltip);
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                hideTooltip();
            }
        });
    }

    function isOpen() {
        const panel = getElement(panelId);
        return !!(panel && panel.classList.contains('open'));
    }

    function init() {
        ensureTooltip();
        bindListeners();
        renderAchievements();
    }

    window.AchievementsUI = {
        render: renderAchievements,
        isOpen,
        hideTooltip,
        data: achievements
    };

    init();
})();
