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