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
let twoPlayer = false, volume = 1;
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
        g.gain.setValueAtTime(vol * volume + 0.0001, t);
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