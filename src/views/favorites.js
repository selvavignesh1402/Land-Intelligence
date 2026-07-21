import { reloadProperties, properties as allProperties } from '../data/properties.js';
import { getFavorites, toggleFavorite } from '../data/favorites.js';
import { getPropertyImageDataUri } from '../data/property-images.js';
import { gsap } from 'gsap';
import { renderPropertyCard } from '../components/ui.js';

export function renderFavorites(appEl) {
  const canvas = document.getElementById('three-canvas');
  if (canvas) canvas.style.display = 'none';

  reloadProperties();

  function render() {
    const favIds = getFavorites();
    const favProps = favIds
      .map((id) => allProperties.find((p) => p.id === id))
      .filter(Boolean);

    appEl.innerHTML = `
      <div class="favorites-page">
        <div class="fav-shell fav-shell-header">
          <div class="admin-header fav-admin-header">
            <div>
              <div class="admin-back-row">
                <a href="#/dashboard" class="admin-back-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                  Dashboard
                </a>
              </div>
              <div class="fav-admin-title-row">
                <h1 class="admin-title fav-admin-title">Saved Properties</h1>
                <span class="fav-count">${favProps.length} ${favProps.length === 1 ? 'parcel' : 'parcels'} saved</span>
              </div>
              <p class="admin-sub fav-admin-sub">Your shortlist of parcels to revisit, compare, and review in more detail.</p>
            </div>
          </div>
        </div>

        ${favProps.length === 0 ? `
          <div class="fav-empty">
            <div class="fav-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="56" height="56"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </div>
            <h2>No saved properties yet</h2>
            <p>Browse the dashboard and tap the heart icon on any parcel to save it here.</p>
            <a href="#/dashboard" class="btn btn-primary btn-magnetic">Browse Properties</a>
          </div>
        ` : `
          <div class="fav-shell fav-shell-list">
            <div class="fav-grid">
              ${favProps.map((p, index) => renderFavCard(p, index)).join('')}
            </div>
          </div>
          <div class="fav-shell fav-shell-list fav-actions-shell">
            <div class="fav-actions">
              <a href="#/dashboard" class="btn btn-ghost btn-magnetic">Browse All Properties</a>
            </div>
          </div>
        `}
      </div>
    `;

    bindEvents();
    animateCards();
  }

  function renderFavCard(p, index) {
    return renderPropertyCard(p, {
      context: 'saved',
      favorited: true,
      showFavoriteButton: true,
      imageSrc: getPropertyImageDataUri(p.propertyType, parseInt(p.id.replace('prop-', ''), 10) * 3 + index),
    }).replace('class="prop-card prop-card--saved"', 'class="prop-card prop-card--saved fav-card anim-card" data-index="' + index + '"');
  }

  function bindEvents() {
    document.querySelectorAll('.prop-card-fav').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        toggleFavorite(id);
        render();
      });
    });
  }

  function animateCards() {
    const cards = document.querySelectorAll('.fav-card');
    if (cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 20, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.07, ease: 'power3.out' },
      );
    }
  }

  render();

  return () => {};
}
