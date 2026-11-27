/* ════════════════════════════════════════════════════════════
   GROOM & BRIDE — Wedding Experience Engine
   Vanilla JS · zero dependencies · nadaswaram retained
   ════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const REDUCED    = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE       = matchMedia('(pointer: fine)').matches;
const TOUCH      = matchMedia('(pointer: coarse)').matches || matchMedia('(hover: none)').matches;
const WEDDING_TS = new Date('2028-07-28T08:00:00+05:30').getTime();

/* apply data-delay -> --d custom prop */
$$('[data-delay]').forEach(el => el.style.setProperty('--d', el.dataset.delay + 'ms'));

/* ─────────── split-text (letter stagger, grapheme-safe for Malayalam) ─────────── */
const GRAPHEMES = (typeof Intl !== 'undefined' && Intl.Segmenter)
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;
$$('[data-split]').forEach(el => {
    const text = el.textContent;
    el.textContent = '';
    const parts = GRAPHEMES
        ? [...GRAPHEMES.segment(text)].map(s => s.segment)
        : [...text];
    parts.forEach((ch, i) => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', i);
        s.innerHTML = ch === ' ' ? '&nbsp;' : ch;
        el.appendChild(s);
    });
});

/* ─────────── reveal observer (starts after gate opens) ─────────── */
let revealIO = null;
function startReveals() {
    if (revealIO) return;
    const targets = $$('[data-reveal], .mask, .story-flow');
    if (REDUCED) { targets.forEach(t => t.classList.add('in')); return; }
    revealIO = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
        });
    }, { threshold: 0.14, rootMargin: '0px 0px -5% 0px' });
    targets.forEach(t => revealIO.observe(t));
}

/* ─────────── countdown with tabular flip tick ─────────── */
const cd = { d: $('#cd-days'), h: $('#cd-hours'), m: $('#cd-mins'), s: $('#cd-secs') };
const setVal = (el, v) => {
    if (!el) return;
    const t = String(v).padStart(2, '0');
    if (el.textContent !== t) {
        el.textContent = t;
        if (!REDUCED) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
    }
};
function tickCountdown() {
    const dist = WEDDING_TS - Date.now();
    if (dist <= 0) {
        $('.countdown')?.replaceChildren(Object.assign(document.createElement('h3'), { textContent: 'Auspiciously Wedded' }));
        clearInterval(cdTimer);
        return;
    }
    setVal(cd.d, Math.floor(dist / 864e5));
    setVal(cd.h, Math.floor(dist / 36e5) % 24);
    setVal(cd.m, Math.floor(dist / 6e4) % 60);
    setVal(cd.s, Math.floor(dist / 1e3) % 60);
}
const cdTimer = setInterval(tickCountdown, 1000);
tickCountdown();

