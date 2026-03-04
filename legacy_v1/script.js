const Engine = Matter.Engine,
    Render = Matter.Render,
    Runner = Matter.Runner,
    Bodies = Matter.Bodies,
    Composite = Matter.Composite,
    Events = Matter.Events,
    Body = Matter.Body,
    Vector = Matter.Vector;

// Game State
const state = {
    p1Score: 0,
    p2Score: 0,
    isPlaying: false,
    theme: 'neon',
    powerups: []
};

const POWERUPS = {
    SPEED: { color: '#ffff00', duration: 5000, type: 'speed' }, // Yellow
    SHIELD: { color: '#00ff00', duration: 5000, type: 'shield' }, // Green
    GIANT: { color: '#ff0000', duration: 10000, type: 'giant' }  // Red
};

const themes = {
    neon: {
        p1: '#00ffff',
        p2: '#ff00ff',
        ground: '#1a1a2e',
        stroke: '#00ff00',
        obstacle: '#ff0000'
    },
    midnight: {
        p1: '#ffd700',
        p2: '#c0c0c0',
        ground: '#111111',
        stroke: '#333333',
        obstacle: '#555555'
    },
    minimal: {
        p1: '#ff6b6b',
        p2: '#4ecdc4',
        ground: '#e0e0e0',
        stroke: '#333333',
        obstacle: '#333333'
    }
};

const toggleTheme = () => {
    const themeNames = Object.keys(themes);
    let nextIndex = themeNames.indexOf(state.theme) + 1;
    if (nextIndex >= themeNames.length) nextIndex = 0;

    state.theme = themeNames[nextIndex];
    document.body.setAttribute('data-theme', state.theme);
    document.getElementById('theme-btn').innerText = `THEME: ${state.theme.toUpperCase()}`;

    updateGameColors();
};

const updateGameColors = () => {
    const colors = themes[state.theme];
    const bodies = Composite.allBodies(world);

    bodies.forEach(body => {
        // We need to identify bodies. 
        // This relies on us setting labels or deducing from current color, which is flaky.
        // Better: Reset/Recreate or use specific labels.
        // Let's use labels if available, or just heuristic?
        // Actually, we can just update known types if we had references, but bodies list is easiest.

        if (body.label === 'ground' || body.label === 'wall' || body.label === 'ceiling') {
            body.render.fillStyle = colors.ground;
            body.render.strokeStyle = colors.stroke;
        } else if (body.label === 'obstacle') {
            body.render.fillStyle = colors.obstacle;
        } else if (body.label === 'ball') {
            body.render.fillStyle = body.owner === 1 ? colors.p1 : colors.p2;
        }
        // Cars/Wheels are harder because we lose references to "owner" on the body itself sometimes
        // unless we stored it. 
        // In createCar, we set render.fillStyle.
        else if (body.label === 'chassis') {
            // We need to know who owns this chassis.
            // We can infer from current color? No, theme changed.
            // Let's rely on the fact we have car1 and car2 global vars?
            if (car1 && body === car1.chassis) body.render.fillStyle = colors.p1;
            if (car2 && body === car2.chassis) body.render.fillStyle = colors.p2;
        }
        else if (body.label === 'wheel') {
            // Wheels usually dark, maybe just keep them dark?
            // Or update stroke
            if (car1 && car1.wheels.includes(body)) body.render.strokeStyle = colors.p1;
            if (car2 && car2.wheels.includes(body)) body.render.strokeStyle = colors.p2;
        }
    });

    // Also update UI colors (handled by CSS var, but text might need JS if not using vars? CSS vars handle UI)
};

document.getElementById('theme-btn').addEventListener('click', toggleTheme);

// Setup Engine
const engine = Engine.create();
const world = engine.world;
engine.timing.timeScale = 0.75; // 1.5x faster than previous 0.5

// Setup Renderer
const canvas = document.getElementById('world');
const render = Render.create({
    canvas: canvas,
    engine: engine,
    options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false, // Important for custom rendering/colors
        background: 'transparent',
        showAngleIndicator: false
    }
});

// Create Runner
const runner = Runner.create();

// Custom Renderer for Neon Glow
Events.on(render, 'afterRender', () => {
    const ctx = render.context;

    // Glow effect
    ctx.shadowBlur = 15;

    // Iterate over bodies to apply specific glows
    Composite.allBodies(world).forEach(body => {
        if (body.render.fillStyle) {
            ctx.shadowColor = body.render.fillStyle;

            // Re-draw simpler shapes for the glow if needed, 
            // but Matter.js already drew them. We might need to over-draw 
            // or just rely on global bloom if we could set it before.
            // Matter.js Render module clears canvas each frame.

            // Actually, best way to get glow in Matter.js default renderer:
            // Custom loop or drawing on top.
            // Let's draw highlights on top.
        }
    });

    // Reset
    ctx.shadowBlur = 0;

    renderParticles(ctx);
});

