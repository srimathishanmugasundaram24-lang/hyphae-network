const GAME_WIDTH = 1000;
const GAME_HEIGHT = 600;
const GAME_ASPECT_RATIO = GAME_WIDTH / GAME_HEIGHT;

let canvas;
let context;
let previousFrameTime = 0;
let isInitialized = false;
let hudElements;
let startButton;
let pauseButton;
let restartButton;
let selectedReflectorIndex = 0;
let activePointerId = null;
let dragOffset = { x: 0, y: 0 };

const reflectorDefaults = [
  { x: 275, y: 365, angle: -0.45, rotationSpeed: 0.35 },
  { x: 725, y: 365, angle: 0.45, rotationSpeed: 0.35 },
  { x: 500, y: 500, angle: -1.1, rotationSpeed: 0.35 }
];
const reflectors = reflectorDefaults.map((reflector) => ({ ...reflector }));
const REFLECTOR_HALF_LENGTH = 42;
const MIN_ROTATION_SPEED = 0;
const MAX_ROTATION_SPEED = 2;
const ROTATION_SPEED_STEP = 0.15;

const gameState = {
  currentLevel: 1,
  score: 0,
  energy: 100,
  timeRemaining: 180,
  isPlaying: false,
  isPaused: false,
  isGameOver: false,
  isLevelComplete: false,
  elapsedTime: 0,
  lightPulse: 0,
  fps: 0,
  fpsFrames: 0,
  fpsWindowStart: null,
  endMessage: ""
};

// Find the game elements, initialize state, and start the animation loop once.
function initializeGame() {
  if (isInitialized) {
    return;
  }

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

  hudElements = {
    currentLevel: document.getElementById("currentLevel"),
    score: document.getElementById("score"),
    energy: document.getElementById("energy"),
    timer: document.getElementById("timer")
  };
  startButton = document.getElementById("startGameButton");
  pauseButton = document.getElementById("pauseButton");
  restartButton = document.getElementById("restartButton");

  if (
    Object.values(hudElements).some((element) => !element) ||
    !startButton ||
    !pauseButton ||
    !restartButton
  ) {
    console.error("One or more game HUD elements or control buttons were not found.");
    return;
  }

  isInitialized = true;
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", pauseGame);
  restartButton.addEventListener("click", restartGame);
  initializeInputHandlers();
  initializeNewGame();
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(gameLoop);
}

// Reset all run-specific values to their starting state.
function initializeNewGame() {
  reflectorDefaults.forEach((reflector, index) => {
    Object.assign(reflectors[index], reflector);
  });
  selectedReflectorIndex = 0;
  activePointerId = null;

  Object.assign(gameState, {
    currentLevel: 1,
    score: 0,
    energy: 100,
    timeRemaining: 180,
    isPlaying: false,
    isPaused: false,
    isGameOver: false,
    isLevelComplete: false,
    endMessage: "",
    elapsedTime: 0
  });

  updateHUD();
}

// Begin a new run or continue one that is currently paused.
function startGame() {
  if (gameState.isGameOver) {
    return;
  }

  if (gameState.isLevelComplete) {
    switchLevel();
    return;
  }

  if (gameState.isPaused) {
    resumeGame();
    return;
  }

  gameState.isPlaying = true;
  updateHUD();
}

// Pause active gameplay. Pressing the same button again resumes the game.
function pauseGame() {
  if (!gameState.isPlaying || gameState.isGameOver || gameState.isLevelComplete) {
    return;
  }

  if (gameState.isPaused) {
    resumeGame();
    return;
  }

  gameState.isPaused = true;
  updateHUD();
}

// Resume gameplay without changing the remaining time.
function resumeGame() {
  if (!gameState.isPlaying || gameState.isGameOver || gameState.isLevelComplete) {
    return;
  }

  gameState.isPaused = false;
  updateHUD();
}

// Reset the game and start again from level one.
function restartGame() {
  initializeNewGame();
  startGame();
}

// Add points to the score and keep the displayed score from going below zero.
function updateScore(points) {
  const scoreChange = Number(points);
  if (!Number.isFinite(scoreChange)) {
    return;
  }

  gameState.score = Math.max(0, gameState.score + scoreChange);
  updateHUD();
}

// Reduce energy and end the run if no energy remains.
function reduceEnergy(amount) {
  const energyLoss = Number(amount);
  if (!Number.isFinite(energyLoss) || energyLoss <= 0) {
    return;
  }

  gameState.energy = Math.max(0, gameState.energy - energyLoss);
  if (gameState.energy === 0) {
    endGame("ENERGY DEPLETED");
    return;
  }

  updateHUD();
}

// Restore energy up to its starting maximum.
function restoreEnergy(amount) {
  const energyGain = Number(amount);
  if (!Number.isFinite(energyGain) || energyGain <= 0 || gameState.isGameOver) {
    return;
  }

  gameState.energy = Math.min(100, gameState.energy + energyGain);
  updateHUD();
}

