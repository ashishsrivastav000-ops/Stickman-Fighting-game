const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.height = 520;
const W = 800, H = 520, GROUND = 395;

// The HUD is now drawn on the canvas
document.querySelector(".game-info").style.display = "none";
document.querySelector(".controls").insertAdjacentHTML("beforeend", "<p>L - Energy Blast</p>");

const ATTACKS = {
    punch: { damage: 6, range: 90, time: 16, cooldown: 22 },
    kick: { damage: 10, range: 105, time: 22, cooldown: 40 }
};
const stars = Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * 250, Math.random() * 2]);
const keys = {};
// name, sky top, sky bottom, floor, floor edge
const arenas = [
    ["GRASSLAND", "#4fb3ff", "#d8f4ff", "#3f8f34", "#8ee05a"],
    ["OCEAN DECK", "#2a86d1", "#bfe9ff", "#8d5a2b", "#d9a066"],
    ["SKY KINGDOM", "#1565c0", "#a8d8ff", "#eef6ff", "#ffffff"],
    ["LAVA MOUNTAIN", "#1a0303", "#a3260c", "#241210", "#ff6a1f"],
    ["CROWD STADIUM", "#0b1030", "#2b3170", "#c9a46a", "#ffe0a3"],
    ["TUNNEL", "#0c0c0e", "#26262b", "#3a3a40", "#ffd54f"]
];
// page background, text, accent
const themes = [
    ["#151515", "#ffffff", "#ffa500"],
    ["#f4f1ea", "#1d1d1d", "#e4572e"],
    ["#07182e", "#dff6ff", "#19e0c8"],
    ["#1d0b2b", "#f6e6ff", "#ff5ca8"]
];
let arena = 0, theme = 0, hero = 0, paused = false;
// name, jacket, sleeves, pants, belt, hair, glow, hair style, skill, speed, power
const roster = [
    ["ARJUN", "#ff7a1a", "#ff7a1a", "#263b70", "#111111", "#ffd93b", "#ffb347", "spiky", "storm", 5.2, 1],
    ["RUDRA", "#1d2244", "#1d2244", "#1d2244", "#e63950", "#ff8fa3", "#ff4d6d", "spiky", "orb", 4.5, 1.15],
    ["KARAN", "#111111", "#111111", "#111111", "#ffffff", "#ff8c1a", "#8ec5ff", "long", "wave", 4.5, 1.1],
    ["ARYAN", "#2b2b3a", "#2b2b3a", "#14141c", "#7b5cff", "#101018", "#9b7bff", "hood", "shadow", 5, 1.05],
    ["AGNI", "#c62828", "#f2b98a", "#3b1f1f", "#ffcc00", "#ff3d00", "#ff7043", "pony", "burn", 5, 0.95],
    ["BALRAM", "#4e6b2f", "#f2b98a", "#5a4632", "#d9a441", "#3a2a1a", "#c6ff5e", "mohawk", "quake", 3.4, 1.35],
    ["NEELA", "#d8f3ff", "#7ec8e3", "#2c5f7c", "#1976d2", "#ffffff", "#aef2ff", "long", "freeze", 4.5, 0.95],
    ["MEERA", "#f8bbd0", "#ffffff", "#8e4b6b", "#4caf50", "#ff77b7", "#9dffb0", "pony", "heal", 4.8, 0.9]
];
const skillInfo = { storm: "Triple orbs", orb: "Cursed mega orb", wave: "Moon slash",
    shadow: "Shadow teleport", burn: "Burning flame", quake: "Ground quake",
    freeze: "Ice freeze", heal: "Heal 30 HP" };
// name, damage, reach, swing time, cooldown, knockback, stun, thrown, ability
const weapons = [
    ["Fists", 6, 90, 16, 22, 6, 14, false, "Balanced"],
    ["Sword", 11, 135, 18, 30, 8, 18, false, "Long slash"],
    ["Gun", 6, 0, 12, 32, 4, 10, true, "Shoots bullets"],
    ["Hammer", 18, 120, 34, 62, 16, 40, false, "Launches enemy"],
    ["Scythe", 11, 150, 24, 42, 7, 16, false, "Steals health"],
    ["Knife", 5, 85, 9, 11, 3, 8, false, "Very fast"],
    ["Pan", 8, 105, 20, 34, 6, 55, false, "Dizzy stun"],
    ["Slipper", 7, 0, 14, 36, 18, 16, true, "Huge knockback"],
    ["Shoe", 8, 0, 16, 42, 5, 48, true, "Long stun"],
    ["Spear", 10, 170, 22, 36, 9, 16, false, "Longest reach"],
    ["Nunchaku", 7, 105, 10, 15, 4, 12, false, "Rapid combo"],
    ["Bow", 10, 0, 22, 44, 6, 18, true, "Strong arrow"],
    ["Laser", 9, 0, 10, 40, 5, 20, true, "Fastest shot"]
];
let weapon = 0, pops = [], freeze = 0;
let player, computer, winner, sparks, blasts, shake, frames;

// set to true to try every fighter and weapon while testing
const UNLOCK_ALL = false;
const bosses = [["BHAIRAV", "quake"], ["HIMANI", "freeze"], ["KAAL", "shadow"],
                ["JWALA", "burn"], ["CHANDRAKETU", "wave"], ["ANDHAK", "orb"]];
let unlocked = 1, overTime = 0, popup, muted = false, audio;
try { unlocked = Number(localStorage.getItem("stickLevel")) || 1; } catch (e) {}
let level = unlocked;
const modes = [["Easy", 0.65, 1], ["Medium", 1, 1.5], ["Hard", 1.35, 2], ["Extreme", 1.75, 3]];
// Easy, Medium, Hard, Extreme
const enemyDamage = [0.35, 0.55, 0.8, 1.1];
const prices = {
    ownC: [0, 0, 0, 300, 350, 400, 450, 500],
    ownW: [0, 100, 200, 250, 300, 80, 120, 60, 60, 220, 180, 280, 450],
    ownS: [0, 150, 200, 300, 500]
};
// name, jacket, sleeves, pants, belt
const suits = [["Default"], ["Golden", "#e0a100", "#ffd54f", "#8a6400", "#ffffff"],
    ["Ninja Black", "#101014", "#101014", "#101014", "#e53935"],
    ["Crimson", "#8e0e1c", "#b71c1c", "#2a0508", "#ffd54f"],
    ["Royal", "#4527a0", "#ede7f6", "#311b92", "#ffd700"]];
