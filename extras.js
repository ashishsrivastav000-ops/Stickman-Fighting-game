// ---- block, combos, two players, music, hazards, rewards, start screen ----
let p2 = null, hazard = null, hazardClock = 480, note_i = 0;
save.done = save.done || [];
save.volume = save.volume ?? 1;
volume = save.volume;

// block and 3-hit combo
const baseDamage = damage;
damage = function (target, amount, dir, push, stun) {
    const attacker = target === player ? computer : player;
    if (target.blocking && target.facing === -dir) {
        amount *= 0.2; push *= 0.3; stun = 0;
        pops.push({ x: target.x, y: target.y - 180, t: "BLOCK", color: "#8ec5ff", life: 30 });
    } else {
        attacker.combo = attacker.comboTime > 0 ? attacker.combo + 1 : 1;
        attacker.comboTime = 75;
        if (attacker.combo === 3) {
            amount *= 1.6; push += 8; attacker.combo = 0;
            pops.push({ x: attacker.x, y: attacker.y - 190, t: "COMBO!", color: "#ff5252", life: 50 });
            if (attacker === player) achieve("combo");
        }
    }
    baseDamage(target, amount, dir, push, stun);
};

const baseReset = reset;
reset = function () {
    baseReset();
    hazard = null;
    hazardClock = 480;
    if (twoPlayer) {
        Object.assign(computer, { hp: 100, max: 100, shown: 100, size: 1, speed: player.speed });
    }
};

// achievements and daily reward
const goals = { win: ["First win", 100], boss: ["Beat a boss", 300], combo: ["Land a combo", 50],
                five: ["Reach level 5", 200] };
function achieve(id) {
    if (twoPlayer || save.done.includes(id)) return;
    save.done.push(id);
    save.coins += goals[id][1];
    persist();
    pops.push({ x: W / 2, y: 240, t: "🏆 " + goals[id][0] + " +" + goals[id][1], color: "#ffe14d", life: 120 });
}
let daily = "";
if (save.day !== new Date().toDateString()) {
    save.day = new Date().toDateString();
    save.coins += 100;
    save.heal++;
    persist();
    daily = "Daily reward: +100 coins and 1 heal potion!";
}

// arena hazards: a warning first, then the danger
function hazardStep() {
    const name = arenas[arena][0];
    const type = { "LAVA MOUNTAIN": "lava", "OCEAN DECK": "wave", "TUNNEL": "train" }[name];
    if (!type) { hazard = null; return; }
    if (!hazard && --hazardClock <= 0) {
        hazard = { type, t: 0, x: type === "lava" ? player.x : -150, hit: [] };
        hazardClock = 600;
    }
    if (!hazard) return;
    hazard.t++;
    if (hazard.t < 90) return;
    if (type !== "lava") hazard.x += type === "train" ? 14 : 9;
    for (const f of [player, computer]) {
        if (Math.abs(f.x - hazard.x) < 50 && f.y > GROUND - 70 && !hazard.hit.includes(f) && !(f.shield > 0)) {
            hazard.hit.push(f);
            f.hp = Math.max(0, f.hp - 8);
            f.hurt = 18; f.stun = 20; f.vy = -11; f.vx = type === "lava" ? 0 : 14;
            sounds.hit();
        }
    }
    if (hazard.x > W + 200 || (type === "lava" && hazard.t > 140)) hazard = null;
}

const baseUpdate = update;
update = function () {
    const moving = !paused && !winner && freeze <= 0;
    if (moving) {
        for (const f of [player, computer]) if (f.comboTime > 0) f.comboTime--;
        player.blocking = !!keys.KeyS && player.stun === 0;
        if (twoPlayer) {
            computer.blocking = !!keys.ArrowDown && computer.stun === 0;
            if (computer.stun === 0) {
                if (keys.ArrowLeft) move(computer, -computer.speed);
                if (keys.ArrowRight) move(computer, computer.speed);
                if (keys.ArrowUp) jump(computer);
            }
        } else {
            computer.blocking = !!player.attack && computer.stun === 0 && !computer.attack &&
                (computer.blocking || Math.random() < 0.02 * (save.mode + 1));
        }
    }
    baseUpdate();
    if (moving) hazardStep();
    if (winner === "YOU WIN!") {
        achieve("win");
        if (level % 10 === 0) achieve("boss");
        if (level >= 4) achieve("five");
    }
};

const baseDraw = draw;
draw = function () {
    baseDraw();
    for (const f of [player, computer]) {
        if (f.blocking) circle(f.x + f.facing * 30, f.y - 80, 38, "rgba(100,180,255,0.4)");
    }
    if (!hazard) return;
    const { type, t, x } = hazard;
    if (t < 90) { if (t % 20 < 12) text("⚠ " + type.toUpperCase() + " - JUMP OR MOVE!", W / 2, 165, 20, "#ff5252"); }
    else if (type === "lava") { ctx.fillStyle = "rgba(255,106,31,0.85)"; ctx.fillRect(x - 35, 210, 70, GROUND - 210); }
    else if (type === "wave") circle(x, GROUND, 55, "rgba(60,180,255,0.8)");
    else { ctx.fillStyle = "#b0bec5"; ctx.fillRect(x - 90, GROUND - 70, 150, 65); text("🚆", x, GROUND - 22, 40); }
};

