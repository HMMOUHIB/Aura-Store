/* ============================================================
   AURA AI CHATBOT v2.0 — Frontend Engine
   ============================================================ */

/* ── Config ──────────────────────────────── */
const API_URL     = 'http://127.0.0.1:8000/chat';
const MAX_HISTORY = 30;

/* ── User Context (PHP inject → URL param → default) ─────── */
const _p        = new URLSearchParams(window.location.search);
const USER_NAME  = (window.AURA_USER && window.AURA_USER.name)  || _p.get('name')  || 'Gamer';
const USER_EMAIL = (window.AURA_USER && window.AURA_USER.email) || _p.get('email') || 'guest@aura.com';
const USER_ROLE  = (window.AURA_USER && window.AURA_USER.role)  || _p.get('role')  || 'user';

/* ── Storage key is role-specific → separate history per role */
const STORAGE_KEY = `aura_chat_v2_${USER_ROLE}`;

const USER_AVATAR = `https://ui-avatars.com/api/?name=${encodeURIComponent(USER_NAME)}&background=7a2cff&color=fff&bold=true&rounded=true&size=60`;
const BOT_AVATAR  = (function() {
  const s = document.querySelector('#chat-icon img');
  return s ? s.src : './chatbot.png';
})();

/* ── DOM References ──────────────────────── */
const chatIcon     = document.getElementById('chat-icon');
const chatBox      = document.getElementById('chat-box');
const closeBtn     = document.getElementById('close-btn');
const clearBtn     = document.getElementById('clear-btn');
const messagesEl   = document.getElementById('messages');
const inputEl      = document.getElementById('input');
const sendBtn      = document.getElementById('send-btn');
const quickReplies = document.getElementById('quick-replies');
const headerStatus = document.getElementById('header-status');

let chatOpen = false;
let isSending = false;

/* ============================================================
   PARTICLES
   ============================================================ */
(function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx    = canvas.getContext('2d');
  let W, H, particles = [];

  const COLORS = ['255,43,227', '122,44,255', '0,212,255'];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  class Particle {
    constructor(randomY) {
      this.reset(randomY);
    }
    reset(randomY) {
      this.x     = Math.random() * W;
      this.y     = randomY ? Math.random() * H : H + 10;
      this.r     = Math.random() * 1.4 + 0.4;
      this.vx    = (Math.random() - 0.5) * 0.35;
      this.vy    = -(Math.random() * 0.55 + 0.18);
      this.life  = Math.random() * 0.5 + 0.5;
      this.decay = Math.random() * 0.003 + 0.0015;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    }
    update() {
      this.x    += this.vx;
      this.y    += this.vy;
      this.life -= this.decay;
      if (this.life <= 0) this.reset(false);
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = this.life * 0.55;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle   = `rgba(${this.color},1)`;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = `rgba(${this.color},0.7)`;
      ctx.fill();
      ctx.restore();
    }
  }

  function init() {
    particles = Array.from({ length: 65 }, () => new Particle(true));
  }

  let rafId;
  function loop() {
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) { p.update(); p.draw(); }
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => { resize(); init(); });
  resize();
  init();
  loop();
})();

/* ============================================================
   WELCOME POPUP
   ============================================================ */
function showWelcomePopup() {
  const popup   = document.getElementById('welcome-popup');
  const titleEl = document.getElementById('welcome-title');
  const barEl   = document.querySelector('.welcome-bar');
  if (!popup || !titleEl || !barEl) return;

  const text = USER_NAME !== 'Gamer'
    ? `⚡ Welcome back, ${USER_NAME}`
    : '⚡ Welcome to Aura Store';

  popup.removeAttribute('aria-hidden');
  popup.classList.add('visible');
  popup.onclick = dismissWelcomePopup;

  // Reset bar animation
  barEl.style.animation = 'none';
  barEl.offsetHeight; // force reflow
  barEl.style.animation = '';

  // Typewriter
  let i = 0;
  const interval = setInterval(() => {
    titleEl.textContent = text.slice(0, i);
    i++;
    if (i > text.length) {
      clearInterval(interval);
      // Remove cursor after typing
      titleEl.style.setProperty('--cursor', 'none');
      setTimeout(() => {
        popup.classList.remove('visible');
        popup.setAttribute('aria-hidden', 'true');
      }, 2400);
    }
  }, 52);
}

/* ============================================================
   GSAP ANIMATIONS
   ============================================================ */

// Floating idle on the icon image (not the parent, to avoid CSS transform conflict)
// (the launcher no longer floats on a loop: constant motion pulls the eye from the page)

// Hover: scale via GSAP to avoid CSS transform conflicts
chatIcon.addEventListener('mouseenter', () => {
  gsap.to('#chat-icon', { scale: 1.06, duration: 0.2, ease: 'power2.out' });
});
chatIcon.addEventListener('mouseleave', () => {
  gsap.to('#chat-icon', { scale: 1, duration: 0.22, ease: 'power2.out' });
});

/* ============================================================
   OPEN / CLOSE
   ============================================================ */
