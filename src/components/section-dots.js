import { gsap } from 'gsap';

const SECTIONS = [
  { id: 'hero', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'showcase', label: 'Properties' },
  { id: 'stats', label: 'Stats' },
  { id: 'contact', label: 'Contact' },
];

export function initSectionDots() {
  const existing = document.getElementById('section-dots');
  if (existing) existing.remove();

  const dotsNav = document.createElement('div');
  dotsNav.id = 'section-dots';
  dotsNav.setAttribute('aria-label', 'Section navigation');

  SECTIONS.forEach((sec, i) => {
    const dot = document.createElement('button');
    dot.className = 'section-dot';
    dot.setAttribute('data-section', sec.id);
    dot.setAttribute('aria-label', sec.label);
    dot.setAttribute('title', sec.label);
    dot.style.opacity = '0';
    dot.style.transform = 'scale(0.5)';
    dotsNav.appendChild(dot);
  });

  document.body.appendChild(dotsNav);

  dotsNav.addEventListener('click', (e) => {
    const dot = e.target.closest('.section-dot');
    if (!dot) return;
    const sectionId = dot.dataset.section;
    const target = document.getElementById(sectionId);
    if (!target) return;

    gsap.to(window, {
      duration: 1.1,
      scrollTo: { y: `#${sectionId}`, offsetY: 72 },
      ease: 'power3.inOut',
    });
  });

  dotsNav.querySelectorAll('.section-dot').forEach((dot, i) => {
    dot.addEventListener('mouseenter', () => {
      gsap.to(dot, { scale: 1.3, duration: 0.25, ease: 'back.out(2)' });
    });
    dot.addEventListener('mouseleave', () => {
      if (!dot.classList.contains('active')) {
        gsap.to(dot, { scale: 1, duration: 0.2 });
      }
    });
  });

  function updateActiveDot() {
    let activeSection = SECTIONS[0].id;
    for (const sec of SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 160) activeSection = sec.id;
      }
    }

    dotsNav.querySelectorAll('.section-dot').forEach((dot) => {
      const isActive = dot.dataset.section === activeSection;
      dot.classList.toggle('active', isActive);
      gsap.to(dot, {
        scale: isActive ? 1.5 : 1,
        duration: 0.4,
        ease: 'back.out(1.5)',
      });
    });
  }

  window.addEventListener('scroll', updateActiveDot, { passive: true });
  updateActiveDot();

  return () => {
    window.removeEventListener('scroll', updateActiveDot);
    const el = document.getElementById('section-dots');
    if (el) el.remove();
  };
}