/* ─────────── marigold petals canvas ─────────── */
const Petals = (() => {
    const canvas = $('#petals-canvas');
    const ctx = canvas.getContext('2d');
    const COLORS = ['#E8930C', '#F7B733', '#D97B06', '#C94F4F', '#E4C878'];
    const FRAME_INTERVAL = TOUCH ? 1000 / 30 : 0;
    let W, H, dpr, ambient = [], burst = [], running = false, rafId = 0, lastFrame = 0;

    let lastW = 0;
    function resize() {
        const w = innerWidth;
        if (w === lastW) return;
        lastW = w;
        dpr = Math.min(devicePixelRatio || 1, TOUCH ? 1.25 : 1.5);
        W = w; H = innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    addEventListener('resize', resize, { passive: true }); resize();
    addEventListener('orientationchange', () => { lastW = 0; resize(); }, { passive: true });

    const spawn = (fromTop, explosive) => {
        const s = 5 + Math.random() * 7;
        return {
            x: Math.random() * W,
            y: fromTop ? -20 : Math.random() * H,
            s,
            vx: explosive ? (Math.random() - .5) * 6 : 0,
            vy: explosive ? 1 + Math.random() * 4 : .5 + Math.random() * .9,
            a: Math.random() * Math.PI * 2,
            va: (Math.random() - .5) * .08,
            sway: 1 + Math.random() * 2,
            phase: Math.random() * Math.PI * 2,
            color: COLORS[(Math.random() * COLORS.length) | 0],
            life: explosive ? 1 : Infinity,
            explosive
        };
    };

    function schedule() {
        if (!running && !document.hidden && (ambient.length || burst.length)) {
            running = true;
            lastFrame = 0;
            rafId = requestAnimationFrame(loop);
        }
    }

    function draw(p) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.globalAlpha = p.explosive ? Math.max(p.life, 0) * .9 : .72;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.s);
        ctx.bezierCurveTo(p.s * .95, -p.s * .35, p.s * .7, p.s * .6, 0, p.s);
        ctx.bezierCurveTo(-p.s * .7, p.s * .6, -p.s * .95, -p.s * .35, 0, -p.s);
        ctx.fill();
        ctx.restore();
    }

    function loop(now) {
        rafId = 0;
        if (document.hidden) { running = false; return; }
        if (FRAME_INTERVAL && now - lastFrame < FRAME_INTERVAL) {
            rafId = requestAnimationFrame(loop);
            return;
        }
        lastFrame = now;
        ctx.clearRect(0, 0, W, H);
        const t = now / 1000;

        ambient.forEach(p => {
            p.y += p.vy;
            p.x += Math.sin(t * p.sway + p.phase) * .6;
            p.a += p.va;
            if (p.y > H + 24) { p.y = -24; p.x = Math.random() * W; }
        });
        burst = burst.filter(p => p.life > 0 && p.y < H + 40);
        burst.forEach(p => {
            p.vy += .06; p.vx *= .985;
            p.x += p.vx + Math.sin(t * p.sway + p.phase) * .5;
            p.y += p.vy; p.a += p.va * 2; p.life -= .006;
        });

        ambient.forEach(draw);
        burst.forEach(draw);

        if (ambient.length || burst.length) rafId = requestAnimationFrame(loop);
        else running = false;
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = 0;
            running = false;
        } else {
            schedule();
        }
    });

    return {
        start() {
            if (REDUCED) return;
            const n = TOUCH ? 5 : (innerWidth < 768 ? 8 : 14);
            ambient = Array.from({ length: n }, () => spawn(false, false));
            schedule();
        },
        rain(extra = 70) {
            if (REDUCED) return;
            const count = TOUCH ? Math.max(18, Math.round(extra * .5)) : extra;
            for (let i = 0; i < count; i++) burst.push(spawn(true, true));
            schedule();
        }
    };
})();

/* ─────────── background music (nadaswaram retained) ─────────── */
const bgMusic = $('#bg-music');
const musicBtn = $('#music-toggle');
let isPlaying = false;

function setMusicUI(on) {
    isPlaying = on;
    musicBtn.classList.toggle('playing', on);
    musicBtn.setAttribute('aria-pressed', String(on));
}
function playMusic() {
    bgMusic.volume = 0.85;
    bgMusic.play().then(() => setMusicUI(true)).catch(() => {
        document.addEventListener('click', function retry() {
            bgMusic.play().then(() => setMusicUI(true)).catch(() => {});
            document.removeEventListener('click', retry);
        }, { once: true });
    });
}
musicBtn.addEventListener('click', () => {
    if (isPlaying) { bgMusic.pause(); setMusicUI(false); }
    else playMusic();
});
bgMusic.addEventListener('play', () => setMusicUI(true));
bgMusic.addEventListener('pause', () => setMusicUI(false));

/* ─────────── gate · envelope opening ceremony ─────────── */
const gate = $('#gate');
const envelope = $('#envelope');
let gateOpened = false;

function openGate() {
    if (gateOpened) return;
    gateOpened = true;
    playMusic();
    envelope.classList.add('open');

    const part = REDUCED ? 60 : 1050;
    const gone = REDUCED ? 120 : 2150;
    setTimeout(() => { gate.classList.add('parting'); Petals.rain(80); }, part);
    setTimeout(() => {
        gate.remove();
        document.documentElement.classList.remove('locked');
        document.body.classList.add('ready');
        Petals.start();
        startReveals();
    }, gone);
}
$('#wax-seal').addEventListener('click', openGate);
$('#start-btn').addEventListener('click', openGate);

