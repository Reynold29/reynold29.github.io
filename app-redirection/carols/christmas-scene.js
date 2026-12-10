/*
 * The night sky over Bethlehem, ported from the app's ChristmasHeroScene: twinkling stars, the Star
 * of Bethlehem over the stable, the town with a church tower, the wise men, shepherds, and the
 * snowman who builds himself. Drawn on the same 390 x 352 design grid as the app.
 */
(() => {
    'use strict';

    const W = 390;
    const H = 352;
    const STAR = { x: 300, y: 172 };
    const TAU = Math.PI * 2;
    const WARM = '255,201,107';
    const CREAM = '255,246,220';

    function seeded(seed) {
        let state = seed;
        return () => {
            state = (state * 16807) % 2147483647;
            return state / 2147483647;
        };
    }

    const starRandom = seeded(7);
    const stars = Array.from({ length: 85 }, () => ({
        x: starRandom() * W, y: starRandom() * 262, r: 0.4 + starRandom() * 0.9,
        phase: starRandom() * TAU, speed: 0.6 + starRandom() * 1.6,
    }));
    const lightRandom = seeded(11);
    const buildings = [
        [112, 26, 22, 'house'], [141, 18, 36, 'tower'], [162, 34, 18, 'house'], [199, 24, 32, 'dome'],
        [226, 30, 20, 'house'], [273, 52, 30, 'stable'], [330, 24, 26, 'house'], [357, 30, 18, 'house'],
    ].map(([x, w, h, kind]) => ({ x, w, h, kind, lit: Array.from({ length: 6 }, () => lightRandom() > 0.3) }));

    const farHill = (x) => 290 + 9 * Math.sin(x / 70 + 1) + 5 * Math.sin(x / 23);
    const nearHill = (x) => 312 + 7 * Math.sin(x / 90 + 2) + 3 * Math.sin(x / 31);

    /** Paints one frame. `s` holds the time and easter-egg state. */
    function draw(canvas, s) {
        const ctx = canvas.getContext('2d');
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(width * dpr)) {
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const X = (v) => (v * width) / W;
        const Y = (v) => (v * height) / H;
        const { t, night } = s;

        const circle = (x, y, r, fill) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(X(x), Y(y), r, 0, TAU);
            ctx.fill();
        };
        const rect = (x, y, w, h, fill) => {
            ctx.fillStyle = fill;
            ctx.fillRect(X(x), Y(y), X(w), Y(h));
        };
        const line = (x1, y1, x2, y2, stroke, w) => {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = w;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(X(x1), Y(y1));
            ctx.lineTo(X(x2), Y(y2));
            ctx.stroke();
        };
        const shape = (points, fill) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            points.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
            ctx.closePath();
            ctx.fill();
        };
        const oval = (x, y, w, h, fill) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.ellipse(X(x) + w / 2, Y(y) + h / 2, w / 2, h / 2, 0, 0, TAU);
            ctx.fill();
        };
        const glow = (x, y, r, rgb, alpha) => {
            const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r);
            g.addColorStop(0, `rgba(${rgb},${alpha})`);
            g.addColorStop(1, `rgba(${rgb},0)`);
            circle(x, y, r, g);
        };
        const hill = (fn, fill) => {
            const points = [[0, H]];
            for (let x = 0; x <= W; x += 6) points.push([x, fn(x)]);
            points.push([W, fn(W)], [W, H]);
            shape(points, fill);
        };

        stars.forEach((star) => {
            const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
            circle(star.x, star.y, star.r, `rgba(255,250,235,${(night ? 1 : 0.22) * twinkle})`);
        });

        // Star of Bethlehem; it flares when tapped.
        const flare = Math.max(0, Math.min(1, 1 - (t - s.starTappedAt) * 1.6));
        glow(STAR.x, STAR.y, 46 * (1 + 0.06 * Math.sin(t * 1.4)) + flare * 34, night ? '233,194,123' : '222,160,70', 0.5 + 0.35 * flare);
        const cx = X(STAR.x);
        const cy = Y(STAR.y);
        [40, 15, 32, 15, 104, 15, 32, 15].forEach((base, i) => {
            const angle = -Math.PI / 2 + (i * Math.PI) / 4 + Math.sin(t * 0.4) * 0.03;
            const length = base * (1 + 0.08 * Math.sin(t * 2.3 + i)) * (1 + flare * 0.25);
            const tx = cx + Math.cos(angle) * length;
            const ty = cy + Math.sin(angle) * length;
            const px = -Math.sin(angle) * 1.8;
            const py = Math.cos(angle) * 1.8;
            const g = ctx.createLinearGradient(cx, cy, tx, ty);
            g.addColorStop(0, `rgba(${CREAM},0.95)`);
            g.addColorStop(1, `rgba(${CREAM},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(cx + px, cy + py);
            ctx.lineTo(cx - px, cy - py);
            ctx.lineTo(tx, ty);
            ctx.fill();
        });
        circle(STAR.x, STAR.y, 7, `rgba(${CREAM},0.35)`);
        ctx.fillStyle = `rgb(${CREAM})`;
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
            const angle = -Math.PI / 2 + (i * Math.PI) / 4;
            const r = i % 2 ? 2.6 : 9 + flare * 3;
            ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
        }
        ctx.fill();

        // Shooting star.
        const p = (t - s.shootingStarAt) / 1.3;
        if (p >= 0 && p < 1) {
            const eased = 1 - (1 - p) ** 3;
            const hx = 384 - 330 * eased;
            const hy = 46 + 112 * eased;
            const length = 110 * (1 - p * 0.6);
            const g = ctx.createLinearGradient(X(hx), Y(hy), X(hx + length * 0.948), Y(hy - length * 0.322));
            g.addColorStop(0, `rgba(${CREAM},${1 - p})`);
            g.addColorStop(1, `rgba(${CREAM},0)`);
            line(hx, hy, hx + length * 0.948, hy - length * 0.322, g, 2.2);
            circle(hx, hy, 2.4, `rgba(${CREAM},${1 - p})`);
        }

        const city = night ? '#0a0c20' : '#3a4768';
        hill(farHill, night ? '#1c1a3d' : '#8193bb');

        // The wise men cross about once a minute; at Epiphany they stop under the star.
        const camel = (x, walking) => {
            const base = farHill(x) + 1;
            [-7, -4, 5, 8].forEach((offset, i) => {
                const swing = walking ? Math.sin(t * 6 + i * Math.PI) * 2.4 : 0;
                line(x + offset, base - 10, x + offset + swing, base, city, 1.8);
            });
            oval(x - 10, base - 18, 20, 10, city);
            oval(x - 6, base - 21, 10, 8, city);
            line(x + 8, base - 14, x + 13, base - 22, city, 3);
            oval(x + 11.4, base - 24, 7.2, 4, city);
            shape([[x - 5, base - 18], [x + 2, base - 18], [x - 1.5, base - 29]], city);
            circle(x - 1.5, base - 31, 2.3, city);
            rect(x - 3.5, base - 35.5, 4, 1.8, '#e9c27b');
        };
        if (s.epiphany) {
            const walked = -40 + Math.max(0, t - 2) * 15;
            for (let i = 0; i < 3; i += 1) camel(Math.min(walked, 250) - i * 30, walked < 250);
        } else if (t >= 6) {
            const lead = -40 + ((t % 60) - 6) * 15;
            if ((t % 60) >= 6 && lead < W + 90) for (let i = 0; i < 3; i += 1) camel(lead - i * 30, true);
        }

        // Shepherds with lanterns, walking toward the stable.
        [0, 1, 2].forEach((i) => {
            const progress = ((t + 20 + i * 4) % 46) / 30;
            if (progress > 1) return;
            const x = W + 26 - progress * (W + 52);
            const base = farHill(x) + 1;
            const step = Math.sin(t * 7) * 2.2;
            line(x - 1.5, base - 6, x - 1.5 + step, base, city, 1.6);
            line(x + 1.5, base - 6, x + 1.5 - step, base, city, 1.6);
            shape([[x - 3.4, base - 4], [x - 1.6, base - 15], [x + 1.6, base - 15], [x + 3.4, base - 4]], city);
            circle(x, base - 17, 2.1, city);
            rect(x - 2.4, base - 19.4, 4.8, 1.5, ['#c9553f', '#5e8f6b', '#d9a441'][i]);
            line(x - 5.2, base, x - 5.2, base - 20, city, 1);
            const lx = x + 5.2 + Math.sin(t * 3.5 + i) * 1.2;
            line(x + 2, base - 12, lx, base - 9, city, 0.8);
            circle(lx, base - 9, 6, `rgba(${WARM},${night ? 0.28 : 0.12})`);
            circle(lx, base - 9, 1.3, `rgb(${WARM})`);
            oval(x + 12, farHill(x + 15) - 7.6, 9.2, 6, '#e6e0d2');
        });

        hill(nearHill, night ? '#11132c' : '#5d7097');

        buildings.forEach((b) => {
            const base = nearHill(b.x + b.w / 2) + 3;
            const top = base - b.h;
            if (b.kind === 'stable') {
                const mid = b.x + b.w / 2;
                glow(mid, base - 6, 34, '255,190,100', 0.55 + 0.08 * Math.sin(t * 2));
                shape([[b.x - 5, top + 7], [mid, top - 6], [b.x + b.w + 5, top + 7], [b.x + b.w + 5, top + 10], [b.x - 5, top + 10]], city);
                rect(b.x, top + 9, 4, b.h + 12, city);
                rect(b.x + b.w - 4, top + 9, 4, b.h + 12, city);
                rect(b.x + 4, top + 10, b.w - 8, b.h - 8, `rgba(${WARM},0.55)`);
                // Mary, Joseph and the baby in the manger.
                const mx = mid - 13.5;
                shape([[mx - 5.5, base - 1], [mx - 2.5, base - 9], [mx + 0.5, base - 11], [mx + 3.5, base - 9], [mx + 5.5, base - 1]], '#3e5ba9');
                circle(mx + 1, base - 13, 3, '#2b4180');
                circle(mx + 2, base - 12.6, 1.5, '#f1c79e');
                const jx = mid + 14.5;
                shape([[jx - 4.5, base - 1], [jx - 2.6, base - 14], [jx + 2.6, base - 14], [jx + 4.5, base - 1]], '#a8702f');
                circle(jx - 0.4, base - 16.4, 2.3, '#f1c79e');
                line(jx + 6, base - 1, jx + 6, base - 19, '#6b4423', 1.1);
                glow(mid, base - 8.8, 10, '255,243,218', 0.5 + 0.12 * Math.sin(t * 2.2));
                shape([[mid - 7.5, base - 7], [mid + 7.5, base - 7], [mid + 5, base - 0.8], [mid - 5, base - 0.8]], '#6b4423');
                oval(mid - 6.5, base - 9, 13, 3.6, '#e8c46a');
                oval(mid - 3, base - 10.2, 7, 3.4, '#fff3da');
                circle(mid - 3.4, base - 9.4, 1.6, '#f1c79e');
                rect(b.x - 2, base - 2, b.w + 4, 24, city);
                return;
            }
            if (b.kind === 'dome') {
                rect(b.x, top + 9, b.w, b.h + 12, city);
                circle(b.x + b.w / 2, top + 10, X(b.w / 2), city);
            } else {
                rect(b.x, top, b.w, b.h + 20, city);
                if (b.kind === 'tower') {
                    rect(b.x + b.w / 2 - 4, top - 8, 8, 8, city);
                    rect(b.x + b.w / 2 - 0.8, top - 17, 1.6, 9, city);
                    rect(b.x + b.w / 2 - 3, top - 14, 6, 1.6, city);
                } else {
                    rect(b.x + 2, top - 3, 6, 3, city);
                }
            }
            let index = 0;
            for (let row = 0; row < (b.h > 24 ? 2 : 1); row += 1) {
                for (let wx = b.x + 4; wx + 4 <= b.x + b.w - 3; wx += 8) {
                    const lit = b.lit[index++ % b.lit.length] || s.candles;
                    if (!lit) continue;
                    const flicker = s.candles ? 0.85 + 0.15 * Math.sin(t * 9 + wx) : 0.8;
                    rect(wx, top + (b.kind === 'dome' ? 14 : 6) + row * 11, 3, 4, `rgba(${WARM},${flicker})`);
                }
            }
        });

        // Snow along the bottom, slowly piling up.
        const snow = night ? '#eef3fc' : '#ffffff';
        const depth = Math.min(12, 5 + t * 0.12);
        const mound = [[0, H]];
        for (let x = 0; x <= W + 8; x += 8) {
            const bump = depth * (0.65 + 0.35 * Math.sin(x / 37 + 0.5)) * (0.8 + 0.2 * Math.sin(x / 11));
            mound.push([Math.min(x, W), H - 3 - bump]);
        }
        mound.push([W, H]);
        shape(mound, snow);

        drawSnowman(s, { circle, rect, line, shape, X, Y, ctx }, snow);
    }

    function drawSnowman(s, { circle, rect, line, shape, X, Y }, snow) {
        const stage = s.snowman.length;
        if (!stage) return;
        const x = 58;
        const ground = H - 9;
        const grow = (i) => {
            const p = Math.max(0, Math.min(1, (s.t - s.snowman[i]) / 0.45));
            return 1 - (1 - p) ** 3 + Math.sin(p * Math.PI) * 0.12;
        };
        const ball = (y, r, scale) => {
            circle(x, y, r * scale + 1, s.night ? '#aab6d0' : '#c7d3e6');
            circle(x, y, r * scale, snow);
        };
        ball(ground - 12, 13, grow(0));
        if (stage >= 2) ball(ground - 31, 9, grow(1));
        if (stage < 3) return;
        const head = grow(2);
        ball(ground - 45, 6.8, head);
        if (head < 0.9) return;
        rect(x - 7, ground - 52, 14, 2.6, '#1a1a22');
        rect(x - 4.5, ground - 61, 9, 9.5, '#1a1a22');
        rect(x - 4.5, ground - 54.5, 9, 2, '#d6493d');
        circle(x - 2.4, ground - 46.5, 0.9, '#1a1a22');
        circle(x + 2.4, ground - 46.5, 0.9, '#1a1a22');
        shape([[x, ground - 44.5], [x + 7, ground - 43.5], [x, ground - 42.6]], '#ef8a2f');
        rect(x - 7, ground - 39.5, 14, 3, '#d6493d');
        rect(x + 3, ground - 39, 3, 8, '#d6493d');
        line(x - 8, ground - 32, x - 20, ground - 40, '#5b4030', 1.5);
        const wave = -0.7 + 0.45 * Math.sin(s.t * 6);
        line(x + 8, ground - 32, x + 8 + Math.cos(wave) * 14, ground - 32 + Math.sin(wave) * 14, '#5b4030', 1.5);
    }

    /** What a tap at (x, y) in canvas CSS pixels hit: 'star', 'snow' or null. */
    function hit(canvas, x, y) {
        const dx = (x * W) / canvas.clientWidth;
        const dy = (y * H) / canvas.clientHeight;
        if (Math.hypot(dx - STAR.x, dy - STAR.y) < 34) return 'star';
        if (dx < 120 && dy > H - 62) return 'snow';
        return null;
    }

    window.ChristmasScene = { draw, hit };
})();
