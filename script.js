
// =====================================
// DASH IT! - SPACE ADVENTURE
// =====================================


// PAGE NAVIGATION

function goToPage(pageNumber) {

    if (pageNumber === 1) {
        gameRunning = false;
        isPaused = false;

        clearInterval(timerInterval);
        cancelAnimationFrame(animationId);

        stopMusic();
        keys = {};
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(`page${pageNumber}`).classList.add("active");

    if (pageNumber === 2) {
        startGame();
    }
}


// CANVAS

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");


// GAME VARIABLES

let player;
let target;

let stars = [];
let particles = [];
let asteroids = [];
let playerTrail = [];

let keys = {};

let score = 0;
let hits = 0;
let timeElapsed = 60;

let gameRunning = false;
let isPaused = false;

let timerInterval;
let animationId;

let highScore = parseInt(
    localStorage.getItem("highScore") || "0"
);


// SOUND VARIABLES

let audioContext = null;
let masterGain = null;
let musicOscillators = [];
let soundEnabled = true;


// INITIALIZE AUDIO

function initializeAudio() {

    if (!audioContext) {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();

        masterGain = audioContext.createGain();

        masterGain.gain.value = soundEnabled ? 0.25 : 0;

        masterGain.connect(audioContext.destination);
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

}


// BACKGROUND SPACE MUSIC

function startMusic() {

    initializeAudio();

    if (!audioContext || !soundEnabled) return;

    stopMusic();

    const notes = [110, 164.81, 146.83, 196];

    notes.forEach((frequency, index) => {

        const oscillator = audioContext.createOscillator();

        const gain = audioContext.createGain();

        oscillator.type = "sine";

        oscillator.frequency.value = frequency;

        gain.gain.value = index === 0 ? 0.035 : 0.012;

        oscillator.connect(gain);

        gain.connect(masterGain);

        oscillator.start();

        musicOscillators.push({
            oscillator: oscillator,
            gain: gain
        });

    });

}


// STOP MUSIC

function stopMusic() {

    musicOscillators.forEach(item => {

        try {
            item.oscillator.stop();
        } catch (error) {}

    });

    musicOscillators = [];

}


// SOUND EFFECT

function playSound(frequency, duration, type = "sine") {

    if (!soundEnabled) return;

    initializeAudio();

    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();

    const gain = audioContext.createGain();

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
        frequency,
        audioContext.currentTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(40, frequency * 1.8),
        audioContext.currentTime + duration
    );

    gain.gain.setValueAtTime(
        0.18,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);

    gain.connect(masterGain);

    oscillator.start();

    oscillator.stop(audioContext.currentTime + duration);

}


// TOGGLE SOUND

function toggleSound() {

    soundEnabled = !soundEnabled;

    document.getElementById("soundBtn").textContent =
        soundEnabled ? "🔊 Sound ON" : "🔇 Sound OFF";

    if (soundEnabled) {

        initializeAudio();

        if (masterGain) {
            masterGain.gain.setTargetAtTime(
                0.25,
                audioContext.currentTime,
                0.05
            );
        }

        if (gameRunning && !isPaused) {
            startMusic();
        }

    } else {

        if (masterGain && audioContext) {
            masterGain.gain.setTargetAtTime(
                0,
                audioContext.currentTime,
                0.05
            );
        }

        stopMusic();
    }

}


// KEYBOARD CONTROLS

document.addEventListener("keydown", function(e) {

    if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
        e.preventDefault();
    }

    keys[e.key] = true;

});

document.addEventListener("keyup", function(e) {

    keys[e.key] = false;

});


// CREATE STARS

function createStars() {

    stars = [];

    for (let i = 0; i < 120; i++) {

        stars.push({

            x: Math.random() * canvas.width,

            y: Math.random() * canvas.height,

            radius: Math.random() * 2 + 0.5,

            speed: Math.random() * 1.5 + 0.3,

            alpha: Math.random(),

            twinkle: Math.random() * 0.04 + 0.01

        });

    }

}


// CREATE ASTEROIDS

function createAsteroids() {

    asteroids = [];

    for (let i = 0; i < 5; i++) {

        asteroids.push({

            x: Math.random() * canvas.width,

            y: Math.random() * canvas.height,

            radius: Math.random() * 9 + 5,

            speed: Math.random() * 0.5 + 0.2,

            rotation: Math.random() * 6

        });

    }

}


// INITIALIZE GAME

function initializeGame() {

    player = {

        x: 200,

        y: 520,

        radius: 11,

        speed: 5

    };

    target = {

        x: 100,

        y: 150,

        radius: 10

    };

    score = 0;
    hits = 0;

    timeElapsed = 60;

    gameRunning = true;
    isPaused = false;

    keys = {};

    particles = [];
    playerTrail = [];

    createStars();
    createAsteroids();

    placeTarget();

    document.getElementById("score").textContent = score;

    document.getElementById("hits").textContent = hits;

    document.getElementById("time").textContent = timeElapsed;

    document.getElementById("highScore").textContent = highScore;

    document.getElementById("gameOverMessage").style.display = "none";

    document.getElementById("pauseMessage").style.display = "none";

    document.getElementById("finalScore").textContent = "0";

    document.getElementById("pauseBtn").textContent = "⏸ Pause";

    clearInterval(timerInterval);

    cancelAnimationFrame(animationId);

    // COUNTDOWN

    timerInterval = setInterval(function() {

        if (!gameRunning || isPaused) return;

        timeElapsed--;

        document.getElementById("time").textContent = timeElapsed;

        if (timeElapsed <= 0) {
            endGame();
        }

    }, 1000);

}


