import { AiChat } from '../services/ai-chat.js';

let instance = null;

export function getFloatingChat() {
  if (!instance) {
    instance = new FloatingChat();
  }
  return instance;
}

class FloatingChat {
  constructor() {
    this.chat = new AiChat();
    this.open = false;
    this.el = null;
    this._cleanup = null;
  }

  init() {
    if (this.el) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'floatingChat';
    wrapper.innerHTML = `
      <button class="fc-toggle" id="fcToggle" aria-label="Toggle AI chat">
        <svg class="fc-icon-open" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <svg class="fc-icon-close" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <div class="fc-panel" id="fcPanel">
        <div class="fc-header">
          <span class="fc-header-title"><span class="fc-header-icon">◆</span> LÄND AI</span>
          <span class="fc-header-sub">Ask anything about properties</span>
        </div>
        <div class="fc-messages" id="fcMessages" aria-live="polite" aria-label="Floating AI chat conversation">
          <div class="fc-welcome">
            <div class="fc-welcome-icon">◆</div>
            <p>Hi! I'm your LÄND AI assistant. Ask me about properties, market trends, or investment insights.</p>
            <div class="fc-suggestions">
              <button class="fc-suggestion" data-prompt="What properties are available in Ganapathy?">Available Properties</button>
              <button class="fc-suggestion" data-prompt="What should I consider when investing in land?">Investment Tips</button>
              <button class="fc-suggestion" data-prompt="Tell me about the Coimbatore real estate market">Market Insights</button>
            </div>
          </div>
        </div>
        <div class="fc-input-row">
          <input type="text" class="fc-input" id="fcInput" placeholder="Ask about properties..." />
          <button class="fc-send" id="fcSend" type="button" aria-label="Send message">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(wrapper);
    this.el = wrapper;
    this._bindEvents();
  }

  _bindEvents() {
    const toggle = this.el.querySelector('#fcToggle');
    const panel = this.el.querySelector('#fcPanel');
    const messages = this.el.querySelector('#fcMessages');
    const input = this.el.querySelector('#fcInput');
    const send = this.el.querySelector('#fcSend');

    toggle.addEventListener('click', () => {
      this.open = !this.open;
      this.el.classList.toggle('open', this.open);
      if (this.open) {
        input.focus();
      }
    });

    const handleSend = () => {
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      this._addMessage(text, true);
      this._setLoading(true);
      this.chat.send(text);
    };

    send.addEventListener('click', handleSend);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });

    this.chat.onChunk((chunk, full) => {
      let lastBubble = messages.querySelector('.fc-msg:last-child .fc-bubble:not(.user)');
      if (!lastBubble) {
        this._addMessage('');
        lastBubble = messages.querySelector('.fc-msg:last-child .fc-bubble:not(.user)');
      }
      if (lastBubble) {
        lastBubble.textContent = full;
        messages.scrollTop = messages.scrollHeight;
      }
    });

    this.chat.onDone(() => {
      this._setLoading(false);
    });

    this.chat.onError((err) => {
      this._addError(err);
      this._setLoading(false);
    });

    messages.addEventListener('click', (e) => {
      const btn = e.target.closest('.fc-suggestion');
      if (btn) {
        input.value = btn.dataset.prompt;
        handleSend();
      }
    });
  }

  setPropertyContext(propertyId) {
    this.chat.setPropertyId(propertyId);

    const welcome = this.el?.querySelector('.fc-welcome');
    if (welcome) {
      const p = welcome.querySelector('p');
      const suggestions = welcome.querySelector('.fc-suggestions');
      if (propertyId) {
        p.textContent = 'Ask me about this property — investment potential, nearby amenities, comparables, or a full SWOT analysis.';
        suggestions.innerHTML = `
          <button class="fc-suggestion" data-prompt="Give me a SWOT analysis of this property">SWOT Analysis</button>
          <button class="fc-suggestion" data-prompt="What is the investment potential and estimated value?">Investment Score</button>
          <button class="fc-suggestion" data-prompt="Compare this with similar properties in the area">Comparables</button>
        `;
      } else {
        p.textContent = 'Hi! I\'m your LÄND AI assistant. Ask me about properties, market trends, or investment insights.';
        suggestions.innerHTML = `
          <button class="fc-suggestion" data-prompt="What properties are available in Ganapathy?">Available Properties</button>
          <button class="fc-suggestion" data-prompt="What should I consider when investing in land?">Investment Tips</button>
          <button class="fc-suggestion" data-prompt="Tell me about the Coimbatore real estate market">Market Insights</button>
        `;
      }
    }
  }

  _addMessage(text, isUser = false) {
    const messages = this.el.querySelector('#fcMessages');
    const welcome = messages.querySelector('.fc-welcome');
    if (welcome) welcome.style.display = 'none';

    const msg = document.createElement('div');
    msg.className = `fc-msg ${isUser ? 'user' : 'ai'}`;
    msg.setAttribute('role', 'listitem');
    msg.innerHTML = isUser
      ? `<div class="fc-bubble user">${text}</div>`
      : `<div class="fc-avatar">◆</div><div class="fc-bubble"></div>`;

    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;

    if (!isUser) {
      return msg.querySelector('.fc-bubble');
    }
  }

  _addError(text) {
    const messages = this.el.querySelector('#fcMessages');
    const msg = document.createElement('div');
    msg.className = 'fc-msg error';
    msg.setAttribute('role', 'alert');
    msg.innerHTML = `<div class="fc-bubble error">${text}</div>`;
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;
  }

  _setLoading(loading) {
    const input = this.el.querySelector('#fcInput');
    const send = this.el.querySelector('#fcSend');
    input.disabled = loading;
    send.disabled = loading;
    send.classList.toggle('loading', loading);
  }

  destroy() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
    this.chat.history = [];
  }
}
