'use strict';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const toggleClass = (element, className = 'active') => {
  if (element) element.classList.toggle(className);
};

window.addEventListener('DOMContentLoaded', () => {
  /* =========================
     Sidebar toggle (mobile)
     ========================= */
  // const sidebar = $('[data-sidebar]');
  // const sidebarBtn = $('[data-sidebar-btn]');

  // if (sidebar && sidebarBtn) {
  //   sidebarBtn.addEventListener('click', () => toggleClass(sidebar));
  // }

  /* =========================
     Theme toggle (dark / light)
     ========================= */
  const root = document.documentElement;
  const themeToggle = $('[data-theme-toggle]');
  const themeMeta = $('meta[name="theme-color"]');

  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#929DA7' : '#080808');
    if (themeToggle) {
      themeToggle.setAttribute(
        'aria-label',
        theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
      );
    }
  };

  applyTheme(root.getAttribute('data-theme') || 'dark');

  // Smooth switch: the whole page crossfades as one picture (View Transitions),
  // or, in older browsers, every colour fades together. Skipped for reduced motion.
  const switchTheme = (theme) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) return applyTheme(theme);

    if (document.startViewTransition) {
      document.startViewTransition(() => applyTheme(theme));
      return;
    }

    root.classList.add('theme-fading');
    applyTheme(theme);
    clearTimeout(switchTheme.timer);
    switchTheme.timer = setTimeout(() => root.classList.remove('theme-fading'), 450);
  };

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      switchTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // follow the device setting until the visitor picks a theme
  try {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', (event) => {
      let saved = null;
      try { saved = localStorage.getItem('theme'); } catch (e) {}
      if (!saved) switchTheme(event.matches ? 'light' : 'dark');
    });
  } catch (e) {}

  /* =========================
     Typing "I am ..." effect
     ========================= */
  const dynamicText = $('.dynamic');

  if (dynamicText) {
    const titles = [
      'Data Scientist',
      'Researcher',
      'Student',
      'Tech Enthusiast',
      'Author',
      'Innovator',
      'Entrepreneur'
    ];

    let titleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    const typeEffect = () => {
      const currentTitle = titles[titleIndex];
      dynamicText.textContent = currentTitle.substring(0, charIndex);

      if (!isDeleting && charIndex < currentTitle.length) {
        charIndex++;
        setTimeout(typeEffect, 90);
      } else if (isDeleting && charIndex > 0) {
        charIndex--;
        setTimeout(typeEffect, 45);
      } else if (!isDeleting && charIndex === currentTitle.length) {
        isDeleting = true;
        setTimeout(typeEffect, 1200);
      } else {
        isDeleting = false;
        titleIndex = (titleIndex + 1) % titles.length;
        setTimeout(typeEffect, 250);
      }
    };

    typeEffect();
  }

  /* =========================
     Portfolio/project filter
     ========================= */
  const select = $('[data-select]');
  const selectValue = $('[data-selecct-value]');
  const selectItems = $$('[data-select-item]');
  const filterButtons = $$('[data-filter-btn]');
  const filterItems = $$('[data-filter-item]');

  const runFilter = (selectedValue) => {
    filterItems.forEach((item) => {
      const matched =
        selectedValue === 'all' || selectedValue === item.dataset.category;
      item.classList.toggle('active', matched);
    });
  };

  if (select) {
    select.addEventListener('click', () => toggleClass(select));
  }

  selectItems.forEach((item) => {
    item.addEventListener('click', function () {
      const selectedValue = this.innerText.toLowerCase();
      if (selectValue) selectValue.innerText = this.innerText;
      if (select) select.classList.remove('active');
      runFilter(selectedValue);
    });
  });

  let lastFilterButton = filterButtons[0] || null;

  filterButtons.forEach((button) => {
    button.addEventListener('click', function () {
      const selectedValue = this.innerText.toLowerCase();
      if (selectValue) selectValue.innerText = this.innerText;
      runFilter(selectedValue);

      if (lastFilterButton) lastFilterButton.classList.remove('active');
      this.classList.add('active');
      lastFilterButton = this;
    });
  });

  /* =========================
     Page navigation
     ========================= */
  const navLinks = $$('[data-nav-link]');
  const pages = $$('[data-page]');
  const pageTitle = $('#content-page-title');

  const titleMap = {
    about: 'About Me',
    experience: 'Experience',
    publications: 'Publications',
    contact: 'Contact'
  };

  const updatePageTitle = (targetPage) => {
    if (!pageTitle) return;
    pageTitle.textContent = titleMap[targetPage] || targetPage;
  };

  const goToPage = (targetPage) => {
    navLinks.forEach((nav) => {
      const isTarget = nav.textContent.trim().toLowerCase() === targetPage;
      nav.classList.toggle('active', isTarget);
    });

    pages.forEach((page) => {
      const isTarget = page.dataset.page.toLowerCase() === targetPage;
      page.classList.toggle('active', isTarget);

      if (isTarget) {
        page.scrollTop = 0;
      }
    });

    updatePageTitle(targetPage);

    // phone and tablet: if the visitor had scrolled down, bring the new tab into view
    const topbar = $('.content-topbar');
    if (topbar && window.innerWidth < 1100) {
      const top = topbar.getBoundingClientRect().top + window.scrollY - 12;
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'auto' });
    }
  };

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetPage = link.textContent.trim().toLowerCase();
      goToPage(targetPage);
    });
  });

  const activeLink = $('.navbar-link.active');
  if (activeLink) {
    updatePageTitle(activeLink.textContent.trim().toLowerCase());
  }

  /* =========================
     Sidebar shortcut -> Contact
     ========================= */
  const contactShortcut = $('#contact-shortcut');

  if (contactShortcut) {
    contactShortcut.addEventListener('click', (event) => {
      event.preventDefault();
      goToPage('contact');
    });
  }

  /* =========================
     Publications filter
     ========================= */
  const pubFilterButtons = $$('[data-filter]');
  const publicationItems = $$('.pub-list li');

  pubFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.getAttribute('data-filter');

      pubFilterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');

      publicationItems.forEach((item) => {
        const matched = selected === 'all' || item.dataset.type === selected;
        item.style.display = matched ? 'block' : 'none';
      });
    });
  });

  /* =========================
     Skills auto-scroll + manual drag
     ========================= */
  const skillsList = $('.skills-marquee .clients-list');

  if (skillsList) {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (!skillsList.dataset.loopReady) {
      const originals = [...skillsList.children];
      originals.forEach((item) => {
        const copy = item.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        skillsList.appendChild(copy);
      });
      skillsList.dataset.loopReady = 'true';
    }

    // pixels per second, so speed is the same on 60 Hz and 120 Hz screens
    const SPEED = 36;
    let paused = false;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;
    let position = skillsList.scrollLeft;
    let last = performance.now();

    // width of one set of logos; measured once and again only when the row resizes,
    // so the loop never forces a layout on every frame
    let half = skillsList.scrollWidth / 2;
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => { half = skillsList.scrollWidth / 2; }).observe(skillsList);
    }

    // run the loop only while the row is on screen (not on other tabs or scrolled away)
    let frame = 0;
    let onScreen = true;

    const animateSkills = (now) => {
      frame = 0;
      const dt = Math.min(now - last, 64) / 1000;
      last = now;

      if (!paused && !dragging && !prefersReducedMotion && half > 0) {
        position += SPEED * dt;
        if (position >= half) position -= half;
        // Safari rounds scrollLeft, so keep the float separately
        skillsList.scrollLeft = Math.round(position);
      } else {
        position = skillsList.scrollLeft;
      }

      if (onScreen) frame = requestAnimationFrame(animateSkills);
    };

    const startLoop = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(animateSkills);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        if (onScreen) {
          half = skillsList.scrollWidth / 2;
          startLoop();
        }
      }).observe(skillsList);
    }

    skillsList.addEventListener('mouseenter', () => { paused = true; });
    skillsList.addEventListener('mouseleave', () => { if (!dragging) paused = false; });

    skillsList.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') return; // touch uses native scrolling
      dragging = true;
      moved = false;
      startX = event.clientX;
      startLeft = skillsList.scrollLeft;
      skillsList.classList.add('dragging');
      if (skillsList.setPointerCapture) skillsList.setPointerCapture(event.pointerId);
    });

    skillsList.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const delta = event.clientX - startX;
      if (Math.abs(delta) > 3) moved = true;
      skillsList.scrollLeft = startLeft - delta;
    });

    const stopDragging = () => {
      if (!dragging) return;
      dragging = false;
      position = skillsList.scrollLeft;
      skillsList.classList.remove('dragging');
    };

    skillsList.addEventListener('pointerup', stopDragging);
    skillsList.addEventListener('pointercancel', stopDragging);

    // touch: pause while the finger is on the row
    skillsList.addEventListener('touchstart', () => { paused = true; }, { passive: true });
    skillsList.addEventListener('touchend', () => {
      position = skillsList.scrollLeft;
      setTimeout(() => { paused = false; }, 1500);
    }, { passive: true });

    // tiles are not links; a drag must not count as a click
    skillsList.addEventListener('click', (event) => {
      event.preventDefault();
      if (moved) event.stopPropagation();
    });

    startLoop();
  }

  /* =========================
     Contact form validation
     ========================= */
  const form = $('[data-form]');
  const formInputs = $$('[data-form-input]');
  const formBtn = $('[data-form-btn]');

  const syncFormButton = () => {
    if (!form || !formBtn) return;

    if (form.checkValidity()) {
      formBtn.removeAttribute('disabled');
    } else {
      formBtn.setAttribute('disabled', '');
    }
  };

  formInputs.forEach((input) => {
    input.addEventListener('input', syncFormButton);
  });

  syncFormButton();

  /* =========================
     Contact form submission
     ========================= */
  const contactForm = $('#contact-form');
  const status = $('#form-status');

  if (contactForm && status) {
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const submitBtn = contactForm.querySelector(
      'button[type="submit"], [data-form-btn]'
    );

    const setStatus = (text, cssClass = '') => {
      status.className = `form-status ${cssClass}`.trim();
      status.textContent = text;
    };

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const fullname = contactForm.fullname?.value?.trim();
      const email = contactForm.email?.value?.trim();
      const message = contactForm.message?.value?.trim();

      if (!fullname || !email || !message) {
        setStatus('Please fill in all three fields', 'error show');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-disabled', 'true');
      }

      setStatus('Sending', 'loading show');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      try {
        const data = {
          fullname,
          email,
          message
        };

        const res = await fetch(
          'https://script.google.com/macros/s/AKfycbxejQ_fRiPJ6XD8bNem8l-ToDuSkNkYnXQNpM36HrsMZBVNzxt_fq209LLY_ZyRBzt7yQ/exec',
          {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal: controller.signal
          }
        );

        clearTimeout(timeout);

        const wasOpaque = res && res.type === 'opaque';

        if (wasOpaque || (res && res.ok)) {
          setStatus('Message sent, thank you', 'success show');
          contactForm.reset();
          syncFormButton();
          setTimeout(() => status.classList.remove('show'), 3000);
        } else {
          setStatus('The message did not send. Please try again', 'error show');
        }
      } catch (error) {
        console.error(error);
        setStatus(
          'The message did not send. Check your connection and try again',
          'error show'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.setAttribute('aria-disabled', 'false');
        }
      }
    });
  }
});