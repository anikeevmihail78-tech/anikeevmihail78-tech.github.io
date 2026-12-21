(function () {
  'use strict';

  const docEl = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------------------
     Прелоадер
     ---------------------------------------------------------------------- */
  const loader = document.querySelector('.loader');
  const loaderCount = document.querySelector('[data-loader-count]');
  const loaderLine = document.querySelector('[data-loader-line]');

  function initLoader() {
    if (!loader) {
      docEl.classList.add('is-loaded');
      return;
    }

    let pageLoaded = document.readyState === 'complete';
    let finished = false;
    const start = performance.now();
    const duration = reduceMotion ? 80 : 760;

    if (!pageLoaded) {
      window.addEventListener('load', () => { pageLoaded = true; }, { once: true });
    }

    function pad(n) { return String(n).padStart(2, '0'); }

    function finish() {
      if (finished) return;
      finished = true;
      if (loaderCount) loaderCount.textContent = '100';
      if (loaderLine) loaderLine.style.width = '100%';
      docEl.classList.add('is-loaded');
      loader.classList.add('is-done');
      window.setTimeout(() => { loader.style.display = 'none'; }, 920);
    }

    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * 100);
      if (loaderCount) loaderCount.textContent = pad(val);
      if (loaderLine) loaderLine.style.width = val + '%';
      if (t < 1) {
        requestAnimationFrame(tick);
      } else if (pageLoaded) {
        finish();
      } else {
        window.setTimeout(function waitForLoad() {
          if (pageLoaded) finish();
          else window.setTimeout(waitForLoad, 80);
        }, 80);
      }
    }

    // Страховка, если какая-то картинка грузится слишком долго
    window.setTimeout(() => { pageLoaded = true; if (!finished) finish(); }, 3200);
    requestAnimationFrame(tick);
  }

  /* ----------------------------------------------------------------------
     Шапка
     ---------------------------------------------------------------------- */
  const header = document.querySelector('[data-header]');
  let lastScrollY = window.scrollY;

  function initHeader() {
    if (!header) return;

    function update() {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 40);

      if (!body.classList.contains('is-locked')) {
        if (y > 360 && y > lastScrollY + 6) header.classList.add('is-hidden');
        else if (y < lastScrollY - 6 || y < 180) header.classList.remove('is-hidden');
      }
      lastScrollY = y;
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    update();
  }

  /* ----------------------------------------------------------------------
     Мобильное меню
     ---------------------------------------------------------------------- */
  function initMenu() {
    const menu = document.getElementById('mobile-menu');
    const openBtn = document.querySelector('[data-menu-open]');
    const closeBtn = document.querySelector('[data-menu-close]');
    if (!menu || !openBtn) return;

    function openMenu() {
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');
      body.classList.add('is-locked');
      header && header.classList.remove('is-hidden');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }

    function closeMenu(returnFocus) {
      if (!menu.classList.contains('is-open')) return;
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      openBtn.setAttribute('aria-expanded', 'false');
      body.classList.remove('is-locked');
      if (returnFocus !== false) openBtn.focus({ preventScroll: true });
    }

    openBtn.addEventListener('click', openMenu);
    if (closeBtn) closeBtn.addEventListener('click', () => closeMenu(true));

    menu.querySelectorAll('[data-menu-link]').forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    document.addEventListener('keydown', (e) => {
      if (!menu.classList.contains('is-open')) return;

      if (e.key === 'Escape') {
        closeMenu(true);
        return;
      }

      if (e.key === 'Tab') {
        const focusable = Array.from(menu.querySelectorAll('a[href], button:not([disabled])'))
          .filter((el) => el.getClientRects().length > 0);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024) closeMenu(false);
    });
  }

  /* ----------------------------------------------------------------------
     Кастомный курсор (только desktop + fine pointer)
     ---------------------------------------------------------------------- */
  function initCursor() {
    const cursor = document.querySelector('.cursor');
    if (!cursor || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (reduceMotion) return;

    let tx = -100, ty = -100, cx = -100, cy = -100, active = false;

    window.addEventListener('mousemove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        active = true;
        cx = tx; cy = ty;
        cursor.classList.remove('is-hidden');
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('mouseenter', () => cursor.classList.remove('is-hidden'));

    document.addEventListener('mouseover', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const isProject = Boolean(target.closest('.project__media'));
      const isInteractive = Boolean(target.closest('a, button, input, textarea, select, .checkbox, .filter'));
      cursor.classList.toggle('is-view', isProject);
      cursor.classList.toggle('is-hover', isInteractive && !isProject);
    });

    function loop() {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursor.style.transform = 'translate3d(' + cx.toFixed(2) + 'px, ' + cy.toFixed(2) + 'px, 0) translate(-50%, -50%)';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ----------------------------------------------------------------------
     Hero-слайдер
     ---------------------------------------------------------------------- */
  function initHero() {
    const hero = document.querySelector('[data-hero]');
    if (!hero) return;

    const slides = Array.from(hero.querySelectorAll('.hero__slide'));
    const dots = Array.from(hero.querySelectorAll('[data-hero-dot]'));
    const indexEl = hero.querySelector('[data-hero-index]');
    const titleEl = hero.querySelector('[data-hero-title]');
    const metaEl = hero.querySelector('[data-hero-meta]');
    const prevBtn = hero.querySelector('[data-hero-prev]');
    const nextBtn = hero.querySelector('[data-hero-next]');
    if (!slides.length) return;

    let current = 0;
    let timer = null;
    let paused = false;
    const DELAY = 7000;

    function restartTimer() {
      window.clearTimeout(timer);
      if (paused || reduceMotion) return;
      timer = window.setTimeout(() => show(current + 1), DELAY);
    }

    function show(next) {
      current = (next + slides.length) % slides.length;

      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
      dots.forEach((dot, i) => {
        const on = i === current;
        dot.classList.toggle('is-active', on);
        dot.setAttribute('aria-selected', on ? 'true' : 'false');
      });

      if (indexEl) indexEl.textContent = String(current + 1).padStart(2, '0');
      if (titleEl) titleEl.textContent = slides[current].dataset.title || '';
      if (metaEl) metaEl.textContent = slides[current].dataset.meta || '';

      // перезапуск анимации полоски прогресса
      const activeDot = dots[current];
      if (activeDot) {
        activeDot.style.animation = 'none';
        void activeDot.offsetWidth;
        activeDot.style.animation = '';
      }

      restartTimer();
    }

    function pause() {
      paused = true;
      hero.classList.add('is-paused');
      window.clearTimeout(timer);
    }

    function resume() {
      paused = false;
      hero.classList.remove('is-paused');
      restartTimer();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => show(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(current + 1));
    dots.forEach((dot) => {
      dot.addEventListener('click', () => show(Number(dot.dataset.heroDot) || 0));
    });

    hero.addEventListener('mouseenter', pause);
    hero.addEventListener('mouseleave', resume);
    hero.addEventListener('focusin', pause);
    hero.addEventListener('focusout', (e) => {
      if (!hero.contains(e.relatedTarget)) resume();
    });

    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) window.clearTimeout(timer);
      else restartTimer();
    });

    show(0);
  }

  /* ----------------------------------------------------------------------
     Появление блоков и заголовков
     ---------------------------------------------------------------------- */
  function initReveal() {
    const targets = document.querySelectorAll('.reveal, [data-split]');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window) || reduceMotion) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

    targets.forEach((el) => observer.observe(el));
  }

  /* ----------------------------------------------------------------------
     Счётчики
     ---------------------------------------------------------------------- */
  function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    const run = (el) => {
      const target = parseInt(el.dataset.count, 10);
      if (!Number.isFinite(target)) return;
      if (reduceMotion) { el.textContent = String(target); return; }

      const duration = 1300;
      const start = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3);

      function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        el.textContent = String(Math.round(target * ease(t)));
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = String(target);
      }
      requestAnimationFrame(tick);
    };

    if (!('IntersectionObserver' in window) || reduceMotion) {
      counters.forEach((el) => { el.textContent = el.dataset.count; });
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          run(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach((el) => observer.observe(el));
  }

  /* ----------------------------------------------------------------------
     Фильтр проектов
     ---------------------------------------------------------------------- */
  const projectData = {
    sosny: {
      cat: 'Частная архитектура', title: 'Резиденция «Сосны»',
      desc: 'Загородный дом на границе соснового леса. Дом собран вокруг существующего дерева: большие окна, деревянные ставни и каменный цоколь. Внутри — общие пространства первого этажа и приватные спальни на втором.',
      location: 'Подмосковье', area: '420 м²', year: '2026', status: 'Реализован',
      img: 'assets/img/proj-mansion.jpg', alt: 'Резиденция «Сосны»: загородный дом с тёплым светом в окнах'
    },
    gallery: {
      cat: 'Общественное пространство · Реставрация', title: 'Галерея «12»',
      desc: 'Городская галерея в бывших торговых рядах XIX века. Мы сохранили кирпичные своды и добавили лёгкие стеклянные вставки, которые отделяют выставочные залы от кафе и книжного магазина.',
      location: 'Казань', area: '1 850 м²', year: '2025', status: 'Реализован',
      img: 'assets/img/proj-gallery.jpg', alt: 'Галерея «12»: белые арочные своды выставочного пространства'
    },
    quarter: {
      cat: 'Реновация квартала · Реставрация', title: 'Квартал «Северный»',
      desc: 'Бывшая промышленная территория превращается в городской квартал: краснокирпичные корпуса, общественные мастерские, двор-парк и новые надстройки с панорамными окнами.',
      location: 'Санкт-Петербург', area: '18 400 м²', year: '2025', status: 'В реализации',
      img: 'assets/img/proj-quarter.jpg', alt: 'Квартал «Северный»: современный объём на фоне неба'
    },
    line: {
      cat: 'Интерьеры', title: 'Офис «Линия»',
      desc: 'Штаб-квартира IT-компании на 600 сотрудников. В основе планировки — «улица» с переговорными, библиотекой и кофе-точками; рабочие места вынесены к окнам с видом на реку.',
      location: 'Москва', area: '9 400 м²', year: '2025', status: 'Реализован',
      img: 'assets/img/proj-office.jpg', alt: 'Офис «Линия»: переговорная с панорамными окнами и тёплым деревом'
    },
    pavilion: {
      cat: 'Общественное пространство', title: 'Павильон «Сад»',
      desc: 'Стеклянный павильон на берегу пруда: пространство для лекций, рынка выходного дня и летнего кафе. Внутри нет глухих стен — только лёгкий каркас, дерево и вид на воду.',
      location: 'Казань', area: '2 300 м²', year: '2024', status: 'Реализован',
      img: 'assets/img/proj-pavilion.jpg', alt: 'Павильон «Сад»: стеклянный объём с террасой у воды'
    },
    volna: {
      cat: 'Общественное пространство', title: 'Культурный центр «Волна»',
      desc: 'Культурный центр с концертным залом, мастерскими и медиатекой. Плавная оболочка фасада собирает разные объёмы в один жест и защищает внутренний двор от шума улицы.',
      location: 'Москва', area: '7 800 м²', year: '2026', status: 'Реализован',
      img: 'assets/img/proj-volna.jpg', alt: 'Культурный центр «Волна»: плавные линии фасада на фоне неба'
    }
  };

  function initProjects() {
    const grid = document.querySelector('[data-projects-grid]');
    if (!grid) return;

    const cards = Array.from(grid.querySelectorAll('.project'));
    const filters = Array.from(document.querySelectorAll('.filter'));
    const empty = document.querySelector('[data-projects-empty]');
    const resetBtn = document.querySelector('[data-filter-reset]');
    let currentFilter = 'all';

    function applyFilter(value) {
      currentFilter = value;
      let shown = 0;

      cards.forEach((card) => {
        const cats = (card.dataset.categories || '').split('|').map((s) => s.trim());
        const match = value === 'all' || cats.includes(value);
        card.classList.toggle('is-filtered', !match);
        if (match) {
          shown += 1;
          card.classList.add('is-visible');
        }
      });

      filters.forEach((btn) => {
        const on = btn.dataset.filter === value;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      if (empty) empty.hidden = shown !== 0;
    }

    filters.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        applyFilter('all');
        document.getElementById('projects')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    }
  }

  function initProjectModal() {
    const modal = document.getElementById('project-modal');
    if (!modal) return;

    const img = modal.querySelector('[data-modal-img]');
    const cat = modal.querySelector('[data-modal-cat]');
    const title = modal.querySelector('[data-modal-title]');
    const desc = modal.querySelector('[data-modal-desc]');
    const locationEl = modal.querySelector('[data-modal-location]');
    const areaEl = modal.querySelector('[data-modal-area]');
    const yearEl = modal.querySelector('[data-modal-year]');
    const statusEl = modal.querySelector('[data-modal-status]');
    let lastFocus = null;

    function openModal(key, trigger) {
      const data = projectData[key];
      if (!data) return;
      lastFocus = trigger || document.activeElement;

      if (img) { img.src = data.img; img.alt = data.alt || data.title; }
      if (cat) cat.textContent = data.cat;
      if (title) title.textContent = data.title;
      if (desc) desc.textContent = data.desc;
      if (locationEl) locationEl.textContent = data.location;
      if (areaEl) areaEl.textContent = data.area;
      if (yearEl) yearEl.textContent = data.year;
      if (statusEl) statusEl.textContent = data.status;

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      body.classList.add('is-locked');
      if (header) header.classList.remove('is-hidden');

      const closeBtn = modal.querySelector('.project-modal__close');
      if (closeBtn) window.setTimeout(() => closeBtn.focus({ preventScroll: true }), 60);
    }

    function closeModal(returnFocus) {
      if (!modal.classList.contains('is-open')) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      body.classList.remove('is-locked');
      if (returnFocus !== false && lastFocus && document.contains(lastFocus)) {
        lastFocus.focus({ preventScroll: true });
      }
    }

    document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const openTrigger = target.closest('[data-project-open]');
      if (openTrigger) {
        const card = openTrigger.closest('[data-project]');
        if (card) openModal(card.dataset.project, openTrigger);
        return;
      }
      const closeTrigger = target.closest('[data-modal-close]');
      if (closeTrigger && modal.contains(closeTrigger)) {
        closeModal(closeTrigger.hasAttribute('data-modal-cta') ? false : true);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal(true);
        return;
      }

      if (e.key === 'Tab') {
        const focusable = Array.from(modal.querySelectorAll('button:not([disabled]), a[href]')).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

  }

  /* ----------------------------------------------------------------------
     Аккордеон экспертизы
     ---------------------------------------------------------------------- */
  function initAccordion() {
    const accordion = document.querySelector('[data-accordion]');
    if (!accordion) return;

    const items = Array.from(accordion.querySelectorAll('[data-accordion-item]'));
    const visuals = Array.from(document.querySelectorAll('[data-visual-item]'));
    const caption = document.querySelector('[data-visual-caption]');
    const captions = [
      'Галерея «12» · Казань',
      'Квартал «Северный» · Санкт-Петербург',
      'Офис «Линия» · Москва',
      'Фасад «Меркурий» · Москва',
      'Павильон «Сад» · Казань'
    ];
    if (!items.length) return;

    function updateVisual(index) {
      visuals.forEach((v, i) => v.classList.toggle('is-active', i === index));
      if (caption) caption.textContent = captions[index] || '';
    }

    function setItem(item, open) {
      const panel = item.querySelector('.accordion__panel');
      const head = item.querySelector('.accordion__head');
      if (!panel || !head) return;

      item.classList.toggle('is-open', open);
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.style.height = open ? panel.scrollHeight + 'px' : '0px';

      if (open) updateVisual(Number(item.dataset.visual) || 0);
    }

    items.forEach((item) => {
      const head = item.querySelector('.accordion__head');
      if (!head) return;

      head.addEventListener('click', () => {
        if (item.classList.contains('is-open')) return;
        items.forEach((other) => setItem(other, other === item));
      });
    });

    // начальное состояние
    const initial = items.find((item) => item.classList.contains('is-open')) || items[0];
    items.forEach((item) => setItem(item, item === initial));

    // пересчёт высоты открытого пункта при изменении ширины и после загрузки шрифтов
    function refresh() {
      const active = accordion.querySelector('[data-accordion-item].is-open .accordion__panel');
      if (active) active.style.height = active.scrollHeight + 'px';
    }

    window.addEventListener('resize', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh).catch(() => {});
    window.setTimeout(refresh, 400);
  }

  /* ----------------------------------------------------------------------
     Отзывы
     ---------------------------------------------------------------------- */
  function initQuotes() {
    const quotes = Array.from(document.querySelectorAll('[data-quote]'));
    const dots = Array.from(document.querySelectorAll('[data-quote-dot]'));
    if (quotes.length < 2) return;

    const prev = document.querySelector('[data-quote-prev]');
    const next = document.querySelector('[data-quote-next]');
    let current = 0;

    function show(index) {
      current = (index + quotes.length) % quotes.length;
      quotes.forEach((q, i) => q.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => {
        const on = i === current;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }

    if (prev) prev.addEventListener('click', () => show(current - 1));
    if (next) next.addEventListener('click', () => show(current + 1));
    dots.forEach((dot) => dot.addEventListener('click', () => show(Number(dot.dataset.quoteDot) || 0)));
  }

  /* ----------------------------------------------------------------------
     Форма
     ---------------------------------------------------------------------- */
  function initForm() {
    const form = document.querySelector('[data-contact-form]');
    if (!form) return;

    const success = form.querySelector('[data-form-success]');
    const name = form.querySelector('#cf-name');
    const contact = form.querySelector('#cf-contact');
    const consent = form.querySelector('input[name="consent"]');

    function markField(el, invalid) {
      if (!el) return;
      const wrap = el.closest('.field') || el.closest('.checkbox');
      if (wrap) wrap.classList.toggle('is-invalid', invalid);
      el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    }

    form.querySelectorAll('input, textarea, select').forEach((el) => {
      const clear = () => {
        const wrap = el.closest('.field') || el.closest('.checkbox');
        if (wrap) wrap.classList.remove('is-invalid');
        el.removeAttribute('aria-invalid');
      };
      el.addEventListener('input', clear);
      el.addEventListener('change', clear);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      let firstInvalid = null;
      const checks = [
        [name, !name.value.trim()],
        [contact, !contact.value.trim()],
        [consent, !consent.checked]
      ];

      checks.forEach(([el, invalid]) => {
        markField(el, invalid);
        if (invalid && !firstInvalid) firstInvalid = el;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      form.classList.add('is-sent');
      if (success) {
        success.hidden = false;
        success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  }

  /* ----------------------------------------------------------------------
     Старт
     ---------------------------------------------------------------------- */
  initLoader();
  initHeader();
  initMenu();
  initCursor();
  initHero();
  initReveal();
  initCounters();
  initProjects();
  initProjectModal();
  initAccordion();
  initQuotes();
  initForm();
})();