let save = { coins: 100, ownC: [0, 1, 2], ownW: [0], ownS: [0], suit: 0, heal: 1, fatal: 1, mode: 1 };
try { Object.assign(save, JSON.parse(localStorage.getItem("stickSave"))); } catch (e) {}
function persist() { try { localStorage.setItem("stickSave", JSON.stringify(save)); } catch (e) {} }
const fighterOpen = i => UNLOCK_ALL || save.ownC.includes(i);
const weaponOpen = i => UNLOCK_ALL || save.ownW.includes(i);
let reward = "", gadget = 0, gadgetWait = 0;
// name, what it does, price
const gadgets = [["Sky Propeller", "Fly (hold jump)", 0], ["Air Cannon", "Huge push", 150],
    ["Shield Cape", "Blocks all damage", 250], ["Magic Door", "Jump behind enemy", 300],
    ["Shrink Light", "Small, weak enemy", 350], ["Time Stopper", "Freezes enemy", 500]];
prices.ownG = gadgets.map(g => g[2]);
save.ownG = save.ownG || [0];

function useGadget() {
    if (busy(player) || gadgetWait > 0) return;
    gadgetWait = 600;
    const name = gadgets[gadget][0];
    if (name === "Sky Propeller") { player.fly = 300; player.vy = -12; }
    if (name === "Air Cannon") shoot(player, "air", 12, 10, 20, 24);
    if (name === "Shield Cape") player.shield = 300;
    if (name === "Magic Door") {
        burst(player.x, player.y - 80, "#ff77b7", 30);
        player.x = computer.x;
        move(player, (computer.x > W / 2 ? -1 : 1) * 70);
        burst(player.x, player.y - 80, "#ff77b7", 30);
    }
    if (name === "Shrink Light") computer.shrink = 360;
    if (name === "Time Stopper") { computer.stun = computer.iced = 180; computer.attack = null; }
    pops.push({ x: player.x, y: player.y - 180, t: name + "!", color: "#00e5ff", life: 60 });
    sounds.skill();
}

function potion(kind) {
    if (paused || winner || save[kind] < 1) return;
    if (kind === "heal") {
        if (player.hp >= player.max) return;
        player.hp = Math.min(player.max, player.hp + 40);
        burst(player.x, player.y - 80, "#9dffb0", 40);
    } else {
        if (player.fatal) return;
        player.fatal = true;
        burst(player.x, player.y - 80, "#ff1744", 40);
    }
    save[kind]--;
    persist();
    sounds.skill();
}

// sounds are generated in code, so no audio files are needed
function tone(from, to, time, type = "square", vol = 0.12, delay = 0) {
    if (muted) return;
    try {
        audio = audio || new AudioContext();
        audio.resume();
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
        o.type = type;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + time);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + time);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + time);
    } catch (e) {}
}
const sounds = {
    hit: () => tone(180, 40, 0.15), swing: () => tone(500, 150, 0.1, "sine"),
    Sword: () => tone(1400, 300, 0.15, "sawtooth", 0.08), Gun: () => tone(900, 50, 0.12, "sawtooth", 0.2),
    Pan: () => { tone(820, 780, 0.5, "triangle", 0.2); tone(1230, 1200, 0.4, "sine", 0.1); },
    skill: () => tone(200, 1200, 0.45, "sawtooth"),
    boss: () => [0, 0.3, 0.6].forEach(d => tone(90, 60, 0.28, "sawtooth", 0.25, d)),
    ko: () => tone(400, 40, 0.8, "sawtooth", 0.2),
    win: () => [523, 659, 784].forEach((n, i) => tone(n, n, 0.2, "square", 0.1, i * 0.15))
};

function fighter(x, id, arm) {
    const [name, jacket, sleeve, pants, tie, hair, glow, style, skill, speed, power] = roster[id];
    return { x, y: GROUND, vx: 0, vy: 0, name, jacket, sleeve, pants, tie, hair, glow, style,
             skill, speed, power, arm, hp: 100, shown: 100, energy: 0, facing: 1, attack: null,
             max: 100, size: 1, timer: 0, cooldown: 0, walk: 0, hurt: 0, stun: 0, burn: 0, iced: 0, down: 0 };
}

function reset() {
    player = fighter(180, hero, weapon);
    const boss = level % 10 === 0;
    const pick = (hero + 1 + Math.floor(Math.random() * 7)) % 8;
    const arm = Math.floor(Math.random() * Math.min(weapons.length, 1 + Math.floor(level / 4)));
    computer = fighter(620, pick, arm);
    if (save.suit) {
        const [, jacket, sleeve, pants, tie] = suits[save.suit];
        Object.assign(player, { jacket, sleeve, pants, tie });
    }
    reward = "";
    gadgetWait = 0;
    computer.speed += Math.min(0.4 + level * 0.15, 2.4);
    computer.power = Math.min(0.85 + level * 0.06, 2);
    computer.max = Math.min(100 + level * 8, 260);
    if (boss) {
        [computer.name, computer.skill] = bosses[(level / 10 - 1) % bosses.length];
        computer.max *= 1.8;
        computer.size = 1.3;
        sounds.boss();
    }
    const hard = modes[save.mode][1];
    computer.power = 1; // its damage is set in damage()
    computer.speed *= Math.sqrt(hard);
    computer.max = Math.round(computer.max * (0.5 + hard / 2));
    computer.hp = computer.shown = computer.max;
    overTime = 0;
    popup.style.display = "none";
    winner = null;
    sparks = [];
    blasts = [];
    pops = [];
    freeze = 0;
    shake = 0;
    frames = 99 * 60;
}

function move(f, dx) {
    f.x = Math.max(35, Math.min(W - 35, f.x + dx));
    f.walk += 0.22;
}

const busy = f => winner || paused || f.stun > 0;

function jump(f) {
    if (f.y === GROUND && !busy(f)) f.vy = -14;
}

function stats(f, type) {
    if (type === "kick") return ["Kick", 10, 105, 22, 40, 10, 20, false];
    return weapons[f.arm];
}