// Particle System
let particles = [];
const createExplosion = (x, y, color, count = 20) => {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 15, // Faster expansion
            vy: (Math.random() - 0.5) * 15,
            life: 1.0 + Math.random() * 0.5, // Longer life
            color: color
        });
    }
};

const renderParticles = (ctx) => {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
};

// Resize handler
window.addEventListener('resize', () => {
    render.canvas.width = window.innerWidth;
    render.canvas.height = window.innerHeight;

    // resetGame causes a full restart, which might be annoying, 
    // but ensures walls are correct. 
    // Ideally we just move walls, but for now let's just createArena if we track bodies.
    // However, the simplest robust way for "adapt" is to reload or reset.
    // Let's just reset the game on resize to ensure bounds are correct.
    resetGame();
});

// Basic Arena
const createArena = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const groundHeight = 50;
    const wallThickness = 100;

    const colors = themes[state.theme] || themes.neon;

    const ground = Bodies.rectangle(width / 2, height - groundHeight / 2, width, groundHeight, {
        isStatic: true,
        restitution: 1,
        friction: 0,
        label: 'ground',
        render: { fillStyle: colors.ground, strokeStyle: colors.stroke, lineWidth: 2 }
    });

    const leftWall = Bodies.rectangle(0 - wallThickness / 2, height / 2, wallThickness, height * 2, {
        isStatic: true,
        restitution: 1,
        friction: 0,
        label: 'wall',
        render: { fillStyle: colors.ground } // Match ground logic
    });
    const rightWall = Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height * 2, {
        isStatic: true,
        restitution: 1,
        friction: 0,
        label: 'wall',
        render: { fillStyle: colors.ground }
    });
    const ceiling = Bodies.rectangle(width / 2, 0 - wallThickness / 2, width + wallThickness * 2, wallThickness, { // Proper ceiling at top
        isStatic: true,
        restitution: 1,
        friction: 0,
        label: 'ceiling',
        render: { fillStyle: colors.ground, strokeStyle: colors.stroke, lineWidth: 2 }
    });

    // Obstacles in Air
    const obstacle1 = Bodies.rectangle(width * 0.3, height * 0.4, 100, 20, {
        isStatic: true,
        angle: Math.PI / 4,
        restitution: 1,
        label: 'obstacle',
        render: { fillStyle: colors.obstacle }
    });
    const obstacle2 = Bodies.rectangle(width * 0.7, height * 0.4, 100, 20, {
        isStatic: true,
        angle: -Math.PI / 4,
        restitution: 1,
        label: 'obstacle',
        render: { fillStyle: colors.obstacle }
    });

    Composite.add(world, [ground, leftWall, rightWall, ceiling, obstacle1, obstacle2]);
};

let powerUpInterval;
const startPowerUps = () => {
    if (powerUpInterval) clearInterval(powerUpInterval);
    powerUpInterval = setInterval(() => {
        if (!state.isPlaying) return;
        spawnPowerUp();
    }, 10000); // Every 10 seconds
};

const spawnPowerUp = () => {
    const x = Math.random() * (window.innerWidth - 200) + 100;
    const y = Math.random() * (window.innerHeight - 300) + 150;

    const types = Object.keys(POWERUPS);
    const typeKey = types[Math.floor(Math.random() * types.length)];
    const data = POWERUPS[typeKey];

    const powerUp = Bodies.circle(x, y, 15, {
        isStatic: true,
        isSensor: true,
        label: 'powerup',
        render: { fillStyle: data.color }
    });
    powerUp.powerType = data.type;
    powerUp.creationTime = Date.now();

    Composite.add(world, powerUp);
    state.powerups.push(powerUp);

    // Auto-remove after 10s if not collected
    setTimeout(() => {
        if (state.powerups.includes(powerUp)) {
            removePowerUp(powerUp);
        }
    }, 10000);
};

const removePowerUp = (body) => {
    Composite.remove(world, body);
    const idx = state.powerups.indexOf(body);
    if (idx > -1) state.powerups.splice(idx, 1);
};

