/*
 * The Christmas theme, matching the app: the Bethlehem header, snow on the cards, side lights while
 * reading, and the nine hidden secrets. carols.js calls hero(), screen() and decorate().
 */
(() => {
    'use strict';

    const SECRETS = {
        STAR: 'Tap the star 7 times',
        BELL: 'Ring the hanging bell',
        SNOWMAN: 'Tap the snow at the bottom-left 3 times',
        POP: 'Tap a drifting emoji',
        LIGHTS: 'Press and hold “Merry Christmas”',
        SHAKE: 'Shake the phone',
        TILT: 'Tilt the phone',
        SANTA: 'Tap Santa’s sleigh as it flies past',
        GIFTS: 'Catch five of Santa’s gifts',
    };
    const VERSES = [
        ['Glory to God in the highest, and on earth peace, good will toward men.', 'Luke 2:14'],
        ['For unto you is born this day in the city of David a Saviour.', 'Luke 2:11'],
        ['For unto us a child is born, unto us a son is given.', 'Isaiah 9:6'],
        ['When they saw the star, they rejoiced with exceeding great joy.', 'Matthew 2:10'],
    ];
    const GIFT_GOAL = 5;

    const $ = (selector) => document.querySelector(selector);
    const make = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };

    // Saved on this phone only; private browsing may refuse, which just means nothing is remembered.
    const saved = {
        read(key, fallback) {
            try {
                const value = localStorage.getItem(`carols.${key}`);
                return value === null ? fallback : JSON.parse(value);
            } catch {
                return fallback;
            }
        },
        write(key, value) {
            try {
                localStorage.setItem(`carols.${key}`, JSON.stringify(value));
            } catch { /* nothing to do */ }
        },
    };

    const lightScheme = window.matchMedia('(prefers-color-scheme: light)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let effectsOn = saved.read('effects', !reducedMotion);
    let found = saved.read('secrets', []).filter((name) => name in SECRETS);
    let giftsOpened = saved.read('gifts', 0);

    const today = new Date();
    const isDate = (month, day) => today.getMonth() === month && today.getDate() === day;
    const moment = isDate(11, 24) ? 'eve' : isDate(11, 25) ? 'day' : isDate(0, 1) ? 'newyear' : isDate(0, 6) ? 'epiphany' : '';

    const scene = {
        t: 0, night: !lightScheme.matches, starTappedAt: -10, shootingStarAt: -10,
        snowman: [], candles: moment === 'eve', epiphany: moment === 'epiphany',
    };

    // ─── Messages and secrets ───

    let toastTimer = null;
    function toast(text) {
        const node = $('#toast');
        node.textContent = text;
        node.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => node.classList.remove('show'), 2400);
    }

    // Browsers block vibration until the person has touched the page.
    const vibrate = (pattern) => {
        if (effectsOn && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern);
    };

    function discover(name, message) {
        if (found.includes(name)) return false;
        found = [...found, name];
        saved.write('secrets', found);
        const count = `${found.length} of ${Object.keys(SECRETS).length}`;
        toast(message ? `${message} · ${count}` : `✨ Secret found · ${count}`);
        updateChip();
        return true;
    }

    function updateChip() {
        if (hero) hero.querySelector('.secrets-chip').textContent = `✨ ${found.length}/${Object.keys(SECRETS).length}`;
    }

    function showSecrets() {
        const dialog = $('#secrets');
        dialog.querySelector('ul').replaceChildren(...Object.entries(SECRETS).map(([name, hint]) => {
            const done = found.includes(name);
            return make('li', done ? 'done' : '', `${done ? '✅' : '🔒'}  ${hint}`);
        }));
        dialog.showModal();
    }

    // ─── Sky ───

    const sky = window.ChristmasSky.create($('#sky'), {
        night: () => !lightScheme.matches,
        vibrate,
        onGiftOpened(title) {
            giftsOpened += 1;
            saved.write('gifts', giftsOpened);
            toast(`🎁 Gift ${Math.min(giftsOpened, GIFT_GOAL)} of ${GIFT_GOAL} · ${title}`);
            if (giftsOpened >= GIFT_GOAL) discover('GIFTS', '🎁 Gift collector');
        },
    });
    if (moment === 'eve') sky.santaSoon(4);
    sky.setFireworks(moment === 'newyear');

    let swallowClick = false;
    document.addEventListener('pointerdown', (event) => {
        swallowClick = false;
        if (!effectsOn || !$('#gate').hidden || $('#secrets').open) return;
        const hit = sky.tap(event.clientX, event.clientY);
        if (!hit) return;
        swallowClick = true; // catching something must not also open the card underneath
        if (hit === 'santa' && !discover('SANTA', '🎅 Ho ho ho! You caught Santa')) toast('🎅 Ho ho ho! Merry Christmas!');
        if (hit === 'emoji') discover('POP');
    }, true);
    document.addEventListener('click', (event) => {
        if (!swallowClick) return;
        swallowClick = false;
        event.preventDefault();
        event.stopPropagation();
    }, true);

    // ─── Header scene ───

    let hero = null;
    let starTaps = 0;
    let lastStarTap = 0;

    function buildHero() {
        const node = make('section', 'hero');
        const canvas = make('canvas');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', 'The night sky over Bethlehem with the star shining on the stable');

        const days = Math.round((new Date(today.getFullYear(), 11, 25) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000);
        const christmastide = (today.getMonth() === 11 && today.getDate() > 25) || (today.getMonth() === 0 && today.getDate() < 6);
        const label = {
            eve: 'Christmas Eve · Santa is on his way', day: 'Merry Christmas!', newyear: 'Happy New Year',
            epiphany: 'Epiphany · the wise men arrive',
        }[moment] || (christmastide ? 'Christmastide' : days > 1 ? `${days} days to Christmas` : 'Christmas is coming');

        const text = make('div', 'hero-text');
        const title = make('h2', 'merry', 'Merry\nChristmas');
        text.append(make('span', 'countdown', label), make('p', 'greeting', 'ಕ್ರಿಸ್ಮಸ್ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು'), title, make('p', 'gloria', 'Gloria in excelsis Deo'));

        const bell = make('button', 'bell');
        bell.type = 'button';
        bell.setAttribute('aria-label', 'Ring the bell');
        bell.innerHTML = '<svg viewBox="0 0 40 92" aria-hidden="true"><path d="M20 0V52" stroke="#c9a15c" stroke-width="1.4"/>'
            + '<path d="M13 50q7-7 14 0l-3 3q-4-3-8 0z" fill="#d6493d"/>'
            + '<path d="M20 54c-8 0-11 7-11 14 0 6-2 9-5 11h32c-3-2-5-5-5-11 0-7-3-14-11-14z" fill="#e2b66a" stroke="#a97c34"/>'
            + '<circle cx="20" cy="82" r="3.4" fill="#a97c34"/></svg>';
        const ring = () => {
            bell.classList.remove('ringing');
            void bell.offsetWidth; // restart the swing
            bell.classList.add('ringing');
            const box = bell.getBoundingClientRect();
            if (effectsOn) sky.rings(box.left + box.width / 2, box.bottom - 10);
            vibrate([25, 60, 25, 60, 15]);
        };
        bell.addEventListener('click', () => { ring(); discover('BELL'); });

        const chip = make('button', 'secrets-chip');
        chip.type = 'button';
        chip.addEventListener('click', showSecrets);

        let hold = null;
        title.addEventListener('pointerdown', () => {
            hold = setTimeout(() => {
                const on = document.body.classList.toggle('fairy');
                vibrate(30);
                if (!discover('LIGHTS')) toast(on ? '💡 Lights on' : 'Lights off');
            }, 600);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => title.addEventListener(type, () => clearTimeout(hold)));
        title.addEventListener('contextmenu', (event) => event.preventDefault());

        canvas.addEventListener('click', (event) => {
            const box = canvas.getBoundingClientRect();
            const target = window.ChristmasScene.hit(canvas, event.clientX - box.left, event.clientY - box.top);
            if (target === 'star') {
                scene.starTappedAt = scene.t;
                if (effectsOn) sky.spark(event.clientX, event.clientY, 10);
                starTaps = scene.t - lastStarTap > 2.5 ? 1 : starTaps + 1;
                lastStarTap = scene.t;
                if (starTaps === 4) toast('The star is getting brighter…');
                if (starTaps === 7) {
                    starTaps = 0;
                    scene.shootingStarAt = scene.t;
                    discover('STAR', '🌠 A shooting star');
                }
            } else if (target === 'snow' && scene.snowman.length < 3) {
                scene.snowman = [...scene.snowman, scene.t];
                if (effectsOn) sky.spark(event.clientX, event.clientY, 12, '#ffffff');
                vibrate(20);
                if (scene.snowman.length === 3) discover('SNOWMAN', '⛄ You built a snowman');
            }
        });

        const [verse, reference] = VERSES[today.getDate() % VERSES.length];
        const quote = make('blockquote', 'verse', `“${verse}”`);
        quote.append(make('cite', '', reference));

        const stage = make('div', 'stage');
        stage.append(canvas, text, bell, chip);
        node.append(stage, quote);
        if (moment === 'day') setTimeout(() => { ring(); if (effectsOn) sky.confettiRain(); }, 900);
        return node;
    }

    // ─── Snow on the cards ───

    function capPath(width, seed) {
        let state = seed * 7919 + 17;
        const random = () => {
            state = (state * 16807) % 2147483647;
            return state / 2147483647;
        };
        const r = 16;
        const base = 11;
        const w = width + 2;
        const tipY = Math.min(19.5, base + 0.374 * r);
        const leftTip = 1 + 0.22 * r;
        const rightTip = w - 1 - 0.22 * r;
        const left = 1 + 0.55 * r + 4;
        const right = w - 1 - 0.55 * r - 4;
        let d = `M${leftTip} ${tipY}Q${1 + 0.1 * r} 7 ${left} 5`;
        for (let x = left; x < right - 6;) {
            const next = Math.min(right, x + random() * 10 + 12);
            d += `Q${(x + next) / 2} ${random() * 3.5} ${next} ${4 + random() * 2}`;
            x = next;
        }
        d += `Q${w - 1 - 0.1 * r} 7 ${rightTip} ${tipY}Q${rightTip - 2} ${base} ${right} ${base}`;
        const drips = Array.from({ length: Math.max(2, Math.round(width / 70)) }, () => left + 8 + random() * Math.max(0, right - left - 16));
        drips.sort((a, b) => b - a).forEach((x) => { d += `L${x + 3.5} ${base}L${x} ${base + 4 + random() * 4}L${x - 3.5} ${base}`; });
        return `${d}L${left} ${base}Q${leftTip + 2} ${base} ${leftTip} ${tipY}Z`;
    }

    function decorate(container) {
        container.querySelectorAll('.snowcap').forEach((cap) => cap.remove());
        container.querySelectorAll('.row').forEach((row, index) => {
            if (row.closest('.pager')) return;
            const width = row.offsetWidth - 2;
            if (width <= 0) return;
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'snowcap');
            svg.setAttribute('viewBox', `0 0 ${width + 2} 20`);
            svg.setAttribute('width', width + 2);
            svg.setAttribute('height', 20);
            svg.setAttribute('aria-hidden', 'true');
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', capPath(width, index + 1));
            svg.append(path);
            row.append(svg);
        });
    }

    // ─── Shake and tilt ───

    let lastShake = 0;
    function onMotion(event) {
        const a = event.acceleration;
        if (!effectsOn || !a || a.x === null || Math.hypot(a.x, a.y, a.z) < 16 || Date.now() - lastShake < 1500) return;
        lastShake = Date.now();
        sky.flurry();
        document.body.classList.add('shaken');
        setTimeout(() => document.body.classList.remove('shaken'), 6000);
        vibrate([40, 30, 60]);
        discover('SHAKE');
    }

    function onTilt(event) {
        if (!effectsOn || event.gamma === null) return;
        sky.setTilt(event.gamma);
        const steep = Math.abs(event.gamma) > 12;
        document.body.classList.toggle('tilted', steep);
        document.body.style.setProperty('--slide', `${Math.sign(event.gamma) * 18}px`);
        if (steep) discover('TILT');
    }

    function listenForMotion() {
        window.addEventListener('devicemotion', onMotion);
        window.addEventListener('deviceorientation', onTilt);
    }

    // Listen straight away; browsers that allow it need nothing more. iPhones only send motion after
    // the person taps the button below, and some other browsers offer the same permission.
    listenForMotion();
    const needsPermission = typeof window.DeviceMotionEvent?.requestPermission === 'function';
    const motionButton = $('#motion');
    motionButton.hidden = !needsPermission;
    motionButton.addEventListener('click', async () => {
        try {
            if (await window.DeviceMotionEvent.requestPermission() === 'granted') {
                await window.DeviceOrientationEvent?.requestPermission?.();
                listenForMotion();
                motionButton.hidden = true;
                toast('Now shake or tilt your phone');
            }
        } catch (error) {
            console.error(error);
            toast('Motion is not available here');
        }
    });

    $('#secrets-close').addEventListener('click', () => $('#secrets').close());
    $('#secrets-reset').addEventListener('click', () => {
        found = [];
        giftsOpened = 0;
        saved.write('secrets', found);
        saved.write('gifts', giftsOpened);
        scene.snowman = [];
        updateChip();
        $('#secrets').close();
        toast('Secrets reset · find them all again');
    });

    // ─── On/off switch and animation loop ───

    const toggle = $('#effects');
    function applyEffects() {
        document.body.classList.toggle('still', !effectsOn);
        toggle.setAttribute('aria-pressed', String(effectsOn));
        if (!effectsOn) sky.clear();
    }
    toggle.addEventListener('click', () => {
        effectsOn = !effectsOn;
        saved.write('effects', effectsOn);
        applyEffects();
        toast(effectsOn ? '❄️ Christmas effects on' : 'Christmas effects off');
    });
    applyEffects();

    let last = null;
    let cards = [];
    let frames = 0;
    function frame(now) {
        const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
        last = now;
        scene.night = !lightScheme.matches;
        if (effectsOn) scene.t += dt;
        if (hero?.isConnected) window.ChristmasScene.draw(hero.querySelector('canvas'), scene);
        if (effectsOn) {
            // Gifts land on cards; measuring them a few times a second is plenty.
            if (frames % 15 === 0) cards = [...document.querySelectorAll('.row')].map((row) => row.getBoundingClientRect());
            sky.frame(dt, cards);
        }
        frames += 1;
        requestAnimationFrame(frame);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => decorate($('#content')), 200);
    });

    document.querySelectorAll('.side-lights').forEach((strip) => {
        strip.replaceChildren(...Array.from({ length: 22 }, (_, i) => {
            const bulb = make('i');
            bulb.style.animationDelay = `${-i * 0.49}s`;
            return bulb;
        }));
    });

    requestAnimationFrame(frame);

    window.Christmas = {
        /** The header scene, built once so the snowman and star keep their state. */
        hero() {
            if (!hero) {
                hero = buildHero();
                updateChip();
            }
            return hero;
        },
        /** 'home', 'church' or 'song'. Reading a song dims the snow and shows the side lights. */
        screen(kind) {
            document.body.classList.toggle('reading', kind === 'song');
            sky.setDimmed(kind === 'song');
        },
        decorate,
    };
})();