function attack(f, type) {
    if (f.cooldown > 0 || busy(f)) return;
    f.attack = type;
    [, , , f.timer, f.cooldown] = stats(f, type);
    f.length = f.timer;
    (sounds[stats(f, type)[0]] || sounds.swing)();
}

function shoot(f, type, speed, dmg, stun, push, extra = {}) {
    blasts.push({ x: f.x + f.facing * 50, y: f.y - 90, dir: f.facing, owner: f,
                  type, speed, dmg, stun, push, ...extra });
}

function blast(f) {
    if (f.energy < 100 || busy(f)) return;
    f.energy = 0;
    sounds.skill();
    const enemy = f === player ? computer : player;
    pops.push({ x: f.x, y: f.y - 170, t: skillInfo[f.skill] + "!", color: f.glow, life: 60 });
    if (f.skill === "storm") for (let i = 0; i < 3; i++) shoot(f, "orb", 9, 9, 15, 4, { x: f.x - f.facing * i * 55 });
    if (f.skill === "orb") shoot(f, "orb", 6, 28, 30, 16, { size: 34 });
    if (f.skill === "wave") shoot(f, "wave", 15, 22, 25, 12);
    if (f.skill === "burn") shoot(f, "orb", 10, 12, 15, 6, { burn: 150 });
    if (f.skill === "freeze") shoot(f, "orb", 10, 8, 110, 0, { ice: 110 });
    if (f.skill === "quake") shoot(f, "quake", 9, 24, 40, 8, { y: GROUND - 15, lift: true });
    if (f.skill === "heal") { f.hp = Math.min(f.max, f.hp + 30); burst(f.x, f.y - 80, "#9dffb0", 40); }
    if (f.skill === "shadow") {
        burst(f.x, f.y - 80, f.glow, 25);
        f.x = enemy.x;
        move(f, (enemy.x > W / 2 ? -1 : 1) * 60);
        burst(f.x, f.y - 80, f.glow, 25);
        damage(enemy, 22, enemy.x > f.x ? 1 : -1, 12, 30);
    }
}

function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        sparks.push({ x, y, color, vx: (Math.random() - 0.5) * 12,
                      vy: (Math.random() - 0.5) * 12, life: 25 });
    }
}

// reaction: knockback, stagger, stun, damage number and a short impact freeze
function damage(target, amount, dir, push, stun) {
    if (target === computer && player.fatal) { amount *= 3; player.fatal = false; }
    // all opponent damage, including skills, follows the difficulty
    if (target === player) amount *= enemyDamage[save.mode] * (1 + Math.min(level * 0.015, 0.3));
    if (target.shield > 0) return;
    if (target === player && computer.shrink > 0) amount *= 0.5;
    amount = Math.max(1, Math.round(amount));
    target.hp = Math.max(0, target.hp - amount);
    target.hurt = 18;
    target.stun = Math.max(target.stun, stun);
    target.attack = null;
    target.vx = dir * push;
    if (push >= 14) target.vy = -9;
    target.energy = Math.min(100, target.energy + amount);
    burst(target.x, target.y - 90, "#ffd34d", amount * 2);
    pops.push({ x: target.x, y: target.y - 160, t: "-" + amount, color: "#ffe14d", life: 40 });
    shake = amount;
    freeze = 4;
    sounds.hit();
}

function step(f, enemy) {
    f.x = Math.max(35, Math.min(W - 35, f.x + f.vx));
    f.vx *= 0.85;
    f.vy += 0.7;
    if (f.fly > 0) f.vy = keys.KeyW ? (f.y > 200 ? -4 : 0) : Math.min(f.vy, 1);
    f.y = Math.min(GROUND, f.y + f.vy);
    if (f.y === GROUND) f.vy = 0;
    if (f.stun === 0) f.facing = enemy.x >= f.x ? 1 : -1;
    for (const k of ["cooldown", "hurt", "stun", "iced", "fly", "shield", "shrink"]) if (f[k] > 0) f[k]--;
    if (f.burn > 0 && --f.burn % 25 === 0) { f.hp = Math.max(0, f.hp - 2); burst(f.x, f.y - 80, "#ff6a00", 10); }
    if (!f.attack) return;

    const [name, dmg, reach, , , push, stun, thrown] = stats(f, f.attack);
    if (--f.timer === Math.floor(f.length / 2)) {
        if (thrown) {
            shoot(f, name, { Gun: 17, Bow: 15, Laser: 22 }[name] || 10, dmg * f.power, stun, push);
        } else if (Math.abs(enemy.x - f.x) <= reach + (f.size - 1) * 70 && Math.abs(enemy.y - f.y) < 70) {
            damage(enemy, dmg * f.power, f.facing, push, stun);
            f.energy = Math.min(100, f.energy + 20);
            if (name === "Pan") sounds.Pan();
            if (name === "Scythe") f.hp = Math.min(f.max, f.hp + 5);
        }
    }
    if (f.timer <= 0) f.attack = null;
}

const isWinner = f => (winner === "YOU WIN!") === (f === player);

