class PrivateChatPopup extends HTMLElement {
    static templatePromise = null;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.initialized = false;
        this.pendingOpenPayload = null;
        this.state = {
            toUsername: '',
            toPlayerId: null,
            currentUser: 'You'
        };
    }

    async connectedCallback() {
        await this.initialize();
    }

    async initialize() {
        if (this.initialized) return;
        const template = await PrivateChatPopup.loadTemplate();
        this.shadowRoot.replaceChildren(template.content.cloneNode(true));
        this.bindEvents();
        this.initialized = true;

        SocketClient.onNewPrivateMessage((message) => {
            this.addMessage(message);
        });

        if (this.pendingOpenPayload) {
            const payload = this.pendingOpenPayload;
            this.pendingOpenPayload = null;
            this.open(payload);
        }
    }

    static async loadTemplate() {
        if (!PrivateChatPopup.templatePromise) {
            PrivateChatPopup.templatePromise = fetch('component/privatechatComponent/privateChatPopUp.html')
                .then((res) => {
                    if (!res.ok) throw new Error('Cannot load private chat template');
                    return res.text();
                })
                .then((html) => {
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(html, 'text/html');
                    const template = doc.querySelector('template#private-chat-popup');
                    if (!template) throw new Error('Template #private-chat-popup not found');
                    return template;
                });
        }
        return PrivateChatPopup.templatePromise;
    }

    bindEvents() {
        const closeBtn = this.shadowRoot.querySelector('.button-close');
        const form = this.shadowRoot.querySelector('.popup-footer');
        const input = this.shadowRoot.querySelector('.input-message');

        closeBtn.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('private-chat-close', { bubbles: true, composed: true }));
        });

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const message = input.value.trim();
            if (!message) return;

            this.addMessage({
                author: this.state.currentUser,
                text: message,
                timestamp: new Date()
            });

            this.dispatchEvent(new CustomEvent('private-chat-send', {
                bubbles: true,
                composed: true,
                detail: {
                    toUsername: this.state.toUsername,
                    toPlayerId: this.state.toPlayerId,
                    message
                }
            }));

            input.value = '';
            input.focus();
        });
    }

    open({ toUsername, toPlayerId, currentUser, messageHistory = [] }) {
        if (!this.initialized) {
            this.pendingOpenPayload = { toUsername, toPlayerId, currentUser, messageHistory };
            return;
        }

        this.state.toUsername = toUsername || 'Unknown';
        this.state.toPlayerId = toPlayerId ?? null;
        this.state.currentUser = currentUser || 'You';

  

        const targetEl = this.shadowRoot.querySelector('.target-name');
        if (targetEl) targetEl.textContent = this.state.toUsername;

        const messages = this.shadowRoot.querySelector('.chat-messages');
        if (messages) messages.innerHTML = '';
            messageHistory.slice().reverse().forEach((msg) => {
            this.addMessage(msg);
            });

        const input = this.shadowRoot.querySelector('.input-message');
        if (input) input.focus();
    }

    addSystemMessage(text) {
        this.addMessage({
            author: 'System',
            text,
            own: false,
            timestamp: new Date()
        });
    }

    addMessage({ author, text, timestamp = new Date() }) {
        const container = this.shadowRoot.querySelector('.chat-messages');
        if (!container || !text) return;
        let own = false, system = false;
        if (author === this.state.currentUser) own = true;
        if (author === 'System') system = true;

        const node = document.createElement('div');
        node.className = 'message' + (own ? ' own' : '') + (system ? ' system' : '');

        const time = new Date(timestamp);
        const hh = String(time.getHours()).padStart(2, '0');
        const mm = String(time.getMinutes()).padStart(2, '0');

        node.innerHTML = `
            <span class="meta">${author} • ${hh}:${mm}</span>
            <span class="text"></span>
        `;
        node.querySelector('.text').textContent = text;
        container.appendChild(node);
        container.scrollTop = container.scrollHeight;
    }
}

customElements.define('private-chat-popup', PrivateChatPopup);
