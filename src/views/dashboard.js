import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { reloadProperties, properties as allProperties, searchProperties, formatPrice } from '../data/properties.js';
import { getPropertyImageDataUri } from '../data/property-images.js';
import { isFavorited, toggleFavorite, getFavoriteCount } from '../data/favorites.js';
import { navigate } from '../router.js';
import { gsap } from 'gsap';
import { getScoreTone, renderPropertyCard } from '../components/ui.js';

function getRoutePath() {
  return window.location.hash.slice(1).split('?')[0] || '/dashboard';
}

function matchesType(property, type) {
  if (type === 'all') return true;
  if (type === 'Residential') {
    return property.propertyType.toLowerCase().includes('residential') ||
      property.propertyType.toLowerCase().includes('villa');
  }
  if (type === 'Commercial') {
    return property.propertyType.toLowerCase().includes('commercial') ||
      property.propertyType.toLowerCase().includes('mixed') ||
      property.propertyType.toLowerCase().includes('industrial');
  }
  return property.propertyType.toLowerCase().includes(type.toLowerCase());
}

function matchesBudget(property, budget) {
  if (budget === 'all') return true;
  if (budget === 'under-60') return property.price < 6000000;
  if (budget === '60-100') return property.price >= 6000000 && property.price <= 10000000;
  if (budget === 'over-100') return property.price > 10000000;
  return true;
}

function sortResults(results, sortKey) {
  const next = [...results];
  if (sortKey === 'price-asc') next.sort((a, b) => a.price - b.price);
  if (sortKey === 'price-desc') next.sort((a, b) => b.price - a.price);
  if (sortKey === 'area-desc') next.sort((a, b) => b.area - a.area);
  if (sortKey === 'score') next.sort((a, b) => b.market.investmentScore - a.market.investmentScore);
  return next;
}