function update() {
    if (paused) return;
    if (freeze > 0) { freeze--; return; }
    for (const q of sparks) { q.x += q.vx; q.y += q.vy; q.life--; }
    if (gadgetWait > 0) gadgetWait--;
    for (const p of pops) { p.y -= 1; p.life--; }
    sparks = sparks.filter(q => q.life > 0);
    pops = pops.filter(p => p.life > 0);
    shake *= 0.85;
    for (const f of [player, computer]) f.shown += (f.hp - f.shown) * 0.08;

    if (winner) {
        if (++overTime === 60) showPopup();
        for (const f of [player, computer]) {
            if (winner !== "DRAW!" && !isWinner(f)) f.down = Math.min(1, f.down + 0.05);
            f.x = Math.max(35, Math.min(W - 35, f.x + f.vx));
            f.vx *= 0.9;
            f.y = Math.min(GROUND, f.y + 8);
        }
        return;
    }

    if (player.stun === 0) {
        if (keys.KeyA) move(player, -player.speed);
        if (keys.KeyD) move(player, player.speed);
        if (keys.KeyW) jump(player);
    }
    if (computer.stun === 0) {
        const gap = player.x - computer.x;
        const reach = weapons[computer.arm][7] ? 280 : weapons[computer.arm][2] - 10;
        if (Math.abs(gap) > reach) move(computer, Math.sign(gap) * computer.speed * 0.7);
        else if (Math.random() < Math.min(0.045 + level * 0.01, 0.18) * modes[save.mode][1] * (computer.size > 1 && computer.hp < computer.max / 2 ? 2 : 1)) attack(computer, Math.random() < 0.7 ? "punch" : "kick");
        if (Math.random() < 0.006) jump(computer);
        if (Math.random() < Math.min(0.006 + level * 0.0015, 0.035) * modes[save.mode][1]) blast(computer);
    }

    // the opponent charges energy and learns to jump over your shots
    computer.energy = Math.min(100, computer.energy + 0.02 + level * 0.01);
    if (blasts.some(b => b.owner === player && Math.abs(b.x - computer.x) < 130) &&
        Math.random() < Math.min(0.02 + level * 0.012, 0.2)) jump(computer);

    step(player, computer);
    step(computer, player);

    for (const b of blasts) {
        b.x += b.dir * b.speed;
        const target = b.owner === player ? computer : player;
        if (Math.abs(target.x - b.x) < 35 && b.y > target.y - 150 && b.y <= target.y + 5) {
            damage(target, b.dmg, b.dir, b.push, b.stun);
            if (b.burn) target.burn = b.burn;
            if (b.ice) target.iced = b.ice;
            if (b.lift) target.vy = -13;
            b.done = true;
        }
    }
    blasts = blasts.filter(b => !b.done && b.x > -50 && b.x < W + 50);

    frames--;
    if (player.hp === 0 || computer.hp === 0 || frames <= 0) {
        winner = player.hp === computer.hp ? "DRAW!" :
                 player.hp > computer.hp ? "YOU WIN!" : computer.name + " WINS!";
        if (winner === "YOU WIN!") {
            unlocked = Math.max(unlocked, level + 1);
            try { localStorage.setItem("stickLevel", unlocked); } catch (e) {}
            const boss = level % 10 === 0;
            const coins = Math.round((40 + level * 5 + (boss ? 200 : 0)) * modes[save.mode][2]);
            save.coins += coins;
            reward = "+" + coins + " coins";
            if (boss || level % 2 === 0) { save.heal++; reward += "  +1 Heal potion"; }
            if (boss || level % 3 === 0) { save.fatal++; reward += "  +1 Fatal potion"; }
            persist();
            sounds.win();
        } else sounds.ko();
    }
}

function path(points, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
}

function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

function shape(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.fill();
}

function background() {
    const [name, top, bottom, floor, edge] = arenas[arena];
    const time = Date.now() / 1000;
    const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const cloud = (x, y) => [[0, 0, 22], [24, -10, 28], [52, 0, 22]]
        .forEach(([dx, dy, r]) => circle(x + dx, y + dy, r, "rgba(255,255,255,0.85)"));
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    rect(-20, -20, W + 40, H + 40, sky);

    if (name === "GRASSLAND") {
        circle(690, 140, 40, "#ffe14d");
        cloud((time * 15) % 900 - 60, 130);
        shape([[-20, 395], [130, 240], [320, 395]], "#6fae8f");
        shape([[200, 395], [480, 210], [820, 395]], "#5c9c7d");
        for (let x = 40; x < W; x += 180) { rect(x - 6, 340, 12, 55, "#6d4c2f"); circle(x, 325, 32, "#2f7d32"); }
    }
    if (name === "OCEAN DECK") {
        circle(120, 150, 36, "#fff3b0");
        for (let row = 0; row < 5; row++) {
            rect(-20, 270 + row * 25, W + 40, 25, row % 2 ? "#1272a8" : "#168ac4");
            for (let x = -60; x < W; x += 90) {
                const wx = x + (time * (20 + row * 8)) % 90;
                path([[wx, 272 + row * 25], [wx + 22, 265 + row * 25], [wx + 44, 272 + row * 25]], "#d8f6ff", 3);
            }
        }
        for (let x = 20; x < W; x += 110) rect(x, 365, 10, 30, "#5b3716");
        rect(0, 362, W, 6, "#a8703a");
    }
    if (name === "SKY KINGDOM") {
        for (let i = 0; i < 7; i++) cloud((i * 150 + time * (10 + i * 3)) % 950 - 80, 120 + (i * 67) % 240);
        for (const [x, y] of [[180, 270], [620, 240]]) {
            shape([[x - 70, y], [x + 70, y], [x, y + 60]], "#7a5a44");
            rect(x - 70, y - 8, 140, 10, "#6cc04a");
            rect(x - 18, y - 50, 36, 42, "#f3e7c9");
            shape([[x - 26, y - 50], [x, y - 80], [x + 26, y - 50]], "#c0504d");
        }
    }
    if (name === "LAVA MOUNTAIN") {
        shape([[80, 395], [340, 170], [460, 170], [720, 395]], "#3b1713");
        shape([[340, 170], [460, 170], [430, 205], [405, 330], [385, 215]], "#ff6a1f");
        for (let i = 0; i < 25; i++) circle((i * 97) % W, 395 - (time * 60 + i * 41) % 260, 3, "#ffb03a");
    }
    if (name === "CROWD STADIUM") {
        for (const x of [90, 710]) { rect(x - 30, 100, 60, 18, "#fff9c4"); rect(x - 4, 118, 8, 90, "#888"); }
        const shirts = ["#e53935", "#1e88e5", "#fdd835", "#43a047", "#8e24aa", "#fb8c00"];
        for (let row = 0; row < 5; row++) {
            rect(-20, 210 + row * 34, W + 40, 34, row % 2 ? "#454a63" : "#3a3f56");
            for (let i = 0; i < 33; i++) {
                const x = i * 26 + (row % 2) * 13;
                const y = 222 + row * 34 + Math.sin(time * 6 + i * 2 + row) * 3;
                circle(x, y + 12, 10, shirts[(i + row) % 6]);
                circle(x, y, 7, "#f2b98a");
            }
        }
    }
    if (name === "TUNNEL") {
        for (let r = 420; r > 50; r -= 60) {
            circle(400, 395, r, (r / 60) % 2 ? "#45454d" : "#33333a");
        }
        circle(400, 395, 60, "#050506");
        for (const x of [110, 250, 550, 690]) {
            circle(x, 200 + Math.abs(x - 400) / 4, 16, "rgba(255,213,79,0.35)");
            circle(x, 200 + Math.abs(x - 400) / 4, 7, "#ffd54f");
        }
    }
    rect(-20, GROUND, W + 40, H, floor);
    path([[-20, GROUND], [W + 20, GROUND]], edge, 6);
    if (name === "LAVA MOUNTAIN") for (let x = 30; x < W; x += 110) path([[x, 400], [x + 30, 430], [x + 15, 470]], "#ff6a1f", 4);
}