/* ─────────── topbar scroll state + mobile drawer ─────────── */
const topbar = $('#topbar');
const topNavLinks = $$('#topbar .tb-links a');
const mobileDrawer = $('#mobile-drawer');
const menuToggle = $('#menu-toggle');
const menuClose = $('#menu-close');

function openDrawer() {
    mobileDrawer.classList.remove('hidden');
    menuToggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('locked');
    menuClose.focus();
}
function closeDrawer() {
    mobileDrawer.classList.add('hidden');
    menuToggle.setAttribute('aria-expanded', 'false');
    if (!$('#lightbox') || $('#lightbox').classList.contains('hidden')) {
        document.documentElement.classList.remove('locked');
    }
    menuToggle.focus();
}
menuToggle?.addEventListener('click', openDrawer);
menuClose?.addEventListener('click', closeDrawer);
$$('#mobile-drawer a').forEach(a => a.addEventListener('click', () => {
    mobileDrawer.classList.add('hidden');
    menuToggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('locked');
}));

const activeIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) {
            const href = '#' + e.target.id;
            topNavLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === href));
        }
    });
}, { rootMargin: '-40% 0px -54% 0px' });
$$('[data-nav]').forEach(s => activeIO.observe(s));

/* ─────────── scroll progress + parallax + topbar theme ─────────── */
const progressBar = $('#scroll-progress');
const pxEls = $$('[data-parallax]');
let pxGeo = [];
let scrollQueued = false;

function measureParallax() {
    pxGeo = pxEls.map(el => {
        const r = el.getBoundingClientRect();
        return {
            speed:  parseFloat(el.dataset.parallax) || 0,
            docTop: r.top + scrollY,
            height: r.height,
            guard:  (r.top + scrollY + r.height) * 1.6
        };
    });
}
addEventListener('resize', measureParallax, { passive: true });
measureParallax();

function onScrollFrame() {
    scrollQueued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;

    if (topbar) {
        topbar.classList.toggle('scrolled', scrollY > innerHeight * 0.65);
    }

    if (!REDUCED && !TOUCH && pxGeo.length && scrollY < pxGeo[0].guard) {
        const vh = innerHeight;
        pxEls.forEach((el, i) => {
            const g = pxGeo[i];
            const c = g.docTop - scrollY + g.height / 2 - vh / 2;
            el.style.transform = `translate3d(0, ${(-c * g.speed).toFixed(1)}px, 0)`;
        });
    }
}
addEventListener('scroll', () => {
    if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScrollFrame); }
}, { passive: true });
onScrollFrame();

/* ─────────── ceremonies day filter tabs ─────────── */
const filterTabs = $$('.events-filter .filter-tab');
const eventCards = $$('#events-grid .event-card');
filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const filter = tab.dataset.filter;
        filterTabs.forEach(t => {
            const active = t === tab;
            t.classList.toggle('active', active);
            t.setAttribute('aria-selected', String(active));
        });
        eventCards.forEach(card => {
            const match = filter === 'all' || card.dataset.day === filter;
            card.classList.toggle('hidden', !match);
            if (match) card.classList.add('in');
        });
    });
});

