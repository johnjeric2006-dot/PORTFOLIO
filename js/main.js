/**
 * Premium Interactive Portfolio — Main JavaScript
 * Vanilla ES6+, zero external dependencies, performance-first & accessible.
 */

(function () {
  'use strict';

  const STORAGE_KEY_THEME = 'portfolio-theme';
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------- Helper: Toast Notification -------------------- */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  /* -------------------- 1. Dark & Light Mode Switcher -------------------- */
  function initThemeToggle() {
    const root = document.documentElement;
    const toggleBtn = document.getElementById('theme-toggle');
    const toggleLabel = document.getElementById('theme-toggle-label');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function getSavedTheme() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_THEME);
        return saved === 'dark' || saved === 'light' ? saved : null;
      } catch (err) {
        return null;
      }
    }

    function applyTheme(theme, persist) {
      const normalized = theme === 'dark' ? 'dark' : 'light';
      root.setAttribute('data-theme', normalized);

      if (metaTheme) {
        metaTheme.setAttribute('content', normalized === 'dark' ? '#060b18' : '#ffffff');
      }

      if (toggleBtn) {
        const isDark = normalized === 'dark';
        const nextLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';
        toggleBtn.setAttribute('aria-pressed', String(isDark));
        toggleBtn.setAttribute('aria-label', nextLabel);
        toggleBtn.setAttribute('title', nextLabel);
        if (toggleLabel) toggleLabel.textContent = nextLabel;
      }

      if (persist) {
        try {
          localStorage.setItem(STORAGE_KEY_THEME, normalized);
        } catch (err) {
          // Ignore storage quota / privacy restrictions
        }
      }
    }

    // Sync UI state with the initial theme applied in <head>
    const initial = getSavedTheme() || root.getAttribute('data-theme') || (mediaQuery && mediaQuery.matches ? 'dark' : 'light');
    applyTheme(initial, false);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = root.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark', true);
      });
    }

    // Automatically follow OS theme changes if the user hasn't manually chosen one
    if (mediaQuery) {
      const handleSystemChange = (event) => {
        if (!getSavedTheme()) {
          applyTheme(event.matches ? 'dark' : 'light', false);
        }
      };

      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleSystemChange);
      } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(handleSystemChange);
      }
    }
  }

  /* -------------------- 2. Animated Hero Role Text -------------------- */
  function initRoleRotator() {
    const el = document.getElementById('role-rotator');
    if (!el || prefersReducedMotion()) return;

    const raw = el.getAttribute('data-roles') || '';
    const roles = raw
      .split('|')
      .map((item) => item.trim())
      .filter(Boolean);

    if (roles.length < 2) return;

    let roleIndex = 0;
    let charIndex = roles[0].length;
    let isDeleting = false;

    function tick() {
      const currentRole = roles[roleIndex];

      if (!isDeleting) {
        charIndex += 1;
        el.textContent = currentRole.slice(0, charIndex);

        if (charIndex === currentRole.length) {
          isDeleting = true;
          setTimeout(tick, 2200);
          return;
        }
        setTimeout(tick, 58);
      } else {
        charIndex -= 1;
        el.textContent = currentRole.slice(0, charIndex);

        if (charIndex === 0) {
          isDeleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          setTimeout(tick, 340);
          return;
        }
        setTimeout(tick, 32);
      }
    }

    setTimeout(() => {
      isDeleting = true;
      tick();
    }, 2400);
  }

  /* -------------------- 3. Sticky Header, Progress Bar & Mobile Menu -------------------- */
  function initNavigation() {
    const header = document.getElementById('site-header');
    const progressBar = document.getElementById('scroll-progress-bar');
    const menuToggle = document.getElementById('menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    const desktopLinks = Array.from(document.querySelectorAll('.nav-link'));
    const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));
    const allNavLinks = desktopLinks.concat(mobileLinks);
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const backToTopFab = document.getElementById('back-to-top');

    function setMobileMenuOpen(open) {
      if (!menuToggle || !mobileNav) return;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      mobileNav.hidden = !open;
    }

    if (menuToggle && mobileNav) {
      menuToggle.addEventListener('click', () => {
        const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
        setMobileMenuOpen(!isOpen);
      });

      mobileLinks.forEach((link) => {
        link.addEventListener('click', () => setMobileMenuOpen(false));
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 880) {
          setMobileMenuOpen(false);
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
          setMobileMenuOpen(false);
          menuToggle.focus();
        }
      });
    }

    let rafPending = false;
    function updateScrollUI() {
      rafPending = false;
      const scrollY = window.scrollY || window.pageYOffset;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;

      if (header) {
        header.classList.toggle('scrolled', scrollY > 12);
      }

      if (progressBar && docHeight > 0) {
        const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
        progressBar.style.width = `${pct.toFixed(2)}%`;
      }

      if (backToTopFab) {
        backToTopFab.hidden = scrollY < 420;
      }

      // Active section scrollspy
      const offset = (header ? header.offsetHeight : 74) + 54;
      let currentId = sections.length ? sections[0].id : 'home';

      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= offset) {
          currentId = section.id;
        }
      }

      if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24 && sections.length) {
        currentId = sections[sections.length - 1].id;
      }

      allNavLinks.forEach((link) => {
        const isActive = link.getAttribute('href') === `#${currentId}`;
        link.classList.toggle('active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(updateScrollUI);
        }
      },
      { passive: true }
    );
    updateScrollUI();

    if (backToTopFab) {
      backToTopFab.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      });
    }
  }

  /* -------------------- 4. Subtle Pointer-Tracking Card Spotlight -------------------- */
  function initCardSpotlights() {
    if (prefersReducedMotion()) return;
    const isFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const cards = document.querySelectorAll('[data-spotlight]');
    cards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
      });
    });
  }

  /* -------------------- 5. Category Filters (Skills, Experience & Achievements) -------------------- */
  function initCategoryFilters() {
    const filterGroups = document.querySelectorAll('[data-filter-group]');

    filterGroups.forEach((group) => {
      const groupName = group.getAttribute('data-filter-group');
      const container = document.querySelector(`[data-filter-container="${groupName}"]`);
      if (!container) return;

      const buttons = Array.from(group.querySelectorAll('[data-filter]'));
      const items = Array.from(container.querySelectorAll('[data-category]'));

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const selected = btn.getAttribute('data-filter');

          buttons.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', String(active));
          });

          items.forEach((item) => {
            const categories = (item.getAttribute('data-category') || '').split(/\s+/);
            const matches = selected === 'all' || categories.includes(selected);
            item.classList.toggle('is-hidden', !matches);
          });
        });
      });
    });
  }

  /* -------------------- 6. Case Study & Certificate Preview Modal -------------------- */
  function initPreviewModal() {
    const overlay = document.getElementById('preview-modal');
    if (!overlay) return;

    const modalTitle = document.getElementById('modal-title');
    const modalSubtitle = document.getElementById('modal-subtitle');
    const modalImage = document.getElementById('modal-image');
    const modalDescription = document.getElementById('modal-description');
    const modalTags = document.getElementById('modal-tags');
    const modalLink = document.getElementById('modal-link');
    const closeBtn = document.getElementById('modal-close');
    const dismissBtn = document.getElementById('modal-dismiss');
    const triggers = document.querySelectorAll('[data-modal-trigger]');

    let lastFocusedEl = null;

    function openModal(trigger) {
      lastFocusedEl = trigger;
      const title = trigger.getAttribute('data-modal-title') || '';
      const subtitle = trigger.getAttribute('data-modal-subtitle') || '';
      const image = trigger.getAttribute('data-modal-image') || '';
      const description = trigger.getAttribute('data-modal-description') || '';
      const tagsRaw = trigger.getAttribute('data-modal-tags') || '';
      const link = trigger.getAttribute('data-modal-link') || '';
      const linkLabel = trigger.getAttribute('data-modal-link-label') || 'Open Link';

      if (modalTitle) modalTitle.textContent = title;
      if (modalSubtitle) modalSubtitle.textContent = subtitle;
      if (modalDescription) modalDescription.textContent = description;

      if (modalImage) {
        modalImage.src = image;
        modalImage.alt = title;
      }

      if (modalTags) {
        modalTags.innerHTML = '';
        const tags = tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        if (tags.length) {
          tags.forEach((tag) => {
            const span = document.createElement('span');
            span.textContent = tag;
            modalTags.appendChild(span);
          });
          modalTags.hidden = false;
        } else {
          modalTags.hidden = true;
        }
      }

      if (modalLink) {
        if (link) {
          modalLink.href = link;
          modalLink.textContent = linkLabel;
          modalLink.hidden = false;
        } else {
          modalLink.hidden = true;
        }
      }

      overlay.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      overlay.hidden = true;
      document.body.style.overflow = '';
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus();
      }
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => openModal(trigger));
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (dismissBtn) dismissBtn.addEventListener('click', closeModal);

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeModal();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !overlay.hidden) {
        closeModal();
      }
    });
  }

  /* -------------------- 7. Copy Email Helper -------------------- */
  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (err) {
      showToast('Unable to copy automatically');
    }
    document.body.removeChild(temp);
  }

  function initCopyEmail() {
    const copyBtn = document.getElementById('copy-email-btn');
    if (!copyBtn) return;
    copyBtn.addEventListener('click', () => {
      const email = copyBtn.getAttribute('data-copy') || '';
      if (!email) return;
      copyTextToClipboard(email, `Copied ${email}`);
    });
  }

  /* -------------------- 8. Contact Form Validation & Formspree Submit -------------------- */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    const statusBox = document.getElementById('form-status');
    const submitBtn = document.getElementById('contact-submit-btn');
    if (!form) return;

    const fields = {
      name: {
        input: document.getElementById('contact-name'),
        error: document.getElementById('error-name'),
        validate: (val) => (val.trim().length >= 2 ? '' : 'Please enter your name (at least 2 characters).')
      },
      email: {
        input: document.getElementById('contact-email'),
        error: document.getElementById('error-email'),
        validate: (val) =>
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()) ? '' : 'Please enter a valid email address.'
      },
      message: {
        input: document.getElementById('contact-message'),
        error: document.getElementById('error-message'),
        validate: (val) => (val.trim().length >= 5 ? '' : 'Please enter your message (at least 5 characters).')
      }
    };

    function showStatus(text, isError) {
      if (!statusBox) return;
      statusBox.textContent = text;
      statusBox.classList.toggle('is-error', Boolean(isError));
      statusBox.hidden = false;
    }

    function validateField(key) {
      const field = fields[key];
      if (!field || !field.input) return true;
      const message = field.validate(field.input.value);
      field.input.classList.toggle('is-invalid', Boolean(message));
      if (field.error) field.error.textContent = message;
      return !message;
    }

    Object.keys(fields).forEach((key) => {
      const input = fields[key].input;
      if (!input) return;
      input.addEventListener('blur', () => validateField(key));
      input.addEventListener('input', () => {
        if (input.classList.contains('is-invalid')) {
          validateField(key);
        }
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      let allValid = true;
      let firstInvalid = null;

      Object.keys(fields).forEach((key) => {
        const valid = validateField(key);
        if (!valid) {
          allValid = false;
          if (!firstInvalid && fields[key].input) {
            firstInvalid = fields[key].input;
          }
        }
      });

      if (!allValid) {
        if (statusBox) statusBox.hidden = true;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const actionUrl = (form.getAttribute('action') || '').trim();
      if (!actionUrl || actionUrl.includes('YOUR_FORM_ID')) {
        showStatus(
          'Replace YOUR_FORM_ID in the form action URL inside index.html with your actual Formspree ID to send real messages.',
          true
        );
        return;
      }

      const btnLabel = submitBtn ? submitBtn.querySelector('span') : null;
      if (submitBtn) submitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Sending...';

      try {
        const response = await fetch(actionUrl, {
          method: form.getAttribute('method') || 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });

        if (response.ok) {
          const senderName = fields.name.input.value.trim();
          showStatus(`Thanks, ${senderName}! Your message has been sent successfully.`, false);
          form.reset();
        } else {
          const data = await response.json().catch(() => null);
          const errMsg =
            data && Array.isArray(data.errors) && data.errors.length
              ? data.errors.map((e) => e.message).join(', ')
              : 'Something went wrong while sending your message. Please try again.';
          showStatus(errMsg, true);
        }
      } catch (err) {
        showStatus('Network error. Please check your connection and try again.', true);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = 'Send Message';
      }
    });
  }

  /* -------------------- 9. Scroll-Triggered Reveal Animations -------------------- */
  function initScrollReveal() {
    const elements = document.querySelectorAll('.reveal');
    if (!elements.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
  }

  /* -------------------- 10. Dynamic Copyright Year -------------------- */
  function initFooterYear() {
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* -------------------- Initialize -------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initRoleRotator();
    initNavigation();
    initCardSpotlights();
    initCategoryFilters();
    initPreviewModal();
    initCopyEmail();
    initContactForm();
    initScrollReveal();
    initFooterYear();
  });
})();
