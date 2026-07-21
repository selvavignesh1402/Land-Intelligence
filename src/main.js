import './style.css';
import './style.production.css';
import { Router } from './router.js';
import { renderLanding } from './views/landing.js';
import { renderDashboard } from './views/dashboard.js';
import { renderPropertyDetail } from './views/property-detail.js';
import { renderAdmin } from './views/admin.js';
import { renderFavorites } from './views/favorites.js';
import { initAnimations, initMobileMenu } from './animations.js';
import { showLoader } from './loader.js';
import { getFloatingChat } from './components/floating-chat.js';
import { getFavoriteCount } from './data/favorites.js';
import { initializePropertiesStore } from './data/properties.js';

const routes = [
  {
    path: '/',
    render: (el) => {
      const cleanup = renderLanding(el);
      setTimeout(() => initAnimations(), 50);
      return cleanup;
    },
  },
  {
    path: '/dashboard',
    render: (el) => {
      const cleanup = renderDashboard(el);
      setTimeout(() => initAnimations(), 50);
      return cleanup;
    },
  },
  {
    path: '/property/:id',
    render: (el, params) => {
      const cleanup = renderPropertyDetail(el, params);
      setTimeout(() => initAnimations(), 50);
      return cleanup;
    },
  },
  {
    path: '/admin',
    render: (el) => {
      const cleanup = renderAdmin(el);
      setTimeout(() => initAnimations(), 50);
      return cleanup;
    },
  },
  {
    path: '/favorites',
    render: (el) => {
      const cleanup = renderFavorites(el);
      setTimeout(() => initAnimations(), 50);
      return cleanup;
    },
  },
];

const appEl = document.getElementById('app');

async function bootApp() {
  await initializePropertiesStore();

  const shown = showLoader();
  if (shown) {
    setTimeout(() => {
      if (appEl) new Router(routes, appEl);
    }, 1200);
  } else {
    if (appEl) new Router(routes, appEl);
  }
}

bootApp();

initMobileMenu();

const floatingChat = getFloatingChat();
floatingChat.init();

function updateFloatingChatContext() {
  const hash = window.location.hash.slice(1) || '/';
  const path = hash.split('?')[0];
  const match = path.match(/^\/property\/(.+)/);
  floatingChat.setPropertyContext(match?.[1] || null);
}

function updateFavoritesBadge() {
  const badge = document.getElementById('navFavBadge');
  if (!badge) return;
  const count = getFavoriteCount();
  badge.textContent = count > 0 ? count : '';
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

window.addEventListener('hashchange', () => {
  updateFloatingChatContext();
  updateFavoritesBadge();
});
updateFloatingChatContext();
updateFavoritesBadge();

window.addEventListener('scroll', () => {
  const hash = window.location.hash.slice(1) || '/';
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  if (hash === '/') {
    navbar.classList.toggle('scrolled', window.scrollY > 80);
  } else {
    navbar.classList.add('scrolled');
  }
});
