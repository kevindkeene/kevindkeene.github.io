/**
 * Kevin D. Keene — Lightweight Vanilla JS Interactions
 * Mobile menu drawer, category filters, high-contrast gallery lightbox,
 * and interactive multi-slide Character Design progression viewer.
 */
(function () {
	'use strict';

	/* ----------------------------------------------------------------------
	   1. Mobile Navigation Drawer
	   ---------------------------------------------------------------------- */
	const menuBtn = document.querySelector('.kdk-menu-toggle');
	const mobileMenu = document.getElementById('kdk-mobile-menu');

	if (menuBtn && mobileMenu) {
		menuBtn.addEventListener('click', function () {
			const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
			menuBtn.setAttribute('aria-expanded', String(!expanded));
			mobileMenu.hidden = expanded;
		});
	}

	/* ----------------------------------------------------------------------
	   2. Gallery Category Filter Pills (Design & Illustration)
	   ---------------------------------------------------------------------- */
	document.querySelectorAll('[data-filter-group]').forEach(function (bar) {
		const group = bar.getAttribute('data-filter-group');
		const pills = bar.querySelectorAll('[data-filter]');
		const items = document.querySelectorAll('[data-filter-item="' + group + '"]');

		pills.forEach(function (pill) {
			pill.addEventListener('click', function () {
				const target = pill.getAttribute('data-filter');

				pills.forEach(function (btn) {
					const active = btn === pill;
					btn.classList.toggle('is-active', active);
					btn.setAttribute('aria-selected', String(active));
				});

				items.forEach(function (card) {
					const match = target === 'all' || card.getAttribute('data-category') === target;
					card.hidden = !match;
				});
			});
		});
	});

	/* ----------------------------------------------------------------------
	   3. Unified High-Contrast Lightbox & Multi-Slide Progression Modal
	   ---------------------------------------------------------------------- */
	const modal = document.getElementById('kdk-modal');
	if (!modal) return;

	const modalImg = document.getElementById('kdk-modal-img');
	const modalCaption = document.getElementById('kdk-modal-caption');
	const modalCounter = document.getElementById('kdk-modal-counter');
	const modalKicker = document.getElementById('kdk-modal-kicker');
	const modalTitle = document.getElementById('kdk-modal-title');
	const modalSubtitle = document.getElementById('kdk-modal-subtitle');
	const modalBody = document.getElementById('kdk-modal-body');
	const modalMeta = document.getElementById('kdk-modal-meta');
	const modalFilmstrip = document.getElementById('kdk-modal-filmstrip');
	const prevBtn = document.getElementById('kdk-modal-prev');
	const nextBtn = document.getElementById('kdk-modal-next');

	let mode = null; // 'gallery' | 'character'
	let galleryItems = [];
	let currentIndex = 0;
	let charPayload = null;
	let lastFocused = null;
	let touchStartX = null;

	function escapeHtml(str) {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function openModal(triggerEl) {
		lastFocused = triggerEl || document.activeElement;
		modal.hidden = false;
		document.body.style.overflow = 'hidden';
		const closeBtn = modal.querySelector('.kdk-modal__close');
		if (closeBtn) closeBtn.focus();
	}

	function closeModal() {
		modal.hidden = true;
		document.body.style.overflow = '';
		mode = null;
		if (lastFocused && typeof lastFocused.focus === 'function') {
			lastFocused.focus();
		}
	}

	function renderGallerySlide() {
		const card = galleryItems[currentIndex];
		if (!card) return;

		modalImg.src = card.getAttribute('data-src') || '';
		modalImg.alt = card.getAttribute('data-title') || '';
		modalCaption.textContent = '';
		modalCounter.textContent = (currentIndex + 1) + ' / ' + galleryItems.length;
		modalKicker.textContent = card.getAttribute('data-kicker') || '';
		modalTitle.textContent = card.getAttribute('data-title') || '';
		modalSubtitle.textContent = card.getAttribute('data-subtitle') || '';
		modalBody.innerHTML = '<p>' + escapeHtml(card.getAttribute('data-story') || '') + '</p>';
		modalMeta.innerHTML = '';
		modalFilmstrip.hidden = true;
		modalFilmstrip.innerHTML = '';

		const showArrows = galleryItems.length > 1;
		prevBtn.hidden = !showArrows;
		nextBtn.hidden = !showArrows;
	}

	function renderCharacterSlide() {
		if (!charPayload || !charPayload.slides || !charPayload.slides.length) return;
		const slides = charPayload.slides;
		const slide = slides[currentIndex];

		modalImg.src = slide.src;
		modalImg.alt = charPayload.title + ' — ' + slide.caption;
		modalCaption.textContent = slide.caption || '';
		modalCounter.textContent = 'Slide ' + (currentIndex + 1) + ' of ' + slides.length;
		modalKicker.textContent = charPayload.kicker || 'Character Development Progression';
		modalTitle.textContent = charPayload.title || '';
		modalSubtitle.textContent = charPayload.client || '';
		modalBody.innerHTML =
			'<h4>The Objective</h4><p>' + escapeHtml(charPayload.objective) + '</p>' +
			'<h4>The Result</h4><p>' + escapeHtml(charPayload.result) + '</p>';
		modalMeta.innerHTML =
			'<span class="kdk-tag kdk-tag--dark">' + escapeHtml(charPayload.application) + '</span>' +
			'<span class="kdk-tag kdk-tag--dark">' + escapeHtml(charPayload.technique) + '</span>';

		const showArrows = slides.length > 1;
		prevBtn.hidden = !showArrows;
		nextBtn.hidden = !showArrows;

		modalFilmstrip.hidden = slides.length <= 1;
		modalFilmstrip.innerHTML = slides
			.map(function (s, idx) {
				const active = idx === currentIndex ? ' is-active' : '';
				return (
					'<button type="button" class="kdk-filmstrip-thumb' + active + '" data-slide-idx="' + idx + '" aria-label="View slide ' + (idx + 1) + '">' +
					'<img src="' + escapeHtml(s.src) + '" alt="" loading="lazy">' +
					'</button>'
				);
			})
			.join('');

		modalFilmstrip.querySelectorAll('[data-slide-idx]').forEach(function (thumbBtn) {
			thumbBtn.addEventListener('click', function () {
				currentIndex = parseInt(thumbBtn.getAttribute('data-slide-idx'), 10) || 0;
				renderCharacterSlide();
			});
		});
	}

	function step(delta) {
		if (mode === 'gallery' && galleryItems.length > 1) {
			currentIndex = (currentIndex + delta + galleryItems.length) % galleryItems.length;
			renderGallerySlide();
		} else if (mode === 'character' && charPayload && charPayload.slides.length > 1) {
			const len = charPayload.slides.length;
			currentIndex = (currentIndex + delta + len) % len;
			renderCharacterSlide();
		}
	}

	// Bind single-image gallery triggers (Design & Illustration)
	document.querySelectorAll('[data-lightbox-group]').forEach(function (card) {
		card.addEventListener('click', function () {
			const group = card.getAttribute('data-lightbox-group');
			galleryItems = Array.from(
				document.querySelectorAll('[data-lightbox-group="' + group + '"]')
			).filter(function (el) {
				return !el.hidden;
			});
			currentIndex = Math.max(0, galleryItems.indexOf(card));
			mode = 'gallery';
			renderGallerySlide();
			openModal(card);
		});
	});

	// Bind multi-slide Character Design triggers
	document.querySelectorAll('[data-char-trigger]').forEach(function (card) {
		card.addEventListener('click', function () {
			try {
				charPayload = JSON.parse(card.getAttribute('data-char-payload') || '{}');
			} catch (e) {
				return;
			}
			currentIndex = 0;
			mode = 'character';
			renderCharacterSlide();
			openModal(card);
		});
	});

	// Close handlers
	modal.querySelectorAll('[data-modal-close]').forEach(function (el) {
		el.addEventListener('click', closeModal);
	});

	prevBtn.addEventListener('click', function () { step(-1); });
	nextBtn.addEventListener('click', function () { step(1); });

	// Keyboard navigation
	document.addEventListener('keydown', function (e) {
		if (modal.hidden) return;
		if (e.key === 'Escape') {
			closeModal();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			step(-1);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			step(1);
		}
	});

	// Touch swipe navigation on mobile (Pixel 10 friendly!)
	const stageWrap = modal.querySelector('.kdk-modal__stage-wrap');
	if (stageWrap) {
		stageWrap.addEventListener('touchstart', function (e) {
			if (e.touches && e.touches.length === 1) {
				touchStartX = e.touches[0].clientX;
			}
		}, { passive: true });

		stageWrap.addEventListener('touchend', function (e) {
			if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
			const dx = e.changedTouches[0].clientX - touchStartX;
			touchStartX = null;
			if (Math.abs(dx) > 45) {
				step(dx < 0 ? 1 : -1);
			}
		}, { passive: true });
	}
})();
