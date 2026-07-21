import { gsap } from 'gsap';

const LOADER_KEY = 'land_loaded_v1';

export function showLoader() {
  if (sessionStorage.getItem(LOADER_KEY)) return false;

  const loader = document.createElement('div');
  loader.id = 'page-loader';
  loader.innerHTML = `
    <div class="loader-inner">
      <span class="loader-logo">◆ LÄND</span>
      <div class="loader-bar">
        <div class="loader-bar-fill"></div>
      </div>
    </div>
  `;
  document.body.appendChild(loader);

  const logo = loader.querySelector('.loader-logo');
  const barFill = loader.querySelector('.loader-bar-fill');

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.to(loader, {
        opacity: 0,
        y: -20,
        duration: 0.35,
        ease: 'power2.inOut',
        onComplete: () => {
          loader.remove();
          sessionStorage.setItem(LOADER_KEY, '1');
        },
      });
    },
  });

  tl.to(logo, {
      opacity: 1,
      scale: 1,
      duration: 0.35,
      ease: 'power3.out',
    })
    .to(
      barFill,
      {
        width: '100%',
        duration: 0.4,
        ease: 'power2.inOut',
      },
      '-=0.05',
    )
    .to(
      {},
      { duration: 0.2 },
    );

  return true;
}