// draws a weapon pointing along the x axis from the hand
function drawWeapon(name) {
    const line = (pts, c, w) => path(pts, c, w);
    if (name === "Sword") { line([[0, 0], [70, 0]], "#e8f6ff", 7); line([[8, -10], [8, 10]], "#ffc107", 5); }
    if (name === "Knife") { line([[0, 0], [28, 0]], "#e8f6ff", 5); }
    if (name === "Hammer") { line([[0, 0], [55, 0]], "#8d5a2b", 7); line([[58, -18], [58, 18]], "#9aa4ad", 24); }
    if (name === "Pan") sounds.Pan();
            if (name === "Scythe") { line([[-15, 0], [75, 0]], "#6d4c41", 6); line([[75, 0], [72, 22], [50, 40]], "#cfd8dc", 8); }
    if (name === "Pan") { line([[0, 0], [28, 0]], "#222", 6); circle(46, 0, 19, "#555"); }
    if (name === "Gun") { line([[0, -4], [30, -4]], "#333", 10); line([[4, 0], [0, 12]], "#333", 7); }
    if (name === "Slipper") { line([[0, 0], [26, 0]], "#29b6f6", 12); line([[8, -5], [16, 3]], "#fff", 3); }
    if (name === "Spear") { line([[-25, 0], [85, 0]], "#8d5a2b", 5); line([[85, -8], [105, 0], [85, 8]], "#e8f6ff", 5); }
    if (name === "Nunchaku") { line([[0, 0], [24, 0]], "#6d3b1f", 8); line([[24, 0], [34, 14]], "#ccc", 2); line([[34, 14], [52, 30]], "#6d3b1f", 8); }
    if (name === "Bow") { line([[4, -28], [20, -14], [22, 0], [20, 14], [4, 28]], "#a0672c", 5); line([[4, -28], [4, 28]], "#fff", 2); }
    if (name === "Laser") { line([[0, -4], [34, -4]], "#cfd8dc", 12); line([[8, -4], [38, -4]], "#00e5ff", 4); line([[4, 0], [0, 12]], "#607d8b", 7); }
    if (name === "Shoe") { line([[0, 0], [24, 0]], "#6d3b1f", 14); line([[24, 3], [30, 3]], "#6d3b1f", 9); }
}

function draw_fighter(f) {
    const { x, y, facing: d } = f;
    const w = Math.sin(f.walk) * 14;
    const tint = c => f.iced > 0 ? "#aee9ff" : f.hurt > 12 ? "#ffffff" : c;
    const t = f.attack ? 1 - f.timer / f.length : 0;
    const punch = f.attack === "punch", kick = f.attack === "kick";
    const name = weapons[f.arm][0];
    const pose = winner && winner !== "DRAW!" && overTime > 20 && isWinner(f);

    ctx.save();
    // lean back when hit, fall flat on knockout
    ctx.translate(x, y);
    ctx.rotate(-d * (f.down * 1.5 + f.hurt * 0.022));
    const size = f.size * (f.shrink > 0 ? 0.6 : 1);
    ctx.scale(size, size);
    ctx.translate(-x, -y);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.shadowColor = f.glow;
    ctx.shadowBlur = pose ? 30 : 10;
    if (pose) {
        for (let i = 0; i < 8; i++) {
            const a = Date.now() / 700 + i * 0.785;
            text("★", x + Math.cos(a) * 70, y - 90 + Math.sin(a) * 90, 18, "#ffe14d");
        }
    }

    path([[x, y - 92], [x - d * (pose ? 32 : 22), y - 74], [x - d * 8, y - 58]], tint(f.sleeve), 11);
    const feet = pose ? [[x - 36, y], [x + 36, y]] : kick ? [[x - d * 22, y], [x + d * 85, y - 75]] : [[x - 25 + w, y], [x + 25 - w, y]];
    path([feet[0], [x, y - 55], feet[1]], tint(f.pants), 14);
    for (const [fx, fy] of feet) circle(fx + d * 4, fy - 2, 8, "#3a2418");
    path([[x, y - 58], [x + d * 4, y - 98]], tint(f.jacket), 30);
    path([[x - 13, y - 60], [x + 13, y - 60]], f.tie, 5);

    // head, then hair style
    circle(x + d * 6, y - 124, 20, tint("#f2b98a"));
    const h = (dx, dy) => [x + d * dx, y + dy];
    if (f.style === "hood") path([h(20, -140), h(2, -150), h(-16, -132), h(-12, -106)], f.hair, 12);
    else path([h(-12, -126), h(-6, -142), h(10, -146), h(22, -138)], f.hair, 11);
    if (f.style === "spiky") path([h(-20, -135), h(-14, -158), h(-4, -144), h(4, -164), h(10, -145), h(24, -155), h(20, -138)], f.hair, 7);
    if (f.style === "long") path([h(-10, -138), h(-22, -115), h(-28, -82)], f.hair, 12);
    if (f.style === "pony") path([h(-10, -142), h(-34, -140), h(-40, -110 + w / 3)], f.hair, 10);
    if (f.style === "mohawk") path([h(-10, -145), h(0, -162), h(18, -150)], f.hair, 9);
    circle(x + d * 16, y - 123, f.hurt ? 1.5 : 3.5, "#111111");
    path([h(13, -113), h(20, f.hurt ? -110 : -114)], "#5a1f1f", 3);

    // front arm swings with the weapon
    const swing = punch && !weapons[f.arm][7] && f.arm ? -1.7 + t * 2.4 : punch ? 0 : -0.5;
    const hand = pose ? [x + d * 34, y - 152] : punch ? [x + d * (40 + Math.sin(t * Math.PI) * 30), y - 92] : [x + d * 30, y - 96];
    path([[x, y - 92], [x + d * (pose ? 32 : 22), y - (pose ? 110 : 76)], hand], tint(f.sleeve), 11);
    ctx.save();
    ctx.translate(...hand);
    ctx.scale(d, 1);
    ctx.rotate(pose ? -1.4 : swing);
    drawWeapon(name);
    ctx.restore();
    circle(...hand, 8, "#f2b98a");
    if (f.fly > 0) path([[x - 22, y - 156], [x + 22, y - 156 + Math.sin(Date.now() / 30) * 6], [x, y - 156], [x, y - 143]], "#ffd54f", 4);
    ctx.restore();
    ctx.shadowBlur = 0;
    if (f.shield > 0) circle(x, y - 75, 90, "rgba(0,229,255,0.22)");

    if (f.stun > 30 && !f.iced && !winner) text("✦ ✦ ✦", x + Math.sin(f.stun / 4) * 8, y - 172, 16, "#ffe14d");
}