// player 2 keys and block button
document.addEventListener("keydown", e => {
    if (e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat || !twoPlayer) return;
    if (e.code === "Comma") attack(computer, "punch");
    if (e.code === "Period") attack(computer, "kick");
    if (e.code === "Slash") blast(computer);
});
const guard = button(attacks, "🛡 Block S", "pointerdown", () => keys.KeyS = true);
for (const type of ["pointerup", "pointerleave", "pointercancel"]) {
    guard.addEventListener(type, () => keys.KeyS = false);
}

// background music, faster and lower for bosses
setInterval(() => {
    if (paused || winner) return;
    const boss = !twoPlayer && level % 10 === 0;
    const notes = boss ? [110, 110, 131, 104, 110, 147, 131, 104] : [262, 330, 392, 330, 294, 349, 440, 349];
    const n = notes[note_i++ % notes.length];
    tone(n, n, 0.25, boss ? "sawtooth" : "triangle", 0.05);
}, 300);

// start screen
const home = document.createElement("div");
home.style.cssText = "position:fixed;inset:0;z-index:10;overflow:auto;background:rgba(10,10,30,0.96);" +
    "display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:10px;padding:16px;color:white";
document.body.appendChild(home);
const heading = document.createElement("h2");
heading.textContent = "STICKMAN FIGHTING GAME";
home.appendChild(heading);
const info = document.createElement("div");
info.style.cssText = "max-width:420px;line-height:1.6";
info.textContent = daily;

function start(two) {
    twoPlayer = two;
    home.style.display = "none";
    reset();
    setPause(false);
}
function openFromHome(panel) {
    home.style.display = "none";
    setPause(true, panel);
}
button(home, "▶ Play", "click", () => start(false));
button(home, "👥 2 Players (keyboard)", "click", () => start(true));
button(home, "🛒 Shop", "click", () => { refreshLocks(); openFromHome(weaponMenu); });
button(home, "Difficulty", "click", () => { markMode(); openFromHome(modeMenu); });
button(home, "How to Play", "click", () => info.textContent =
    "P1: A/D move, W jump, S block, J punch, K kick, L skill, H heal, F fatal, G gadget. " +
    "P2: arrows move, up jump, down block, comma punch, period kick, slash skill. Three quick hits make a combo.");
button(home, "🏆 Achievements", "click", () => info.textContent = Object.entries(goals)
    .map(([id, g]) => (save.done.includes(id) ? "✅ " : "⬜ ") + g[0]).join("   "));
home.appendChild(info);

const volumeButton = button(menu, "Volume " + volume * 100 + "%", "click", () => {
    const steps = [1, 0.6, 0.3, 0];
    volume = save.volume = steps[(steps.indexOf(volume) + 1) % 4];
    volumeButton.textContent = "Volume " + volume * 100 + "%";
    persist();
});
button(menu, "🏠 Main Menu", "click", () => { setPause(true, null); home.style.display = "flex"; });
const baseToggle = toggleMenu;
toggleMenu = function () { if (home.style.display === "none") baseToggle(); };

// ---- arcade look for the start screen ----
const css = document.createElement("style");
css.textContent = `
.home-title { margin:0; font:900 clamp(34px,8vw,72px)/1 Impact,"Arial Black",sans-serif;
    color:#ffd93b; -webkit-text-stroke:2px #7a1400; text-shadow:0 5px 0 #c62828,0 0 30px #ff8a00;
    animation:float 2.2s ease-in-out infinite; }
.home-art { font-size:clamp(30px,7vw,54px); animation:float 1.6s ease-in-out infinite; }
@keyframes float { 50% { transform:translateY(-8px) scale(1.03); } }
@keyframes sky { to { background-position:0 0, 240px 240px, 0 0; } }
@keyframes glow { 50% { box-shadow:0 0 28px #ffd93b, 0 6px 0 #7a1400; } }`;
document.head && document.head.appendChild(css);

heading.className = "home-title";
heading.innerHTML = "STICKMAN<br>FIGHTING";
const art = document.createElement("div");
art.className = "home-art";
art.textContent = "🥷 ⚔️ 👹";
home.insertBefore(art, heading.nextSibling);

home.style.background =
    "radial-gradient(circle at 50% 105%, rgba(255,110,0,0.75), transparent 55%)," +
    "radial-gradient(white 1px, transparent 2px) 0 0 / 60px 60px," +
    "linear-gradient(#070720, #3b0d52 60%, #7a1028)";
home.style.animation = "sky 14s linear infinite";

Array.from(home.children || []).filter(b => b.tagName === "BUTTON").forEach((b, i) => {
    Object.assign(b.style, {
        width: "min(300px, 85vw)", padding: "12px", fontSize: "18px", flexShrink: "0",
        letterSpacing: "1px", textTransform: "uppercase", color: "white",
        border: "3px solid #ffd93b", borderRadius: "14px", boxShadow: "0 6px 0 #7a1400",
        backgroundImage: i === 0 ? "linear-gradient(#ffb300, #e53935)" : "linear-gradient(#5e35b1, #1a237e)",
        animation: i === 0 ? "glow 1.4s infinite" : "none"
    });
});

applyTheme();
setPause(true, null);