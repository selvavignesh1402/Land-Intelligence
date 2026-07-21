import { gsap } from 'gsap';

export function initMagneticButtons(container) {
  const btns = container?.querySelectorAll('.btn-magnetic');
  if (!btns || btns.length === 0) return;

  btns.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      gsap.to(btn, {
        x: x * 0.28,
        y: y * 0.28,
        duration: 0.22,
        ease: 'power2.out',
      });
    });

    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, {
        x: 0,
        y: 0,
        duration: 0.65,
        ease: 'elastic.out(1, 0.4)',
      });
    });

    btn.addEventListener('mousedown', () => {
      gsap.to(btn, {
        scale: 0.93,
        duration: 0.09,
        ease: 'power2.in',
      });
    });

    btn.addEventListener('mouseup', () => {
      gsap.to(btn, {
        scale: 1,
        duration: 0.5,
        ease: 'elastic.out(1, 0.3)',
      });
    });
  });
}