/* ─────────── 3D tilt (fine pointers only) ─────────── */
if (FINE && !REDUCED) {
    $$('[data-tilt]').forEach(el => {
        el.addEventListener('pointerenter', () => { el.style.transition = 'transform .2s ease-out, box-shadow .4s var(--ease)'; });
        el.addEventListener('pointermove', e => {
            if (!el.classList.contains('in')) return;
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - .5;
            const py = (e.clientY - r.top) / r.height - .5;
            el.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`;
        });
        el.addEventListener('pointerleave', () => {
            el.style.transform = '';
            setTimeout(() => { el.style.transition = ''; }, 300);
        });
    });
}

/* ─────────── subtle ambient pointer halo (preserves native cursor) ─────────── */
if (FINE && !REDUCED) {
    const ring = $('#cursor-ring');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, cursorFrame = 0;

    function moveRing() {
        const dx = mx - rx, dy = my - ry;
        rx += dx * .18; ry += dy * .18;
        const size = ring.classList.contains('big') ? 48 : 32;
        ring.style.transform = `translate(${rx - size / 2}px, ${ry - size / 2}px)`;
        if (Math.abs(dx) > .25 || Math.abs(dy) > .25) {
            cursorFrame = requestAnimationFrame(moveRing);
        } else {
            rx = mx; ry = my;
            cursorFrame = 0;
        }
    }

    const queueRingMove = () => {
        if (!cursorFrame) cursorFrame = requestAnimationFrame(moveRing);
    };

    addEventListener('mousemove', e => {
        document.documentElement.classList.add('has-cursor');
        mx = e.clientX; my = e.clientY;
        queueRingMove();
    }, { passive: true });
    document.addEventListener('mouseover', e => {
        const isInteractive = !!e.target.closest('a, button, .g-item, [data-tilt], input, textarea, select');
        if (ring.classList.contains('big') !== isInteractive) {
            ring.classList.toggle('big', isInteractive);
            queueRingMove();
        }
    });
}

/* ─────────── lightbox ─────────── */
const zoomables = $$('[data-full]');
const lb = $('#lightbox'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
let lbIndex = 0, lastFocus = null;

function showLb(i) {
    lbIndex = (i + zoomables.length) % zoomables.length;
    const el = zoomables[lbIndex];
    lbImg.src = el.dataset.full;
    lbImg.alt = el.dataset.caption || '';
    lbCap.textContent = el.dataset.caption || '';
}
function openLb(i) {
    lastFocus = document.activeElement;
    showLb(i);
    lb.classList.remove('hidden');
    document.documentElement.classList.add('locked');
    $('.lb-close', lb).focus();
}
function closeLb() {
    lb.classList.add('hidden');
    document.documentElement.classList.remove('locked');
    lastFocus?.focus();
}
zoomables.forEach((el, i) => el.addEventListener('click', () => openLb(i)));
$('.lb-close', lb).addEventListener('click', closeLb);
$('.lb-prev', lb).addEventListener('click', () => showLb(lbIndex - 1));
$('.lb-next', lb).addEventListener('click', () => showLb(lbIndex + 1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });

addEventListener('keydown', e => {
    if (e.key === 'Escape' && !mobileDrawer.classList.contains('hidden')) {
        closeDrawer();
        return;
    }
    if (lb.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    if (e.key === 'ArrowRight') showLb(lbIndex + 1);
});

/* ─────────── RSVP + blessings wall ─────────── */
const rsvpForm = $('#rsvp-form');
const rsvpSuccess = $('#rsvp-success');
const ceremoniesWrap = $('#f-ceremonies-wrap');
const nameInput = $('#f-name');
const nameErr = $('#f-name-err');
const wall = $('#wishes-wall');
const STORE = 'gw-wishes-v2';

const DEFAULT_WISHES = [
    {
        name: 'Meenakshi & Narayanan',
        msg: 'May the sacred fire of Saptapadi illuminate your home with lifelong harmony, laughter, and grace.',
        guests: 2,
        ts: new Date('2026-11-10T10:00:00Z').getTime()
    },
    {
        name: 'Karthik Menon',
        msg: 'Counting down the days to the Sangeetham and sadya. Wishing you both a radiant beginning together.',
        guests: 2,
        ts: new Date('2026-11-16T14:30:00Z').getTime()
    },
    {
        name: 'Dr. Kavitha & Arvind Rao',
        msg: 'Heartfelt Ashirvadam to the couple and both families. Looking forward to blessing you at the Muhurtham.',
        guests: 3,
        ts: new Date('2026-11-22T09:15:00Z').getTime()
    }
];

const loadWishes = () => {
    try {
        const raw = localStorage.getItem(STORE);
        if (raw === null) return DEFAULT_WISHES.slice();
        return JSON.parse(raw) || [];
    } catch {
        return DEFAULT_WISHES.slice();
    }
};
const saveWishes = w => {
    try { localStorage.setItem(STORE, JSON.stringify(w)); } catch {}
};

function renderWishes() {
    const wishes = loadWishes();
    wall.innerHTML = '';
    wishes.slice().reverse().forEach(w => {
        const card = document.createElement('article');
        card.className = 'wish-card';

        const top = document.createElement('div');
        const qMark = document.createElement('div');
        qMark.className = 'wish-quote-mark';
        qMark.setAttribute('aria-hidden', 'true');
        qMark.textContent = '“';
        const p = document.createElement('p');
        p.textContent = w.msg;
        top.append(qMark, p);

        const foot = document.createElement('footer');
        const strong = document.createElement('strong');
        strong.textContent = w.name + (w.guests > 1 ? ` · ${w.guests} Guests` : '');
        const time = document.createElement('time');
        time.textContent = new Date(w.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        foot.append(strong, time);

        card.append(top, foot);
        wall.appendChild(card);
    });
}
renderWishes();

$$('input[name="attend"]', rsvpForm).forEach(radio => {
    radio.addEventListener('change', () => {
        const attending = rsvpForm.querySelector('input[name="attend"]:checked')?.value === 'yes';
        ceremoniesWrap.classList.toggle('hidden', !attending);
    });
});

nameInput.addEventListener('input', () => {
    if (nameInput.value.trim()) {
        nameInput.classList.remove('invalid');
        nameErr.textContent = '';
    }
});

rsvpForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) {
        nameInput.classList.add('invalid');
        nameErr.textContent = 'Please enter your name so the families know who is sending wishes.';
        nameInput.focus();
        return;
    }
    nameInput.classList.remove('invalid');
    nameErr.textContent = '';

    const attend = rsvpForm.querySelector('input[name="attend"]:checked').value;
    const guests = parseInt($('#f-guests').value, 10) || 1;
    const msg = $('#f-msg').value.trim() || 'Wishing you a lifetime of love, warmth, and auspicious beginnings.';

    rsvpForm.classList.add('hidden');
    rsvpSuccess.classList.remove('hidden');
    rsvpSuccess.focus();

    const wishes = loadWishes();
    wishes.push({ name, msg, guests, ts: Date.now() });
    saveWishes(wishes);
    renderWishes();

    if (attend === 'yes') {
        $('#success-text').innerHTML = `Dearest <strong>${name.replace(/</g, '&lt;')}</strong>, both families are delighted to welcome you (${guests} ${guests === 1 ? 'guest' : 'guests'}) to the celebrations.`;
        Petals.rain(100);
    } else {
        $('#success-text').innerHTML = `Thank you for your kind response, <strong>${name.replace(/</g, '&lt;')}</strong>. Your warm blessings have been added to the wall.`;
    }
});

$('#rsvp-again').addEventListener('click', () => {
    rsvpSuccess.classList.add('hidden');
    rsvpForm.classList.remove('hidden');
    rsvpForm.reset();
    ceremoniesWrap.classList.remove('hidden');
});

/* ─────────── save-the-date (.ics) · whatsapp · copy ─────────── */
$('#ics-btn')?.addEventListener('click', () => {
    const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GroomWedsBride//EN', 'BEGIN:VEVENT',
        'UID:groom-bride-2028@wedding', 'DTSTAMP:20261127T000000Z',
        'DTSTART:20280728T074500', 'DTEND:20280728T113000',
        'SUMMARY:Groom & Bride — Wedding Muhurtham',
        'LOCATION:Taj Auditorium\\, Bengaluru\\, Karnataka',
        'DESCRIPTION:Sumuhurtham between 7:45 AM and 8:15 AM, followed by wedding sadya.',
        'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'groom-bride-wedding.ics';
    a.click();
    URL.revokeObjectURL(a.href);
});

const shareUrl = 'https://wa.me/?text=' + encodeURIComponent(
    'You are cordially invited! Groom weds Bride — 28 July 2028 at Taj Auditorium, Bengaluru. View invitation: ' + location.href
);
$$('.wa-share-link').forEach(link => { link.href = shareUrl; });

$('#copy-btn')?.addEventListener('click', async () => {
    const label = $('#copy-label');
    try {
        await navigator.clipboard.writeText(location.href);
        label.textContent = 'Invitation Link Copied';
    } catch {
        label.textContent = location.href;
    }
    setTimeout(() => { label.textContent = 'Copy Invitation Link'; }, 2400);
});

})();