function text(t, x, y, size, color = "white", align = "center") {
    ctx.font = `bold ${size}px Arial`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
}

function hud(f, left) {
    const bar = (y, h, value, color) => {
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(left ? 20 : 480, y, 300, h);
        ctx.fillStyle = color;
        const w = 3 * value;
        ctx.fillRect(left ? 20 : 780 - w, y, w, h);
    };
    text(f.name, left ? 20 : 780, 25, 18, f.glow, left ? "left" : "right");
    bar(33, 18, f.shown * 100 / f.max, "#ff5252");
    bar(33, 18, f.hp * 100 / f.max, "#4ce04c");
    bar(56, 7, f.energy, f.energy === 100 ? "#ffe14d" : "#3fb8ff");
}

function draw() {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    background();
    draw_fighter(player);
    draw_fighter(computer);
    for (const s of sparks) circle(s.x, s.y, s.life / 6, s.color);
    for (const b of blasts) {
        const c = b.owner.glow;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.dir, 1);
        if (b.type === "orb") { circle(0, 0, b.size || 20, c); circle(0, 0, (b.size || 20) / 2, "white"); }
        else if (b.type === "wave") path([[-10, -45], [18, 0], [-10, 45]], c, 11);
        else if (b.type === "quake") path([[-30, 14], [-12, -24], [2, 6], [16, -34], [30, 14]], c, 8);
        else if (b.type === "Bow") path([[-24, 0], [12, 0], [2, -7], [12, 0], [2, 7]], "#ffe0b2", 4);
        else if (b.type === "Laser") path([[-40, 0], [10, 0]], "#00e5ff", 7);
        else if (b.type === "air") { circle(0, 0, 28, "rgba(200,240,255,0.55)"); circle(0, 0, 15, "rgba(255,255,255,0.8)"); }
        else if (b.type === "Gun") path([[-16, 0], [6, 0]], "#ffe14d", 6);
        else { ctx.rotate(b.x / 25); drawWeapon(b.type); }
        ctx.restore();
    }
    for (const p of pops) text(p.t, p.x, p.y, 22, p.color);
    ctx.restore();

    hud(player, true);
    hud(computer, false);
    text(weapons[player.arm][0], 20, 105, 13, "white", "left");
    text(weapons[computer.arm][0], 780, 80, 13, "white", "right");
    text("Coins " + save.coins + "  |  Heal " + save.heal + " (H)  |  Fatal " + save.fatal + " (F)", 20, 125, 13, "#ffffff", "left");
    text(gadgets[gadget][0] + (gadgetWait ? " " + Math.ceil(gadgetWait / 60) + "s" : " ready (G)"), 20, 145, 13, "#00e5ff", "left");
    if (reward) text(reward, W / 2, 215, 18, "#ffffff");
    text(modes[save.mode][0], W / 2, 65, 12);
    text((level % 10 ? "LEVEL " : "BOSS LEVEL ") + level, W / 2, 18, 14, "#ffe14d");
    text(Math.ceil(frames / 60), W / 2, 48, 30);
    if (player.energy === 100) text("PRESS L!", 20, 85, 16, "#ffe14d", "left");
    if (paused) text("PAUSED", W / 2, 330, 40);
    if (winner) text(winner, W / 2, 180, 44, "#ffe14d");
}

let last = 0, pending = 0;

function loop(now) {
    pending += Math.min(now - last, 100);
    last = now;
    while (pending >= 1000 / 60) {
        update();
        pending -= 1000 / 60;
    }
    draw();
    requestAnimationFrame(loop);
}

document.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === "KeyJ") attack(player, "punch");
    if (e.code === "KeyK") attack(player, "kick");
    if (e.code === "KeyL") blast(player);
});
document.addEventListener("keyup", e => keys[e.code] = false);
document.getElementById("restart").addEventListener("click", e => {
    reset();
    e.target.blur();
});

// ---- Buttons inside the arena ----
document.querySelector(".controls").style.display = "none";
document.querySelector(".game-container").style.cssText = "width:100%;max-width:806px";

const stage = document.createElement("div");
stage.style.cssText = "position:relative";
canvas.parentNode.insertBefore(stage, canvas);
stage.appendChild(canvas);
canvas.style.cssText = "display:block;width:100%;box-sizing:border-box";

function box(css) {
    const div = document.createElement("div");
    div.style.cssText = "position:absolute;display:flex;gap:12px;" + css;
    stage.appendChild(div);
    return div;
}

function style(b) {
    b.style.cssText = "position:relative;overflow:hidden;border-radius:50px;border:2px solid white;box-shadow:inset 0 4px 8px rgba(255,255,255,0.7),0 3px 8px rgba(0,0,0,0.4);margin:0;padding:clamp(5px,1.3vw,12px) clamp(6px,1.5vw,14px);" +
        "font-size:clamp(10px,1.7vw,14px);touch-action:none;user-select:none";
}

