/*
 * Everything that moves over the page: snowfall, drifting emojis you can pop, Santa and his
 * reindeer, the gifts they drop, and sparkles, confetti and fireworks. Ported from the app.
 * Draws on one full-screen canvas that never blocks touches.
 */
(() => {
    'use strict';

    const TAU = Math.PI * 2;
    const EMOJIS = ['🎄', '⭐', '🔔', '🎁', '❄️', '🕯️', '🦌', '⛄'];
    const GIFT_WRAPS = [['#c8352b', '#f2d58a'], ['#2f7d55', '#f4f7ff'], ['#3c63b8', '#f2d58a'], ['#8e3fb0', '#ffd9e8']];
    const CONFETTI = ['#e9c27b', '#d6493d', '#8fd3aa', '#9cc8ff', '#ffffff'];
    const SURPRISES = [
        { weight: 30, title: 'Confetti pop' },
        { weight: 25, title: 'Candy-cane shower', emoji: '🍬', count: 14 },
        { weight: 20, title: 'Jingle rings', emoji: '🔔', count: 5 },
        { weight: 15, title: 'Pop-up snowman', emoji: '⛄', count: 1 },
        { weight: 10, title: 'Golden star', emoji: '⭐', count: 1 },
    ];
    const SANTA_SECONDS = 11;

    const rand = (min, max) => min + Math.random() * (max - min);

    function create(canvas, { night, onGiftOpened, vibrate }) {
        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let clock = 0;
        let alpha = 1;
        let dimmed = false;
        let flurryUntil = 0;
        let wind = 6;
        let windTarget = 6;
        let nextGust = 4;
        let tilt = 0;
        let santaStart = null;
        let nextSanta = 18;
        let nextRocket = 0;
        let fireworks = false;
        let dropsDone = 0;
        let flakes = [];
        let emojis = [];
        let gifts = [];
        let bits = [];

        const newFlake = (anywhere) => {
            const depth = Math.random();
            return {
                x: rand(0, width), y: anywhere ? rand(0, height) : rand(-40, -5),
                r: depth < 0.5 ? rand(0.6, 1.1) : depth < 0.85 ? rand(1.1, 1.9) : rand(3.5, 6),
                speed: depth < 0.5 ? rand(12, 20) : depth < 0.85 ? rand(22, 34) : rand(34, 52),
                alpha: depth < 0.5 ? rand(0.22, 0.4) : depth < 0.85 ? rand(0.35, 0.55) : rand(0.5, 0.75),
                flake: depth >= 0.85, phase: rand(0, TAU), spin: rand(-0.8, 0.8),
            };
        };

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.round(Math.min(150, (width * height) / 2600));
            flakes = Array.from({ length: count }, () => newFlake(true));
            emojis = EMOJIS.map((emoji, i) => ({ emoji, x: rand(0, width), y: (height / EMOJIS.length) * i, speed: rand(14, 26), phase: rand(0, TAU), hidden: 0 }));
        }

        // ─── Effects ───

        function spark(x, y, count, color = '#ffe9a8') {
            for (let i = 0; i < count; i += 1) {
                const angle = rand(0, TAU);
                const speed = rand(20, 120);
                bits.push({ kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, gravity: 90, size: rand(1.2, 3), color, life: rand(0.5, 1.1), max: 1.1 });
            }
        }

        function confetti(x, y, count, spread) {
            for (let i = 0; i < count; i += 1) {
                bits.push({ kind: 'confetti', x: spread ? rand(0, width) : x, y: spread ? rand(-120, 0) : y, vx: rand(-70, 70), vy: spread ? rand(40, 110) : rand(-240, -60), gravity: spread ? 30 : 260, size: rand(5, 10), color: CONFETTI[i % CONFETTI.length], rotation: rand(0, TAU), spin: rand(-6, 6), life: rand(2, 3.4), max: 3.4 });
            }
        }

        function rings(x, y) {
            for (let i = 0; i < 3; i += 1) bits.push({ kind: 'ring', x, y, vx: 0, vy: 0, gravity: 0, size: 6, color: '#e9c27b', life: 0.9, max: 0.9, wait: i * 0.18 });
        }

        function emojiBurst(emoji, x, y, count) {
            for (let i = 0; i < count; i += 1) {
                const single = count === 1;
                bits.push({ kind: 'emoji', emoji, x, y, vx: single ? 0 : rand(-110, 110), vy: single ? -60 : rand(-260, -80), gravity: single ? 20 : 340, size: single ? 44 : rand(20, 30), life: 2.2, max: 2.2 });
            }
        }

        function openGift(gift) {
            gifts = gifts.filter((g) => g !== gift);
            spark(gift.x, gift.y, 12);
            vibrate([15, 40, 25]);
            let roll = Math.random() * 100;
            const surprise = SURPRISES.find((s) => (roll -= s.weight) < 0) || SURPRISES[0];
            if (!surprise.emoji) confetti(gift.x, gift.y, 60);
            else emojiBurst(surprise.emoji, gift.x, gift.y, surprise.count);
            if (surprise.title === 'Jingle rings') rings(gift.x, gift.y);
            onGiftOpened(surprise.title);
        }

        // ─── Update ───

        function santaPose() {
            if (santaStart === null) return null;
            const progress = (clock - santaStart) / SANTA_SECONDS;
            if (progress > 1) return null;
            return {
                x: -150 + (width + 320) * progress,
                y: 130 - 44 * progress + 9 * Math.sin(progress * TAU * 1.5),
                progress,
            };
        }

        /** The y a gift lands on: the top of a card under it, else the install bar. */
        function landingFor(x, y, cards) {
            const card = cards.find((r) => x > r.left + 10 && x < r.right - 10 && r.top > y && r.top > 90);
            return (card ? card.top : height - 96) - 12;
        }

        function step(dt, cards) {
            clock += dt;
            alpha += ((dimmed ? 0.3 : 1) - alpha) * Math.min(1, dt * 4);
            if (clock >= nextGust) {
                windTarget = rand(-18, 24);
                nextGust = clock + rand(3, 8);
            }
            wind += (windTarget - wind) * Math.min(1, dt * 0.6);
            const flurry = clock < flurryUntil;
            flakes.forEach((f, i) => {
                f.y += f.speed * dt * (flurry ? 2.3 : 1);
                f.x += (wind * (flurry ? 3 : 1) + Math.sin(clock + f.phase) * 12 + tilt * 1.6) * dt;
                if (f.y > height + 8) flakes[i] = newFlake(false);
                else if (f.x < -8) f.x += width + 16;
                else if (f.x > width + 8) f.x -= width + 16;
            });
            emojis.forEach((e) => {
                if (e.hidden > 0) {
                    e.hidden -= dt;
                    if (e.hidden <= 0) { e.y = -20; e.x = rand(0, width); }
                    return;
                }
                e.y += e.speed * dt;
                e.x += Math.sin(clock * 0.8 + e.phase) * 14 * dt;
                if (e.y > height + 20) { e.y = -20; e.x = rand(0, width); }
            });

            const pose = santaPose();
            if (!pose && santaStart !== null) {
                santaStart = null;
                nextSanta = clock + rand(45, 75);
            } else if (santaStart === null && clock >= nextSanta) {
                santaStart = clock;
                dropsDone = 0;
            }
            if (pose) {
                if (Math.random() < 0.6) spark(pose.x - 18, pose.y + 4, 1);
                if (!dimmed && dropsDone < 3 && pose.progress > 0.28 + dropsDone * 0.2 && pose.x > 20 && pose.x < width - 20) {
                    gifts.push({ x: pose.x + 10, y: pose.y + 8, vy: 30, wrap: dropsDone, floor: null, age: 0, phase: rand(0, TAU) });
                    dropsDone += 1;
                }
            }
            gifts.forEach((g) => {
                if (g.floor === null) g.floor = landingFor(g.x, g.y, cards);
                if (g.landed) {
                    g.age += dt;
                    return;
                }
                g.vy = Math.min(120, g.vy + 140 * dt);
                g.y += g.vy * dt;
                g.x += Math.sin(clock * 2.2 + g.phase) * 20 * dt;
                if (g.y >= g.floor) {
                    g.y = g.floor;
                    g.landed = true;
                    spark(g.x, g.y + 10, 6, '#ffffff');
                }
            });
            gifts = gifts.filter((g) => g.age < 7);

            if (fireworks && clock >= nextRocket) {
                const x = rand(width * 0.15, width * 0.85);
                const y = rand(height * 0.12, height * 0.4);
                spark(x, y, 55, CONFETTI[Math.floor(rand(0, 4))]);
                nextRocket = clock + rand(0.8, 1.6);
            }
            bits.forEach((b) => {
                if (b.wait > 0) { b.wait -= dt; return; }
                b.life -= dt;
                b.vy += b.gravity * dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                if (b.spin) b.rotation += b.spin * dt;
            });
            bits = bits.filter((b) => b.life > 0).slice(-500);
        }

        // ─── Draw ───

        function drawFlake(f) {
            ctx.globalAlpha = f.alpha * alpha;
            const color = night() ? '#ffffff' : '#6e88b6';
            if (!f.flake) {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, TAU);
                ctx.fill();
                return;
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let arm = 0; arm < 6; arm += 1) {
                const a = (arm * TAU) / 6 + clock * f.spin;
                const point = (d, side) => [f.x + Math.cos(a + side) * f.r * d, f.y + Math.sin(a + side) * f.r * d];
                ctx.moveTo(f.x, f.y);
                ctx.lineTo(...point(1, 0));
                ctx.moveTo(...point(0.55, 0));
                ctx.lineTo(...point(0.83, 0.34));
                ctx.moveTo(...point(0.55, 0));
                ctx.lineTo(...point(0.83, -0.34));
            }
            ctx.stroke();
        }

        function drawSanta(pose) {
            const { x, y } = pose;
            const isNight = night();
            const fill = isNight ? '#fff8ea' : '#ffffff';
            const rim = isNight ? '#ffde9a' : '#33405f';
            const red = '#d6493d';
            const line = (x1, y1, x2, y2, color, w) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = w;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            };
            const dot = (cx, cy, r, color) => {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, TAU);
                ctx.fill();
            };
            ctx.globalAlpha = Math.max(0.4, alpha);
            const glow = ctx.createRadialGradient(x + 66, y, 0, x + 66, y, 90);
            glow.addColorStop(0, isNight ? 'rgba(255,203,107,0.3)' : 'rgba(255,255,255,0.5)');
            glow.addColorStop(1, 'rgba(255,203,107,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(x - 30, y - 45, 190, 90);
            line(x + 16, y - 9, x + 112, y - 4, rim, 1.1);
            for (let i = 0; i < 4; i += 1) {
                const rx = x + 40 + i * 24;
                const ry = y - 2 + Math.sin(clock * 8 + i) * 1.4;
                const gallop = Math.sin(clock * 12 + i * 1.3) * 3;
                line(rx + 4, ry + 2, rx + 5 + gallop, ry + 8, fill, 1.3);
                line(rx - 5, ry + 2, rx - 6 - gallop, ry + 8, fill, 1.3);
                ctx.fillStyle = fill;
                ctx.strokeStyle = rim;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(rx, ry, 8, 3.3, -0.1, 0, TAU);
                ctx.fill();
                ctx.stroke();
                line(rx + 6, ry - 1, rx + 9, ry - 6, fill, 2);
                dot(rx + 10.5, ry - 6.5, 2.4, fill);
                line(rx + 9, ry - 8, rx + 7, ry - 13, fill, 1);
                line(rx + 10.5, ry - 8, rx + 12, ry - 13, fill, 1);
                if (i === 3) {
                    dot(rx + 13.4, ry - 6.6, 6, 'rgba(255,59,48,0.45)');
                    dot(rx + 13.4, ry - 6.6, 1.5, '#ff3b30');
                }
            }
            dot(x - 11, y - 10, 5.5, red);
            dot(x - 3, y - 10, 5, red);
            dot(x - 2, y - 17, 3, fill);
            ctx.fillStyle = red;
            ctx.beginPath();
            ctx.moveTo(x - 5, y - 18.5);
            ctx.lineTo(x + 1, y - 18.5);
            ctx.lineTo(x - 6, y - 25);
            ctx.fill();
            dot(x - 6.2, y - 25, 1.3, '#ffffff');
            const wave = -1.9 + Math.sin(clock * 7) * 0.35;
            line(x - 1, y - 12, x - 1 + Math.cos(wave) * 7, y - 12 + Math.sin(wave) * 7, red, 1.8);
            ctx.fillStyle = fill;
            ctx.strokeStyle = rim;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(x - 15, y - 7);
            ctx.lineTo(x + 10, y - 7);
            ctx.quadraticCurveTo(x + 16, y - 7, x + 16, y - 13);
            ctx.lineTo(x + 19, y - 13);
            ctx.quadraticCurveTo(x + 19, y + 2, x + 8, y + 2);
            ctx.lineTo(x - 15, y + 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 17, y + 6);
            ctx.lineTo(x + 15, y + 6);
            ctx.quadraticCurveTo(x + 21, y + 6, x + 20, y + 1);
            ctx.stroke();
            line(x - 9, y + 2, x - 9, y + 6, rim, 0.9);
            line(x + 6, y + 2, x + 6, y + 6, rim, 0.9);
        }

        function drawGift(g) {
            const [body, ribbon] = GIFT_WRAPS[g.wrap % GIFT_WRAPS.length];
            ctx.globalAlpha = g.age > 6 ? 7 - g.age : 1;
            if (g.landed) {
                const pulse = (g.age * 0.9) % 1;
                ctx.strokeStyle = `rgba(233,194,123,${0.9 * (1 - pulse)})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(g.x, g.y, 14 + 12 * pulse, 0, TAU);
                ctx.stroke();
            }
            ctx.save();
            ctx.translate(g.x, g.y);
            if (!g.landed) ctx.rotate(Math.sin(clock * 2.2 + g.phase) * 0.2);
            ctx.fillStyle = body;
            ctx.fillRect(-11, -2, 22, 15);
            ctx.fillRect(-13, -8, 26, 6);
            ctx.fillStyle = ribbon;
            ctx.fillRect(-2, -8, 4, 21);
            ctx.beginPath();
            ctx.ellipse(-5, -11, 5, 3, 0.5, 0, TAU);
            ctx.ellipse(5, -11, 5, 3, -0.5, 0, TAU);
            ctx.fill();
            ctx.restore();
        }

        function draw() {
            ctx.clearRect(0, 0, width, height);
            flakes.forEach(drawFlake);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '15px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = (night() ? 0.4 : 0.5) * alpha;
            emojis.forEach((e) => { if (e.hidden <= 0) ctx.fillText(e.emoji, e.x, e.y); });
            const pose = santaPose();
            if (pose) drawSanta(pose);
            gifts.forEach(drawGift);
            bits.forEach((b) => {
                if (b.wait > 0) return;
                ctx.globalAlpha = Math.max(0, Math.min(1, (b.life / b.max) * 2));
                ctx.fillStyle = b.color || '#ffffff';
                if (b.kind === 'spark') {
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, b.size, 0, TAU);
                    ctx.fill();
                } else if (b.kind === 'confetti') {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(b.rotation);
                    ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
                    ctx.restore();
                } else if (b.kind === 'ring') {
                    ctx.strokeStyle = b.color;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.arc(b.x, b.y, b.size + (b.max - b.life) * 60, 0, TAU);
                    ctx.stroke();
                } else {
                    ctx.font = `${b.size}px sans-serif`;
                    ctx.fillText(b.emoji, b.x, b.y);
                }
            });
            ctx.globalAlpha = 1;
        }

        resize();
        window.addEventListener('resize', () => {
            // Phones resize the viewport as the address bar hides; only rebuild on a real change.
            if (window.innerWidth !== width || Math.abs(window.innerHeight - height) > 120) resize();
        });

        return {
            frame(dt, cards) { step(dt, cards); draw(); },
            clear() { ctx.clearRect(0, 0, width, height); gifts = []; bits = []; santaStart = null; },
            /** Handles a tap; returns 'gift', 'santa', 'emoji' or null. */
            tap(x, y) {
                const gift = gifts.find((g) => Math.hypot(g.x - x, g.y - y) < 32);
                if (gift) { openGift(gift); return 'gift'; }
                const pose = santaPose();
                if (pose && x >= pose.x - 25 && x <= pose.x + 135 && Math.abs(y - pose.y) <= 30) {
                    emojiBurst('🎁', pose.x, pose.y, 8);
                    return 'santa';
                }
                const emoji = emojis.find((e) => e.hidden <= 0 && Math.hypot(e.x - x, e.y - y) < 24);
                if (emoji) {
                    emoji.hidden = 2.2;
                    spark(emoji.x, emoji.y, 18);
                    return 'emoji';
                }
                return null;
            },
            spark,
            rings,
            confettiRain() { confetti(0, 0, 120, true); },
            setFireworks(on) { fireworks = on; },
            /** Called on every screen change; gifts sit on the old screen's cards, so they go too. */
            setDimmed(on) { dimmed = on; gifts = []; },
            setTilt(degrees) { tilt = Math.max(-40, Math.min(40, degrees)); },
            flurry() { flurryUntil = clock + 5; },
            santaSoon(seconds) { nextSanta = Math.min(nextSanta, clock + seconds); },
        };
    }

    window.ChristmasSky = { create };
})();
