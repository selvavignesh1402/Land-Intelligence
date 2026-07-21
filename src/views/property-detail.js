import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getPropertyById, formatPrice } from '../data/properties.js';
import { getCategoryInfo } from '../data/nearby-categories.js';
import { getPropertyImageDataUri } from '../data/property-images.js';
import { AiChat } from '../services/ai-chat.js';
import { isFavorited, toggleFavorite } from '../data/favorites.js';
import { getRiskTone } from '../components/ui.js';

export function renderPropertyDetail(appEl, params) {
  const canvas = document.getElementById('three-canvas');
  if (canvas) canvas.style.display = 'none';

  const p = getPropertyById(params.id);
  if (!p) {
    appEl.innerHTML = `<div class="detail-error"><h2>Property not found</h2><a href="#/dashboard" class="btn btn-primary">← Back to Dashboard</a></div>`;
    return;
  }

  const scoreColor = p.market.investmentScore >= 80 ? '#4D6953' : p.market.investmentScore >= 60 ? '#B58450' : '#A34E36';
  const riskColor = p.market.riskLevel === 'Low' ? '#4D6953' : p.market.riskLevel === 'Medium' ? '#B58450' : '#A34E36';
  const riskTone = getRiskTone(p.market.riskLevel);

  appEl.innerHTML = `
    <div class="detail-page">
      <div class="detail-hero">
        <img class="detail-hero-img" src="${getPropertyImageDataUri(p.propertyType, parseInt(p.id.replace('prop-', '')) * 7)}" alt="${p.title}" />
        <div class="detail-hero-overlay"></div>
        <div class="detail-hero-content">
          <a class="detail-back" href="#/dashboard">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-right: 4px;"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Back to Dashboard
          </a>
          <div class="detail-badges">
            <span class="detail-badge type">${p.propertyType}</span>
            <span class="detail-badge score" style="background:${scoreColor}">${p.market.investmentScore} Investor Score</span>
            <span class="detail-badge growth">${p.market.growthPotential} Growth</span>
            <button class="detail-fav-btn${isFavorited(p.id) ? ' active' : ''}" id="detailFavBtn" data-id="${p.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="${isFavorited(p.id) ? 'var(--red)' : 'none'}" stroke="${isFavorited(p.id) ? 'var(--red)' : 'currentColor'}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              ${isFavorited(p.id) ? 'Saved' : 'Save'}
            </button>
          </div>
          <h1 class="detail-title">${p.title}</h1>
          <p class="detail-addr">${p.surveyNo} • ${p.address}</p>
          <div class="detail-price-row">
            <span class="detail-price metric-value">${formatPrice(p.price)}</span>
            <span class="detail-ppsf">₹${p.pricePerSqft.toLocaleString('en-IN')}/sq ft</span>
          </div>
        </div>
      </div>

      <div class="detail-grid">
        <!-- Map -->
        <div class="detail-section detail-map-section anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            Location & Surrounding Intelligence
          </h3>
          <div id="detailMap" class="detail-map"></div>
          <div class="nearby-legend" id="nearbyLegend"></div>
        </div>

        <!-- Property Info -->
        <div class="detail-section anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            Key Property Specifications
          </h3>
          <div class="detail-info-grid">
            ${[
      ['Area', `${p.area.toLocaleString()} ${p.areaUnit}`],
      ['Facing', p.facing],
      ['Road Width', p.roadWidth],
      ['Zoning', p.zoning],
      ['Elevation', p.elevation],
      ['Water Source', p.waterSource],
      ['Electricity', p.electricity],
      ['Drainage System', p.drainage],
    ].map(([k, v]) => `
              <div class="info-item">
                <span class="info-label">${k}</span>
                <span class="info-value">${v}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Owner & Registry -->
        <div class="detail-section anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Owner & Registry Details
          </h3>
          <div class="detail-info-grid">
            <div class="info-item">
              <span class="info-label">Registered Owner</span>
              <span class="info-value">${p.owner}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Registration Date</span>
              <span class="info-value">${new Date(p.registrationDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Encumbrance Status</span>
              <span class="info-value">${p.encumbrance === 'Clear' ? `<span class="status-inline tone-positive">✓ ${p.encumbrance}</span>` : `<span class="status-inline tone-warning">⚠ ${p.encumbrance}</span>`}</span>
            </div>
          </div>
        </div>

        <!-- Documents -->
        <div class="detail-section detail-full anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Document Repository
          </h3>
          <p class="detail-section-sub">Digitally recorded land documents with verification status sourced from the registry records.</p>
          <div class="docs-list">
            ${p.documents.map(d => {
              const isVerified = d.status === 'Verified';
              const isAvailable = d.status === 'Available';
              const typeIcons = { ownership: '<path d="M9 12h6"/><path d="M9 16h6"/><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>', ec: '<path d="M4 22h14a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v4"/><polyline points="14 2 14 8 20 8"/><path d="M3 15h6"/><path d="M6 12v6"/>', patta: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>', tax: '<path d="M12 2v20"/><path d="M2 12h20"/><path d="M17 7l-5 5-5-5"/><path d="M17 17l-5-5-5 5"/>' };
              const icon = typeIcons[d.type] || typeIcons.ownership;
              return `
                <div class="doc-item">
                  <div class="doc-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18">${icon}</svg>
                  </div>
                  <div class="doc-info">
                    <span class="doc-name">${d.name}</span>
                    <span class="doc-type">${d.type.toUpperCase()}</span>
                  </div>
                  <span class="doc-status ${isVerified ? 'verified' : isAvailable ? 'available' : 'pending'}">${isVerified ? '✓ Verified' : isAvailable ? 'Available' : 'Pending'}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Nearby Intelligence -->
        <div class="detail-section detail-full anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            Environmental Infrastructure & Points of Interest
          </h3>
          <p class="detail-section-sub">Analysis of educational, medical, recreational, and utility connectivity surrounding the land parcel.</p>
          <div class="nearby-grid">
            ${p.nearby.map(n => {
      const cat = getCategoryInfo(n.category);
      return `
                <div class="nearby-item">
                  <div class="nearby-icon-wrap" style="color: ${cat.color}; background: rgba(0,0,0,0.03);">
                    ${cat.svg}
                  </div>
                  <div class="nearby-info">
                    <span class="nearby-name">${n.name}</span>
                    <span class="nearby-meta">${n.type} • ${n.distance}</span>
                  </div>
                  <span class="nearby-cat" style="color:${cat.color}">${cat.label}</span>
                </div>
              `;
    }).join('')}
          </div>
        </div>

        <!-- AI Analysis -->
        <div class="detail-section detail-full ai-section anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M12 2v2"/><path d="M19 5l-1.5 1.5"/><path d="M5 5l1.5 1.5"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/></svg>
            Automated Land Evaluation Model (ALEM) Insights
            <button class="detail-run-ai-btn" id="runAlemBtn" title="Regenerate analysis via AI">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="13" height="13"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
              Run AI Analysis
            </button>
          </h3>
          <div class="ai-summary">${p.aiAnalysis.summary}</div>
          <div class="ai-swot">
            <div class="swot-card strengths">
              <h4>
                <svg class="swot-card-icon" style="color:var(--green)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                Internal Strengths
              </h4>
              <ul>${p.aiAnalysis.strengths.map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
            <div class="swot-card weaknesses">
              <h4>
                <svg class="swot-card-icon" style="color:var(--amber)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                Internal Weaknesses
              </h4>
              <ul>${p.aiAnalysis.weaknesses.map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
            <div class="swot-card opportunities">
              <h4>
                <svg class="swot-card-icon" style="color:var(--accent)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                Market Opportunities
              </h4>
              <ul>${p.aiAnalysis.opportunities.map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
            <div class="swot-card risks">
              <h4>
                <svg class="swot-card-icon" style="color:var(--red)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                External Risks
              </h4>
              <ul>${p.aiAnalysis.risks.map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
          </div>
        </div>

        <!-- AI Chat Agent -->
        <div class="detail-section detail-full ai-chat-section anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            LÄND AI Agent — Ask Anything
          </h3>
          <p class="detail-section-sub">Ask the AI about this property, request a SWOT analysis, compare with market data, or get investment insights.</p>
          <div class="ai-chat-messages" id="aiChatMessages" aria-live="polite" aria-label="AI property conversation">
            <div class="ai-chat-welcome">
              <div class="ai-chat-welcome-icon">◆</div>
              <p>I'm your LÄND AI assistant. Ask me about this property — investment potential, nearby amenities, market comparables, or a full SWOT analysis.</p>
              <div class="ai-chat-suggestions">
                <button class="ai-chat-suggestion" data-prompt="Give me a SWOT analysis of this property">SWOT Analysis</button>
                <button class="ai-chat-suggestion" data-prompt="What is the investment potential and estimated value?">Investment Score</button>
                <button class="ai-chat-suggestion" data-prompt="Compare this with similar properties in the area">Comparables</button>
                <button class="ai-chat-suggestion" data-prompt="What nearby amenities and infrastructure are available?">Nearby Insights</button>
              </div>
            </div>
          </div>
          <div class="ai-chat-input-row">
            <input type="text" class="ai-chat-input" id="aiChatInput" placeholder="Ask about this property..." />
            <button class="ai-chat-send" id="aiChatSend" type="button" aria-label="Send message">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
        </div>

        <!-- Valuation Inputs -->
        <div class="detail-section detail-full anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M4 15l4-6 4 3 4-8 4 11"/></svg>
            Deterministic Valuation Inputs
          </h3>
          <p class="detail-section-sub">Visible drivers used by the valuation engine so the score can be explained clearly during the demo.</p>
          <div class="detail-info-grid">
            <div class="info-item">
              <span class="info-label">Location Score</span>
              <span class="info-value">${p.valuationInputs.locationScore}/10</span>
            </div>
            <div class="info-item">
              <span class="info-label">Road Width</span>
              <span class="info-value">${p.valuationInputs.roadWidthFt} ft</span>
            </div>
            <div class="info-item">
              <span class="info-label">Amenity Score</span>
              <span class="info-value">${p.valuationInputs.nearbyAmenityScore}/10</span>
            </div>
            <div class="info-item">
              <span class="info-label">Utility Score</span>
              <span class="info-value">${p.valuationInputs.utilityScore}/10</span>
            </div>
            <div class="info-item">
              <span class="info-label">Development Score</span>
              <span class="info-value">${p.valuationInputs.developmentScore}/10</span>
            </div>
            <div class="info-item">
              <span class="info-label">Legal Risk Score</span>
              <span class="info-value">${p.valuationInputs.legalRiskScore}/10</span>
            </div>
          </div>
        </div>

        <!-- Market Intelligence -->
        <div class="detail-section detail-full anim-card">
          <h3 class="detail-section-title">
            <svg class="detail-section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            Market & Investment Valuation Metrics
          </h3>
          <div class="market-grid">
            <div class="market-card main-score">
              <span class="market-card-label">Investment Rating</span>
              <div class="score-gauge">
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(44, 95, 246, 0.08)" stroke-width="8"/>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="${scoreColor}" stroke-width="8"
                    stroke-dasharray="${p.market.investmentScore * 3.14} 314"
                    stroke-linecap="round" transform="rotate(-90 60 60)"/>
                </svg>
                <span class="score-value metric-value" style="color:${scoreColor}">${p.market.investmentScore}</span>
              </div>
            </div>
            <div class="market-card">
              <span class="market-card-label">Estimated Valuation</span>
              <span class="market-card-value metric-value">${formatPrice(p.market.estimatedValue)}</span>
            </div>
            <div class="market-card">
              <span class="market-card-label">Growth Profile</span>
              <span class="market-card-value accent">${p.market.growthPotential}</span>
            </div>
            <div class="market-card">
              <span class="market-card-label">Risk Profile</span>
              <span class="market-card-value metric-value tone-${riskTone}" style="color:${riskColor}">${p.market.riskLevel}</span>
            </div>
            <div class="market-card">
              <span class="market-card-label">Avg Appreciation Rate</span>
              <span class="market-card-value metric-value">${p.market.appreciationRate}</span>
            </div>
            <div class="market-card">
              <span class="market-card-label">Growth Score</span>
              <span class="market-card-value accent">${p.aiModel.growthScore}</span>
            </div>
            <div class="market-card">
              <span class="market-card-label">Risk Score</span>
              <span class="market-card-value metric-value tone-${riskTone}" style="color:${riskColor}">${p.aiModel.riskScore}</span>
            </div>
          </div>
          <div class="market-reco">
            <h4>Strategic Advisory & Transaction Recommendation</h4>
            <p>${p.market.recommendation}</p>
          </div>
        </div>
      </div>

      <footer class="detail-footer">
        <div class="section-container">
          <div class="footer-bottom footer-bottom-plain">
            <span>&copy; 2026 LÄND Intelligence. Proprietary valuation model.</span>
            <div class="footer-bottom-links">
              <a href="#/">Home</a><a href="#/dashboard">Dashboard</a><a href="#/admin">Admin</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `;

  // Init map
  const map = L.map('detailMap', { zoomControl: false }).setView([p.lat, p.lng], 15);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OSM &copy; CARTO', subdomains: 'abcd', maxZoom: 19,
  }).addTo(map);

  // Property marker with professional star icon (rendered clean)
  const propIcon = L.divIcon({
    className: 'custom-marker',
    html: `<div class="marker-pin property-pin" style="background:#2C2C2B">
      <span style="font-size:1.1rem; line-height:36px; display:inline-block">★</span>
    </div>`,
    iconSize: [40, 48], iconAnchor: [20, 48],
  });
  L.marker([p.lat, p.lng], { icon: propIcon }).addTo(map).bindPopup(`<strong>${p.title}</strong>`).openPopup();

  // Distance rings (500m, 1km, 2km) at current map center
  const radiusM = (meters) => meters / 111320 / Math.cos(p.lat * Math.PI / 180);
  [
    { r: 500, color: 'rgba(44, 95, 246, 0.13)', weight: 1 },
    { r: 1000, color: 'rgba(44, 95, 246, 0.09)', weight: 1 },
    { r: 2000, color: 'rgba(44, 95, 246, 0.05)', weight: 1 },
  ].forEach(({ r, color, weight }) => {
    L.circle([p.lat, p.lng], {
      radius: r,
      color,
      weight,
      fillColor: color,
      fillOpacity: 0.06,
      dashArray: r === 500 ? null : '4 4',
    }).addTo(map);
  });

  // Nearby markers with clean SVG pins (no emojis in Leaflet markers!)
  p.nearby.forEach((n, i) => {
    const cat = getCategoryInfo(n.category);
    const offsetLat = p.lat + (Math.random() - 0.5) * 0.008;
    const offsetLng = p.lng + (Math.random() - 0.5) * 0.008;

    // Injecting cleaner SVG pointer inside marker-nearby
    const icon = L.divIcon({
      className: 'custom-marker nearby-marker',
      html: `<div class="marker-nearby" style="background:${cat.color}; color:#fff; display:flex; align-items:center; justify-content:center; border:2px solid #fff; border-radius:50%; width:28px; height:28px; box-shadow:var(--shadow-md); padding:4px;">
        ${cat.svg}
      </div>`,
      iconSize: [28, 28], iconAnchor: [14, 14],
    });

    L.marker([offsetLat, offsetLng], { icon }).addTo(map)
      .bindPopup(`<strong>${n.name}</strong><br/>${n.type} • ${n.distance}`);
  });

  // AI Chat Agent
  const chat = new AiChat(params.id);
  const chatMessages = document.getElementById('aiChatMessages');
  const chatInput = document.getElementById('aiChatInput');
  const chatSend = document.getElementById('aiChatSend');

  function addChatMessage(text, isUser = false) {
    const welcome = chatMessages.querySelector('.ai-chat-welcome');
    if (welcome) welcome.style.display = 'none';

    const msg = document.createElement('div');
      msg.className = `ai-chat-msg ${isUser ? 'user' : 'ai'}`;
      msg.setAttribute('role', 'listitem');

    if (!isUser) {
      msg.innerHTML = `<div class="ai-chat-msg-avatar">◆</div><div class="ai-chat-msg-bubble"></div>`;
      const bubble = msg.querySelector('.ai-chat-msg-bubble');

      let idx = 0;
      const interval = setInterval(() => {
        if (idx < text.length) {
          bubble.textContent += text[idx];
          idx++;
          chatMessages.scrollTop = chatMessages.scrollHeight;
        } else {
          clearInterval(interval);
        }
      }, 8);

      chatMessages.appendChild(msg);
      chatMessages.scrollTop = chatMessages.scrollHeight;

      return bubble;
    }

    msg.innerHTML = `<div class="ai-chat-msg-bubble user">${text}</div>`;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function addErrorMsg(text) {
    const msg = document.createElement('div');
    msg.className = 'ai-chat-msg error';
    msg.setAttribute('role', 'alert');
    msg.innerHTML = `<div class="ai-chat-msg-bubble error">${text}</div>`;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function setLoading(loading) {
    chatInput.disabled = loading;
    chatSend.disabled = loading;
    chatSend.classList.toggle('loading', loading);
  }

  function handleSend() {
    const text = chatInput.value.trim();
    if (!text) return;

    chatInput.value = '';
    addChatMessage(text, true);
    setLoading(true);

    chat.send(text);
  }

  chat.onChunk((chunk, full) => {
    let lastMsg = chatMessages.querySelector('.ai-chat-msg:last-child .ai-chat-msg-bubble:not(.user)');
    if (!lastMsg) {
      addChatMessage('');
      lastMsg = chatMessages.querySelector('.ai-chat-msg:last-child .ai-chat-msg-bubble:not(.user)');
    }
    if (lastMsg) {
      lastMsg.textContent = full;
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  });

  chat.onDone(() => {
    setLoading(false);
  });

  chat.onError((err) => {
    addErrorMsg(err);
    setLoading(false);
  });

  chatSend.addEventListener('click', handleSend);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSend();
  });

  // Suggestion buttons
  chatMessages.addEventListener('click', (e) => {
    const btn = e.target.closest('.ai-chat-suggestion');
    if (btn) {
      chatInput.value = btn.dataset.prompt;
      handleSend();
    }
  });

  // Favorite toggle
  const favBtn = document.getElementById('detailFavBtn');
  if (favBtn) {
    favBtn.addEventListener('click', () => {
      toggleFavorite(p.id);
      const nowFaved = isFavorited(p.id);
      favBtn.classList.toggle('active', nowFaved);
      const svg = favBtn.querySelector('svg');
      if (svg) {
        svg.setAttribute('fill', nowFaved ? 'var(--red)' : 'none');
        svg.setAttribute('stroke', nowFaved ? 'var(--red)' : 'currentColor');
      }
      favBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="${nowFaved ? 'var(--red)' : 'none'}" stroke="${nowFaved ? 'var(--red)' : 'currentColor'}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        ${nowFaved ? 'Saved' : 'Save'}
      `;
    });
  }

  // Run AI Analysis button
  const runAlemBtn = document.getElementById('runAlemBtn');
  if (runAlemBtn) {
    runAlemBtn.addEventListener('click', () => {
      chatInput.value = `Give me a comprehensive SWOT analysis and investment recommendation for this land parcel at ${p.address}. Include market positioning, risk factors, and estimated value appreciation.`;
      chatInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => chatInput.focus(), 400);
    });
  }

  return () => { map.remove(); };
}