// bubble effect where the button is touched
function bubble(e) {
    const b = e.currentTarget, r = b.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.style.cssText = "position:absolute;width:30px;height:30px;border-radius:50%;" +
        "background:rgba(255,255,255,0.8);pointer-events:none;" +
        `left:${e.clientX - r.left - 15}px;top:${e.clientY - r.top - 15}px`;
    b.appendChild(dot);
    dot.animate([{ transform: "scale(0)", opacity: 1 }, { transform: "scale(5)", opacity: 0 }], 450)
        .onfinish = () => dot.remove();
    b.animate([{ transform: "scale(1)" }, { transform: "scale(0.85)" },
               { transform: "scale(1.1)" }, { transform: "scale(1)" }], 300);
}

function button(parent, label, event, action) {
    const b = document.createElement("button");
    b.textContent = label;
    style(b);
    b.addEventListener("pointerdown", bubble);
    b.addEventListener(event, e => { e.preventDefault(); action(); });
    parent.appendChild(b);
    return b;
}

// bottom left: movement, bottom right: attacks
const moves = box("left:10px;bottom:10px");
for (const [label, code] of [["◀ A", "KeyA"], ["▲ W", "KeyW"], ["D ▶", "KeyD"]]) {
    const b = button(moves, label, "pointerdown", () => keys[code] = true);
    for (const type of ["pointerup", "pointerleave", "pointercancel"]) {
        b.addEventListener(type, () => keys[code] = false);
    }
}
const attacks = box("right:10px;bottom:10px");
button(attacks, "Punch J", "pointerdown", () => attack(player, "punch"));
button(attacks, "Kick K", "pointerdown", () => attack(player, "kick"));
button(attacks, "Skill L", "pointerdown", () => blast(player));

// top centre: menu
const top_box = box("left:50%;top:13%;transform:translateX(-50%);flex-direction:column;align-items:center");
const menuButton = button(top_box, "☰ Menu", "click", () => open_panel(menu));
const menu = document.createElement("div");
top_box.appendChild(menu);

const tabs = document.createElement("div");
tabs.style.cssText = "display:flex;gap:8px";
top_box.insertBefore(tabs, menu);
tabs.appendChild(menuButton);
const fighterMenu = document.createElement("div");
const weaponMenu = document.createElement("div");
top_box.append(fighterMenu, weaponMenu);

function setPause(value, panel = menu) {
    paused = value;
    for (const code in keys) keys[code] = false;
    for (const m of [menu, fighterMenu, weaponMenu]) {
        m.style.display = value && m === panel ? "grid" : "none";
    }
}
function toggleMenu() { setPause(!paused); }
function open_panel(panel) { setPause(panel.style.display === "none", panel); }
button(tabs, "🥷 Fighters", "click", () => open_panel(fighterMenu));
button(tabs, "⚔ Weapons", "click", () => open_panel(weaponMenu));
document.addEventListener("keydown", e => {
    if (!e.repeat && (e.code === "KeyP" || e.code === "Escape")) toggleMenu();
});
menu.style.cssText = "display:none;gap:10px;background:rgba(0,0,0,0.8);padding:8px;border-radius:8px";

function applyTheme() {
    const [bg, fg, accent] = themes[theme];
    document.body.style.backgroundColor = bg;
    document.body.style.color = fg;
    document.querySelector("h1").style.color = accent;
    canvas.style.borderColor = accent;
    document.querySelectorAll("button").forEach(b => b.style.backgroundColor = accent);
}

button(menu, "Change Theme", "click", () => { theme = (theme + 1) % themes.length; applyTheme(); });
button(menu, "Change Arena", "click", () => {
    arena = (arena + 1) % arenas.length;
    pops.push({ x: W / 2, y: 250, t: arenas[arena][0], color: "#ffffff", life: 60 });
});
const restart = document.getElementById("restart");
style(restart);
restart.addEventListener("pointerdown", bubble);
menu.appendChild(restart);
restart.addEventListener("click", toggleMenu);
const help = document.createElement("div");
help.style.cssText = "color:white;font-size:12px;line-height:1.5";
help.innerHTML = "A / D: Move &nbsp; W: Jump<br>J: Punch &nbsp; K: Kick &nbsp; L: Character skill<br>H: Heal potion &nbsp; F: Fatal potion<br>G: Gadget<br>P or Esc: Pause / Resume";
menu.appendChild(help);
for (const m of [fighterMenu, weaponMenu]) {
    m.style.cssText = "display:none;grid-template-columns:1fr 1fr;gap:6px;background:rgba(0,0,0,0.85);padding:8px;border-radius:8px";
}
roster.forEach((r, i) => button(fighterMenu, r[0] + " · " + skillInfo[r[8]], "click",
    () => { if (!buy("ownC", i)) return; hero = i; reset(); setPause(false); }));
weapons.forEach((w, i) => button(weaponMenu, w[0] + " · " + w[8], "click",
    () => { if (!buy("ownW", i)) return; weapon = player.arm = i; player.attack = null; setPause(false); }));
const mute = button(menu, "🔊 Sound: On", "click", () => {
    muted = !muted;
    mute.textContent = muted ? "🔇 Sound: Off" : "🔊 Sound: On";
});

const suitMenu = document.createElement("div");
top_box.appendChild(suitMenu);
suitMenu.style.cssText = fighterMenu.style.cssText;
const note = document.createElement("div");
note.style.cssText = "color:#ffe14d;font-weight:bold;text-shadow:0 0 4px black";
top_box.appendChild(note);

function buy(key, i) {
    note.textContent = "";
    if (UNLOCK_ALL || save[key].includes(i)) return true;
    if (save.coins < prices[key][i]) {
        note.textContent = "Not enough coins: need " + prices[key][i];
        return false;
    }
    save.coins -= prices[key][i];
    save[key].push(i);
    persist();
    refreshLocks();
    return true;
}

function refreshLocks() {
    note.textContent = "";
    const shop = [[fighterMenu, "ownC", roster], [weaponMenu, "ownW", weapons], [suitMenu, "ownS", suits]];
    for (const [panel, key, list] of shop) {
        Array.from(panel.children || []).forEach((b, i) => {
            const owned = UNLOCK_ALL || save[key].includes(i);
            b.textContent = list[i][0] + (owned ? " ✓" : " 🔒 " + prices[key][i]);
            b.style.opacity = owned || save.coins >= prices[key][i] ? 1 : 0.5;
        });
    }
}