export function renderDashboard(appEl) {
  reloadProperties();

  const hashParts = window.location.hash.split('?');
  const urlParams = new URLSearchParams(hashParts[1] || '');
  const initialQuery = urlParams.get('q') || '';
  const initialType = urlParams.get('type') || 'all';
  const initialSort = urlParams.get('sort') || 'score';
  const initialScore = urlParams.get('score') || 'all';
  const initialBudget = urlParams.get('budget') || 'all';

  appEl.innerHTML = `
    <div class="dashboard">
      <div class="dash-sidebar">
        <div class="dash-filter-sticky">
          <div class="dash-sidebar-header entrance">
            <span class="dash-sidebar-title">Property Explorer</span>
            <span class="dash-sidebar-count" id="resultCount">${allProperties.length}</span>
          </div>
          <div class="dash-search entrance">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input type="text" id="dashSearch" placeholder="Search by name, survey no, or location..." value="${initialQuery}" />
            <button class="search-clear" id="searchClear" type="button" aria-label="Clear search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="dash-filters entrance">
            <button class="filter-chip${initialType === 'all' ? ' active' : ''}" data-filter="all" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              All
            </button>
            <button class="filter-chip${initialType === 'Residential' ? ' active' : ''}" data-filter="Residential" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              Residential
            </button>
            <button class="filter-chip${initialType === 'Commercial' ? ' active' : ''}" data-filter="Commercial" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="9" y2="8"/><line x1="15" y1="6" x2="15" y2="8"/><line x1="9" y1="12" x2="9" y2="14"/><line x1="15" y1="12" x2="15" y2="14"/><line x1="9" y1="18" x2="9" y2="20"/><line x1="15" y1="18" x2="15" y2="20"/></svg>
              Commercial
            </button>
            <button class="filter-chip${initialType === 'Agricultural' ? ' active' : ''}" data-filter="Agricultural" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 22V2"/></svg>
              Agricultural
            </button>
          </div>
          <div class="dash-toolbar entrance">
            <select class="dash-select" id="scoreFilter" aria-label="Minimum score filter">
              <option value="all"${initialScore === 'all' ? ' selected' : ''}>Any score</option>
              <option value="60"${initialScore === '60' ? ' selected' : ''}>Score 60+</option>
              <option value="75"${initialScore === '75' ? ' selected' : ''}>Score 75+</option>
              <option value="85"${initialScore === '85' ? ' selected' : ''}>Score 85+</option>
            </select>
            <select class="dash-select" id="budgetFilter" aria-label="Budget filter">
              <option value="all"${initialBudget === 'all' ? ' selected' : ''}>Any budget</option>
              <option value="under-60"${initialBudget === 'under-60' ? ' selected' : ''}>Under 60L</option>
              <option value="60-100"${initialBudget === '60-100' ? ' selected' : ''}>60L-1Cr</option>
              <option value="over-100"${initialBudget === 'over-100' ? ' selected' : ''}>Above 1Cr</option>
            </select>
            <select class="dash-select" id="sortFilter" aria-label="Sort properties">
              <option value="score"${initialSort === 'score' ? ' selected' : ''}>Top score</option>
              <option value="price-asc"${initialSort === 'price-asc' ? ' selected' : ''}>Price low-high</option>
              <option value="price-desc"${initialSort === 'price-desc' ? ' selected' : ''}>Price high-low</option>
              <option value="area-desc"${initialSort === 'area-desc' ? ' selected' : ''}>Largest area</option>
            </select>
          </div>
          <div class="dash-resultbar">
            <div class="dash-resultcopy" id="resultCopy">Showing all parcels</div>
            <div class="dash-active-filters" id="activeFilters"></div>
            <button class="dash-reset" id="resetFilters" type="button">Reset</button>
          </div>
        </div>
        <div class="dash-list entrance" id="propertyList">
          <div class="dash-summary entrance">
            <div class="dash-stat">
              <span class="dash-stat-num metric-value" id="statCount">${allProperties.length}</span>
              <span class="dash-stat-label">Listings</span>
            </div>
            <div class="dash-stat">
              <span class="dash-stat-num metric-value" id="statAvgPrice">-</span>
              <span class="dash-stat-label">Avg /sqft</span>
            </div>
            <div class="dash-stat">
              <span class="dash-stat-num metric-value" id="statAvgScore">-</span>
              <span class="dash-stat-label">Avg Score</span>
            </div>
            <div class="dash-stat">
              <span class="dash-stat-num metric-value" id="statTotalValue">-</span>
              <span class="dash-stat-label">Total Value</span>
            </div>
          </div>
        </div>
      </div>
      <div class="dash-map-wrap">
        <div id="dashMap" class="dash-map"></div>
        <div id="dashMapEmpty" class="dash-map-empty" style="display:none">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="36" height="36"><circle cx="12" cy="12" r="10"/><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <p>No parcels match your filters</p>
          <span>Try adjusting or clearing your search criteria</span>
        </div>
        <div class="map-legend" id="mapLegend">
          <div class="map-legend-item"><span class="legend-dot high"></span> 80+ Score</div>
          <div class="map-legend-item"><span class="legend-dot mid"></span> 60-79 Score</div>
          <div class="map-legend-item"><span class="legend-dot low"></span> Below 60</div>
        </div>
      </div>
    </div>
  `;

  const map = L.map('dashMap', { zoomControl: false, attributionControl: true }).setView([11.025, 76.963], 13);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd', maxZoom: 19,
  }).addTo(map);

  const createIcon = (score) => {
    const color = score >= 80 ? '#4D6953' : score >= 60 ? '#B58450' : '#A34E36';
    const size = score >= 80 ? 42 : score >= 60 ? 36 : 30;
    return L.divIcon({
      className: 'custom-marker',
      html: `<div class="marker-pin" style="background:${color};width:${size}px;height:${size}px"><span style="font-size:${size > 36 ? '0.75rem' : '0.65rem'}">${score}</span></div>`,
      iconSize: [size, size + 8], iconAnchor: [size / 2, size + 8], popupAnchor: [0, -(size + 8)],
    });
  };

  const searchEl = document.getElementById('dashSearch');
  const clearBtn = document.getElementById('searchClear');
  const scoreFilterEl = document.getElementById('scoreFilter');
  const budgetFilterEl = document.getElementById('budgetFilter');
  const sortFilterEl = document.getElementById('sortFilter');
  const resultCountEl = document.getElementById('resultCount');
  const resultCopyEl = document.getElementById('resultCopy');
  const activeFiltersEl = document.getElementById('activeFilters');
  const resetFiltersEl = document.getElementById('resetFilters');

  const markers = [];
  let currentFilter = initialType;
  let currentSort = initialSort;
  let currentMinScore = initialScore;
  let currentBudget = initialBudget;
  let highlightedMarker = null;

  function syncUrlState() {
    const params = new URLSearchParams();
    const query = searchEl.value.trim();
    if (query) params.set('q', query);
    if (currentFilter !== 'all') params.set('type', currentFilter);
    if (currentSort !== 'score') params.set('sort', currentSort);
    if (currentMinScore !== 'all') params.set('score', currentMinScore);
    if (currentBudget !== 'all') params.set('budget', currentBudget);
    const nextHash = params.toString() ? `#${getRoutePath()}?${params.toString()}` : `#${getRoutePath()}`;
    window.history.replaceState(null, '', nextHash);
  }

  function updateActiveState(results) {
    const activeTokens = [];
    const query = searchEl.value.trim();
    if (query) activeTokens.push(`Query: ${query}`);
    if (currentFilter !== 'all') activeTokens.push(`Type: ${currentFilter}`);
    if (currentMinScore !== 'all') activeTokens.push(`Score: ${currentMinScore}+`);
    if (currentBudget === 'under-60') activeTokens.push('Budget: Under 60L');
    if (currentBudget === '60-100') activeTokens.push('Budget: 60L-1Cr');
    if (currentBudget === 'over-100') activeTokens.push('Budget: Above 1Cr');
    if (currentSort === 'price-asc') activeTokens.push('Sort: Price low-high');
    if (currentSort === 'price-desc') activeTokens.push('Sort: Price high-low');
    if (currentSort === 'area-desc') activeTokens.push('Sort: Largest area');

    resultCountEl.textContent = results.length;
    resultCopyEl.textContent = results.length
      ? `Showing ${results.length} parcel${results.length === 1 ? '' : 's'} in Ganapathy`
      : 'No parcels match the current search';
    activeFiltersEl.innerHTML = activeTokens.length
      ? activeTokens.map((token) => `<span class="dash-filter-token">${token}</span>`).join('')
      : '';
  }

  function renderList(results) {
    const listEl = document.getElementById('propertyList');
    if (!listEl) return;

    const countEl = document.getElementById('statCount');
    const avgPriceEl = document.getElementById('statAvgPrice');
    const avgScoreEl = document.getElementById('statAvgScore');
    const totalValueEl = document.getElementById('statTotalValue');

    countEl.textContent = results.length;
    updateActiveState(results);

    if (results.length > 0) {
      const avgPrice = results.reduce((sum, p) => sum + p.pricePerSqft, 0) / results.length;
      avgPriceEl.textContent = `Rs ${Math.round(avgPrice).toLocaleString('en-IN')}`;
      const avgScore = Math.round(results.reduce((sum, p) => sum + p.market.investmentScore, 0) / results.length);
      avgScoreEl.textContent = avgScore;
      const totalValue = results.reduce((sum, p) => sum + p.price, 0);
      totalValueEl.textContent = formatPrice(totalValue);
    } else {
      avgPriceEl.textContent = '-';
      avgScoreEl.textContent = '-';
      totalValueEl.textContent = '-';
    }

    if (results.length === 0) {
      listEl.innerHTML = `
        <div class="dash-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="40" height="40"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          <p>No properties match your search</p>
          <span>Try adjusting your filters or search query</span>
          <button class="btn btn-secondary dash-empty-reset" id="emptyResetBtn" type="button">Clear filters</button>
        </div>
      `;
      document.getElementById('emptyResetBtn')?.addEventListener('click', resetFilters);
      return;
    }

    listEl.innerHTML = results.map((property, index) => {
      const favorited = isFavorited(property.id);

      return renderPropertyCard(property, {
        context: 'dashboard',
        favorited,
        showFavoriteButton: true,
        imageSrc: getPropertyImageDataUri(property.propertyType, parseInt(property.id.replace('prop-', ''), 10) * 3 + index),
      }).replace('data-id="' + property.id + '"', 'data-id="' + property.id + '" data-index="' + index + '"');
    }).join('');

    listEl.querySelectorAll('.prop-card').forEach((card) => {
      const id = card.dataset.id;
      const index = Number(card.dataset.index);

      card.querySelector('.prop-card-fav')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(id);
        updateFavBadge();
        applyFilters();
      });

      card.addEventListener('mouseenter', () => {
        if (highlightedMarker && highlightedMarker.getElement()) {
          const prevPin = highlightedMarker.getElement().querySelector('.marker-pin');
          if (prevPin) {
            prevPin.style.transform = '';
            prevPin.style.boxShadow = '';
            prevPin.style.border = '';
          }
        }
        if (markers[index]) {
          const el = markers[index].getElement();
          if (el) {
            const pin = el.querySelector('.marker-pin');
            if (pin) {
              pin.style.transform = 'rotate(-45deg) scale(1.25)';
              pin.style.boxShadow = '0 4px 24px rgba(44, 95, 246, 0.4)';
              pin.style.border = '2px solid #fff';
            }
          }
          highlightedMarker = markers[index];
        }
      });

      card.addEventListener('mouseleave', () => {
        if (markers[index]) {
          const el = markers[index].getElement();
          if (el) {
            const pin = el.querySelector('.marker-pin');
            if (pin) {
              pin.style.transform = '';
              pin.style.boxShadow = '';
              pin.style.border = '';
            }
          }
        }
        highlightedMarker = null;
      });
    });

    const cards = listEl.querySelectorAll('.prop-card');
    if (cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 15, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.04, ease: 'power2.out', overwrite: 'auto' },
      );
    }
  }

  function updateMarkers(results) {
    markers.forEach((m) => map.removeLayer(m));
    markers.length = 0;

    results.forEach((property, idx) => {
      const scoreTone = getScoreTone(property.market.investmentScore);
      const marker = L.marker([property.lat, property.lng], { icon: createIcon(property.market.investmentScore) }).addTo(map);
      marker.bindPopup(`
        <div class="map-popup">
          <div class="map-popup-title">${property.title}</div>
          <div class="map-popup-address">${property.address.split(',').slice(0, 2).join(', ')}</div>
          <div class="map-popup-row">
            <span class="map-popup-price">${formatPrice(property.price)}</span>
            <span class="map-popup-score tone-${scoreTone}">Score ${property.market.investmentScore}</span>
          </div>
          <div class="map-popup-link">View details →</div>
        </div>
      `);

      const cardEl = document.querySelector(`.prop-card[data-id="${property.id}"]`);
      marker.on('mouseover', () => {
        if (cardEl) {
          cardEl.classList.add('card-highlighted');
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
      marker.on('mouseout', () => {
        if (cardEl) cardEl.classList.remove('card-highlighted');
      });
      marker.on('click', () => navigate(`/property/${property.id}`));
      markers.push(marker);
    });

    const emptyMapEl = document.getElementById('dashMapEmpty');
    if (emptyMapEl) emptyMapEl.style.display = results.length === 0 ? 'flex' : 'none';

    if (results.length > 0) {
      const group = L.featureGroup(markers);
      map.fitBounds(group.getBounds().pad(0.25));
    } else {
      map.setView([11.025, 76.963], 13);
    }
  }

  function applyFilters() {
    const query = searchEl.value || '';

    let results = searchProperties({
      query,
    });
    results = results.filter((p) => matchesType(p, currentFilter));
    if (currentMinScore !== 'all') results = results.filter((p) => p.market.investmentScore >= Number(currentMinScore));
    results = results.filter((p) => matchesBudget(p, currentBudget));
    results = sortResults(results, currentSort);
    syncUrlState();
    renderList(results);
    updateMarkers(results);
  }

  function resetFilters() {
    searchEl.value = '';
    currentFilter = 'all';
    currentSort = 'score';
    currentMinScore = 'all';
    currentBudget = 'all';
    scoreFilterEl.value = 'all';
    budgetFilterEl.value = 'all';
    sortFilterEl.value = 'score';
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.filter === 'all');
    });
    applyFilters();
    searchEl.focus();
  }

  function updateFavBadge() {
    const navBadge = document.getElementById('navFavBadge');
    if (navBadge) {
      const count = getFavoriteCount();
      navBadge.textContent = count > 0 ? count : '';
      navBadge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
  }

  searchEl.addEventListener('input', () => {
    clearBtn.classList.toggle('visible', !!searchEl.value);
    applyFilters();
  });

  clearBtn.addEventListener('click', () => {
    searchEl.value = '';
    applyFilters();
    searchEl.focus();
  });

  scoreFilterEl.addEventListener('change', () => {
    currentMinScore = scoreFilterEl.value;
    applyFilters();
  });

  budgetFilterEl.addEventListener('change', () => {
    currentBudget = budgetFilterEl.value;
    applyFilters();
  });

  sortFilterEl.addEventListener('change', () => {
    currentSort = sortFilterEl.value;
    applyFilters();
  });

  resetFiltersEl.addEventListener('click', resetFilters);

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach((c) => {
        c.classList.remove('active');
      });
      chip.classList.add('active');
      currentFilter = chip.dataset.filter;
      applyFilters();
    });
  });

  applyFilters();
  updateFavBadge();
  setTimeout(() => map.invalidateSize(), 50);

  const entranceEls = document.querySelectorAll('.entrance');
  entranceEls.forEach((el) => {
    requestAnimationFrame(() => {
      el.classList.add(`${el.className.split(' ')[1]}-active`);
    });
  });

  const chips = document.querySelectorAll('.filter-chip');
  chips.forEach((chip, i) => {
    chip.style.animationDelay = `${0.38 + i * 0.07}s`;
    requestAnimationFrame(() => chip.classList.add('spring-in'));
  });

  if (searchEl.value) clearBtn.classList.add('visible');

  return () => {
    map.remove();
  };
}
