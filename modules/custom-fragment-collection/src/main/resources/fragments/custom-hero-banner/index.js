/**
 * Custom Hero Banner Fragment JavaScript
 * This fragment provides interactive functionality for the hero banner component
 */

(function() {
	'use strict';

	// Initialize the fragment when DOM is ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

	function init() {
		const heroBanners = document.querySelectorAll('.custom-hero-banner');
		
		heroBanners.forEach(function(banner) {
			setupHeroBanner(banner);
		});
	}

	function setupHeroBanner(banner) {
		// Add animation on scroll (if Intersection Observer is supported)
		if ('IntersectionObserver' in window) {
			const observer = new IntersectionObserver(function(entries) {
				entries.forEach(function(entry) {
					if (entry.isIntersecting) {
						entry.target.classList.add('fade-in');
						observer.unobserve(entry.target);
					}
				});
			}, {
				threshold: 0.1
			});

			observer.observe(banner);
		}

		// Add smooth scroll behavior to CTA buttons
		const ctaButtons = banner.querySelectorAll('.btn-primary');
		ctaButtons.forEach(function(button) {
			button.addEventListener('click', function(e) {
				const href = this.getAttribute('href');
				if (href && href.startsWith('#')) {
					e.preventDefault();
					const target = document.querySelector(href);
					if (target) {
						target.scrollIntoView({
							behavior: 'smooth',
							block: 'start'
						});
					}
				}
			});
		});
	}

	// Export for Liferay Fragment Editor compatibility
	if (typeof Liferay !== 'undefined') {
		Liferay.on('fragment:loaded', function() {
			init();
		});
	}
})();

