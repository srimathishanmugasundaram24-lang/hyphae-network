const GAME_WIDTH = 1000;
const GAME_HEIGHT = 600;
const GAME_ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

let canvas;
let context;
let previousFrameTime = 0;

const gameState = {
  elapsedTime: 0,
  lightPulse: 0,
  fps: 0,
  fpsFrames: 0,
  fpsWindowStart: null
};

// Find the canvas, prepare its drawing surface, and start the animation loop.
function initializeGame() {
  canvas = document.getElementById("gameCanvas");

  if (!canvas) {
    console.error('The canvas element with ID "gameCanvas" was not found.');
    return;
  }

  context = canvas.getContext("2d");

  if (!context) {
    console.error("Could not get a 2D rendering context for the canvas.");
    return;
  }

  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(gameLoop);
}

// Keep the display size responsive while preserving the 1000:600 game ratio.
function resizeCanvas() {
  if (!canvas) {
    return;
  }

  const container = canvas.parentElement;
  if (!container) {
    return;
  }

  const containerStyle = window.getComputedStyle(container);
  const horizontalPadding =
    parseFloat(containerStyle.paddingLeft) + parseFloat(containerStyle.paddingRight);
  const availableWidth = container.clientWidth - horizontalPadding;
  const displayWidth = Math.min(GAME_WIDTH, availableWidth);

  canvas.style.width = `${displayWidth}px`;
  canvas.style.height = `${displayWidth / GAME_ASPECT_RATIO}px`;
}

// Update the intro animation and average frame rate once per second.
function update(deltaTime, timestamp) {
  gameState.elapsedTime += deltaTime;
  gameState.lightPulse = Math.sin(gameState.elapsedTime * 2.2);
  gameState.fpsFrames += 1;

  if (gameState.fpsWindowStart === null) {
    gameState.fpsWindowStart = timestamp;
  }

  const fpsWindowDuration = timestamp - gameState.fpsWindowStart;
  if (fpsWindowDuration >= 1000) {
    gameState.fps = Math.round((gameState.fpsFrames * 1000) / fpsWindowDuration);
    gameState.fpsFrames = 0;
    gameState.fpsWindowStart = timestamp;
  }
}

// Clear and redraw every visible element for the current frame.
function draw() {
  context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawGlowingLight();
  drawGameTitle();
  drawFpsCounter();
}

// Paint a dark forest floor with softly glowing fungal threads.
function drawBackground() {
  const background = context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  background.addColorStop(0, "#111b17");
  background.addColorStop(0.62, "#101812");
  background.addColorStop(1, "#080d0b");
  context.fillStyle = background;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const ambientGlow = context.createRadialGradient(500, 300, 30, 500, 300, 470);
  ambientGlow.addColorStop(0, "rgba(49, 102, 66, 0.18)");
  ambientGlow.addColorStop(1, "rgba(6, 10, 8, 0)");
  context.fillStyle = ambientGlow;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawHyphaeNetwork();
}

// Draw a few branching lines as a subtle hint of the underground network.
function drawHyphaeNetwork() {
  const networkGlow = 0.42 + (gameState.lightPulse + 1) * 0.08;
  const threadColor = context.createLinearGradient(0, 270, GAME_WIDTH, 460);
  threadColor.addColorStop(0, "rgba(95, 211, 135, 0.08)");
  threadColor.addColorStop(0.5, `rgba(125, 231, 153, ${networkGlow * 0.32})`);
  threadColor.addColorStop(1, "rgba(173, 112, 220, 0.12)");

  context.save();
  context.beginPath();
  context.moveTo(0, 405);
  context.bezierCurveTo(180, 388, 190, 325, 360, 370);
  context.bezierCurveTo(515, 410, 575, 330, 715, 365);
  context.bezierCurveTo(840, 395, 900, 335, 1000, 350);
  context.moveTo(175, 383);
  context.quadraticCurveTo(218, 312, 280, 298);
  context.moveTo(565, 374);
  context.quadraticCurveTo(615, 300, 690, 292);
  context.moveTo(820, 378);
  context.quadraticCurveTo(860, 445, 930, 455);
  context.strokeStyle = threadColor;
  context.lineWidth = 2;
  context.lineCap = "round";
  context.shadowColor = "#6bdc91";
  context.shadowBlur = 12;
  context.stroke();
  context.restore();
}

// Add a slowly pulsing pool of light to the center of the scene.
function drawGlowingLight() {
  const radius = 96 + gameState.lightPulse * 8;
  const light = context.createRadialGradient(500, 390, 2, 500, 390, radius);
  light.addColorStop(0, "rgba(187, 255, 197, 0.82)");
  light.addColorStop(0.12, "rgba(104, 239, 151, 0.34)");
  light.addColorStop(0.48, "rgba(66, 194, 117, 0.1)");
  light.addColorStop(1, "rgba(66, 194, 117, 0)");

  context.fillStyle = light;
  context.fillRect(500 - radius, 390 - radius, radius * 2, radius * 2);

  context.save();
  context.beginPath();
  context.arc(500, 390, 3 + gameState.lightPulse * 0.5, 0, Math.PI * 2);
  context.fillStyle = "#d8ffe0";
  context.shadowColor = "#91ffad";
  context.shadowBlur = 18;
  context.fill();
  context.restore();
}

// Display the game name and its subtitle on the canvas.
function drawGameTitle() {
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = "rgba(116, 255, 162, 0.72)";
  context.shadowBlur = 22;
  context.fillStyle = "#eaffef";
  context.font = "700 36px Arial, Helvetica, sans-serif";
  context.fillText("HYPHAE NETWORK", GAME_WIDTH / 2, 218);
  context.font = "700 27px Arial, Helvetica, sans-serif";
  context.fillText("CATOPTRIC", GAME_WIDTH / 2, 263);

  context.shadowBlur = 0;
  context.fillStyle = "rgba(196, 224, 204, 0.78)";
  context.font = "14px Arial, Helvetica, sans-serif";
  context.letterSpacing = "3px";
  context.fillText("ILLUMINATE THE UNDERGROUND", GAME_WIDTH / 2, 302);
  context.restore();
}

// Show the rolling FPS estimate in the top-right corner.
function drawFpsCounter() {
  context.save();
  context.textAlign = "right";
  context.textBaseline = "top";
  context.font = "12px Arial, Helvetica, sans-serif";
  context.fillStyle = "rgba(218, 245, 225, 0.76)";
  context.fillText(`FPS: ${gameState.fps || "--"}`, GAME_WIDTH - 18, 16);
  context.restore();
}

// Advance the animation using requestAnimationFrame's browser timestamp.
function gameLoop(timestamp) {
  const deltaTime = previousFrameTime === 0
    ? 0
    : Math.min((timestamp - previousFrameTime) / 1000, 0.1);
  previousFrameTime = timestamp;

  update(deltaTime, timestamp);
  draw();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", initializeGame);
