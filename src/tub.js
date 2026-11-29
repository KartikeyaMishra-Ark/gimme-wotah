const tub = {
    level: 0,
    drops: [],
    splashes: [],
    hearts: [],
    showering: 0,
    lastCollected: 0,
    time: 0
};

const TUB_X = 880;
const TUB_TOP = 537;
const TUB_BOTTOM = 572;
const PIXEL = 3;

const DUCK = [
    "....yyyy....",
    "...yyyyyy...",
    "...yyyyyyoo.",
    "...yyyyyyoo.",
    "...yyyypyy..",
    "....yyyyy...",
    "yy.yyyyyyy..",
    "yyyyyyyyyyy.",
    ".yyYyyyyyYy.",
    "..yyyyyyyy.."
];

const DUCK_COLORS = { y: "#f7d54a", Y: "#e0b030", o: "#f08a3a", p: "#f29c9c" };
const SICK_COLORS = { y: "#b9d66a", Y: "#9bb94f", o: "#d8a24a", p: "#b9d66a" };

const HEART = [
    ".x.x.",
    "xxxxx",
    ".xxx.",
    "..x.."
];

function resetTub() {
    tub.level = 0;
    tub.drops.length = 0;
    tub.splashes.length = 0;
    tub.hearts.length = 0;
    tub.showering = 0;
    tub.lastCollected = 0;
}

function getTubSurface() {
    return TUB_BOTTOM - (TUB_BOTTOM - TUB_TOP) * tub.level;
}

function getTubMood() {
    if (water.completed) return "happy";
    if (mechanics.poisoned > 0) return "sick";
    if (water.failed) return "sad";
    if (tub.level > 0.5) return "happy";

    return "neutral";
}

function getDuckPosition() {
    const jump = water.completed && tub.level > 0.85
        ? -Math.abs(Math.sin(tub.time * 0.12)) * 5
        : 0;
    const bob = tub.level > 0.1 ? Math.sin(tub.time * 0.08) * 1.5 : 0;
    const bottom = Math.min(570, getTubSurface() + 9);

    return {
        x: TUB_X - 6 * PIXEL,
        y: Math.round(bottom - DUCK.length * PIXEL + bob + jump)
    };
}

function updateTub() {
    tub.time++;

    if (water.collected > tub.lastCollected) {
        tub.showering = 18;
    }

    tub.lastCollected = water.collected;

    // once the level is done the shower just keeps going
    if (water.completed) tub.showering = 2;

    if (tub.showering > 0 && tub.drops.length < 120) {
        tub.showering--;

        for (let i = 0; i < (water.completed ? 3 : 1); i++) {
            tub.drops.push({
                x: 878 + Math.random() * 15,
                y: 510,
                vy: 1 + Math.random()
            });
        }
    }

    const goal = water.target > 0 ? Math.min(water.collected / water.target, 1) : 0;
    tub.level += (goal - tub.level) * 0.05;

    const surface = getTubSurface();

    for (let i = tub.drops.length - 1; i >= 0; i--) {
        const drop = tub.drops[i];

        drop.vy += 0.25;
        drop.y += drop.vy;

        if (drop.y >= surface) {
            for (let j = 0; j < 2; j++) {
                tub.splashes.push({
                    x: drop.x,
                    y: surface,
                    vx: (Math.random() - 0.5) * 2,
                    vy: -1 - Math.random() * 1.5,
                    life: 14
                });
            }

            tub.drops.splice(i, 1);
        }
    }

    for (let i = tub.splashes.length - 1; i >= 0; i--) {
        const splash = tub.splashes[i];

        splash.vy += 0.2;
        splash.x += splash.vx;
        splash.y += splash.vy;
        splash.life--;

        if (splash.life <= 0) {
            tub.splashes.splice(i, 1);
        }
    }

    if (water.completed && tub.time % 25 === 0 && tub.hearts.length < 8) {
        const duck = getDuckPosition();

        tub.hearts.push({
            x: duck.x + 6 + Math.random() * 24,
            y: duck.y - 6,
            life: 70,
            sway: Math.random() * 6
        });
    }

    for (let i = tub.hearts.length - 1; i >= 0; i--) {
        const heart = tub.hearts[i];

        heart.y -= 0.6;
        heart.life--;

        if (heart.life <= 0) {
            tub.hearts.splice(i, 1);
        }
    }
}

function drawPixels(ctx, rows, colors, x, y, size) {
    for (let row = 0; row < rows.length; row++) {
        for (let col = 0; col < rows[row].length; col++) {
            const color = colors[rows[row][col]];

            if (!color) continue;

            ctx.fillStyle = color;
            ctx.fillRect(x + col * size, y + row * size, size, size);
        }
    }
}

function drawDuck(ctx) {
    const { x, y } = getDuckPosition();
    const mood = getTubMood();
    const pixel = (col, row, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x + col * PIXEL, y + row * PIXEL, PIXEL, PIXEL);
    };

    drawPixels(ctx, DUCK, mood === "sick" ? SICK_COLORS : DUCK_COLORS, x, y, PIXEL);

    if (mood === "happy") {
        pixel(5, 1, "#2b2118");
        pixel(4, 2, "#2b2118");
        pixel(6, 2, "#2b2118");
    }
    else if (mood === "sad") {
        pixel(5, 2, "#2b2118");
        pixel(5, 3, "#7fd3f0");
    }
    else if (mood === "sick") {
        pixel(4, 1, "#3b4a1a");
        pixel(6, 1, "#3b4a1a");
        pixel(5, 2, "#3b4a1a");
        pixel(4, 3, "#3b4a1a");
        pixel(6, 3, "#3b4a1a");
    }
    else if (tub.time % 180 > 6) {
        pixel(5, 2, "#2b2118");
    }
}

function drawTub(ctx) {
    drawDuck(ctx);

    if (tub.level > 0.02) {
        const surface = getTubSurface();

        ctx.save();

        ctx.beginPath();
        ctx.moveTo(845, 535);
        ctx.lineTo(852, 572);
        ctx.quadraticCurveTo(880, 585, 908, 572);
        ctx.lineTo(915, 535);
        ctx.closePath();
        ctx.clip();

        ctx.globalAlpha = 0.75;
        ctx.fillStyle = mechanics.poisoned > 0 ? "#8fb04a" : "#72c6d6";
        ctx.fillRect(840, surface, 80, 50);

        ctx.globalAlpha = 1;
        ctx.fillStyle = mechanics.poisoned > 0 ? "#c4dc8a" : "#b9ecf7";
        ctx.fillRect(840, surface, 80, 2);

        ctx.restore();
    }

    ctx.fillStyle = "#48bfe0";

    for (const drop of tub.drops) {
        ctx.fillRect(drop.x, drop.y, 2, 5);
    }

    ctx.fillStyle = "#b9ecf7";

    for (const splash of tub.splashes) {
        ctx.fillRect(splash.x, splash.y, 2, 2);
    }

    for (const heart of tub.hearts) {
        ctx.globalAlpha = Math.min(1, heart.life / 20);

        drawPixels(
            ctx,
            HEART,
            { x: "#e8627a" },
            Math.round(heart.x + Math.sin(heart.life / 8) * heart.sway),
            Math.round(heart.y),
            2
        );
    }

    ctx.globalAlpha = 1;
}