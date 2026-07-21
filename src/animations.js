import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { initMagneticButtons } from './utils/magnetic.js';
import { initSectionDots } from './components/section-dots.js';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

let sectionDotsCleanup = null;

export function initAnimations() {
    // Kill existing triggers first (SPA re-renders)
    ScrollTrigger.getAll().forEach(t => t.kill());
    if (sectionDotsCleanup) {
        sectionDotsCleanup();
        sectionDotsCleanup = null;
    }

    // Scroll progress bar
    const progressEl = document.getElementById('scroll-progress');
    if (progressEl) {
        gsap.set(progressEl, { width: '0%' });
        gsap.to(progressEl, {
            scrollTrigger: {
                trigger: 'body',
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0.1,
                invalidateOnRefresh: true
            },
            width: '100%',
            ease: 'none'
        });
    }

    // Hero content parallax drift & fade out
    const heroContent = document.querySelector('.landing-hero .hero-split-content');
    if (heroContent) {
        gsap.to(heroContent, {
            scrollTrigger: {
                trigger: '.landing-hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true,
                invalidateOnRefresh: true
            },
            y: 96,
            opacity: 0.12,
            ease: 'none'
        });

        // Hero image parallax — slower scroll for depth effect
        const heroImgs = document.querySelectorAll('.hero-split-image img');
        if (heroImgs.length) {
            gsap.to(heroImgs, {
                scrollTrigger: { trigger: '.landing-hero', start: 'top top', end: 'bottom top', scrub: 1.5 },
                y: '10%',
                scale: 1.04,
                ease: 'none'
            });
        }
    }

    // Section title subtle parallax shifts
    document.querySelectorAll('.section-title').forEach(title => {
        gsap.to(title, {
            scrollTrigger: {
                trigger: title,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
            },
            y: -25,
            ease: 'none'
        });
    });

    // Navbar scroll effect
    ScrollTrigger.create({
        start: 'top -80',
        onEnter: () => document.getElementById('navbar')?.classList.add('scrolled'),
        onLeaveBack: () => document.getElementById('navbar')?.classList.remove('scrolled'),
    });

    // Hero reveals (Elegantly slide up and fade in with springy scale)
    const heroReveals = document.querySelectorAll('.landing-hero .anim-reveal');
    if (heroReveals.length) {
        gsap.set(heroReveals, { opacity: 0, y: 24, scale: 0.99 });
        gsap.to(heroReveals, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 1.0,
            stagger: 0.08,
            ease: 'power3.out',
            delay: 0.2
        });
    }

    // Features list scale & rotation reveal stagger (with springy back.out ease)
    const featureCards = document.querySelectorAll('.features-grid .anim-card');
    if (featureCards.length) {
        gsap.set(featureCards, {
            opacity: 0,
            y: 50,
            scale: 0.96,
            rotation: (i) => i % 2 === 0 ? 1 : -1
        });
        gsap.to(featureCards, {
            scrollTrigger: {
                trigger: '.features-grid',
                start: 'top 85%',
                toggleActions: 'play none none none'
            },
            opacity: 1,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: 'power3.out'
        });
    }

    // Showcase elements (Featured Properties)
    const showcaseCards = document.querySelectorAll('.showcase-grid .anim-card');
    if (showcaseCards.length) {
        gsap.set(showcaseCards, {
            opacity: 0,
            y: 50,
            scale: 0.97,
            rotation: (i) => i % 2 === 0 ? 1 : -1
        });
        gsap.to(showcaseCards, {
            scrollTrigger: {
                trigger: '.showcase-grid',
                start: 'top 85%',
                toggleActions: 'play none none none'
            },
            opacity: 1,
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 1.0,
            stagger: 0.12,
            ease: 'power3.out'
        });
    }

    // General anim-reveals for normal sections
    document.querySelectorAll('.section:not(.landing-hero)').forEach(section => {
        const reveals = section.querySelectorAll('.anim-reveal');
        // filter out children that are inside grids we already animated
        const filtered = Array.from(reveals).filter(el => !el.closest('.features-grid') && !el.closest('.showcase-grid') && !el.closest('.stats-bar'));
        if (filtered.length) {
            gsap.set(filtered, { opacity: 0, y: 30 });
            gsap.to(filtered, {
                scrollTrigger: {
                    trigger: section,
                    start: 'top 80%',
                    toggleActions: 'play none none none'
                },
                opacity: 1,
                y: 0,
                duration: 0.8,
                stagger: 0.1,
                ease: 'power2.out'
            });
        }
    });

    // Stats counter (fluid increments)
    document.querySelectorAll('.stats-number').forEach(el => {
        const target = parseInt(el.dataset.target, 10);
        if (isNaN(target)) return;
        const obj = { val: 0 };
        gsap.set(el, { opacity: 0, y: 15 });

        // Animate the container entrance
        gsap.to(el, {
            scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                toggleActions: 'play none none none'
            },
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power2.out'
        });

        // Animate details
        gsap.to(obj, {
            val: target,
            duration: 2.2,
            ease: 'power3.out',
            scrollTrigger: {
                trigger: el,
                start: 'top 88%',
                toggleActions: 'play none none none'
            },
            onUpdate: () => {
                el.textContent = Math.round(obj.val).toLocaleString();
            }
        });
    });

    // Property Detail Page Animations
    const detailHero = document.querySelector('.detail-hero');
    if (detailHero) {
        gsap.to(detailHero, {
            scrollTrigger: {
                trigger: '.detail-hero',
                start: 'top top',
                end: 'bottom top',
                scrub: true
            },
            y: 80,
            ease: 'none'
        });

    }

    const detailGrid = document.querySelector('.detail-grid');
    if (detailGrid) {
        // Specifications grid items stagger
        const infoItems = detailGrid.querySelectorAll('.detail-info-grid .info-item');
        if (infoItems.length) {
            gsap.set(infoItems, { opacity: 0, y: 20 });
            gsap.to(infoItems, {
                opacity: 1,
                y: 0,
                duration: 0.6,
                stagger: 0.05,
                ease: 'power3.out'
            });
        }

        // SWOT cards staggers (with Met alternating tilts and back ease)
        const swotCards = detailGrid.querySelectorAll('.ai-swot .swot-card');
        if (swotCards.length) {
            gsap.set(swotCards, { opacity: 0, y: 30, scale: 0.97, rotation: (i) => i % 2 === 0 ? 1 : -1 });
            gsap.to(swotCards, {
                opacity: 1,
                y: 0,
                scale: 1,
                rotation: 0,
                duration: 0.8,
                stagger: 0.12,
                ease: 'power3.out'
            });
        }

        // Other detail cards (investment metrics / recommendation)
        const otherCards = Array.from(detailGrid.querySelectorAll('.anim-card')).filter(el => !el.closest('.ai-swot'));
        if (otherCards.length) {
            gsap.set(otherCards, { opacity: 0, y: 30 });
            gsap.to(otherCards, {
                opacity: 1,
                y: 0,
                duration: 0.8,
                stagger: 0.1,
                ease: 'power3.out'
            });
        }
    }

    // S1.5 — Magnetic buttons (landing page only)
    const magneticContainer = document.querySelector('.landing-hero');
    if (magneticContainer) {
        initMagneticButtons(document);
        // S1.3 — Section dots (landing page only)
        ScrollTrigger.create({
            trigger: '.landing-hero',
            start: 'top 60%',
            onEnter: () => {
                const dotsNav = document.getElementById('section-dots');
                if (dotsNav) dotsNav.classList.add('visible');
                // Animate dots in staggered
                gsap.to('#section-dots .section-dot', {
                    opacity: 1,
                    scale: 1,
                    duration: 0.4,
                    stagger: 0.08,
                    ease: 'back.out(1.5)',
                    delay: 0.1
                });
                sectionDotsCleanup = initSectionDots();
            },
            once: true
        });

        // S1.6 — Back to top button
        const backToTop = document.getElementById('backToTop');
        if (backToTop) {
            backToTop.onclick = () => {
                gsap.to(window, { scrollTo: 0, duration: 1.1, ease: 'power3.inOut' });
            };
            ScrollTrigger.create({
                trigger: document.body,
                start: 'top+=40% top',
                onEnter: () => backToTop.classList.add('visible'),
                onLeaveBack: () => backToTop.classList.remove('visible'),
            });
        }
    }
}

export function initMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    if (!hamburger || !mobileMenu) return;

    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        mobileMenu.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            mobileMenu.classList.remove('active');
            document.body.style.overflow = '';
        });
    });
}