// Stop active play and display why the run ended.
function endGame(message) {
  gameState.isPlaying = false;
  gameState.isPaused = false;
  gameState.isGameOver = true;
  gameState.endMessage = message;
  updateHUD();
}

// Mark the current level complete so it can be advanced with switchLevel().
function completeLevel() {
  if (!gameState.isPlaying || gameState.isGameOver) {
    return;
  }

  gameState.isPlaying = false;
  gameState.isPaused = false;
  gameState.isLevelComplete = true;
  updateHUD();
}

// Advance to the next level and resume the run.
function switchLevel() {
  if (gameState.isGameOver) {
    return;
  }

  gameState.currentLevel += 1;
  gameState.isLevelComplete = false;
  gameState.isPaused = false;
  gameState.isPlaying = true;
  updateHUD();
}

// Keep all HUD values and the pause button label in sync with gameState.
function updateHUD() {
  if (!hudElements) {
    return;
  }

  hudElements.currentLevel.textContent = String(gameState.currentLevel);
  hudElements.score.textContent = String(gameState.score);
  hudElements.energy.textContent = `${Math.round(gameState.energy)}%`;
  hudElements.timer.textContent = formatTime(gameState.timeRemaining);
  pauseButton.textContent = gameState.isPaused ? "Resume" : "Pause";
}

// Format remaining time as minutes and zero-padded seconds.
function formatTime(secondsRemaining) {
  const totalSeconds = Math.ceil(Math.max(0, secondsRemaining));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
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
  trackGameTimer(deltaTime);
  updateReflectors(deltaTime);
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

// Route keyboard and pointer input through one set of game controls.
function initializeInputHandlers() {
  window.addEventListener("keydown", handleKeyboardInput);
  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerup", finishPointerInteraction);
  canvas.addEventListener("pointercancel", finishPointerInteraction);
  canvas.addEventListener("lostpointercapture", finishPointerInteraction);
}

function handleKeyboardInput(event) {
  const target = event.target;
  if (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable='true']")
  ) {
    return;
  }

  const gameControlKeys = ["ArrowLeft", "ArrowUp", "ArrowDown", "Space"];
  if (gameState.isPlaying && gameControlKeys.includes(event.code)) {
    event.preventDefault();
  }

  if (event.code === "KeyR") {
    if (!event.repeat) {
      restartGame();
    }
    return;
  }

  if (event.code === "Space") {
    if (event.repeat || !gameState.isPlaying || gameState.isGameOver) {
      return;
    }
    if (gameState.isPaused) {
      resumeGame();
    } else {
      pauseGame();
    }
    return;
  }

  if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  const selectedReflector = reflectors[selectedReflectorIndex];
  if (event.code === "ArrowLeft") {
    selectedReflector.angle -= 0.16;
  } else if (event.code === "ArrowUp") {
    selectedReflector.rotationSpeed = Math.min(
      MAX_ROTATION_SPEED,
      selectedReflector.rotationSpeed + ROTATION_SPEED_STEP
    );
  } else if (event.code === "ArrowDown") {
    selectedReflector.rotationSpeed = Math.max(
      MIN_ROTATION_SPEED,
      selectedReflector.rotationSpeed - ROTATION_SPEED_STEP
    );
  }
}

function handlePointerDown(event) {
  const position = getCanvasPosition(event);
  const hitIndex = findReflectorAt(position);
  if (hitIndex === -1) {
    return;
  }

  event.preventDefault();
  selectedReflectorIndex = hitIndex;
  activePointerId = event.pointerId;
  const reflector = reflectors[hitIndex];
  dragOffset = {
    x: reflector.x - position.x,
    y: reflector.y - position.y
  };
  canvas.setPointerCapture(event.pointerId);
}

function handlePointerMove(event) {
  const position = getCanvasPosition(event);
  if (activePointerId === event.pointerId) {
    const reflector = reflectors[selectedReflectorIndex];
    reflector.x = clamp(position.x + dragOffset.x, 40, GAME_WIDTH - 40);
    reflector.y = clamp(position.y + dragOffset.y, 40, GAME_HEIGHT - 40);
    return;
  }

  canvas.style.cursor = findReflectorAt(position) === -1 ? "crosshair" : "pointer";
}

function finishPointerInteraction(event) {
  if (activePointerId !== event.pointerId) {
    return;
  }

  activePointerId = null;
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

function getCanvasPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * GAME_WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * GAME_HEIGHT
  };
}

