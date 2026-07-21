import { navigate } from '../router.js';
import { properties, formatPrice } from '../data/properties.js';
import { getPropertyImageDataUri } from '../data/property-images.js';
import { renderSectionIntro } from '../components/ui.js';

export function renderLanding(appEl) {
  appEl.innerHTML = `
    <section class="landing-hero section" id="hero">
      <div class="hero-split">
        <div class="hero-split-content">
          <p class="hero-tag anim-reveal">AI-Powered Land Intelligence</p>
          <h1 class="hero-headline anim-reveal">
            Discover. Analyze.<br><span class="text-gradient">Decide.</span>
          </h1>
          <p class="hero-sub anim-reveal">
            Explore properties in Ganapathy, Coimbatore with AI-driven insights, real-time market analysis, and 3D environmental intelligence.
          </p>
          <div class="landing-search anim-reveal">
            <div class="search-box-landing">
              <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input type="text" id="landingSearch" placeholder="Search by location, survey number, or area..." />
              <button id="landingSearchBtn" class="btn btn-primary btn-magnetic">Explore</button>
            </div>
          </div>
          <div class="hero-actions anim-reveal">
            <a href="#/dashboard" class="btn btn-ghost btn-magnetic">Open Dashboard →</a>
          </div>
          <div class="hero-proof anim-reveal" aria-label="Platform highlights">
            <div class="hero-proof-item">
              <span class="hero-proof-value metric-value">10</span>
              <span class="hero-proof-label">Parcels Modeled</span>
            </div>
            <div class="hero-proof-item">
              <span class="hero-proof-value metric-value">77</span>
              <span class="hero-proof-label">Average AI Score</span>
            </div>
            <div class="hero-proof-item">
              <span class="hero-proof-value metric-value">Live</span>
              <span class="hero-proof-label">Map + Valuation View</span>
            </div>
          </div>
        </div>
        <div class="hero-split-image">
          <div class="hero-slideshow" id="heroSlideshow">
            <div class="hero-slide active">
              <img src="https://i.pinimg.com/1200x/ef/67/5e/ef675e1f7a5c88b728d44b38ebf7c24f.jpg" alt="Modern architecture" />
            </div>
            <div class="hero-slide">
              <img src="https://i.pinimg.com/736x/7f/f0/eb/7ff0eb7481dd87150b54c75b2a461510.jpg" alt="Interior design" />
            </div>
            <div class="hero-slide">
              <img src="https://i.pinimg.com/736x/32/b0/f1/32b0f17f83ed7c862705c0fe1bfae250.jpg" alt="Architecture detail" />
            </div>
          </div>
          <div class="hero-slide-dots" id="heroSlideDots">
            <button class="hero-dot active" data-index="0"></button>
            <button class="hero-dot" data-index="1"></button>
            <button class="hero-dot" data-index="2"></button>
          </div>
          <div class="hero-split-image-deco"></div>
        </div>
      </div>
      <div class="scroll-indicator anim-reveal">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
        <span>Scroll to explore</span>
      </div>
    </section>

    <section class="section features-section" id="features">
      <div class="section-container">
        ${renderSectionIntro({
          tag: 'How It Works',
          title: 'Everything you need to make an informed decision',
          subtitle: 'From parcel discovery to pricing context, every screen is designed to help buyers evaluate land faster and with more confidence.',
        })}
        <div class="features-grid">
          <div class="feature-card anim-card">
            <div class="feature-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>
            </div>
            <h3 class="feature-title">Interactive Map</h3>
            <p class="feature-desc">Explore properties on an interactive map with real-time GIS data. View exact locations, survey boundaries, and surrounding infrastructure.</p>
          </div>
          <div class="feature-card anim-card">
            <div class="feature-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M12 2v2"/><path d="M19 5l-1.5 1.5"/><path d="M5 5l1.5 1.5"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/><path d="M12 20h.01"/></svg>
            </div>
            <h3 class="feature-title">AI Analysis</h3>
            <p class="feature-desc">Get instant SWOT analysis with AI-powered insights — strengths, weaknesses, opportunities, and risks based on market data and location intelligence.</p>
          </div>
          <div class="feature-card anim-card">
            <div class="feature-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <h3 class="feature-title">Market Intelligence</h3>
            <p class="feature-desc">Estimated market valuation, investment scoring, growth projections, and personalized buy/hold/sell recommendations driven by data analytics.</p>
          </div>
          <div class="feature-card anim-card">
            <div class="feature-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </div>
            <h3 class="feature-title">Nearby Intelligence</h3>
            <p class="feature-desc">Schools, hospitals, transport hubs, parks, and utilities — understand the complete ecosystem around any property and how it drives value.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section stats-section" id="stats">
      <div class="section-container">
        <div class="section-intro section-intro-center">
          <p class="section-tag anim-reveal">Platform Metrics</p>
        </div>
        <div class="stats-bar">
          <div class="stats-item">
            <span class="stats-number" data-target="6">0</span>
            <span class="stats-label">Properties Listed</span>
          </div>
          <div class="stats-item">
            <span class="stats-number" data-target="77">0</span>
            <span class="stats-label">Avg AI Score</span>
          </div>
          <div class="stats-item">
            <span class="stats-number" data-target="1">0</span>
            <span class="stats-label">City Covered</span>
          </div>
          <div class="stats-item">
            <span class="stats-percent">ALEM</span>
            <span class="stats-label">Valuation Engine</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section showcase-section" id="showcase">
      <div class="section-container">
        ${renderSectionIntro({
          tag: 'Featured Properties',
          title: 'Explore properties in Ganapathy',
          subtitle: 'A curated snapshot of parcels with strong location context, pricing visibility, and investment scoring.',
        })}
        <div class="showcase-grid">
          ${properties.slice(0, 3).map((p, i) => `
            <a class="showcase-card anim-card" href="#/property/${p.id}" aria-label="View ${p.title}">
              <div class="showcase-image">
                <img class="showcase-img" src="${getPropertyImageDataUri(p.propertyType, i + 1)}" alt="${p.title}" loading="lazy" />
                <div class="showcase-badge">${p.market.growthPotential}</div>
              </div>
              <div class="showcase-info">
                <h3>${p.title.length > 35 ? p.title.slice(0, 35) + '…' : p.title}</h3>
                <p class="showcase-location">${p.address.split(',').slice(0, 2).join(', ')}</p>
                <div class="showcase-stats">
                  <div class="stat"><span class="stat-val">${p.area.toLocaleString()}</span><span class="stat-label">${p.areaUnit}</span></div>
                  <div class="stat"><span class="stat-val">${p.facing}</span><span class="stat-label">Facing</span></div>
                  <div class="stat"><span class="stat-val">${p.market.investmentScore}</span><span class="stat-label">AI Score</span></div>
                </div>
                <div class="showcase-price">${formatPrice(p.price)}</div>
              </div>
            </a>
          `).join('')}
        </div>
        <div class="section-cta-center anim-reveal">
          <a href="#/dashboard" class="btn btn-primary btn-magnetic">View All Properties →</a>
        </div>
      </div>
    </section>

    <section class="section contact-section" id="contact">
      <div class="section-container section-container-narrow section-container-center">
        <h2 class="section-title anim-reveal section-title-center landing-cta-title">
          Intelligent <span class="text-gradient">Property Discovery</span>
        </h2>
        <p class="hero-sub anim-reveal landing-cta-copy">
          Making property discovery transparent, data-driven, and accessible — powered by AI and real-time market intelligence.
        </p>
        <div class="anim-reveal">
          <a href="#/dashboard" class="btn btn-primary btn-lg btn-magnetic">Launch Dashboard</a>
        </div>
      </div>
    </section>

    <footer id="footer">
      <div class="section-container">
        <div class="footer-bottom footer-bottom-plain">
          <span>&copy; 2026 LÄND Intelligence. AI-Powered Property Discovery Platform.</span>
          <div class="footer-bottom-links">
            <a href="#/">Home</a>
            <a href="#/dashboard">Dashboard</a>
            <a href="#/admin">Admin</a>
          </div>
        </div>
      </div>
    </footer>

    <!-- S1.6 Back to top -->
    <button class="back-to-top" id="backToTop" aria-label="Back to top">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
      </svg>
    </button>
  `;

  // Search handler
  const searchInput = document.getElementById('landingSearch');
  const searchBtn = document.getElementById('landingSearchBtn');
  const handleSearch = () => {
    const q = searchInput.value.trim();
    navigate('/dashboard' + (q ? '?q=' + encodeURIComponent(q) : ''));
  };
  searchBtn.addEventListener('click', handleSearch);
  searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleSearch(); });

  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-dot');
  let currentSlide = 0;
  let slideInterval;

  function goToSlide(index) {
    slides.forEach(s => s.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));
    slides[index].classList.add('active');
    dots[index].classList.add('active');
    currentSlide = index;
  }

  function nextSlide() {
    goToSlide((currentSlide + 1) % slides.length);
  }

  function startSlideshow() {
    stopSlideshow();
    slideInterval = setInterval(nextSlide, 4000);
  }

  function stopSlideshow() {
    clearInterval(slideInterval);
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      goToSlide(parseInt(dot.dataset.index));
      startSlideshow();
    });
  });

  const slideshow = document.getElementById('heroSlideshow');
  if (slideshow) {
    slideshow.addEventListener('mouseenter', stopSlideshow);
    slideshow.addEventListener('mouseleave', startSlideshow);
  }

  startSlideshow();

  return () => {
    stopSlideshow();
  };
}
