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
    if (winner === "YOU WIN!" && !twoPlayer) level++;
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