function dismissWelcomePopup() {
  const popup = document.getElementById('welcome-popup');
  if (popup && popup.classList.contains('visible')) {
    popup.classList.remove('visible');
    popup.setAttribute('aria-hidden', 'true');
  }
}

function openChat() {
  dismissWelcomePopup();
  chatBox.style.display = 'flex';
  gsap.fromTo(chatBox,
    { scale: 0.96, opacity: 0, y: 16, transformOrigin: 'bottom right' },
    { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' }
  );
  setTimeout(() => inputEl.focus(), 150);
}

function closeChat() {
  gsap.to(chatBox, {
    scale: 0.96,
    opacity: 0,
    y: 16,
    duration: 0.2,
    ease: 'power3.in',
    onComplete: () => {
      chatBox.style.display = 'none';
    }
  });
}

chatIcon.addEventListener('click', () => {
  chatOpen = !chatOpen;
  chatIcon.setAttribute('aria-expanded', String(chatOpen));
  chatOpen ? openChat() : closeChat();
});
chatIcon.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chatIcon.click(); }
});
chatBox.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && chatOpen) { chatOpen = false; chatIcon.setAttribute('aria-expanded', 'false'); closeChat(); chatIcon.focus(); }
});

closeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  chatOpen = false;
  closeChat();
});

/* ============================================================
   NOTIFICATION SOUND
   ============================================================ */
function playNotif() {
  try {
    const actx = new (window.AudioContext || window.webkitAudioContext)();
    const osc  = actx.createOscillator();
    const gain = actx.createGain();
    osc.connect(gain);
    gain.connect(actx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, actx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, actx.currentTime + 0.11);
    gain.gain.setValueAtTime(0.06, actx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.32);
    osc.start(actx.currentTime);
    osc.stop(actx.currentTime + 0.35);
  } catch (_) { /* audio not supported */ }
}

/* ============================================================
   HELPERS
   ============================================================ */
const delay     = ms => new Promise(r => setTimeout(r, ms));
const getTime   = ()  => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function smoothScroll() {
  requestAnimationFrame(() => {
    messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  });
}

function setStatus(text, color) {
  headerStatus.textContent = text;
  headerStatus.style.color = color || '';
}

function makeFallbackAvatar(type) {
  const bg  = type === 'user' ? '7a2cff' : 'ff2be3';
  const ltr = type === 'user' ? encodeURIComponent(USER_NAME[0] || 'U') : 'A';
  return `https://ui-avatars.com/api/?name=${ltr}&background=${bg}&color=fff&rounded=true&size=60`;
}

/* ============================================================
   ADD MESSAGE
   ============================================================ */
function addMessage(text, type, animate = true, save = true) {
  const wrapper = document.createElement('div');
  wrapper.className = `message ${type}`;

  if (!animate) {
    wrapper.style.animation = 'none';
    wrapper.style.opacity   = '1';
  }

  const avatar = document.createElement('img');
  avatar.className = 'avatar';
  avatar.alt       = type === 'user' ? USER_NAME : 'AURA AI';
  avatar.src       = type === 'user' ? USER_AVATAR : BOT_AVATAR;
  avatar.onerror   = () => { avatar.src = makeFallbackAvatar(type); };

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.setAttribute('data-raw', text);

  if (type === 'bot' && typeof marked !== 'undefined') {
    bubble.innerHTML = marked.parse(text);
  } else {
    bubble.textContent = text;
  }

  // Timestamp
  const ts       = document.createElement('span');
  ts.className   = 'timestamp';
  ts.textContent = getTime();
  bubble.appendChild(ts);

  if (type === 'user') {
    wrapper.appendChild(bubble);
    wrapper.appendChild(avatar);
  } else {
    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
  }

  messagesEl.appendChild(wrapper);
  smoothScroll();
  if (save) saveHistory();
  return wrapper;
}

/* ============================================================
   THINKING INDICATOR
   ============================================================ */