// PLACE BLUE TARGET

function placeTarget() {

    let attempts = 0;

    do {

        target.x = Math.random() * 340 + 30;

        target.y = Math.random() * 500 + 50;

        attempts++;

    } while (
        Math.hypot(
            player.x - target.x,
            player.y - target.y
        ) < 100 && attempts < 50
    );

}


// DRAW GALAXY BACKGROUND

function drawBackground() {

    const gradient = ctx.createLinearGradient(
        0, 0, 400, 600
    );

    gradient.addColorStop(0, "#080b2d");

    gradient.addColorStop(0.5, "#17104d");

    gradient.addColorStop(1, "#080b2d");

    ctx.fillStyle = gradient;

    ctx.fillRect(0, 0, 400, 600);


    // NEBULA EFFECT

    const nebula = ctx.createRadialGradient(
        200, 280, 10,
        200, 280, 260
    );

    nebula.addColorStop(0, "rgba(111, 45, 189, 0.35)");

    nebula.addColorStop(1, "rgba(20, 20, 80, 0)");

    ctx.fillStyle = nebula;

    ctx.fillRect(0, 0, 400, 600);


    // STARS

    stars.forEach(star => {

        star.y += star.speed;

        star.alpha += star.twinkle;

        if (star.alpha > 1 || star.alpha < 0.2) {
            star.twinkle *= -1;
        }

        if (star.y > 600) {
            star.y = 0;
            star.x = Math.random() * 400;
        }

        ctx.beginPath();

        ctx.arc(
            star.x,
            star.y,
            star.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;

        ctx.fill();

    });


    drawPlanets();

    drawAsteroids();

}


// DRAW PLANETS

function drawPlanets() {

    // LARGE PURPLE PLANET

    ctx.save();

    ctx.translate(325, 120);

    ctx.rotate(-0.3);

    ctx.strokeStyle = "rgba(150, 120, 255, 0.8)";

    ctx.lineWidth = 5;

    ctx.beginPath();

    ctx.ellipse(0, 0, 48, 13, 0, 0, Math.PI * 2);

    ctx.stroke();

    const planetGradient = ctx.createRadialGradient(
        -12, -15, 2, 0, 0, 38
    );

    planetGradient.addColorStop(0, "#ffb6f9");

    planetGradient.addColorStop(1, "#7838c9");

    ctx.fillStyle = planetGradient;

    ctx.beginPath();

    ctx.arc(0, 0, 34, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();


    // SMALL PLANET

    const smallPlanet = ctx.createRadialGradient(
        40, 240, 2, 55, 255, 35
    );

    smallPlanet.addColorStop(0, "#ffda80");

    smallPlanet.addColorStop(1, "#ed704f");

    ctx.fillStyle = smallPlanet;

    ctx.beginPath();

    ctx.arc(55, 255, 30, 0, Math.PI * 2);

    ctx.fill();

}


// DRAW ASTEROIDS

function drawAsteroids() {

    asteroids.forEach(a => {

        a.y += a.speed;

        a.rotation += 0.01;

        if (a.y > 600) {
            a.y = -20;
            a.x = Math.random() * 400;
        }

        ctx.save();

        ctx.translate(a.x, a.y);

        ctx.rotate(a.rotation);

        ctx.fillStyle = "#7776a8";

        ctx.beginPath();

        ctx.moveTo(-a.radius, -a.radius / 2);

        ctx.lineTo(-a.radius / 3, -a.radius);

        ctx.lineTo(a.radius, -a.radius / 2);

        ctx.lineTo(a.radius / 2, a.radius);

        ctx.lineTo(-a.radius, a.radius / 2);

        ctx.closePath();

        ctx.fill();

        ctx.restore();

    });

}


// DRAW GLOWING BALL

function drawBall(ball, color, glow, highlight) {

    ctx.save();

    ctx.shadowColor = glow;

    ctx.shadowBlur = 20;

    const gradient = ctx.createRadialGradient(
        ball.x - 4,
        ball.y - 5,
        1,
        ball.x,
        ball.y,
        ball.radius
    );

    gradient.addColorStop(0, highlight);

    gradient.addColorStop(1, color);

    ctx.fillStyle = gradient;

    ctx.beginPath();

    ctx.arc(
        ball.x,
        ball.y,
        ball.radius,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();

}


// PLAYER TRAIL

function drawPlayerTrail() {

    playerTrail.push({
        x: player.x,
        y: player.y
    });

    if (playerTrail.length > 10) {
        playerTrail.shift();
    }

    playerTrail.forEach((point, index) => {

        ctx.beginPath();

        ctx.arc(
            point.x,
            point.y,
            3 + index * 0.5,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = `rgba(255, 65, 108, ${index / 15})`;

        ctx.fill();

    });

}


// DRAW PLAYER AND TARGET

function drawBalls() {

    drawPlayerTrail();

    // RED PLAYER

    drawBall(
        player,
        "#ff1744",
        "#ff1744",
        "#ffffff"
    );


    // BLUE TARGET

    const pulse = Math.sin(Date.now() / 150) * 2;

    drawBall(
        {
            x: target.x,
            y: target.y,
            radius: target.radius + pulse
        },
        "#008cff",
        "#00cfff",
        "#ffffff"
    );


    // TARGET RING

    ctx.strokeStyle = "rgba(0, 220, 255, 0.6)";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.arc(
        target.x,
        target.y,
        target.radius + 7 + pulse,
        0,
        Math.PI * 2
    );

    ctx.stroke();

}


// MOVE PLAYER

function updatePlayer() {

    if (
        (keys["ArrowLeft"] || keys["a"] || keys["A"]) &&
        player.x - player.radius > 0
    ) {
        player.x -= player.speed;
    }

    if (
        (keys["ArrowRight"] || keys["d"] || keys["D"]) &&
        player.x + player.radius < canvas.width
    ) {
        player.x += player.speed;
    }

    if (
        (keys["ArrowUp"] || keys["w"] || keys["W"]) &&
        player.y - player.radius > 0
    ) {
        player.y -= player.speed;
    }

    if (
        (keys["ArrowDown"] || keys["s"] || keys["S"]) &&
        player.y + player.radius < canvas.height
    ) {
        player.y += player.speed;
    }

}


// CREATE COLLECTION PARTICLES

function createParticles(x, y) {

    for (let i = 0; i < 24; i++) {

        const angle = Math.random() * Math.PI * 2;

        const speed = Math.random() * 4 + 1;

        particles.push({

            x: x,

            y: y,

            vx: Math.cos(angle) * speed,

            vy: Math.sin(angle) * speed,

            life: 1,

            size: Math.random() * 4 + 2,

            color: Math.random() > 0.5 ? "#00e5ff" : "#ffe066"

        });

    }

}


// DRAW PARTICLES

function drawParticles() {

    particles.forEach((p, index) => {

        p.x += p.vx;

        p.y += p.vy;

        p.life -= 0.025;

        ctx.globalAlpha = Math.max(0, p.life);

        ctx.fillStyle = p.color;

        ctx.shadowColor = p.color;

        ctx.shadowBlur = 10;

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

        ctx.shadowBlur = 0;

        ctx.globalAlpha = 1;

        if (p.life <= 0) {
            particles.splice(index, 1);
        }

    });

}


// CHECK COLLISION

function checkCollision() {

    const distance = Math.hypot(
        player.x - target.x,
        player.y - target.y
    );

    if (distance < player.radius + target.radius) {

        score += 10;

        hits++;

        document.getElementById("score").textContent = score;

        document.getElementById("hits").textContent = hits;

        createParticles(target.x, target.y);

        playSound(500, 0.2);

        // UPDATE HIGH SCORE

        if (score > highScore) {

            highScore = score;

            localStorage.setItem("highScore", highScore);

            document.getElementById("highScore").textContent = highScore;

        }

        placeTarget();

    }

}


// GAME LOOP

function gameLoop() {

    if (!gameRunning || isPaused) return;

    drawBackground();

    updatePlayer();

    checkCollision();

    drawBalls();

    drawParticles();

    animationId = requestAnimationFrame(gameLoop);

}


// START GAME

function startGame() {

    initializeGame();

    initializeAudio();

    startMusic();

    gameLoop();

}


// PAUSE AND RESUME

function togglePause() {

    if (!gameRunning) return;

    isPaused = !isPaused;

    if (isPaused) {

        cancelAnimationFrame(animationId);

        document.getElementById("pauseMessage").style.display = "flex";

        document.getElementById("pauseBtn").textContent = "▶ Resume";

        stopMusic();

    } else {

        document.getElementById("pauseMessage").style.display = "none";

        document.getElementById("pauseBtn").textContent = "⏸ Pause";

        startMusic();

        gameLoop();

    }

}


// END GAME

function endGame() {

    gameRunning = false;

    isPaused = false;

    clearInterval(timerInterval);

    cancelAnimationFrame(animationId);

    stopMusic();

    if (score > highScore) {

        highScore = score;

        localStorage.setItem("highScore", highScore);

    }

    document.getElementById("highScore").textContent = highScore;

    document.getElementById("finalScore").textContent = score;

    let message;

    if (score >= 100) {

        message = "Amazing! You are a Galaxy Superstar! 🌟";

    } else if (score >= 50) {

        message = "Wonderful! Great Space Explorer! 🚀";

    } else {

        message = "Good try! Keep exploring the Galaxy! 💙";

    }

    document.getElementById("resultMessage").textContent = message;

    document.getElementById("gameOverMessage").style.display = "flex";

    playSound(700, 0.4);

}


// RESTART GAME

function restartGame() {

    startGame();

}