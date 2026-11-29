/* Dev Ceylon — vanilla JS (no dependencies besides EmailJS for the contact form) */
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- EmailJS (unchanged credentials) ---------- */
    if (window.emailjs) emailjs.init('_l81VYN3aDSuh5_0H');

    /* ---------- Header shadow on scroll ---------- */
    const header = $('#siteHeader');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- Desktop mega menu (click/keyboard support) ---------- */
    const megaItems = $$('.has-mega');
    const closeMega = () => megaItems.forEach(i => {
        i.classList.remove('is-open');
        $('.nav-link', i).setAttribute('aria-expanded', 'false');
    });
    megaItems.forEach(item => {
        const btn = $('.nav-link', item);
        btn.addEventListener('click', e => {
            e.stopPropagation();
            const open = !item.classList.contains('is-open');
            closeMega();
            item.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', String(open));
        });
        item.addEventListener('mouseenter', () => btn.setAttribute('aria-expanded', 'true'));
        item.addEventListener('mouseleave', () => {
            if (!item.classList.contains('is-open')) btn.setAttribute('aria-expanded', 'false');
        });
    });
    document.addEventListener('click', e => { if (!e.target.closest('.has-mega')) closeMega(); });

    /* ---------- Mobile drawer ---------- */
    const drawer = $('#drawer'), overlay = $('#overlay'), toggle = $('.menu-toggle');
    const setDrawer = open => {
        drawer.classList.toggle('is-open', open);
        drawer.setAttribute('aria-hidden', String(!open));
        toggle.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
        if (open) {
            overlay.hidden = false;
            requestAnimationFrame(() => overlay.classList.add('is-visible'));
            $('.drawer-close').focus();
        } else {
            overlay.classList.remove('is-visible');
            setTimeout(() => { if (!drawer.classList.contains('is-open')) overlay.hidden = true; }, 450);
        }
    };
    toggle.addEventListener('click', () => setDrawer(true));
    $('.drawer-close').addEventListener('click', () => { setDrawer(false); toggle.focus(); });
    overlay.addEventListener('click', () => setDrawer(false));
    $$('.drawer a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
    document.addEventListener('click', e => {
        if (drawer.classList.contains('is-open') && !drawer.contains(e.target) && !toggle.contains(e.target)) setDrawer(false);
    });
    $$('.acc-trigger').forEach(btn => btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') === 'true';
        $$('.acc-trigger').forEach(b => b.setAttribute('aria-expanded', 'false'));
        btn.setAttribute('aria-expanded', String(!open));
    }));
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        closeMega();
        if (drawer.classList.contains('is-open')) { setDrawer(false); toggle.focus(); }
    });

    /* ---------- Hero slider ---------- */
    const hero = $('.hero');
    const slides = $$('.slide', hero);
    const dots = $$('.indicator', hero);
    let index = 0, timer = null, paused = false;

    const goTo = n => {
        index = (n + slides.length) % slides.length;
        slides.forEach((s, i) => {
            s.classList.toggle('is-active', i === index);
            s.setAttribute('aria-hidden', String(i !== index));
        });
        dots.forEach((d, i) => {
            d.classList.toggle('is-active', i === index);
            d.setAttribute('aria-selected', String(i === index));
        });
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => {
        stop();
        if (paused) return;
        // Reduced-motion users still get the slideshow, just slower (transitions are disabled in CSS)
        timer = setInterval(() => goTo(index + 1), reduceMotion ? 9000 : 6000);
    };
    const restart = () => start();

    $('.next', hero)?.addEventListener('click', () => { goTo(index + 1); restart(); });
    $('.prev', hero)?.addEventListener('click', () => { goTo(index - 1); restart(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { goTo(i); restart(); }));

    // Autoplay never gets stuck: no hover-pause (hover/tap events can leave it paused forever).
    // It only pauses while a keyboard user has focus on a control inside the hero.
    hero.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { paused = true; stop(); } });
    hero.addEventListener('focusout', () => { paused = false; start(); });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

    // Touch / swipe
    let x0 = 0, y0 = 0;
    hero.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; stop(); }, { passive: true });
    hero.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - x0;
        const dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) goTo(index + (dx < 0 ? 1 : -1));
        start();
    }, { passive: true });
    goTo(0);
    start();

    /* ---------- Scroll reveal with staggered siblings ---------- */
    $$('[data-reveal-group]').forEach(group => {
        $$('.reveal', group).forEach((el, i) => el.style.setProperty('--delay', `${i * 90}ms`));
    });
    const revealEls = $$('.reveal');
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
        revealEls.forEach(el => io.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('is-visible'));
    }


    /* ---------- Testimonials slider ---------- */
    const ts = $('.t-slider');
    if (ts) {
        const track = $('.t-track', ts), slides = $$('.t-slide', ts), dotsWrap = $('.t-dots', ts);
        let ti = 0, tTimer = null, tPaused = false;
        const perView = () => (window.innerWidth <= 800 ? 1 : 2);
        const maxIndex = () => Math.max(0, slides.length - perView());
        const buildDots = () => {
            dotsWrap.innerHTML = '';
            for (let n = 0; n <= maxIndex(); n++) {
                const d = document.createElement('button');
                d.className = 't-dot'; d.setAttribute('role', 'tab'); d.setAttribute('aria-label', 'Review ' + (n + 1));
                d.addEventListener('click', () => { goT(n); restartT(); });
                dotsWrap.appendChild(d);
            }
        };
        const goT = n => {
            ti = n > maxIndex() ? 0 : n < 0 ? maxIndex() : n;
            const gap = parseFloat(getComputedStyle(track).columnGap) || 24;
            track.style.transform = `translateX(${-ti * (slides[0].getBoundingClientRect().width + gap)}px)`;
            $$('.t-dot', ts).forEach((d, k) => { d.classList.toggle('is-active', k === ti); d.setAttribute('aria-selected', String(k === ti)); });
        };
        const stopT = () => { clearInterval(tTimer); tTimer = null; };
        const startT = () => { stopT(); if (!tPaused) tTimer = setInterval(() => goT(ti + 1), reduceMotion ? 9000 : 5500); };
        const restartT = startT;
        $('.t-next', ts).addEventListener('click', () => { goT(ti + 1); restartT(); });
        $('.t-prev', ts).addEventListener('click', () => { goT(ti - 1); restartT(); });
        ts.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { tPaused = true; stopT(); } });
        ts.addEventListener('focusout', () => { tPaused = false; startT(); });
        let tx = 0, ty = 0;
        ts.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; stopT(); }, { passive: true });
        ts.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) goT(ti + (dx < 0 ? 1 : -1));
            startT();
        }, { passive: true });
        let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { buildDots(); goT(Math.min(ti, maxIndex())); }, 150); });
        document.addEventListener('visibilitychange', () => document.hidden ? stopT() : startT());
        buildDots(); goT(0); startT();
    }

    /* ---------- Footer year ---------- */
    const yr = $('#year');
    if (yr) yr.textContent = new Date().getFullYear();

    /* ---------- Years in market, calculated from the company start date ---------- */
    const since = $('[data-since]');
    if (since) {
        const [sy, sm] = since.dataset.since.split('-').map(Number);
        const now = new Date();
        const years = now.getFullYear() - sy - (now.getMonth() + 1 < sm ? 1 : 0);
        since.dataset.target = Math.max(years, 0);
        since.classList.add('count-up');
    }

    /* ---------- Counters ---------- */
    const runCounter = el => {
        const target = parseInt(el.dataset.target || '0', 10);
        if (reduceMotion) { el.textContent = target + '+'; return; }
        const duration = 1400, t0 = performance.now();
        const tick = now => {
            const p = Math.min((now - t0) / duration, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + '+';
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    const counters = $$('.count-up');
    if ('IntersectionObserver' in window) {
        const co = new IntersectionObserver((entries, obs) => {
            entries.forEach(e => { if (e.isIntersecting) { runCounter(e.target); obs.unobserve(e.target); } });
        }, { threshold: 0.6 });
        counters.forEach(c => co.observe(c));
    } else counters.forEach(runCounter);

    /* ---------- Contact form (EmailJS, unchanged service/template IDs) ---------- */
    const form = $('.contact-form form');
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const data = new FormData(this);
            const name = data.get('name'), email = data.get('email'), phone = data.get('phone'), message = data.get('message');
            if (!name || !email || !message) { alert('Please fill in all required fields.'); return; }
            const btn = $('.submit-btn', this);
            const labelHTML = btn.innerHTML;
            if (!window.emailjs) { alert('The email service could not load. Please email us at info.devceylon@gmail.com'); return; }
            btn.textContent = 'Sending...'; btn.disabled = true;
            emailjs.send('service_b1yjll8', 'template_knz49tc', {
                name, email, phone: phone || '', message,
                // Extra standard fields (harmless if the template does not use them)
                to_email: 'info.devceylon@gmail.com', reply_to: email, from_name: name
            })
                .then(() => { alert('Thank you for your message! We will get back to you soon.'); this.reset(); })
                .catch(err => {
                    // The real reason appears in the browser console (F12), e.g. status 412 = Gmail needs reconnecting
                    console.error('EmailJS error:', err && err.status, err && err.text ? err.text : err);
                    alert('Oops! Something went wrong. Please try again later, or email us at info.devceylon@gmail.com');
                })
                .finally(() => { btn.innerHTML = labelHTML; btn.disabled = false; });
        });
    }
});