const basePause = setPause;
setPause = (value, panel = menu) => {
    basePause(value, panel);
    suitMenu.style.display = value && panel === suitMenu ? "grid" : "none";
};
button(tabs, "👕 Suits", "click", () => open_panel(suitMenu));
suits.forEach((x, i) => button(suitMenu, x[0], "click", () => {
    if (!buy("ownS", i)) return;
    save.suit = i;
    persist();
    reset();
    setPause(false);
}));
const modeMenu = document.createElement("div");
top_box.appendChild(modeMenu);
modeMenu.style.cssText = fighterMenu.style.cssText;
const title = document.createElement("div");
title.textContent = "Choose difficulty";
title.style.cssText = "grid-column:1 / -1;color:white;font-weight:bold";
modeMenu.appendChild(title);

const pausePanels = setPause;
setPause = (value, panel = menu) => {
    pausePanels(value, panel);
    modeMenu.style.display = value && panel === modeMenu ? "grid" : "none";
};
const modeButtons = modes.map((m, i) => button(modeMenu, m[0], "click", () => {
    save.mode = i;
    persist();
    markMode();
    reset();
    setPause(false);
}));
function markMode() {
    modeButtons.forEach((b, i) => b.textContent = modes[i][0] + (save.mode === i ? " ✓" : ""));
}
button(menu, "Choose Difficulty", "click", () => { markMode(); setPause(true, modeMenu); });

const potions = box("left:10px;bottom:60px");
button(potions, "🧪 Heal H", "pointerdown", () => potion("heal"));
button(potions, "💥 Fatal F", "pointerdown", () => potion("fatal"));
document.addEventListener("keydown", e => {
    if (e.repeat) return;
    if (e.code === "KeyH") potion("heal");
    if (e.code === "KeyF") potion("fatal");
});
for (const b of [tabs.children || []].flatMap(c => Array.from(c))) b.addEventListener("click", refreshLocks);

top_box.style.zIndex = 2;
popup = box("left:50%;top:39%;transform:translateX(-50%);z-index:1");
const next = button(popup, "", "click", () => {
    if (winner === "YOU WIN!") level++;
    reset();
    setPause(false);
});
function showPopup() {
    next.textContent = winner === "YOU WIN!" ? "Next Level ▶" : "↻ Restart Level";
    popup.style.display = "flex";
    refreshLocks();
}
const gadgetMenu = document.createElement("div");
top_box.appendChild(gadgetMenu);
gadgetMenu.style.cssText = fighterMenu.style.cssText;
const panelsSoFar = setPause;
setPause = (value, panel = menu) => {
    panelsSoFar(value, panel);
    gadgetMenu.style.display = value && panel === gadgetMenu ? "grid" : "none";
    knob.style.transform = "translate(0px,0px)";
};
function gadgetLabels() {
    gadgetButtons.forEach((b, i) => b.textContent = gadgets[i][0] + " · " + gadgets[i][1] +
        (UNLOCK_ALL || save.ownG.includes(i) ? (gadget === i ? " ✓" : "") : " 🔒 " + gadgets[i][2]));
}
const gadgetButtons = gadgets.map((g, i) => button(gadgetMenu, g[0], "click", () => {
    if (!buy("ownG", i)) return;
    gadget = i;
    setPause(false);
}));
button(tabs, "🎒 Gadgets", "click", () => { note.textContent = ""; gadgetLabels(); open_panel(gadgetMenu); });
button(attacks, "Gadget G", "pointerdown", useGadget);
document.addEventListener("keydown", e => { if (!e.repeat && e.code === "KeyG") useGadget(); });

// joystick replaces the three movement buttons
moves.textContent = "";
const stick = document.createElement("div");
stick.style.cssText = "width:clamp(90px,14vw,120px);aspect-ratio:1;border-radius:50%;touch-action:none;" +
    "background:rgba(255,255,255,0.25);border:3px solid white;display:flex;align-items:center;justify-content:center";
const knob = document.createElement("div");
knob.style.cssText = "width:45%;aspect-ratio:1;border-radius:50%;background:orange;pointer-events:none";
stick.appendChild(knob);
moves.appendChild(stick);
let finger = null;
function steer(e) {
    if (e.pointerId !== finger) return;
    const r = stick.getBoundingClientRect(), max = r.width / 2;
    let x = e.clientX - r.left - max, y = e.clientY - r.top - max;
    const far = Math.max(1, Math.hypot(x, y) / max);
    x /= far;
    y /= far;
    knob.style.transform = `translate(${x * 0.7}px,${y * 0.7}px)`;
    keys.KeyA = x < -max * 0.3;
    keys.KeyD = x > max * 0.3;
    keys.KeyW = y < -max * 0.45;
}
function release(e) {
    if (e.pointerId !== finger) return;
    finger = null;
    keys.KeyA = keys.KeyD = keys.KeyW = false;
    knob.style.transform = "translate(0px,0px)";
}
stick.addEventListener("pointerdown", e => { finger = e.pointerId; stick.setPointerCapture(finger); steer(e); });
stick.addEventListener("pointermove", steer);
stick.addEventListener("pointerup", release);
stick.addEventListener("pointercancel", release);
stage.addEventListener("contextmenu", e => e.preventDefault());
potions.style.bottom = "clamp(105px,16vw,140px)";
attacks.style.flexWrap = "wrap";
attacks.style.justifyContent = "flex-end";
attacks.style.maxWidth = "60%";

// on phones the controls sit below the arena so they don't cover the fight
function layout() {
    const phone = window.innerWidth < 700 || window.innerHeight < 500;
    for (const b of [moves, potions, attacks]) b.style.position = phone ? "static" : "absolute";
    moves.style.float = phone ? "left" : "none";
    attacks.style.float = phone ? "right" : "none";
    potions.style.justifyContent = "center";
    potions.style.clear = phone ? "both" : "none";
    document.body.style.margin = phone ? "4px" : "8px";
    document.querySelector("h1").style.fontSize = phone ? "18px" : "";
    document.querySelector(".game-container").style.margin = phone ? "4px auto" : "30px auto";
}
if (typeof window !== "undefined") {
    window.addEventListener("resize", layout);
    layout();
}

applyTheme();
refreshLocks();

reset();
markMode();
setPause(true, modeMenu); // ask before the first fight
requestAnimationFrame(loop);