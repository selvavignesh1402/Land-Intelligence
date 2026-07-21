import { formatPrice } from '../data/properties.js';

export function getScoreTone(score) {
  if (score >= 80) return 'positive';
  if (score >= 60) return 'warning';
  return 'critical';
}

export function getRiskTone(riskLevel) {
  if (riskLevel === 'Low') return 'positive';
  if (riskLevel === 'Medium') return 'warning';
  return 'critical';
}

export function getGrowthTone(growthPotential) {
  if (growthPotential === 'Very High' || growthPotential === 'High') return 'positive';
  if (growthPotential === 'Moderate-High' || growthPotential === 'Moderate') return 'warning';
  return 'neutral';
}

export function renderSectionIntro({ tag, title, subtitle = '', align = 'left', titleClassName = '' }) {
  const alignClass = align === 'center' ? 'section-intro section-intro-center' : 'section-intro';
  return `
    <div class="${alignClass}">
      <p class="section-tag anim-reveal">${tag}</p>
      <h2 class="section-title anim-reveal ${titleClassName}">${title}</h2>
      ${subtitle ? `<p class="section-subtitle anim-reveal">${subtitle}</p>` : ''}
    </div>
  `;
}

export function renderPropertyCard(property, options = {}) {
  const {
    imageSrc,
    context = 'dashboard',
    favorited = false,
    showFavoriteButton = true,
    showGrowthBadge = true,
    imageAlt = property.title,
  } = options;
  const scoreTone = getScoreTone(property.market.investmentScore);
  const growthTone = getGrowthTone(property.market.growthPotential);
  const trendLabel = property.market.growthPotential === 'Very High' || property.market.growthPotential === 'High'
    ? 'Hot'
    : '';

  return `
    <article class="prop-card prop-card--${context}" data-id="${property.id}">
      <div class="prop-card-img-wrap">
        <img class="prop-card-img" src="${imageSrc}" alt="${imageAlt}" loading="lazy" />
        <a class="prop-card-hitarea" href="#/property/${property.id}" aria-label="View details for ${property.title}"></a>
        ${showFavoriteButton ? `
          <button
            class="prop-card-fav ${favorited ? 'active' : ''}"
            data-id="${property.id}"
            type="button"
            aria-label="${favorited ? 'Remove from saved properties' : 'Save property'}"
            title="${favorited ? 'Remove from saved' : 'Save property'}"
          >
            <svg viewBox="0 0 24 24" fill="${favorited ? 'var(--red)' : 'none'}" stroke="${favorited ? 'var(--red)' : 'currentColor'}" stroke-width="2" width="16" height="16">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        ` : ''}
        <div class="prop-card-badges">
          <span class="prop-card-type">${property.propertyType}</span>
          ${trendLabel ? `<span class="prop-card-trend">${trendLabel}</span>` : ''}
        </div>
      </div>
      <div class="prop-card-body">
        <div class="prop-card-top">
          <div class="prop-card-type-wrap"></div>
          <span class="prop-card-score metric-value tone-${scoreTone}">${property.market.investmentScore}</span>
        </div>
        <h3 class="prop-card-title"><a class="prop-card-title-link" href="#/property/${property.id}">${property.title}</a></h3>
        <p class="prop-card-addr">${property.surveyNo} • ${property.address.split(',').slice(0, 2).join(', ')}</p>
        <div class="prop-card-tags">
          <span>${property.area.toLocaleString('en-IN')} ${property.areaUnit}</span>
          <span>${property.facing}</span>
          <span>${property.zoning}</span>
        </div>
        <div class="prop-card-footer">
          <span class="prop-card-price metric-value">${formatPrice(property.price)}</span>
          <div class="prop-card-footer-right">
            <span class="prop-card-ppsf">Rs ${property.pricePerSqft.toLocaleString('en-IN')}/sqft</span>
            ${showGrowthBadge ? `<span class="prop-card-growth tone-${growthTone}">${property.market.growthPotential}</span>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}
