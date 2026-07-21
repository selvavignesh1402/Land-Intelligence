import {
  reloadProperties,
  properties as allProperties,
  formatPrice,
  getAdminStats,
  addProperty,
  updateProperty,
  deleteProperty,
} from '../data/properties.js';
import { navigate } from '../router.js';

const CATEGORIES = ['transport', 'education', 'health', 'commercial', 'recreation', 'finance', 'government', 'utility', 'residential'];

export function renderAdmin(appEl) {
  const canvas = document.getElementById('three-canvas');
  if (canvas) canvas.style.display = 'none';

  let modalState = null;
  let editProperty = null;
  let formErrors = [];

  function getProps() {
    reloadProperties();
    return allProperties;
  }

  function render() {
    const stats = getStats();
    const props = getProps();
    const featuredCount = props.filter((p) => (p.market?.investmentScore || 0) >= 80).length;

    appEl.innerHTML = `
      <div class="admin-page">
        <div class="admin-hero card">
          <div class="admin-header admin-header-redesign">
            <div class="admin-header-copy">
              <div class="admin-back-row">
                <a href="#/dashboard" class="admin-back-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                  Dashboard
                </a>
              </div>
              <div class="admin-eyebrow-row">
                <span class="admin-eyebrow">Registry Operations</span>
                <span class="admin-status-pill">Live Registry</span>
              </div>
              <h1 class="admin-title">Land Registry Command Center</h1>
              <p class="admin-sub admin-sub-wide">Track valuation quality, curate parcel records, and keep high-conviction inventory ready for client review.</p>
            </div>
            <div class="admin-hero-actions">
              <button class="btn btn-primary admin-primary-cta" id="addPropBtn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Add Land Parcel
              </button>
              <p class="admin-cta-note">High-conviction parcels: <strong>${featuredCount}</strong></p>
            </div>
          </div>

          <div class="admin-hero-grid">
            <div class="admin-hero-value">
              <span class="admin-hero-label">Managed Portfolio Value</span>
              <strong class="admin-hero-amount">${formatPrice(stats.totalValue)}</strong>
              <p class="admin-hero-note">Average valuation ${formatPrice(Math.round(stats.totalValue / Math.max(stats.count, 1)))} across ${stats.count} active records.</p>
            </div>
            <div class="admin-hero-panel">
              <div class="admin-hero-panel-title">Registry Health</div>
              <div class="admin-hero-metrics">
                <div>
                  <span>Avg score</span>
                  <strong>${stats.avgScore}</strong>
                </div>
                <div>
                  <span>Top tier</span>
                  <strong>${featuredCount}</strong>
                </div>
                <div>
                  <span>Zoning mix</span>
                  <strong>${stats.zoningCount}</strong>
                </div>
              </div>
              <p class="admin-hero-panel-note">${stats.zoningLabel || 'No zoning breakdown available yet.'}</p>
            </div>
          </div>
        </div>

        <div class="admin-stats-row">
          ${renderStatCards(stats)}
        </div>

        <section class="admin-registry-shell card">
          <div class="admin-registry-head">
            <div class="admin-registry-copy">
              <div class="admin-registry-index">02</div>
              <div>
              <span class="admin-section-kicker">Parcel Registry</span>
              <h2 class="admin-section-title">Operational inventory</h2>
              <p class="admin-section-sub">Review record quality, valuation posture, and action readiness for every parcel in one place.</p>
              </div>
            </div>
            <div class="admin-registry-meta">
              <div class="admin-registry-meta-card">
                <span class="admin-registry-meta-label">Active</span>
                <strong>${props.length}</strong>
              </div>
              <div class="admin-registry-meta-card">
                <span class="admin-registry-meta-label">Updated</span>
                <strong>${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</strong>
              </div>
            </div>
          </div>

          <div class="admin-list" id="adminList">
            ${renderRecordList(props)}
          </div>
        </section>

        <footer class="detail-footer">
          <div class="section-container">
            <div class="footer-bottom footer-bottom-plain">
              <span>Last updated: ${new Date().toLocaleString('en-IN')}</span>
              <div class="footer-bottom-links">
                <a href="#/">Home</a><a href="#/dashboard">Dashboard</a><a href="#/admin">Admin</a>
              </div>
            </div>
          </div>
        </footer>
      </div>

      <div class="admin-modal" id="adminModal">
        <div class="admin-modal-backdrop" id="modalBackdrop"></div>
        <div class="admin-modal-content" id="modalContent">
          ${renderModalContent()}
        </div>
      </div>
    `;

    bindEvents();
  }

  function getStats() {
    const props = getProps();
    const count = props.length;
    const totalValue = props.reduce((s, p) => s + p.price, 0);
    const avgScore = count > 0 ? Math.round(props.reduce((s, p) => s + p.market.investmentScore, 0) / count) : 0;
    const zoningCounts = {};
    props.forEach((p) => {
      zoningCounts[p.zoning] = (zoningCounts[p.zoning] || 0) + 1;
    });
    const zoningLabel = Object.entries(zoningCounts).map(([z, c]) => `${c} ${z}`).join(', ');
    return { count, totalValue, avgScore, zoningLabel, zoningCount: Object.keys(zoningCounts).length };
  }

  function renderStatCards(stats) {
    return `
      <div class="admin-stat-card admin-stat-card-lead">
        <span class="admin-stat-label">Total Listings</span>
        <span class="admin-stat-num">${stats.count}</span>
        <span class="admin-stat-foot">Active records currently staged for search, detail, and advisory flows.</span>
      </div>
      <div class="admin-stat-card">
        <span class="admin-stat-label">Avg Valuation</span>
        <span class="admin-stat-num">${formatPrice(Math.round(stats.totalValue / Math.max(stats.count, 1)))}</span>
        <span class="admin-stat-foot">Per active parcel</span>
      </div>
      <div class="admin-stat-card">
        <span class="admin-stat-label">Avg Score</span>
        <span class="admin-stat-num">${stats.avgScore}</span>
        <span class="admin-stat-foot">Current investment confidence baseline</span>
      </div>
      <div class="admin-stat-card">
        <span class="admin-stat-label">Zone Distribution</span>
        <span class="admin-stat-num admin-stat-num-compact">${stats.zoningLabel || 'No data'}</span>
        <span class="admin-stat-foot">Coverage across the registry</span>
      </div>
    `;
  }

  function renderRecordList(props) {
    if (!props || props.length === 0) {
      return '<div class="admin-empty-row">No properties found. Add your first parcel.</div>';
    }
    return props.map((p, i) => {
      const scoreColor = p.market.investmentScore >= 80 ? 'var(--green)' : p.market.investmentScore >= 60 ? 'var(--amber)' : 'var(--red)';
      const growthTone = getGrowthTone(p.market.growthPotential);
      const idx = String(i + 1).padStart(2, '0');
      return `
        <div class="admin-record" data-id="${p.id}">
          <div class="admin-record-idx">${idx}</div>
          <div class="admin-record-core">
            <div class="admin-record-head">
              <span class="admin-record-name">${p.title}</span>
              <span class="admin-record-addr">${p.address.split(',').slice(0, 2).join(', ')}</span>
              <span class="admin-record-meta">${p.propertyType || 'Land parcel'} • ${p.locality || p.zoning || 'Unzoned'} • Survey ${p.surveyNo}</span>
            </div>
            <div class="admin-record-chips">
              <span class="admin-type-badge">${p.zoning}</span>
              <span class="admin-chip">${p.area.toLocaleString('en-IN')} ${p.areaUnit}</span>
              <span class="admin-price-chip">${formatPrice(p.price)}</span>
              <span class="admin-score-chip" style="color:${scoreColor}">${p.market.investmentScore} <small>score</small></span>
              <span class="admin-growth-badge ${growthTone}">${p.market.growthPotential}</span>
            </div>
          </div>
          <div class="admin-record-actions">
            <button class="admin-btn view" data-id="${p.id}" title="View Record" aria-label="View ${p.title}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            <button class="admin-btn edit" data-id="${p.id}" title="Edit Record" aria-label="Edit ${p.title}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
            </button>
            <button class="admin-btn delete" data-id="${p.id}" title="Delete Record" aria-label="Delete ${p.title}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function getGrowthTone(growth) {
    const value = (growth || '').toLowerCase();
    if (value.includes('high')) return 'admin-growth-high';
    if (value.includes('moderate') || value.includes('medium')) return 'admin-growth-mid';
    return 'admin-growth-low';
  }

  function renderModalContent() {
    if (!modalState) return '';
    if (modalState === 'add') return renderForm('add', null);
    if (modalState === 'edit') return renderForm('edit', editProperty);
    if (modalState === 'delete') return renderDeleteConfirm(editProperty);
    return '';
  }

  function renderForm(mode, property) {
    const p = property || {};
    const title = mode === 'add' ? 'Add New Parcel' : `Edit: ${p.title || ''}`;
    const nearbyRows = (p.nearby || []).map((n) => renderNearbyRow(n)).join('');
    const docsRows = (p.documents || []).map((d) => renderDocRow(d)).join('');

    return `
      <div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" id="modalCloseBtn" aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        ${formErrors.length ? `
          <div class="form-errors" role="alert">
            <p class="form-errors-title">Please fix the following before saving:</p>
            <ul>
              ${formErrors.map((error) => `<li>${error}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        <div class="form-section">
          <div class="form-section-title">Basic Information</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Title *</label>
              <input type="text" class="form-input" id="f-title" value="${p.title || ''}" placeholder="e.g. Prime Residential Plot - Ganapathy Main Road" required />
            </div>
            <div class="form-group">
              <label class="form-label">Survey No *</label>
              <input type="text" class="form-input" id="f-surveyNo" value="${p.surveyNo || ''}" placeholder="e.g. S.No. 142/3A" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Address *</label>
            <input type="text" class="form-input" id="f-address" value="${p.address || ''}" placeholder="Full address" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Locality</label>
              <input type="text" class="form-input" id="f-locality" value="${p.locality || ''}" placeholder="e.g. Ganapathy Main Road" />
            </div>
            <div class="form-group">
              <label class="form-label">Property Type *</label>
              <select class="form-select" id="f-propertyType" required>
                ${['Residential', 'Residential - Villa', 'Commercial', 'Mixed Use', 'Agricultural', 'Industrial'].map(
                  (t) => `<option value="${t}" ${(p.propertyType || '') === t ? 'selected' : ''}>${t}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Location</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Latitude</label>
              <input type="number" step="0.0001" class="form-input" id="f-lat" value="${p.lat || ''}" placeholder="11.0251" />
            </div>
            <div class="form-group">
              <label class="form-label">Longitude</label>
              <input type="number" step="0.0001" class="form-input" id="f-lng" value="${p.lng || ''}" placeholder="76.9674" />
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Parcel Details</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Area (sq ft) *</label>
              <input type="number" class="form-input" id="f-area" value="${p.area || ''}" placeholder="2400" required />
            </div>
            <div class="form-group">
              <label class="form-label">Price (Rs) *</label>
              <input type="number" class="form-input" id="f-price" value="${p.price || ''}" placeholder="7200000" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Price per sqft (Rs)</label>
              <input type="number" class="form-input" id="f-pricePerSqft" value="${p.pricePerSqft || ''}" placeholder="Auto if empty" />
            </div>
            <div class="form-group">
              <label class="form-label">Zoning *</label>
              <select class="form-select" id="f-zoning" required>
                ${['Residential Zone', 'Residential Premium', 'Commercial Zone', 'Agricultural Zone', 'Industrial Zone'].map(
                  (z) => `<option value="${z}" ${(p.zoning || '') === z ? 'selected' : ''}>${z}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Facing</label>
              <select class="form-select" id="f-facing">
                ${['North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West'].map(
                  (f) => `<option value="${f}" ${(p.facing || '') === f ? 'selected' : ''}>${f}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Elevation</label>
              <input type="text" class="form-input" id="f-elevation" value="${p.elevation || ''}" placeholder="Flat terrain" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Road Surface</label>
              <select class="form-select" id="f-roadSurface">
                ${['Tar Road', 'Concrete Road', 'NH Corridor', 'Mud Road', 'Metal Road'].map(
                  (r) => `<option value="${r}" ${(p.roadSurface || '') === r ? 'selected' : ''}>${r}</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Water Source</label>
              <input type="text" class="form-input" id="f-waterSource" value="${p.waterSource || ''}" placeholder="Corporation water + Borewell" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Electricity</label>
              <input type="text" class="form-input" id="f-electricity" value="${p.electricity || ''}" placeholder="TANGEDCO connected" />
            </div>
            <div class="form-group">
              <label class="form-label">Drainage</label>
              <input type="text" class="form-input" id="f-drainage" value="${p.drainage || ''}" placeholder="Underground drainage" />
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Valuation Inputs (0–10 scale)</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Location Score</label>
              <input type="number" step="0.1" min="0" max="10" class="form-input" id="f-locationScore" value="${p.valuationInputs?.locationScore ?? ''}" placeholder="8.6" />
            </div>
            <div class="form-group">
              <label class="form-label">Road Width (ft)</label>
              <input type="number" step="1" min="5" max="100" class="form-input" id="f-roadWidthFt" value="${p.valuationInputs?.roadWidthFt ?? ''}" placeholder="40" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Amenity Score</label>
              <input type="number" step="0.1" min="0" max="10" class="form-input" id="f-nearbyAmenityScore" value="${p.valuationInputs?.nearbyAmenityScore ?? ''}" placeholder="8.7" />
            </div>
            <div class="form-group">
              <label class="form-label">Utility Score</label>
              <input type="number" step="0.1" min="0" max="10" class="form-input" id="f-utilityScore" value="${p.valuationInputs?.utilityScore ?? ''}" placeholder="8.9" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Development Score</label>
              <input type="number" step="0.1" min="0" max="10" class="form-input" id="f-developmentScore" value="${p.valuationInputs?.developmentScore ?? ''}" placeholder="8.2" />
            </div>
            <div class="form-group">
              <label class="form-label">Legal Risk Score</label>
              <input type="number" step="0.1" min="0" max="10" class="form-input" id="f-legalRiskScore" value="${p.valuationInputs?.legalRiskScore ?? ''}" placeholder="2.6" />
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">
            Nearby POIs
            <button type="button" class="btn btn-sm btn-ghost" id="addNearbyBtn">+ Add</button>
          </div>
          <div id="nearbyList">${nearbyRows || '<p class="form-hint">No nearby places added.</p>'}</div>
        </div>

        <div class="form-section">
          <div class="form-section-title">Owner & Registry</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Owner Name</label>
              <input type="text" class="form-input" id="f-owner" value="${p.owner || ''}" placeholder="R. Venkatesh & Family" />
            </div>
            <div class="form-group">
              <label class="form-label">Registration Date</label>
              <input type="date" class="form-input" id="f-registrationDate" value="${p.registrationDate || ''}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Encumbrance Status</label>
            <select class="form-select" id="f-encumbrance">
              ${['Clear', 'Minor liens', 'Pending verification', 'Encumbered'].map(
                (s) => `<option value="${s}" ${(p.encumbrance || '') === s ? 'selected' : ''}>${s}</option>`
              ).join('')}
            </select>
          </div>
        </div>

        <div class="form-section">
          <div class="form-section-title">
            Documents
            <button type="button" class="btn btn-sm btn-ghost" id="addDocBtn">+ Add</button>
          </div>
          <div id="docsList">${docsRows || '<p class="form-hint">No documents added.</p>'}</div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="modalCancelBtn">Cancel</button>
        <button type="button" class="btn btn-primary" id="modalSaveBtn">${mode === 'add' ? 'Add Parcel' : 'Save Changes'}</button>
      </div>
    `;
  }

  function renderNearbyRow(n = {}) {
    return `
      <div class="poi-row">
        <input type="text" class="form-input poi-name" placeholder="POI name" value="${n.name || ''}" />
        <select class="form-select poi-category">${CATEGORIES.map((c) => `<option value="${c}" ${(n.category || '') === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
        <input type="text" class="form-input poi-distance" placeholder="200m" value="${n.distance || ''}" />
        <input type="text" class="form-input poi-type" placeholder="Bus Stop" value="${n.type || ''}" />
        <button type="button" class="btn-icon poi-remove" title="Remove">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>`;
  }

  function renderDocRow(d = {}) {
    return `
      <div class="doc-row">
        <input type="text" class="form-input doc-name" placeholder="Document name" value="${d.name || ''}" />
        <select class="form-select doc-type">${['ownership', 'ec', 'patta', 'tax', 'approval', 'license', 'factory', 'noc', 'landuse', 'farmer'].map(
          (t) => `<option value="${t}" ${(d.type || '') === t ? 'selected' : ''}>${t}</option>`
        ).join('')}</select>
        <select class="form-select doc-status">${['Verified', 'Available', 'Pending'].map(
          (s) => `<option value="${s}" ${(d.status || '') === s ? 'selected' : ''}>${s}</option>`
        ).join('')}</select>
        <button type="button" class="btn-icon doc-remove" title="Remove">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>`;
  }

  function renderDeleteConfirm(p) {
    return `
      <div class="modal-header">
        <h2 class="modal-title">Confirm Delete</h2>
        <button class="modal-close" id="modalCloseBtn" aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">
        <div class="delete-confirm">
          <div class="delete-confirm-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="1.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </div>
          <p class="delete-confirm-text">Delete <strong>${p.title}</strong>?</p>
          <p class="delete-confirm-sub">Survey No: ${p.surveyNo}<br>This action cannot be undone.</p>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="modalCancelBtn">Cancel</button>
        <button type="button" class="btn btn-danger" id="modalDeleteBtn">Delete Parcel</button>
      </div>
    `;
  }

  function readFormData() {
    const getVal = (id) => document.getElementById(id)?.value?.trim() || '';

    return {
      title: getVal('f-title'),
      surveyNo: getVal('f-surveyNo'),
      address: getVal('f-address'),
      locality: getVal('f-locality'),
      lat: parseFloat(getVal('f-lat')) || 11.025,
      lng: parseFloat(getVal('f-lng')) || 76.963,
      area: parseInt(getVal('f-area')) || 1000,
      price: parseInt(getVal('f-price')) || 1000000,
      pricePerSqft: parseInt(getVal('f-pricePerSqft')) || 0,
      propertyType: getVal('f-propertyType'),
      zoning: getVal('f-zoning'),
      roadSurface: getVal('f-roadSurface'),
      facing: getVal('f-facing'),
      elevation: getVal('f-elevation'),
      waterSource: getVal('f-waterSource'),
      electricity: getVal('f-electricity'),
      drainage: getVal('f-drainage'),
      valuationInputs: {
        locationScore: parseFloat(getVal('f-locationScore')) || 5,
        roadWidthFt: parseFloat(getVal('f-roadWidthFt')) || 20,
        nearbyAmenityScore: parseFloat(getVal('f-nearbyAmenityScore')) || 5,
        utilityScore: parseFloat(getVal('f-utilityScore')) || 5,
        developmentScore: parseFloat(getVal('f-developmentScore')) || 6,
        legalRiskScore: parseFloat(getVal('f-legalRiskScore')) || 5,
      },
      nearby: Array.from(document.querySelectorAll('.poi-row')).map((row) => ({
        name: row.querySelector('.poi-name')?.value?.trim(),
        category: row.querySelector('.poi-category')?.value,
        distance: row.querySelector('.poi-distance')?.value?.trim(),
        type: row.querySelector('.poi-type')?.value?.trim(),
      })).filter((n) => n.name),
      owner: getVal('f-owner'),
      registrationDate: getVal('f-registrationDate'),
      encumbrance: getVal('f-encumbrance'),
      documents: Array.from(document.querySelectorAll('.doc-row')).map((row) => ({
        name: row.querySelector('.doc-name')?.value?.trim(),
        type: row.querySelector('.doc-type')?.value,
        status: row.querySelector('.doc-status')?.value,
      })).filter((d) => d.name),
    };
  }

  function validateForm(data) {
    const errors = [];
    if (!data.title) errors.push('Title is required');
    if (!data.surveyNo) errors.push('Survey No is required');
    if (!data.address) errors.push('Address is required');
    if (!data.area) errors.push('Area is required');
    if (!data.price) errors.push('Price is required');
    if (data.area <= 0) errors.push('Area must be positive');
    if (data.price <= 0) errors.push('Price must be positive');
    return errors;
  }

  function openModal(state, property = null) {
    modalState = state;
    editProperty = property;
    formErrors = [];
    const modal = document.getElementById('adminModal');
    const content = document.getElementById('modalContent');
    if (!modal || !content) return;
    content.innerHTML = renderModalContent();
    modal.classList.add('open');
    bindModalEvents();
    if (state !== 'delete') {
      setTimeout(() => document.getElementById('f-title')?.focus(), 50);
    }
  }

  function closeModal() {
    modalState = null;
    editProperty = null;
    formErrors = [];
    document.getElementById('adminModal')?.classList.remove('open');
  }

  function refreshView() {
    render();
  }

  function bindEvents() {
    document.getElementById('addPropBtn')?.addEventListener('click', () => openModal('add'));

    document.getElementById('adminList')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.admin-btn');
      if (!btn) return;
      const id = btn.dataset.id;
      const props = getProps();
      const p = props.find((x) => x.id === id);
      if (!p) return;

      if (btn.classList.contains('view')) {
        navigate('/property/' + id);
      } else if (btn.classList.contains('edit')) {
        openModal('edit', p);
      } else if (btn.classList.contains('delete')) {
        openModal('delete', p);
      }
    });
  }

  function bindModalEvents() {
    document.getElementById('modalCloseBtn')?.addEventListener('click', closeModal);
    document.getElementById('modalBackdrop')?.addEventListener('click', closeModal);
    document.getElementById('modalCancelBtn')?.addEventListener('click', closeModal);

    if (modalState === 'delete') {
      document.getElementById('modalDeleteBtn')?.addEventListener('click', async () => {
        await deleteProperty(editProperty.id);
        closeModal();
        refreshView();
      });
      return;
    }

    document.getElementById('addNearbyBtn')?.addEventListener('click', () => {
      const list = document.getElementById('nearbyList');
      const hint = list?.querySelector('.form-hint');
      if (hint) hint.remove();
      const row = document.createElement('div');
      row.innerHTML = renderNearbyRow();
      list?.appendChild(row.firstElementChild);
      list?.querySelector('.poi-row:last-child .poi-name')?.focus();
    });

    document.getElementById('addDocBtn')?.addEventListener('click', () => {
      const list = document.getElementById('docsList');
      const hint = list?.querySelector('.form-hint');
      if (hint) hint.remove();
      const row = document.createElement('div');
      row.innerHTML = renderDocRow();
      list?.appendChild(row.firstElementChild);
      list?.querySelector('.doc-row:last-child .doc-name')?.focus();
    });

    document.getElementById('nearbyList')?.addEventListener('click', (e) => {
      if (e.target.closest('.poi-remove')) {
        e.target.closest('.poi-row')?.remove();
      }
    });

    document.getElementById('docsList')?.addEventListener('click', (e) => {
      if (e.target.closest('.doc-remove')) {
        e.target.closest('.doc-row')?.remove();
      }
    });

    document.getElementById('modalSaveBtn')?.addEventListener('click', async () => {
      const data = readFormData();
      const errors = validateForm(data);
      if (errors.length > 0) {
        formErrors = errors;
        const content = document.getElementById('modalContent');
        if (content) {
          content.innerHTML = renderModalContent();
          bindModalEvents();
          content.querySelector('.form-errors')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      formErrors = [];
      if (modalState === 'add') {
        await addProperty(data);
      } else if (modalState === 'edit' && editProperty?.id) {
        await updateProperty(editProperty.id, data);
      }
      closeModal();
      refreshView();
    });
  }

  render();
  return () => closeModal();
}