// Car Creation
const createCar = (x, y, color, type) => {
    const group = Body.nextGroup(true);
    const colors = themes[state.theme] || themes.neon;
    const pColor = type === 1 ? colors.p1 : colors.p2;

    // Chassis
    const chassis = Bodies.rectangle(x, y, 120, 40, {
        collisionFilter: { group: group },
        density: 0.002,
        label: 'chassis',
        render: { fillStyle: pColor, strokeStyle: '#fff', lineWidth: 2 }
    });

    // Ball (The "Head") -> Now Detached
    const ball = Bodies.circle(x, y - 100, 25, { // Spawn higher
        density: 0.005,
        restitution: 1, // Constant physics
        friction: 0,      // No friction interacting with walls
        frictionAir: 0,   // No air resistance (keeps speed forever until impact)
        label: 'ball',
        render: { fillStyle: pColor }
    });
    ball.hp = 100;
    ball.maxHp = 100;
    ball.owner = type;

    // Wheels
    const wheelA = Bodies.circle(x - 45, y + 25, 20, {
        collisionFilter: { group: group },
        friction: 0.9,
        restitution: 0.5,
        density: 0.01,
        label: 'wheel',
        render: { fillStyle: '#333', strokeStyle: pColor, lineWidth: 2 }
    });

    const wheelB = Bodies.circle(x + 45, y + 25, 20, {
        collisionFilter: { group: group },
        friction: 0.9,
        restitution: 0.5,
        density: 0.01,
        label: 'wheel',
        render: { fillStyle: '#333', strokeStyle: pColor, lineWidth: 2 }
    });

    // Axles
    const axelA = Matter.Constraint.create({
        bodyA: chassis,
        bodyB: wheelA,
        pointA: { x: -45, y: 20 },
        stiffness: 0.2,
        length: 0,
        render: { visible: false }
    });

    const axelB = Matter.Constraint.create({
        bodyA: chassis,
        bodyB: wheelB,
        pointA: { x: 45, y: 20 },
        stiffness: 0.2,
        length: 0,
        render: { visible: false }
    });

    // Note: Ball is NOT in the composite constraints, but added to world separately?
    // Actually if we add it to composite, it's fine, just no constraint holding it.
    // Matter.Composite.add(world, carComposite) adds all bodies.

    const carComposite = Composite.create({
        bodies: [chassis, wheelA, wheelB],
        constraints: [axelA, axelB]
    });

    Composite.add(world, [carComposite, ball]); // Add ball to world

    return {
        composite: carComposite,
        chassis: chassis,
        ball: ball,
        wheels: [wheelA, wheelB]
    };
};

let car1, car2;

// Input Handling
const keys = {};
document.addEventListener('keydown', e => keys[e.code] = true);
document.addEventListener('keyup', e => keys[e.code] = false);

// Game Loop / Update
Events.on(engine, 'beforeUpdate', () => {
    if (!car1 || !car2) return;

    // Player 1 (WASD)
    if (keys['KeyA']) {
        car1.wheels.forEach(w => Body.setAngularVelocity(w, -0.5));
    }
    if (keys['KeyD']) {
        car1.wheels.forEach(w => Body.setAngularVelocity(w, 0.5));
    }

    // Player 2 (Arrows)
    if (keys['ArrowLeft']) {
        car2.wheels.forEach(w => Body.setAngularVelocity(w, -0.5));
    }
    if (keys['ArrowRight']) {
        car2.wheels.forEach(w => Body.setAngularVelocity(w, 0.5));
    }

    // Auto-Flip Mechanic
    [car1, car2].forEach(car => {
        // defined threshold for being upside down (e.g., > 90 degrees tilt)
        const angle = car.chassis.angle % (Math.PI * 2);
        if (Math.abs(angle) > 1.6) {
            Body.setAngularVelocity(car.chassis, -angle * 0.05);
        }

        // Enforce Constant Ball Speed
        if (car.ball) {
            const targetSpeed = 15; // Constant speed
            const velocity = car.ball.velocity;
            const speed = Vector.magnitude(velocity);

            // Avoid division by zero
            if (speed > 0.1) {
                const scale = targetSpeed / speed;
                Body.setVelocity(car.ball, {
                    x: velocity.x * scale,
                    y: velocity.y * scale
                });
            } else {
                // Kickstart if stopped
                Body.setVelocity(car.ball, { x: targetSpeed, y: 0 });
            }
        }
    });
});

// Collision Handling
Events.on(engine, 'collisionStart', (event) => {
    const pairs = event.pairs;

    for (let i = 0; i < pairs.length; i++) {
        const bodyA = pairs[i].bodyA;
        const bodyB = pairs[i].bodyB;

        checkGameCollisions(bodyA, bodyB);
    }
});

