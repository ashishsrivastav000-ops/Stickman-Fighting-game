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
    if (target === player && !twoPlayer) amount *= enemyDamage[save.mode] * (1 + Math.min(level * 0.015, 0.3));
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
    if (computer.stun === 0 && !twoPlayer) {
        const gap = player.x - computer.x;
        const reach = weapons[computer.arm][7] ? 280 : weapons[computer.arm][2] - 10;
        if (Math.abs(gap) > reach) move(computer, Math.sign(gap) * computer.speed * 0.7);
        else if (Math.random() < Math.min(0.045 + level * 0.01, 0.18) * modes[save.mode][1] * (computer.size > 1 && computer.hp < computer.max / 2 ? 2 : 1)) attack(computer, Math.random() < 0.7 ? "punch" : "kick");
        if (Math.random() < 0.006) jump(computer);
        if (Math.random() < Math.min(0.006 + level * 0.0015, 0.035) * modes[save.mode][1]) blast(computer);
    }

    // the opponent charges energy and learns to jump over your shots
    computer.energy = Math.min(100, computer.energy + 0.02 + level * 0.01);
    if (!twoPlayer && blasts.some(b => b.owner === player && Math.abs(b.x - computer.x) < 130) &&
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
        if (winner === "YOU WIN!" && !twoPlayer) {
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