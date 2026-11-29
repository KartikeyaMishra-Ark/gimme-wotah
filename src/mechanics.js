const mechanics = {
    gateOpen: [],
    switchFill: [],
    switchDone: [],
    poisoned: 0,
    poisonLimit: 3
}

const GATE_COLORS = ["#d4a02e", "#7a5fc4", "#3f9a7a"];

function resetMechanics() {
    const level = getLevel();

    mechanics.gateOpen = (level.gates || []).map(() => 0);
    mechanics.switchFill = (level.switches || []).map(() => 0);
    mechanics.switchDone = (level.switches || []).map(() => false);
    mechanics.poisoned = 0;
}

function isPoisonFail() {
    return mechanics.poisoned >= mechanics.poisonLimit;
}



function getGateRect(i) {
    const gate = getLevel().gates[i];


    const closed = 1 - mechanics.gateOpen[i];

    if (gate.h >= gate.w) {
        return { x: gate.x, y: gate.y, w: gate.w, h: gate.h * closed };
    }

    return { x: gate.x, y: gate.y, w: gate.w * closed, h: gate.h };
}

function isGateAt(x, y) {
    const gates = getLevel().gates || [];

    for (let i = 0; i < gates.length; i++) {
        const r = getGateRect(i);

        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
            return true;
        }
    }

    return false
}

function isInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function touchSwitch(particle) {
    const switches = getLevel().switches || [];

    for (let i = 0; i < switches.length; i++) {
        if (mechanics.switchDone[i] || !isInRect(particle.x, particle.y, switches[i])) {
            continue;
        }

        mechanics.switchFill[i]++;

        if (mechanics.switchFill[i] >= switches[i].need) {



            mechanics.switchDone[i] = true;
            playSound("release");
        }

        return true;
    }

    return false;
}

function touchToxic(particle) {
    for (const pool of getLevel().toxic || []) {
        if (isInRect(particle.x, particle.y, pool)) {
            particle.toxic = true;
        }
    }
}


function updateMechanics() {
    const gates = getLevel().gates || [];
    const switches = getLevel().switches || [];

    for (let i = 0; i < gates.length; i++) {
        const unlocked = switches.some((s, j) => s.gate === i && mechanics.switchDone[j]);

        if (unlocked && mechanics.gateOpen[i] < 1) {
            mechanics.gateOpen[i] = Math.min(1, mechanics.gateOpen[i] + 0.02);
        }
    }

    if (isPoisonFail() && !water.completed && !water.failed) {
        water.failed = true;
        playSound("fail");
    }
}

function drawZones(ctx, overlay) {
    const level = getLevel();

    for (const pool of level.toxic || []) {
        if (!overlay) {
            ctx.fillStyle = "#4c7a24";
            ctx.fillRect(pool.x, pool.y, pool.w, pool.h);

            ctx.fillStyle = "#8fcf4a";

            for (let x = pool.x + 10; x < pool.x + pool.w - 6; x += 22) {
                const bob = Math.sin(performance.now() / 300 + x) * 3;

                ctx.beginPath();
                ctx.arc(x, pool.y + pool.h / 2 + bob, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            ctx.save();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = "#5b8c2a";
            ctx.lineWidth = 3;
            ctx.strokeRect(pool.x, pool.y, pool.w, pool.h);
            ctx.restore();

            ctx.fillStyle = "#5b8c2a";
            ctx.font = "bold 14px Nunito";
            ctx.textAlign = "center";
            ctx.fillText("TOXIC", pool.x + pool.w / 2, pool.y - 8);
        }
    }

    (level.switches || []).forEach((valve, i) => {
        const color = GATE_COLORS[valve.gate % GATE_COLORS.length];
        const fill = Math.min(1, mechanics.switchFill[i] / valve.need);

        if (!overlay) {
            ctx.fillStyle = "#3b4a52";
            ctx.fillRect(valve.x, valve.y, valve.w, valve.h);

            ctx.fillStyle = "#48bfe0";
            ctx.fillRect(valve.x, valve.y + valve.h * (1 - fill), valve.w, valve.h * fill);

            ctx.strokeStyle = color;
            ctx.lineWidth = 4;
            ctx.strokeRect(valve.x, valve.y, valve.w, valve.h);
        } else {
            ctx.save();
            ctx.setLineDash([8, 6]);
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.strokeRect(valve.x - 3, valve.y - 3, valve.w + 6, valve.h + 6);
            ctx.restore();

            ctx.fillStyle = "#514332";
            ctx.font = "bold 14px Nunito";
            ctx.textAlign = "center";
            ctx.fillText(
                mechanics.switchDone[i] ? "VALVE OPEN" : `VALVE ${mechanics.switchFill[i]}/${valve.need}`,
                valve.x + valve.w / 2,
                valve.y - 10
            )
        }
    })
}

function drawGates(ctx) {
    const gates = getLevel().gates || [];

    for (let i = 0; i < gates.length; i++) {
        const r = getGateRect(i);
        const color = GATE_COLORS[i % GATE_COLORS.length];

        if (r.w <= 0 || r.h <= 0) continue;

        ctx.fillStyle = "#5b6366";
        ctx.fillRect(r.x, r.y, r.w, r.h);

        ctx.fillStyle = color;

        for (let y = r.y + 6; y < r.y + r.h - 3; y += 14) {
            ctx.fillRect(r.x, y, r.w, 4);
        }

        ctx.strokeStyle = "#2f3433";
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
}

function drawMechanics(ctx) {
    const level = getLevel();
    for (const particle of water.particles) {
        if (!particle.toxic) continue;

        ctx.fillStyle = "#7fbf3f";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius + 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#d6f29a";
        ctx.beginPath();
        ctx.arc(particle.x - 1, particle.y - 1, 1.2, 0, Math.PI * 2);
        ctx.fill();
    }

    if (level.hint && !water.completed && !water.failed) {
        ctx.fillStyle = "#514332";
        ctx.font = "bold 15px Nu nito";
        ctx.textAlign = "left";
        ctx.fillText(level.hint, 30, 45);
    }

    if (level.toxic) {
        ctx.fillStyle = mechanics.poisoned ? "#4c7a24" : "#927e64";
        ctx.font = "bold 12px Nunito";
        ctx.textAlign = "left";
        ctx.fillText(`POISONED: ${mechanics.poisoned} / ${mechanics.poisonLimit}`, 700, 86);
    }
}