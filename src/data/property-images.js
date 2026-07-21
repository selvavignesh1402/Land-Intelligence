const style = 'color:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round';

const images = {
  residential: {
    label: 'Residential',
    gradient: 'from #2C5FF6 to #6C3AED',
    svg: (seed) => {
      const h = 80 + (seed % 40);
      const w = 90 + (seed % 30);
      return `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#2C5FF6" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#6C3AED" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bg${seed})"/>
          <path d="M200 60L80 150h30v100h60v-60h60v60h60V150h30L200 60z" fill="#2C5FF6" opacity="0.08" stroke="#2C5FF6" stroke-width="1.5"/>
          <rect x="140" y="190" width="40" height="60" fill="#2C5FF6" opacity="0.06" stroke="#2C5FF6" stroke-width="1"/>
          <rect x="220" y="190" width="40" height="60" fill="#6C3AED" opacity="0.06" stroke="#6C3AED" stroke-width="1"/>
          ${seed % 3 === 0 ? '<circle cx="310" cy="80" r="25" fill="#16A34A" opacity="0.1" stroke="#16A34A" stroke-width="1"/>' : ''}
          ${seed % 3 === 1 ? '<rect x="280" y="60" width="60" height="40" rx="4" fill="#D97706" opacity="0.08" stroke="#D97706" stroke-width="1"/>' : ''}
        </svg>`;
    }
  },
  commercial: {
    label: 'Commercial',
    gradient: 'from #2C5FF6 to #00D4FF',
    svg: (seed) => {
      return `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#2C5FF6" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#00D4FF" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bg${seed})"/>
          <rect x="120" y="${80 + (seed % 20)}" width="160" height="${160 - (seed % 20)}" fill="#2C5FF6" opacity="0.06" stroke="#2C5FF6" stroke-width="1.5"/>
          <rect x="150" y="${100 + (seed % 20)}" width="100" height="${120 - (seed % 20)}" fill="#00D4FF" opacity="0.05" stroke="#00D4FF" stroke-width="1"/>
          <line x1="170" y1="140" x2="230" y2="140" stroke="#2C5FF6" stroke-width="1.5" opacity="0.15"/>
          <line x1="170" y1="170" x2="230" y2="170" stroke="#2C5FF6" stroke-width="1.5" opacity="0.15"/>
          <line x1="170" y1="200" x2="200" y2="200" stroke="#2C5FF6" stroke-width="1.5" opacity="0.15"/>
          <rect x="100" y="240" width="200" height="5" fill="#2C5FF6" opacity="0.1"/>
        </svg>`;
    }
  },
  agricultural: {
    label: 'Agricultural',
    gradient: 'from #16A34A to #84CC16',
    svg: (seed) => {
      return `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#16A34A" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#84CC16" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bg${seed})"/>
          <path d="M60 220Q120 150 ${100 + (seed % 50)} 100Q160 150 200 180Q240 210 280 170Q320 130 340 160V260H60Z" fill="#16A34A" opacity="0.08" stroke="#16A34A" stroke-width="1.5"/>
          <line x1="80" y1="190" x2="320" y2="190" stroke="#84CC16" stroke-width="1" opacity="0.15" stroke-dasharray="4,4"/>
          <line x1="80" y1="220" x2="320" y2="220" stroke="#84CC16" stroke-width="1" opacity="0.15" stroke-dasharray="4,4"/>
          <line x1="80" y1="250" x2="320" y2="250" stroke="#84CC16" stroke-width="1" opacity="0.15" stroke-dasharray="4,4"/>
          <circle cx="100" cy="${100 + (seed % 20)}" r="15" fill="#16A34A" opacity="0.1" stroke="#16A34A" stroke-width="1"/>
          <circle cx="${180 + (seed % 40)}" cy="${120 + (seed % 20)}" r="12" fill="#84CC16" opacity="0.1" stroke="#84CC16" stroke-width="1"/>
        </svg>`;
    }
  },
  'mixed use': {
    label: 'Mixed Use',
    gradient: 'from #2C5FF6 to #16A34A',
    svg: (seed) => {
      return `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#2C5FF6" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#16A34A" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bg${seed})"/>
          <rect x="100" y="100" width="100" height="140" fill="#2C5FF6" opacity="0.06" stroke="#2C5FF6" stroke-width="1.5"/>
          <rect x="220" y="130" width="80" height="110" fill="#16A34A" opacity="0.06" stroke="#16A34A" stroke-width="1.5"/>
          <circle cx="150" cy="140" r="12" fill="#6C3AED" opacity="0.08" stroke="#6C3AED" stroke-width="1"/>
          <path d="M240 220Q260 170 280 200Q300 170 300 220Z" fill="#84CC16" opacity="0.1" stroke="#84CC16" stroke-width="1"/>
        </svg>`;
    }
  },
  'residential — villa': {
    label: 'Premium Villa',
    gradient: 'from #6C3AED to #2C5FF6',
    svg: (seed) => {
      return `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg${seed}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6C3AED" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="#2C5FF6" stop-opacity="0.04"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#bg${seed})"/>
          <rect x="130" y="100" width="140" height="140" fill="#6C3AED" opacity="0.06" stroke="#6C3AED" stroke-width="1.5"/>
          <polygon points="200,70 120,110 280,110" fill="#2C5FF6" opacity="0.08" stroke="#2C5FF6" stroke-width="1.5"/>
          <rect x="180" y="170" width="40" height="70" fill="#6C3AED" opacity="0.08" stroke="#6C3AED" stroke-width="1"/>
          <rect x="140" y="120" width="30" height="30" fill="#00D4FF" opacity="0.08" stroke="#00D4FF" stroke-width="1"/>
          <rect x="230" y="120" width="30" height="30" fill="#00D4FF" opacity="0.08" stroke="#00D4FF" stroke-width="1"/>
          <path d="M115 245h170v5H115z" fill="#6C3AED" opacity="0.1"/>
        </svg>`;
    }
  },
};

export function getPropertyImageSvg(type, seed = 0) {
  const key = Object.keys(images).find(k => type?.toLowerCase().includes(k)) || 'residential';
  return images[key].svg(seed);
}

export function getPropertyImageDataUri(type, seed = 0) {
  const svg = getPropertyImageSvg(type, seed);
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export function getPropertyLabel(type) {
  const key = Object.keys(images).find(k => type?.toLowerCase().includes(k)) || 'residential';
  return images[key].label;
}