function findReflectorAt(position) {
  let nearestIndex = -1;
  let nearestDistance = Infinity;

  reflectors.forEach((reflector, index) => {
    const deltaX = position.x - reflector.x;
    const deltaY = position.y - reflector.y;
    const alongReflector =
      deltaX * Math.cos(reflector.angle) + deltaY * Math.sin(reflector.angle);
    const nearestPoint = clamp(alongReflector, -REFLECTOR_HALF_LENGTH, REFLECTOR_HALF_LENGTH);
    const acrossReflector = Math.abs(
      -deltaX * Math.sin(reflector.angle) + deltaY * Math.cos(reflector.angle)
    );
    const distance = Math.hypot(alongReflector - nearestPoint, acrossReflector);

    if (distance <= 20 && distance < nearestDistance) {
      nearestIndex = index;
      nearestDistance = distance;
    }
  });

  return nearestIndex;
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

// Rotate reflectors continuously while gameplay is active.
function updateReflectors(deltaTime) {
  if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  reflectors.forEach((reflector) => {
    reflector.angle += reflector.rotationSpeed * deltaTime;
  });
}

// Decrease the timer only during active, unpaused gameplay.
function trackGameTimer(deltaTime) {
  if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  const previousDisplayTime = formatTime(gameState.timeRemaining);
  gameState.timeRemaining = Math.max(0, gameState.timeRemaining - deltaTime);
  if (formatTime(gameState.timeRemaining) !== previousDisplayTime) {
    updateHUD();
  }

  if (gameState.timeRemaining === 0) {
    endGame("TIME'S UP");
  }
}

// Clear and redraw every visible element for the current frame.
function draw() {
  context.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawBackground();
  drawGlowingLight();
  drawReflectors();
  drawGameTitle();
  drawFpsCounter();
  drawSelectedReflectorStatus();
  drawGameStatus();
}

function drawReflectors() {
  reflectors.forEach((reflector, index) => {
    const isSelected = index === selectedReflectorIndex;
    context.save();
    context.translate(reflector.x, reflector.y);

    if (isSelected) {
      context.beginPath();
      context.arc(0, 0, 31, 0, Math.PI * 2);
      context.strokeStyle = "rgba(255, 224, 135, 0.8)";
      context.lineWidth = 2;
      context.setLineDash([4, 5]);
      context.stroke();
      context.setLineDash([]);
    }

    context.rotate(reflector.angle);
    context.lineCap = "round";
    context.shadowColor = isSelected ? "#ffe087" : "#8fe8bd";
    context.shadowBlur = isSelected ? 18 : 10;
    context.strokeStyle = "#183d32";
    context.lineWidth = 15;
    context.beginPath();
    context.moveTo(-REFLECTOR_HALF_LENGTH, 0);
    context.lineTo(REFLECTOR_HALF_LENGTH, 0);
    context.stroke();

    const mirrorGradient = context.createLinearGradient(
      -REFLECTOR_HALF_LENGTH,
      -5,
      REFLECTOR_HALF_LENGTH,
      5
    );
    mirrorGradient.addColorStop(0, "#9fe9c0");
    mirrorGradient.addColorStop(0.5, isSelected ? "#fff0b0" : "#e4fff0");
    mirrorGradient.addColorStop(1, "#80cda9");
    context.strokeStyle = mirrorGradient;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(-REFLECTOR_HALF_LENGTH, 0);
    context.lineTo(REFLECTOR_HALF_LENGTH, 0);
    context.stroke();

    context.shadowBlur = 0;
    context.beginPath();
    context.arc(0, 0, 5, 0, Math.PI * 2);
    context.fillStyle = isSelected ? "#ffe087" : "#d9ffea";
    context.fill();
    context.restore();
  });
}

function drawSelectedReflectorStatus() {
  const selectedReflector = reflectors[selectedReflectorIndex];
  context.save();
  context.textAlign = "left";
  context.textBaseline = "top";
  context.font = "12px Arial, Helvetica, sans-serif";
  context.fillStyle = "rgba(220, 241, 226, 0.85)";
  context.fillText(
    `REFLECTOR ${selectedReflectorIndex + 1}  |  SPEED ${selectedReflector.rotationSpeed.toFixed(2)}`,
    18,
    16
  );
  context.restore();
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

// Show a clear message when the player is paused, finished, or not yet started.
function drawGameStatus() {
  let title = "";
  let message = "";

  if (gameState.isGameOver) {
    title = "GAME OVER";
    message = `${gameState.endMessage}  |  Press Restart to play again`;
  } else if (gameState.isLevelComplete) {
    title = "LEVEL COMPLETE";
    message = "Advance to the next level to continue";
  } else if (gameState.isPaused) {
    title = "PAUSED";
    message = "Press Resume to continue";
  } else if (!gameState.isPlaying) {
    message = "PRESS START TO BEGIN";
  }

  if (!title && !message) {
    return;
  }

  context.save();
  if (title) {
    context.fillStyle = "rgba(3, 8, 6, 0.68)";
    context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.shadowColor = "rgba(116, 255, 162, 0.7)";
    context.shadowBlur = 20;
    context.fillStyle = "#eaffef";
    context.font = "700 38px Arial, Helvetica, sans-serif";
    context.fillText(title, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 22);
  }

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowBlur = 0;
  context.fillStyle = "rgba(220, 241, 226, 0.9)";
  context.font = "16px Arial, Helvetica, sans-serif";
  context.fillText(message, GAME_WIDTH / 2, title ? GAME_HEIGHT / 2 + 24 : 350);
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

window.addEventListener("DOMContentLoaded", initializeGame, { once: true });