const checkGameCollisions = (bodyA, bodyB) => {
    if (!state.isPlaying) return;

    // Check Ball Impacts (HP Damage)
    if (bodyA.label === 'ball' || bodyB.label === 'ball') {
        const ball = bodyA.label === 'ball' ? bodyA : bodyB;
        const other = bodyA.label === 'ball' ? bodyB : bodyA;

        if (other.label === 'powerup') {
            applyPowerUp(ball, other);
            removePowerUp(other);
        } else {
            handleBallHit(ball, other);
        }
    }
}

const applyPowerUp = (ball, powerUp) => {
    const type = powerUp.powerType;
    const duration = 5000;

    // Find owner car
    const car = ball.owner === 1 ? car1 : car2;
    if (!car) return;

    showMessage(`P${ball.owner} GOT ${type.toUpperCase()}!`);
    setTimeout(hideMessage, 1000);

    if (type === 'speed') {
        car.superCharge = true;
        setTimeout(() => car.superCharge = false, duration);
    } else if (type === 'shield') {
        ball.shielded = true;
        ball.render.strokeStyle = '#00ff00';
        ball.render.lineWidth = 5;
        setTimeout(() => {
            ball.shielded = false;
            ball.render.lineWidth = 0;
        }, duration);
    } else if (type === 'giant') {
        Body.scale(car.chassis, 1.5, 1.5);
        setTimeout(() => Body.scale(car.chassis, 0.66, 0.66), duration); // Approx reset
    }
};

const handleBallHit = (ball, other) => {
    // Apply Random Bounce if hit by ANYTHING (excluding sensors if needed, but for now everything triggers it)
    // "if vehicle hits the ball it bounces in random directions"

    if (!other.isSensor) {
        // Standard physics handles reflection now that restitution is 1.
        // We just ensure it doesn't get stuck.
        // Optional: Add slight random perturbation to avoid perfect loops?
        // User said "doesnt increase randomly". 
        // So let's stick to physics or strict constant reflection.
    }

    // Identify owner for HP damage (Only opponent hits count)
    const ballOwner = ball.owner;
    let isOpponent = false;

    // Check if 'other' belongs to opponent car
    if (ballOwner === 1) {
        if (car2 && (car2.composite.bodies.includes(other) || car2.wheels.includes(other))) isOpponent = true;
    } else {
        if (car1 && (car1.composite.bodies.includes(other) || car1.wheels.includes(other))) isOpponent = true;
    }

    if (isOpponent) {
        // Decrease HP
        if (!ball.shielded) {
            ball.hp -= 20;
            if (ball.hp < 0) ball.hp = 0;
        }

        // Visual Feedback - Dramatic!
        createExplosion(ball.position.x, ball.position.y, '#ffffff', 50); // More particles

        // Update UI
        updateUI();

        // Check Death
        if (ball.hp <= 0) {
            endRound(ballOwner === 1 ? 2 : 1, "KNOCKOUT!");
        }
    }
};



const updateUI = () => {
    if (car1 && car2) {
        document.getElementById('p1-score').innerText = `P1: ${state.p1Score} | HP: ${car1.ball ? car1.ball.hp : 0}`;
        document.getElementById('p2-score').innerText = `P2: ${state.p2Score} | HP: ${car2.ball ? car2.ball.hp : 0}`;
    }
};

const endRound = (winner, reason = "WIN") => {
    if (!state.isPlaying) return;
    state.isPlaying = false;

    if (winner === 1) {
        state.p1Score++;
        showMessage(`P1 ${reason}`);
    } else {
        state.p2Score++;
        showMessage(`P2 ${reason}`);
    }

    updateUI();

    setTimeout(() => {
        resetGame();
    }, 2000);
};

const showMessage = (msg) => {
    const overlay = document.getElementById('message-overlay');
    const msgEl = document.getElementById('game-message');
    msgEl.innerText = msg;
    overlay.classList.remove('hidden');
};

const hideMessage = () => {
    document.getElementById('message-overlay').classList.add('hidden');
};

const resetGame = () => {
    Composite.clear(world);
    Engine.clear(engine);

    createArena();

    // Respawn cars with Type ID
    // We let createCar pick the color from state.theme
    car1 = createCar(200, 300, null, 1);
    car2 = createCar(window.innerWidth - 200, 300, null, 2);

    state.isPlaying = true;
    startPowerUps();
    hideMessage();
    updateUI();
};

// Start Game
const init = () => {
    createArena();
    Render.run(render);
    Runner.run(runner, engine);

    showMessage("PRESS SPACE TO START");

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !state.isPlaying) {
            resetGame();
        }
    });
};

init();