function showThinking() {
  const wrapper = document.createElement('div');
  wrapper.className = 'message bot thinking';

  const avatar     = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src       = BOT_AVATAR;
  avatar.alt       = 'AURA AI';

  const bubble     = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = `<div class="dots-wrap"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  messagesEl.appendChild(wrapper);
  smoothScroll();
  gsap.from(wrapper, { opacity: 0, y: 8, duration: 0.2 });
  return wrapper;
}

/* ============================================================
   TYPEWRITER BOT MESSAGE
   ============================================================ */
async function typewriterMessage(text) {
  const wrapper = document.createElement('div');
  wrapper.className = 'message bot';

  const avatar     = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src       = BOT_AVATAR;
  avatar.alt       = 'AURA AI';
  avatar.onerror   = () => { avatar.src = makeFallbackAvatar('bot'); };

  const bubble     = document.createElement('div');
  bubble.className = 'bubble';
  bubble.setAttribute('data-raw', text);

  const ts       = document.createElement('span');
  ts.className   = 'timestamp';
  ts.textContent = getTime();

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  messagesEl.appendChild(wrapper);
  gsap.from(wrapper, { opacity: 0, y: 10, duration: 0.25 });

  // Word-by-word reveal
  const words = text.split(' ');
  let   built = '';

  for (let i = 0; i < words.length; i++) {
    built += (i > 0 ? ' ' : '') + words[i];

    if (typeof marked !== 'undefined') {
      bubble.innerHTML = marked.parse(built);
    } else {
      bubble.textContent = built;
    }

    bubble.appendChild(ts);
    smoothScroll();
    await delay(22 + Math.random() * 18);
  }

  saveHistory();
  return wrapper;
}

/* ============================================================
   QUICK REPLIES
   ============================================================ */
function renderQuickReplies(replies) {
  quickReplies.innerHTML = '';
  if (!replies || !replies.length) return;

  const frag = document.createDocumentFragment();
  for (const text of replies) {
    const chip       = document.createElement('button');
    chip.className   = 'quick-chip';
    chip.textContent = text;
    chip.addEventListener('click', () => {
      inputEl.value = text;
      sendMessage();
    });
    frag.appendChild(chip);
  }

  quickReplies.appendChild(frag);

  gsap.fromTo([...quickReplies.children],
    { opacity: 0, y: 8, scale: 0.92 },
    { opacity: 1, y: 0, scale: 1, duration: 0.3, stagger: 0.05, ease: 'expo.out' }
  );
}

/* ============================================================
   SEND MESSAGE
   ============================================================ */

/* ── Fetch live DB context for admin ── */
async function fetchDbContext() {
  try {
    const res = await fetch('/aura_store/chatbot/backend/db_context.php');
    if (!res.ok) return '';
    const data = await res.json();
    return JSON.stringify(data, null, 2);
  } catch (_) { return ''; }
}

async function sendMessage() {
  const text = inputEl.value.trim();
  if (!text || isSending) return;

  if (text.toLowerCase() === 'clear') {
    inputEl.value = '';
    clearChat();
    return;
  }

  isSending = true;
  sendBtn.disabled  = true;
  inputEl.disabled  = true;

  addMessage(text, 'user');
  inputEl.value = '';
  renderQuickReplies([]);

  const thinking = showThinking();
  setStatus('⚡ Thinking...');

  const dbContext = USER_ROLE === 'admin' ? await fetchDbContext() : '';

  try {
    const res = await fetch(API_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message:    text,
        email:      USER_EMAIL,
        user_name:  USER_NAME,
        user_role:  USER_ROLE,
        db_context: dbContext
      })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    thinking.remove();
    setStatus('⚡ Online · Ready');

    await typewriterMessage(data.reply);

    playNotif();
    renderQuickReplies(data.quick_replies || []);

  } catch (err) {
    thinking.remove();
    setStatus('⚠ Connection error', '#ff6b6b');
    addMessage('⚠️ AURA AI is unreachable. Make sure the server is running on port 8000.', 'bot');
    setTimeout(() => setStatus('⚡ Online · Ready'), 4000);
  } finally {
    isSending        = false;
    sendBtn.disabled = false;
    inputEl.disabled = false;
    inputEl.focus();
  }
}

/* ============================================================
   LOCAL STORAGE PERSISTENCE
   ============================================================ */
function saveHistory() {
  try {
    const nodes   = [...messagesEl.querySelectorAll('.message:not(.thinking)')];
    const history = nodes
      .slice(-MAX_HISTORY)
      .map(m => ({
        type: m.classList.contains('user') ? 'user' : 'bot',
        text: m.querySelector('.bubble')?.getAttribute('data-raw') || ''
      }))
      .filter(m => m.text);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (_) { /* quota exceeded or private mode */ }
}

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (stored.length) {
      for (const m of stored) addMessage(m.text, m.type, false, false);
    } else {
      firstTimeGreeting();
    }
  } catch (_) {
    firstTimeGreeting();
  }
}

function firstTimeGreeting() {
  const greeting = USER_ROLE === 'admin'
    ? `Hi ${USER_NAME}. I can pull up sales, low stock, users or orders. What do you need?`
    : `Hi ${USER_NAME}, I'm YUKI, the Aura Store assistant. Ask me about pieces, sizes, stock or your orders.`;

  addMessage(greeting, 'bot', true, false);

  const chips = USER_ROLE === 'admin'
    ? ['Sales', 'Low stock', 'Users', 'Orders']
    : ['Products', 'My orders', 'New arrivals', 'Help'];

  renderQuickReplies(chips);
}

/* ============================================================
   CLEAR CHAT
   ============================================================ */
function clearChat() {
  const children = [...messagesEl.children];
  if (!children.length) return;

  gsap.to(children, {
    opacity: 0,
    y: -8,
    duration: 0.18,
    stagger: 0.04,
    ease: 'power2.in',
    onComplete: () => {
      messagesEl.innerHTML   = '';
      quickReplies.innerHTML = '';
      localStorage.removeItem(STORAGE_KEY);
      firstTimeGreeting();
    }
  });
}

clearBtn.addEventListener('click', clearChat);

/* ============================================================
   KEYBOARD HANDLING
   ============================================================ */
inputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

/* ============================================================
   INIT
   ============================================================ */
loadHistory();
setTimeout(showWelcomePopup, 700);
