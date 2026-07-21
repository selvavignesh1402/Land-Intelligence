/**
 * Hash-based SPA Router
 */
import { gsap } from 'gsap';

export class Router {
    constructor(routes, appEl) {
        this.routes = routes;
        this.appEl = appEl;
        this.currentCleanup = null;

        window.addEventListener('hashchange', () => this.resolve());
        window.addEventListener('load', () => this.resolve());
        this.resolve();
    }

    resolve() {
        const rawHash = window.location.hash.slice(1) || '/';
        const [hash, queryString] = rawHash.split('?');
        let matched = null;
        let params = {};

        for (const route of this.routes) {
            const pattern = route.path.replace(/:([^/]+)/g, '(?<$1>[^/]+)');
            const regex = new RegExp(`^${pattern}$`);
            const match = hash.match(regex);
            if (match) {
                matched = route;
                params = match.groups || {};
                break;
            }
        }

        if (!matched) {
            matched = this.routes.find(r => r.path === '/') || this.routes[0];
        }

        // Cleanup previous view
        if (this.currentCleanup) {
            this.currentCleanup();
            this.currentCleanup = null;
        }

        // Scroll to top
        window.scrollTo(0, 0);

        // S1.1 — Fade out current view
        const wrapper = document.getElementById('app-wrapper');
        if (wrapper) {
            gsap.to(wrapper, {
                opacity: 0,
                y: -8,
                duration: 0.22,
                ease: 'power2.in',
                onComplete: () => {
                    // Render new view
                    if (matched && matched.render) {
                        const cleanup = matched.render(this.appEl, params);
                        if (typeof cleanup === 'function') {
                            this.currentCleanup = cleanup;
                        }
                    }

                    // S1.1 — Fade in new view
                    gsap.to(wrapper, {
                        opacity: 1,
                        y: 0,
                        duration: 0.35,
                        ease: 'power2.out',
                        delay: 0.08,
                    });
                },
            });
        } else {
            // Fallback without animation
            if (matched && matched.render) {
                const cleanup = matched.render(this.appEl, params);
                if (typeof cleanup === 'function') {
                    this.currentCleanup = cleanup;
                }
            }
        }

        // Update nav active state
        document.querySelectorAll('.nav-link').forEach(link => {
            const href = link.getAttribute('href');
            link.classList.toggle('active', href === '#' + hash || (hash === '/' && href === '#/'));
        });
    }
}

export function navigate(path) {
    window.location.hash = path;
}
