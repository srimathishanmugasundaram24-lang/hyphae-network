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
let touchRotateLeftButton;
let touchRotateRightButton;
let selectedReflectorIndex = 0;
let activePointerId = null;
let dragOffset = { x: 0, y: 0 };
let sunbeamRays = [];
let powerUpItems = [];
let powerUpParticles = [];
let powerUpMessageTimer = 0;
let activePowerUpHudSignature = null;
let gameContainer;
let levelSelectOverlay;
let levelCompleteOverlay;
let pauseOverlay;
let resumePauseButton;
let restartLevelButton;
let pauseSettingsButton;
let pauseMainMenuButton;
let gameOverOverlay;
let gameOverReason;
let gameOverScore;
let gameOverCompletedLevels;
let playAgainButton;
let gameOverMainMenuButton;
let gameOverLeaderboardButton;
let levelGrid;
let levelCompleteTitle;
let levelCompleteMessage;
let levelSelectButton;
let closeLevelSelectButton;
let nextLevelButton;
let levelCompleteSelectButton;
let musicToggleButton;
let soundToggleButton;
let settingsButton;
let settingsOverlay;
let settingsBackButton;
let resetProgressButton;
let howToPlayButton;
let tutorialOverlay;
let tutorialLessons;
let tutorialProgress;
let tutorialProgressBar;
let tutorialStepCounter;
let tutorialPreviousButton;
let tutorialNextButton;
let tutorialSkipButton;
let tutorialSteps = [];
let musicVolumeInput;
let musicVolumeValue;
let soundEffectsVolumeInput;
let soundEffectsVolumeValue;
let fullscreenInput;
let brightnessInput;
let brightnessValue;
let settingsStatus;
let achievementsButton;
let achievementsOverlay;
let achievementsBackButton;
let achievementSummary;
let achievementProgressSummary;
let achievementGrid;
let leaderboardButton;
let leaderboardOverlay;
let leaderboardForm;
let leaderboardNameInput;
let leaderboardStatus;
let leaderboardCurrentPosition;
let leaderboardList;
let leaderboardEmpty;
let clearLeaderboardButton;
let leaderboardBackButton;
let activePowerUpsList;
let powerUpAnnouncement;
let achievementPopup;
let achievementPopupBadge;
let achievementPopupTitle;
let achievementPopupDescription;
let achievementPopupReward;
let achievementPopupDismiss;
let resumeAfterLevelSelect = false;
let resumeAfterMenuPanel = false;
let menuPanelReturnOverlay = null;
let tutorialCurrentStep = 0;
let achievementPopupQueue = [];
let achievementPopupTimer;

function loadAudioSettings() {
  try {
    const savedSettings = JSON.parse(
      window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY) || "null"
    );
    return {
      music: typeof savedSettings?.music === "boolean" ? savedSettings.music : true,
      soundEffects:
        typeof savedSettings?.soundEffects === "boolean" ? savedSettings.soundEffects : true,
      musicVolume: readSettingPercent(savedSettings?.musicVolume, 55),
      soundEffectsVolume: readSettingPercent(savedSettings?.soundEffectsVolume, 65),
      brightness: readSettingPercent(savedSettings?.brightness, 100, 50, 150),
      fullscreen: typeof savedSettings?.fullscreen === "boolean" ? savedSettings.fullscreen : false
    };
  } catch (error) {
    console.warn("Could not load saved game settings from localStorage.", error);
    return {
      music: true,
      soundEffects: true,
      musicVolume: 55,
      soundEffectsVolume: 65,
      brightness: 100,
      fullscreen: false
    };
  }
}

function readSettingPercent(value, fallback, minimum = 0, maximum = 100) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.round(Math.min(maximum, Math.max(minimum, value)));
}

function saveAudioSettings() {
  try {
    window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(audioSettings));
  } catch (error) {
    console.warn("Could not save game settings to localStorage.", error);
  }
}

function renderAudioControls() {
  musicToggleButton.textContent = `Music: ${audioSettings.music ? "ON" : "OFF"}`;
  musicToggleButton.setAttribute("aria-pressed", String(audioSettings.music));
  soundToggleButton.textContent = `Sound Effects: ${audioSettings.soundEffects ? "ON" : "OFF"}`;
  soundToggleButton.setAttribute("aria-pressed", String(audioSettings.soundEffects));
}

function renderSettingsControls() {
  musicVolumeInput.value = String(audioSettings.musicVolume);
  musicVolumeValue.value = `${audioSettings.musicVolume}%`;
  musicVolumeValue.textContent = `${audioSettings.musicVolume}%`;
  soundEffectsVolumeInput.value = String(audioSettings.soundEffectsVolume);
  soundEffectsVolumeValue.value = `${audioSettings.soundEffectsVolume}%`;
  soundEffectsVolumeValue.textContent = `${audioSettings.soundEffectsVolume}%`;
  fullscreenInput.checked = Boolean(document.fullscreenElement);
  brightnessInput.value = String(audioSettings.brightness);
  brightnessValue.value = `${audioSettings.brightness}%`;
  brightnessValue.textContent = `${audioSettings.brightness}%`;
}

function toggleMusic() {
  audioSettings.music = !audioSettings.music;
  saveAudioSettings();
  renderAudioControls();
  if (audioSettings.music) {
    activateAudio();
  } else {
    stopBackgroundMusic();
  }
  applyMusicVolume();
}

function toggleSoundEffects() {
  audioSettings.soundEffects = !audioSettings.soundEffects;
  saveAudioSettings();
  renderAudioControls();
  applySoundEffectsVolume();
  if (!audioSettings.soundEffects) {
    stopSoundEffects();
    resetMusicDuck();
  }
}

function applyMusicVolume(timeConstant = 0.05) {
  if (!audioContext || !musicGain) {
    return;
  }
  const now = audioContext.currentTime;
  const volume = audioSettings.music
    ? 0.16 * (audioSettings.musicVolume / 100) * musicDuckLevel
    : 0;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setTargetAtTime(volume, now, timeConstant);
}

function applySoundEffectsVolume() {
  if (!audioContext || !effectsGain) {
    return;
  }
  const now = audioContext.currentTime;
  const volume = audioSettings.soundEffects ? audioSettings.soundEffectsVolume / 100 : 0;
  effectsGain.gain.cancelScheduledValues(now);
  effectsGain.gain.setTargetAtTime(volume, now, 0.04);
}

function resetMusicDuck() {
  if (musicDuckTimeout !== undefined) {
    window.clearTimeout(musicDuckTimeout);
    musicDuckTimeout = undefined;
  }
  musicDuckLevel = 1;
  applyMusicVolume();
}

function updateMusicVolumeSetting() {
  audioSettings.musicVolume = Number(musicVolumeInput.value);
  musicVolumeValue.value = `${audioSettings.musicVolume}%`;
  musicVolumeValue.textContent = `${audioSettings.musicVolume}%`;
  saveAudioSettings();
  applyMusicVolume();
}

function updateSoundEffectsVolumeSetting() {
  audioSettings.soundEffectsVolume = Number(soundEffectsVolumeInput.value);
  soundEffectsVolumeValue.value = `${audioSettings.soundEffectsVolume}%`;
  soundEffectsVolumeValue.textContent = `${audioSettings.soundEffectsVolume}%`;
  saveAudioSettings();
  applySoundEffectsVolume();
}

function updateBrightnessSetting() {
  audioSettings.brightness = Number(brightnessInput.value);
  brightnessValue.value = `${audioSettings.brightness}%`;
  brightnessValue.textContent = `${audioSettings.brightness}%`;
  saveAudioSettings();
  applyGameBrightness();
}

function applyGameBrightness() {
  if (canvas) {
    canvas.style.filter = `brightness(${audioSettings.brightness / 100})`;
  }
}

async function setFullscreen(enabled) {
  if (Boolean(document.fullscreenElement) === enabled) {
    synchronizeFullscreenSetting();
    return;
  }

  try {
    if (enabled) {
      if (typeof document.documentElement.requestFullscreen !== "function") {
        throw new Error("Fullscreen is not supported by this browser.");
      }
      await document.documentElement.requestFullscreen();
    } else {
      if (typeof document.exitFullscreen !== "function") {
        throw new Error("Exiting fullscreen is not supported by this browser.");
      }
      await document.exitFullscreen();
    }
  } catch (error) {
    console.warn("Could not change fullscreen mode.", error);
    synchronizeFullscreenSetting();
  }
}

function synchronizeFullscreenSetting() {
  audioSettings.fullscreen = Boolean(document.fullscreenElement);
  saveAudioSettings();
  if (fullscreenInput) {
    renderSettingsControls();
  }
}

function openMenuPanel(panel) {
  menuPanelReturnOverlay = !pauseOverlay.hidden
    ? "pause"
    : !levelSelectOverlay.hidden
      ? "levelSelect"
      : !levelCompleteOverlay.hidden
        ? "levelComplete"
        : !gameOverOverlay.hidden
          ? "gameOver"
          : null;
  resumeAfterMenuPanel =
    gameState.isPlaying && !gameState.isPaused && menuPanelReturnOverlay === null;
  if (resumeAfterMenuPanel) {
    gameState.isPaused = true;
  }
  const backLabel =
    menuPanelReturnOverlay === "pause"
      ? "Back to Pause Menu"
      : menuPanelReturnOverlay === "levelSelect"
        ? "Back to Level Select"
        : menuPanelReturnOverlay === "levelComplete"
          ? "Back to Level Complete"
          : menuPanelReturnOverlay === "gameOver"
            ? "Back to Game Over"
            : "Back to Main Menu";
  settingsBackButton.textContent = backLabel;
  achievementsBackButton.textContent = backLabel;
  leaderboardBackButton.textContent = backLabel;
  pauseOverlay.hidden = true;
  levelSelectOverlay.hidden = true;
  levelCompleteOverlay.hidden = true;
  gameOverOverlay.hidden = true;
  tutorialOverlay.hidden = panel !== tutorialOverlay;
  settingsOverlay.hidden = panel !== settingsOverlay;
  achievementsOverlay.hidden = panel !== achievementsOverlay;
  leaderboardOverlay.hidden = panel !== leaderboardOverlay;
  if (panel === settingsOverlay) {
    settingsStatus.textContent = "";
    renderSettingsControls();
    settingsBackButton.focus();
  } else if (panel === achievementsOverlay) {
    renderAchievements();
    achievementsBackButton.focus();
  } else if (panel === leaderboardOverlay) {
    leaderboardNameInput.value = leaderboardPlayerName;
    renderLeaderboard();
    leaderboardNameInput.focus();
  } else {
    renderTutorialStep();
    tutorialNextButton.focus();
  }
  panel.hidden = false;
  updateHUD();
}

function closeMenuPanel(panel, returnButton) {
  panel.hidden = true;
  const returningToPause = menuPanelReturnOverlay === "pause";
  const returningToGameOver = menuPanelReturnOverlay === "gameOver";
  if (returningToPause) {
    pauseOverlay.hidden = false;
  } else if (menuPanelReturnOverlay === "levelSelect") {
    levelSelectOverlay.hidden = false;
  } else if (menuPanelReturnOverlay === "levelComplete") {
    levelCompleteOverlay.hidden = false;
  } else if (returningToGameOver) {
    gameOverOverlay.hidden = false;
  } else if (resumeAfterMenuPanel) {
    gameState.isPaused = false;
  }
  menuPanelReturnOverlay = null;
  resumeAfterMenuPanel = false;
  if (returningToPause) {
    resumePauseButton.focus();
  } else if (returningToGameOver) {
    gameOverLeaderboardButton.focus();
  } else {
    returnButton.focus();
  }
  updateHUD();
}

function openSettings() {
  openMenuPanel(settingsOverlay);
}

function closeSettings() {
  closeMenuPanel(settingsOverlay, settingsButton);
}

function openAchievements() {
  openMenuPanel(achievementsOverlay);
}

function closeAchievements() {
  closeMenuPanel(achievementsOverlay, achievementsButton);
}

function openLeaderboard() {
  openMenuPanel(leaderboardOverlay);
}

function closeLeaderboard() {
  closeMenuPanel(leaderboardOverlay, leaderboardButton);
}

function openTutorial() {
  tutorialCurrentStep = 0;
  openMenuPanel(tutorialOverlay);
}

function renderTutorialStep() {
  tutorialLessons.scrollTop = 0;
  tutorialSteps.forEach((step, index) => {
    step.hidden = index !== tutorialCurrentStep;
  });

  const isCompleteStep = tutorialCurrentStep === tutorialSteps.length - 1;
  const progress = tutorialCurrentStep + 1;
  tutorialStepCounter.textContent = isCompleteStep
    ? "Field guide complete"
    : `Step ${progress} of ${tutorialSteps.length - 1}`;
  tutorialProgress.setAttribute("aria-valuemax", String(tutorialSteps.length));
  tutorialProgress.setAttribute("aria-valuenow", String(progress));
  tutorialProgressBar.style.width = `${(progress / tutorialSteps.length) * 100}%`;
  tutorialPreviousButton.disabled = tutorialCurrentStep === 0;
  tutorialNextButton.textContent = isCompleteStep ? "Start Playing" : "Next";
  tutorialSkipButton.hidden = isCompleteStep;
}

function advanceTutorial() {
  if (tutorialCurrentStep === tutorialSteps.length - 1) {
    closeTutorial();
    return;
  }

  tutorialCurrentStep += 1;
  renderTutorialStep();
}

function goBackInTutorial() {
  if (tutorialCurrentStep === 0) {
    return;
  }

  tutorialCurrentStep -= 1;
  renderTutorialStep();
}

function skipTutorial() {
  closeTutorial();
}

function closeTutorial() {
  closeMenuPanel(tutorialOverlay, howToPlayButton);
}

function resetGameProgress() {
  if (
    !window.confirm(
      "Reset unlocked levels, achievements, and the current run? Your audio and display settings will be kept."
    )
  ) {
    return;
  }

  maxUnlockedLevel = 1;
  saveUnlockedLevel();
  achievementProgress = {
    unlockedIds: [],
    completedLevels: [],
    totalEnergyCollected: 0
  };
  saveAchievementProgress();
  renderLevelSelect();
  renderAchievements();
  menuPanelReturnOverlay = null;
  resumeAfterMenuPanel = false;
  clearAchievementPopups();
  initializeNewGame(1);
  settingsStatus.textContent = "Progress reset. Your settings have been kept.";
}

function renderAchievements() {
  if (!achievementGrid) {
    return;
  }

  const unlocked = new Set(achievementProgress.unlockedIds);
  const totalStars = ACHIEVEMENTS.reduce(
    (total, achievement) => total + (unlocked.has(achievement.id) ? achievement.reward.stars : 0),
    0
  );
  achievementSummary.textContent =
    `${unlocked.size} / ${ACHIEVEMENTS.length} unlocked  ·  ⭐ ${totalStars} stars`;
  achievementProgressSummary.textContent =
    `${achievementProgress.completedLevels.length} unique chambers completed  ·  ` +
    `${Math.floor(achievementProgress.totalEnergyCollected)} energy restored`;
  achievementGrid.replaceChildren();

  ACHIEVEMENTS.forEach((achievement) => {
    const isUnlocked = unlocked.has(achievement.id);
    const card = document.createElement("article");
    card.className = `achievement-card ${isUnlocked ? "unlocked" : "locked"}`;

    const badge = document.createElement("span");
    badge.className = "achievement-card-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = isUnlocked ? achievement.badge : "🔒";

    const copy = document.createElement("div");
    copy.className = "achievement-card-copy";
    const title = document.createElement("h3");
    title.textContent = achievement.name;
    const description = document.createElement("p");
    description.className = "achievement-card-description";
    description.textContent = achievement.description;
    const status = document.createElement("p");
    status.className = "achievement-card-status";
    status.textContent = isUnlocked ? "UNLOCKED" : "LOCKED";
    const reward = document.createElement("p");
    reward.className = "achievement-card-reward";
    reward.textContent =
      `⭐ ${achievement.reward.stars}  ·  +${achievement.reward.bonusPoints} bonus points`;
    copy.append(title, description, status, reward);
    card.append(badge, copy);
    achievementGrid.appendChild(card);
  });
}

function saveAchievementProgress() {
  try {
    window.localStorage.setItem(
      ACHIEVEMENT_PROGRESS_STORAGE_KEY,
      JSON.stringify(achievementProgress)
    );
  } catch (error) {
    console.warn("Could not save achievement progress to localStorage.", error);
  }
}

function awardAchievement(achievementId) {
  const achievement = ACHIEVEMENTS.find((item) => item.id === achievementId);
  if (!achievement || achievementProgress.unlockedIds.includes(achievementId)) {
    return false;
  }

  achievementProgress.unlockedIds.push(achievementId);
  gameState.score += achievement.reward.bonusPoints;
  saveAchievementProgress();
  updateHUD();
  queueAchievementPopup(achievement);
  if (!achievementsOverlay.hidden) {
    renderAchievements();
  }
  if (achievementId !== "score_sprout" && gameState.score >= 500) {
    awardAchievement("score_sprout");
  }
  return true;
}

function queueAchievementPopup(achievement) {
  achievementPopupQueue.push(achievement);
  if (achievementPopupTimer === undefined) {
    showNextAchievementPopup();
  }
}

function showNextAchievementPopup() {
  if (achievementPopupQueue.length === 0) {
    achievementPopup.hidden = true;
    achievementPopup.classList.remove("achievement-popup-visible");
    achievementPopupTimer = undefined;
    return;
  }

  const achievement = achievementPopupQueue.shift();
  achievementPopupBadge.textContent = achievement.badge;
  achievementPopupTitle.textContent = achievement.name;
  achievementPopupDescription.textContent = achievement.description;
  achievementPopupReward.textContent =
    `⭐ ${achievement.reward.stars}  ·  +${achievement.reward.bonusPoints} bonus points`;
  achievementPopup.hidden = false;
  achievementPopup.classList.remove("achievement-popup-visible");
  void achievementPopup.offsetWidth;
  achievementPopup.classList.add("achievement-popup-visible");
  achievementPopupTimer = window.setTimeout(() => {
    achievementPopup.hidden = true;
    showNextAchievementPopup();
  }, 4200);
}

function dismissAchievementPopup() {
  if (achievementPopupTimer !== undefined) {
    window.clearTimeout(achievementPopupTimer);
    achievementPopupTimer = undefined;
  }
  achievementPopup.hidden = true;
  showNextAchievementPopup();
}

function clearAchievementPopups() {
  achievementPopupQueue = [];
  if (achievementPopupTimer !== undefined) {
    window.clearTimeout(achievementPopupTimer);
    achievementPopupTimer = undefined;
  }
  if (achievementPopup) {
    achievementPopup.hidden = true;
    achievementPopup.classList.remove("achievement-popup-visible");
  }
}

function ensureAudioContext() {
  if (audioContext) {
    return true;
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    if (!audioUnavailableWarningShown) {
      console.warn("Web Audio is not available; game audio is disabled.");
      audioUnavailableWarningShown = true;
    }
    return false;
  }

  try {
    audioContext = new AudioContextConstructor();
    musicGain = audioContext.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(audioContext.destination);
    effectsGain = audioContext.createGain();
    effectsGain.gain.value = audioSettings.soundEffects
      ? audioSettings.soundEffectsVolume / 100
      : 0;
    effectsGain.connect(audioContext.destination);
    return true;
  } catch (error) {
    console.warn("Could not initialize game audio.", error);
    return false;
  }
}

function activateAudio() {
  if (!ensureAudioContext()) {
    return;
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().then(() => {
      if (audioSettings.music) {
        startBackgroundMusic();
      }
    }).catch((error) => {
      console.warn("Could not resume game audio.", error);
    });
  } else if (audioSettings.music) {
    startBackgroundMusic();
  }
}

function startBackgroundMusic() {
  if (!audioSettings.music || !audioContext || musicScheduler !== undefined) {
    return;
  }

  const now = audioContext.currentTime;
  applyMusicVolume(0.08);
  musicNextNoteTime = now + 0.05;
  musicScheduler = window.setInterval(scheduleMusicNotes, 100);
  scheduleMusicNotes();
}

function scheduleMusicNotes() {
  if (!audioContext || !audioSettings.music || !musicGain) {
    return;
  }

  while (musicNextNoteTime < audioContext.currentTime + 0.2) {
    const frequency = MUSIC_SEQUENCE[musicNoteIndex % MUSIC_SEQUENCE.length];
    const oscillator = audioContext.createOscillator();
    const noteGain = audioContext.createGain();
    const noteStart = musicNextNoteTime;
    const noteEnd = noteStart + MUSIC_NOTE_DURATION;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    noteGain.gain.setValueAtTime(0.0001, noteStart);
    noteGain.gain.linearRampToValueAtTime(0.22, noteStart + 0.06);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
    oscillator.connect(noteGain);
    noteGain.connect(musicGain);
    oscillator.start(noteStart);
    oscillator.stop(noteEnd + 0.02);
    musicNextNoteTime = noteEnd;
    musicNoteIndex += 1;
  }
}

function stopBackgroundMusic() {
  if (musicScheduler !== undefined) {
    window.clearInterval(musicScheduler);
    musicScheduler = undefined;
  }

  applyMusicVolume(0.025);
}

function stopSoundEffects() {
  if (!audioContext) {
    return;
  }

  const now = audioContext.currentTime;
  activeSoundEffectVoices.forEach(({ oscillator, gain }) => {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.025);
    oscillator.stop(now + 0.03);
  });
  activeSoundEffectVoices = [];
}

function playSoundEffect(effectName) {
  if (!audioSettings.soundEffects || !SOUND_EFFECTS[effectName] || !ensureAudioContext()) {
    return;
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.warn("Could not resume game audio.", error);
    });
  }

  stopSoundEffects();
  const effectNotes = SOUND_EFFECTS[effectName];
  if (audioSettings.music && musicScheduler !== undefined && musicGain) {
    const effectEnd = Math.max(...effectNotes.map(({ offset, duration }) => offset + duration));
    musicDuckLevel = 0.34;
    applyMusicVolume(0.025);
    if (musicDuckTimeout !== undefined) {
      window.clearTimeout(musicDuckTimeout);
    }
    musicDuckTimeout = window.setTimeout(resetMusicDuck, (effectEnd + 0.04) * 1000);
  }

  effectNotes.forEach(({ frequency, offset, duration }) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const noteStart = audioContext.currentTime + offset;
    const noteEnd = noteStart + duration;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.linearRampToValueAtTime(0.13, noteStart + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
    oscillator.connect(gain);
    gain.connect(effectsGain);
    oscillator.onended = () => {
      activeSoundEffectVoices = activeSoundEffectVoices.filter(
        (voice) => voice.oscillator !== oscillator
      );
    };
    oscillator.start(noteStart);
    oscillator.stop(noteEnd + 0.02);
    activeSoundEffectVoices.push({ oscillator, gain });
  });
}

const reflectorDefaults = [
  { x: 275, y: 365, angle: -0.45, rotationSpeed: 0.35, material: "gold" },
  { x: 725, y: 365, angle: 0.45, rotationSpeed: 0.35, material: "silver" },
  { x: 500, y: 500, angle: -1.1, rotationSpeed: 0.35, material: "gold" }
];
const LEVEL_CONFIGS = [
  {
    name: "Lumen Hollow",
    timeLimit: 180,
    receiverChargeDuration: 1.6,
    powerUps: [
      { x: 145, y: 190, type: "energyBoost" },
      { x: 865, y: 420, type: "lightAmplifier" }
    ],
    reflectors: [
      { x: 275, y: 365, angle: -0.45 },
      { x: 725, y: 365, angle: 0.45 },
      { x: 500, y: 500, angle: -1.1 }
    ],
    obstaclePositions: [
      [342, 286], [408, 211], [369, 159], [598, 252], [744, 233], [779, 302], [562, 166]
    ]
  },
  {
    name: "Mushroom Maze",
    timeLimit: 170,
    receiverChargeDuration: 1.8,
    powerUps: [
      { x: 145, y: 185, type: "timeFreeze" },
      { x: 860, y: 430, type: "shield" }
    ],
    reflectors: [
      { x: 250, y: 340, angle: -0.6 },
      { x: 745, y: 350, angle: 0.55 },
      { x: 500, y: 488, angle: -1.05 }
    ],
    obstaclePositions: [
      [330, 260], [430, 220], [380, 173], [615, 250], [760, 208], [800, 290], [570, 178]
    ]
  },
  {
    name: "Crystal Crossing",
    timeLimit: 160,
    receiverChargeDuration: 2,
    powerUps: [
      { x: 150, y: 430, type: "energyBoost" },
      { x: 860, y: 180, type: "timeFreeze" }
    ],
    reflectors: [
      { x: 300, y: 345, angle: -0.25 },
      { x: 705, y: 390, angle: 0.7 },
      { x: 520, y: 470, angle: -1.4 }
    ],
    obstaclePositions: [
      [360, 275], [445, 245], [400, 190], [610, 225], [735, 255], [790, 285], [565, 145]
    ]
  },
  {
    name: "Sporewild Depths",
    timeLimit: 150,
    receiverChargeDuration: 2.2,
    powerUps: [
      { x: 145, y: 185, type: "lightAmplifier" },
      { x: 860, y: 425, type: "shield" }
    ],
    reflectors: [
      { x: 235, y: 385, angle: -0.85 },
      { x: 760, y: 325, angle: 0.35 },
      { x: 495, y: 495, angle: -1.3 }
    ],
    obstaclePositions: [
      [320, 290], [430, 200], [365, 205], [625, 270], [770, 220], [825, 320], [590, 160]
    ]
  },
  {
    name: "Heart of the Network",
    timeLimit: 140,
    receiverChargeDuration: 2.4,
    powerUps: [
      { x: 150, y: 190, type: "energyBoost" },
      { x: 860, y: 420, type: "shield" }
    ],
    reflectors: [
      { x: 320, y: 350, angle: -0.2 },
      { x: 685, y: 370, angle: 0.85 },
      { x: 510, y: 470, angle: -1.6 }
    ],
    obstaclePositions: [
      [355, 260], [465, 205], [410, 165], [630, 245], [755, 250], [800, 280], [570, 190]
    ]
  }
];
const POWER_UP_DEFINITIONS = {
  energyBoost: { name: "Energy Boost", symbol: "✚", color: "#53dca3", duration: 0 },
  lightAmplifier: { name: "Light Amplifier", symbol: "☀", color: "#ffd15f", duration: 12 },
  timeFreeze: { name: "Time Freeze", symbol: "❄", color: "#66d9ff", duration: 8 },
  shield: { name: "Shield", symbol: "⬡", color: "#c184ff", duration: 10 }
};
const ACTIVE_POWER_UP_TYPES = ["lightAmplifier", "timeFreeze", "shield"];
const activePowerUps = { lightAmplifier: 0, timeFreeze: 0, shield: 0 };
const POWER_UP_PICKUP_RADIUS = 50;
const ENERGY_BOOST_AMOUNT = 20;
const POWER_UP_MESSAGE_DURATION = 3;
const LEVEL_ENVIRONMENTS = [
  {
    sky: ["#4da9db", "#8de9db", "#b8f1b1"],
    ceiling: ["#384b82", "#5666a0"],
    farHill: ["#5bc89b", "#339879"],
    ground: ["#49bd75", "#25845d"],
    groundEdge: "#b5f27d",
    mushrooms: [
      ["#ff79b8", "#ff8dcc"], ["#ffd35f", "#fff18a"], ["#a978f5", "#c5a0ff"],
      ["#54d8e6", "#9ffff1"], ["#ff8d72", "#ffd080"]
    ]
  },
  {
    sky: ["#496fc9", "#9a9ceb", "#f3c6e8"],
    ceiling: ["#352f72", "#645eaa"],
    farHill: ["#6992ca", "#4f6da9"],
    ground: ["#796dc1", "#4c478e"],
    groundEdge: "#c7a6ff",
    mushrooms: [
      ["#65d6dc", "#a4f6ff"], ["#f59aba", "#ffd0dd"], ["#b2a1ff", "#d9d2ff"],
      ["#ffce72", "#fff0a8"], ["#71c6ff", "#b7e7ff"]
    ]
  },
  {
    sky: ["#236d9e", "#55c4d2", "#b4edcf"],
    ceiling: ["#20375f", "#385d83"],
    farHill: ["#64baa8", "#378a83"],
    ground: ["#347c83", "#245b70"],
    groundEdge: "#9bedc4",
    mushrooms: [
      ["#ff9b73", "#ffd19b"], ["#5fd7be", "#a8ffe1"], ["#d18bff", "#e7c7ff"],
      ["#73c9ff", "#b5eaff"], ["#ff8eb2", "#ffd1e1"]
    ]
  },
  {
    sky: ["#375d81", "#6d9e8d", "#d3c683"],
    ceiling: ["#303f6e", "#4f6481"],
    farHill: ["#52a47e", "#348566"],
    ground: ["#427d5d", "#225849"],
    groundEdge: "#c8ed76",
    mushrooms: [
      ["#f487b4", "#ffc4d8"], ["#f3bf62", "#ffed9b"], ["#a681e8", "#d5baff"],
      ["#70d6b1", "#b7ffda"], ["#ff9a70", "#ffd09c"]
    ]
  },
  {
    sky: ["#564384", "#9b76bb", "#f4bca7"],
    ceiling: ["#352e63", "#604878"],
    farHill: ["#9174ad", "#5d6386"],
    ground: ["#7b5d87", "#423b69"],
    groundEdge: "#e8a7b6",
    mushrooms: [
      ["#ff87c1", "#ffc4e1"], ["#ffd36a", "#fff0aa"], ["#9b8cff", "#d0c6ff"],
      ["#67dfd0", "#b5fff0"], ["#ff9d8b", "#ffd2ba"]
    ]
  }
];
const LEVEL_PROGRESS_STORAGE_KEY = "hyphaeNetworkCatoptric.maxUnlockedLevel";
const AUDIO_SETTINGS_STORAGE_KEY = "hyphaeNetworkCatoptric.audioSettings";
const ACHIEVEMENT_PROGRESS_STORAGE_KEY = "hyphaeNetworkCatoptric.achievements";
const LEADERBOARD_STORAGE_KEY = "hyphaeNetworkCatoptric.localLeaderboard";
const LEADERBOARD_PLAYER_NAME_STORAGE_KEY = "hyphaeNetworkCatoptric.leaderboardPlayerName";
const MAX_PLAYER_NAME_LENGTH = 20;
const LEADERBOARD_DISPLAY_LIMIT = 10;
const MUSIC_SEQUENCE = [
  523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46,
  523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33
];
const MUSIC_NOTE_DURATION = 0.42;
const SOUND_EFFECTS = {
  reflectorSelect: [{ frequency: 660, offset: 0, duration: 0.1 }],
  reflectorRotate: [{ frequency: 440, offset: 0, duration: 0.07 }],
  powerUpCollect: [
    { frequency: 659.25, offset: 0, duration: 0.12 },
    { frequency: 880, offset: 0.08, duration: 0.14 },
    { frequency: 1174.66, offset: 0.16, duration: 0.2 }
  ],
  receiver: [
    { frequency: 659.25, offset: 0, duration: 0.18 },
    { frequency: 880, offset: 0.07, duration: 0.2 },
    { frequency: 1174.66, offset: 0.14, duration: 0.25 }
  ],
  lowEnergy: [
    { frequency: 440, offset: 0, duration: 0.16 },
    { frequency: 349.23, offset: 0.2, duration: 0.18 }
  ],
  levelComplete: [
    { frequency: 523.25, offset: 0, duration: 0.2 },
    { frequency: 659.25, offset: 0.12, duration: 0.22 },
    { frequency: 783.99, offset: 0.24, duration: 0.22 },
    { frequency: 1046.5, offset: 0.38, duration: 0.42 }
  ],
  gameOver: [
    { frequency: 493.88, offset: 0, duration: 0.24 },
    { frequency: 392, offset: 0.2, duration: 0.28 },
    { frequency: 293.66, offset: 0.44, duration: 0.42 }
  ]
};
const ACHIEVEMENTS = [
  {
    id: "first_bloom",
    name: "First Bloom",
    badge: "🌱",
    description: "Complete your first chamber.",
    reward: { stars: 1, bonusPoints: 50 }
  },
  {
    id: "network_weaver",
    name: "Network Weaver",
    badge: "🍄",
    description: "Complete three different chambers.",
    reward: { stars: 2, bonusPoints: 100 }
  },
  {
    id: "heart_of_hyphae",
    name: "Heart of Hyphae",
    badge: "🏆",
    description: "Complete all five different chambers.",
    reward: { stars: 3, bonusPoints: 200 }
  },
  {
    id: "energy_gatherer",
    name: "Energy Gatherer",
    badge: "💎",
    description: "Restore 50 energy over your adventures.",
    reward: { stars: 1, bonusPoints: 50 }
  },
  {
    id: "energy_reservoir",
    name: "Energy Reservoir",
    badge: "✨",
    description: "Restore 150 energy over your adventures.",
    reward: { stars: 2, bonusPoints: 100 }
  },
  {
    id: "perfect_prism",
    name: "Perfect Prism",
    badge: "🌈",
    description: "Charge all three solar receivers in one chamber.",
    reward: { stars: 1, bonusPoints: 75 }
  },
  {
    id: "careful_cultivator",
    name: "Careful Cultivator",
    badge: "🌼",
    description: "Complete a chamber with at least 80% energy.",
    reward: { stars: 1, bonusPoints: 75 }
  },
  {
    id: "quick_cap",
    name: "Quick Cap",
    badge: "⏱️",
    description: "Complete a chamber with at least 60 seconds remaining.",
    reward: { stars: 1, bonusPoints: 100 }
  },
  {
    id: "score_sprout",
    name: "Score Sprout",
    badge: "⭐",
    description: "Reach 500 points in a game.",
    reward: { stars: 2, bonusPoints: 125 }
  }
];
let maxUnlockedLevel = loadUnlockedLevel();
let audioSettings = loadAudioSettings();
let achievementProgress = loadAchievementProgress();
let leaderboardEntries = loadLeaderboardEntries();
let leaderboardPlayerName = loadLeaderboardPlayerName();
let audioContext;
let musicGain;
let musicScheduler;
let musicNextNoteTime = 0;
let musicNoteIndex = 0;
let activeSoundEffectVoices = [];
let audioUnavailableWarningShown = false;
let effectsGain;
let musicDuckLevel = 1;
let musicDuckTimeout;
const reflectors = reflectorDefaults.map((reflector) => ({
  ...reflector,
  targetAngle: reflector.angle
}));
const REFLECTOR_HALF_LENGTH = 42;
const REFLECTOR_CURVE = 12.5 / (REFLECTOR_HALF_LENGTH * REFLECTOR_HALF_LENGTH);
const REFLECTOR_VERTEX_Y = -4.5;
const MIN_ROTATION_SPEED = 0;
const MAX_ROTATION_SPEED = 2;
const ROTATION_SPEED_STEP = 0.15;
const MANUAL_ROTATION_STEP = 0.08;
const SUNLIGHT_SOURCE = { x: 66, y: 310 };
const SUNLIGHT_ANGLE = Math.atan2(
  365 + REFLECTOR_VERTEX_Y - SUNLIGHT_SOURCE.y,
  275 - SUNLIGHT_SOURCE.x
);
const SUNBEAM_ANGLE_OFFSETS = [-0.022, 0, 0.022];
const RECEIVER_SCORE_REWARD = 100;
const RECEIVER_ENERGY_REWARD = 15;
const solarReceivers = [
  { x: 850, y: 270, radius: 22, color: "#68f0c2", charge: 0, isLit: false, activated: false },
  { x: 500, y: 390, radius: 28, color: "#ffe16e", charge: 0, isLit: false, activated: false },
  { x: 660, y: 340, radius: 20, color: "#ff91cb", charge: 0, isLit: false, activated: false }
];
const SUNLIGHT_OBSTACLES = [
  {
    x: 850,
    y: 170,
    baseY: 170,
    radius: 24,
    dangerous: true,
    displayAsCrystal: true,
    movementAmplitude: 5,
    movementRate: 1.6,
    movementPhase: 0.7,
    damageCooldown: 0,
    impactStrength: 0,
    isHit: false,
    wasHit: false
  },
  { x: 74, y: 472, radius: 37 },
  { x: 160, y: 502, radius: 25 },
  { x: 194, y: 516, radius: 17 },
  { x: 227, y: 523, radius: 12 },
  { x: 429, y: 532, radius: 20 },
  { x: 784, y: 518, radius: 18 },
  { x: 819, y: 526, radius: 12 },
  { x: 832, y: 500, radius: 27 },
  { x: 909, y: 476, radius: 40, dangerous: true },
  { x: 342, y: 286, radius: 35, rx: 35, ry: 22, type: "rock", layoutIndex: 0, minimumLevel: 1 },
  { x: 408, y: 211, radius: 24, rx: 24, ry: 25, type: "mushroom", layoutIndex: 1, minimumLevel: 1 },
  {
    x: 369,
    y: 159,
    radius: 21,
    rx: 21,
    ry: 23,
    type: "sporeTrap",
    layoutIndex: 2,
    minimumLevel: 1,
    dangerous: true,
    damageAmount: 8
  },
  { x: 598, y: 252, radius: 38, rx: 38, ry: 24, type: "rock", layoutIndex: 3, minimumLevel: 2 },
  { x: 744, y: 233, radius: 25, rx: 25, ry: 27, type: "mushroom", layoutIndex: 4, minimumLevel: 2 },
  {
    x: 779,
    y: 302,
    radius: 22,
    rx: 22,
    ry: 24,
    type: "sporeTrap",
    layoutIndex: 5,
    minimumLevel: 3,
    dangerous: true,
    damageAmount: 8
  },
  {
    x: 562,
    y: 166,
    radius: 19,
    rx: 19,
    ry: 21,
    type: "sporeTrap",
    layoutIndex: 6,
    minimumLevel: 4,
    dangerous: true,
    damageAmount: 8
  }
];
const SUNLIGHT_ENERGY_DRAIN_RATE = 0.35;
const SUNLIGHT_ENERGY_RESTORE_RATE = 7;
const SUNLIGHT_ENERGY_UPDATE_INTERVAL = 0.2;
const LOW_ENERGY_THRESHOLD = 25;
const MAX_SUNLIGHT_REFLECTIONS = 3;
const OBSTACLE_ENERGY_DAMAGE = 5;
const OBSTACLE_DAMAGE_COOLDOWN = 2;

const gameState = {
  currentLevel: 1,
  score: 0,
  runCompletedLevels: 0,
  energy: 100,
  timeRemaining: 180,
  isPlaying: false,
  isPaused: false,
  isGameOver: false,
  isLevelComplete: false,
  elapsedTime: 0,
  lightPulse: 0,
  sunlightTargetLit: false,
  sunlightEnergyElapsed: 0,
  obstacleWarningTimer: 0,
  obstacleWarningMessage: "",
  fps: 0,
  fpsFrames: 0,
  fpsWindowStart: null,
  endMessage: ""
};

function loadUnlockedLevel() {
  try {
    const savedLevel = Number(window.localStorage.getItem(LEVEL_PROGRESS_STORAGE_KEY));
    if (Number.isInteger(savedLevel)) {
      return Math.max(1, Math.min(LEVEL_CONFIGS.length, savedLevel));
    }
  } catch (error) {
    console.warn("Could not load saved level progress from localStorage.", error);
  }
  return 1;
}

function loadAchievementProgress() {
  try {
    const savedProgress = JSON.parse(
      window.localStorage.getItem(ACHIEVEMENT_PROGRESS_STORAGE_KEY) || "null"
    );
    const knownAchievementIds = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
    const unlockedIds = Array.isArray(savedProgress?.unlockedIds)
      ? [...new Set(savedProgress.unlockedIds.filter((id) => knownAchievementIds.has(id)))]
      : [];
    const completedLevels = Array.isArray(savedProgress?.completedLevels)
      ? [...new Set(
          savedProgress.completedLevels.filter(
            (level) => Number.isInteger(level) && level >= 1 && level <= LEVEL_CONFIGS.length
          )
        )]
      : [];
    const totalEnergyCollected = Number.isFinite(savedProgress?.totalEnergyCollected)
      ? Math.max(0, savedProgress.totalEnergyCollected)
      : 0;
    return { unlockedIds, completedLevels, totalEnergyCollected };
  } catch (error) {
    console.warn("Could not load achievement progress from localStorage.", error);
    return { unlockedIds: [], completedLevels: [], totalEnergyCollected: 0 };
  }
}

function normalizePlayerName(name) {
  return typeof name === "string" ? name.trim().slice(0, MAX_PLAYER_NAME_LENGTH) : "";
}

function getPlayerNameKey(name) {
  return normalizePlayerName(name).toLowerCase();
}

function compareLeaderboardEntries(first, second) {
  return (
    second.score - first.score ||
    second.completedLevels - first.completedLevels ||
    first.name.localeCompare(second.name, undefined, { sensitivity: "base" })
  );
}

function loadLeaderboardEntries() {
  try {
    const savedEntries = JSON.parse(
      window.localStorage.getItem(LEADERBOARD_STORAGE_KEY) || "[]"
    );
    if (!Array.isArray(savedEntries)) {
      return [];
    }

    const uniqueEntries = new Map();
    savedEntries.forEach((savedEntry) => {
      const name = normalizePlayerName(savedEntry?.name);
      const score = savedEntry?.score;
      const completedLevels = savedEntry?.completedLevels;
      if (
        !name ||
        !Number.isSafeInteger(score) ||
        score < 0 ||
        !Number.isInteger(completedLevels) ||
        completedLevels < 0 ||
        completedLevels > LEVEL_CONFIGS.length
      ) {
        return;
      }

      const entry = { name, score, completedLevels };
      const key = getPlayerNameKey(name);
      const existingEntry = uniqueEntries.get(key);
      if (!existingEntry || compareLeaderboardEntries(entry, existingEntry) < 0) {
        uniqueEntries.set(key, entry);
      }
    });

    return [...uniqueEntries.values()].sort(compareLeaderboardEntries);
  } catch (error) {
    console.warn("Could not load the local leaderboard from localStorage.", error);
    return [];
  }
}

function loadLeaderboardPlayerName() {
  try {
    return normalizePlayerName(
      window.localStorage.getItem(LEADERBOARD_PLAYER_NAME_STORAGE_KEY)
    );
  } catch (error) {
    console.warn("Could not load the saved leaderboard player name.", error);
    return "";
  }
}

function saveLeaderboardEntries() {
  try {
    window.localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(leaderboardEntries));
    return true;
  } catch (error) {
    console.warn("Could not save the local leaderboard to localStorage.", error);
    return false;
  }
}

function saveLeaderboardPlayerName() {
  try {
    window.localStorage.setItem(
      LEADERBOARD_PLAYER_NAME_STORAGE_KEY,
      leaderboardPlayerName
    );
    return true;
  } catch (error) {
    console.warn("Could not save the leaderboard player name.", error);
    return false;
  }
}

function renderLeaderboard(statusMessage = "") {
  if (!leaderboardList) {
    return;
  }

  const sortedEntries = [...leaderboardEntries].sort(compareLeaderboardEntries);
  const playerNameKey = getPlayerNameKey(leaderboardPlayerName);
  const playerRank = playerNameKey
    ? sortedEntries.findIndex((entry) => getPlayerNameKey(entry.name) === playerNameKey) + 1
    : 0;
  leaderboardList.replaceChildren();
  sortedEntries.slice(0, LEADERBOARD_DISPLAY_LIMIT).forEach((entry, index) => {
    const isCurrentPlayer = getPlayerNameKey(entry.name) === playerNameKey;
    const row = document.createElement("li");
    row.className = `leaderboard-entry${isCurrentPlayer ? " current-player" : ""}`;
    row.setAttribute(
      "aria-label",
      `Rank ${index + 1}: ${entry.name}, score ${entry.score}, ` +
        `${entry.completedLevels} levels completed${isCurrentPlayer ? ", your best" : ""}`
    );
    if (isCurrentPlayer) {
      row.setAttribute("aria-current", "true");
    }

    const rank = document.createElement("span");
    rank.className = "leaderboard-entry-rank";
    rank.textContent = `#${index + 1}`;

    const name = document.createElement("span");
    name.className = "leaderboard-entry-name";
    name.textContent = entry.name;
    if (isCurrentPlayer) {
      const youLabel = document.createElement("span");
      youLabel.className = "leaderboard-you";
      youLabel.textContent = "YOU";
      name.appendChild(youLabel);
    }

    const score = document.createElement("span");
    score.className = "leaderboard-entry-score";
    score.textContent = String(entry.score);

    const levels = document.createElement("span");
    levels.className = "leaderboard-entry-levels";
    levels.textContent = String(entry.completedLevels);
    levels.setAttribute("aria-label", `${entry.completedLevels} levels completed`);
    row.append(rank, name, score, levels);
    leaderboardList.appendChild(row);
  });

  leaderboardEmpty.hidden = sortedEntries.length > 0;
  leaderboardCurrentPosition.hidden = playerRank === 0 || playerRank <= LEADERBOARD_DISPLAY_LIMIT;
  if (playerRank > LEADERBOARD_DISPLAY_LIMIT) {
    leaderboardCurrentPosition.textContent =
      `Your highest score is ranked #${playerRank} of ${sortedEntries.length}, outside the top 10.`;
  }

  if (statusMessage) {
    leaderboardStatus.textContent = statusMessage;
  } else if (playerRank > 0) {
    leaderboardStatus.textContent =
      `Your local best: #${playerRank} of ${sortedEntries.length}.`;
  } else if (leaderboardPlayerName) {
    leaderboardStatus.textContent = "Play a chamber to add your score to the local board.";
  } else {
    leaderboardStatus.textContent = "Save a player name to track your local high score.";
  }
}

function recordLeaderboardScore() {
  const hasRecordedRun =
    gameState.score > 0 ||
    gameState.runCompletedLevels > 0 ||
    gameState.isGameOver ||
    gameState.isLevelComplete;
  if (!leaderboardPlayerName || !hasRecordedRun) {
    return false;
  }

  const entry = {
    name: leaderboardPlayerName,
    score: Math.max(0, Math.floor(gameState.score)),
    completedLevels: Math.min(
      LEVEL_CONFIGS.length,
      Math.max(0, gameState.runCompletedLevels)
    )
  };
  const playerNameKey = getPlayerNameKey(entry.name);
  const existingIndex = leaderboardEntries.findIndex(
    (savedEntry) => getPlayerNameKey(savedEntry.name) === playerNameKey
  );
  const previousEntries = leaderboardEntries.map((savedEntry) => ({ ...savedEntry }));
  let changed = false;

  if (existingIndex === -1) {
    leaderboardEntries.push(entry);
    changed = true;
  } else if (compareLeaderboardEntries(entry, leaderboardEntries[existingIndex]) < 0) {
    leaderboardEntries[existingIndex] = entry;
    changed = true;
  }

  if (changed) {
    leaderboardEntries.sort(compareLeaderboardEntries);
    if (!saveLeaderboardEntries()) {
      leaderboardEntries = previousEntries;
      if (!leaderboardOverlay.hidden) {
        renderLeaderboard("Could not save this score to local storage.");
      }
      return false;
    }
  }

  if (!leaderboardOverlay.hidden) {
    renderLeaderboard();
  }
  return true;
}

function savePlayerName(event) {
  event.preventDefault();
  const enteredName = normalizePlayerName(leaderboardNameInput.value);
  if (!enteredName) {
    leaderboardStatus.textContent = "Enter a player name before saving.";
    leaderboardNameInput.focus();
    return;
  }

  const previousName = leaderboardPlayerName;
  leaderboardPlayerName = enteredName;
  if (!saveLeaderboardPlayerName()) {
    leaderboardPlayerName = previousName;
    leaderboardNameInput.value = previousName;
    leaderboardStatus.textContent = "Could not save your player name to local storage.";
    return;
  }

  const hasCurrentRun =
    gameState.score > 0 ||
    gameState.runCompletedLevels > 0 ||
    gameState.isGameOver ||
    gameState.isLevelComplete;
  const scoreSaved = !hasCurrentRun || recordLeaderboardScore();
  renderLeaderboard(
    scoreSaved
      ? `${leaderboardPlayerName} saved on this device.`
      : "Your name was saved, but the current score could not be saved."
  );
}

function clearLeaderboard() {
  if (!window.confirm("Clear all local leaderboard scores? This cannot be undone.")) {
    return;
  }

  const previousEntries = leaderboardEntries;
  leaderboardEntries = [];
  if (!saveLeaderboardEntries()) {
    leaderboardEntries = previousEntries;
    renderLeaderboard("Could not clear the local leaderboard.");
    return;
  }
  renderLeaderboard("The local leaderboard has been cleared.");
}

function saveUnlockedLevel() {
  try {
    window.localStorage.setItem(LEVEL_PROGRESS_STORAGE_KEY, String(maxUnlockedLevel));
  } catch (error) {
    console.warn("Could not save level progress to localStorage.", error);
  }
}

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
    energyPanel: document.getElementById("energyPanel"),
    energyMeter: document.getElementById("energyMeter"),
    energyBar: document.getElementById("energyBar"),
    energyMessage: document.getElementById("energyMessage"),
    timer: document.getElementById("timer")
  };
  gameContainer = document.getElementById("gameContainer");
  pauseOverlay = document.getElementById("pauseOverlay");
  resumePauseButton = document.getElementById("resumePauseButton");
  restartLevelButton = document.getElementById("restartLevelButton");
  pauseSettingsButton = document.getElementById("pauseSettingsButton");
  pauseMainMenuButton = document.getElementById("pauseMainMenuButton");
  gameOverOverlay = document.getElementById("gameOverOverlay");
  gameOverReason = document.getElementById("gameOverReason");
  gameOverScore = document.getElementById("gameOverScore");
  gameOverCompletedLevels = document.getElementById("gameOverCompletedLevels");
  playAgainButton = document.getElementById("playAgainButton");
  gameOverMainMenuButton = document.getElementById("gameOverMainMenuButton");
  gameOverLeaderboardButton = document.getElementById("gameOverLeaderboardButton");
  startButton = document.getElementById("startGameButton");
  pauseButton = document.getElementById("pauseButton");
  restartButton = document.getElementById("restartButton");
  touchRotateLeftButton = document.getElementById("touchRotateLeftButton");
  touchRotateRightButton = document.getElementById("touchRotateRightButton");
  musicToggleButton = document.getElementById("musicToggleButton");
  soundToggleButton = document.getElementById("soundToggleButton");
  levelSelectButton = document.getElementById("levelSelectButton");
  levelSelectOverlay = document.getElementById("levelSelectOverlay");
  levelCompleteOverlay = document.getElementById("levelCompleteOverlay");
  levelGrid = document.getElementById("levelGrid");
  levelCompleteTitle = document.getElementById("levelCompleteTitle");
  levelCompleteMessage = document.getElementById("levelCompleteMessage");
  closeLevelSelectButton = document.getElementById("closeLevelSelectButton");
  nextLevelButton = document.getElementById("nextLevelButton");
  levelCompleteSelectButton = document.getElementById("levelCompleteSelectButton");
  settingsButton = document.getElementById("settingsButton");
  settingsOverlay = document.getElementById("settingsOverlay");
  settingsBackButton = document.getElementById("settingsBackButton");
  resetProgressButton = document.getElementById("resetProgressButton");
  howToPlayButton = document.getElementById("howToPlayButton");
  tutorialOverlay = document.getElementById("tutorialOverlay");
  tutorialLessons = document.getElementById("tutorialLessons");
  tutorialProgress = document.getElementById("tutorialProgress");
  tutorialProgressBar = document.getElementById("tutorialProgressBar");
  tutorialStepCounter = document.getElementById("tutorialStepCounter");
  tutorialPreviousButton = document.getElementById("tutorialPreviousButton");
  tutorialNextButton = document.getElementById("tutorialNextButton");
  tutorialSkipButton = document.getElementById("tutorialSkipButton");
  tutorialSteps = tutorialOverlay
    ? Array.from(tutorialOverlay.querySelectorAll(".tutorial-step"))
    : [];
  musicVolumeInput = document.getElementById("musicVolumeInput");
  musicVolumeValue = document.getElementById("musicVolumeValue");
  soundEffectsVolumeInput = document.getElementById("soundEffectsVolumeInput");
  soundEffectsVolumeValue = document.getElementById("soundEffectsVolumeValue");
  fullscreenInput = document.getElementById("fullscreenInput");
  brightnessInput = document.getElementById("brightnessInput");
  brightnessValue = document.getElementById("brightnessValue");
  settingsStatus = document.getElementById("settingsStatus");
  achievementsButton = document.getElementById("achievementsButton");
  achievementsOverlay = document.getElementById("achievementsOverlay");
  achievementsBackButton = document.getElementById("achievementsBackButton");
  achievementSummary = document.getElementById("achievementSummary");
  achievementProgressSummary = document.getElementById("achievementProgressSummary");
  achievementGrid = document.getElementById("achievementGrid");
  leaderboardButton = document.getElementById("leaderboardButton");
  leaderboardOverlay = document.getElementById("leaderboardOverlay");
  leaderboardForm = document.getElementById("leaderboardForm");
  leaderboardNameInput = document.getElementById("leaderboardNameInput");
  leaderboardStatus = document.getElementById("leaderboardStatus");
  leaderboardCurrentPosition = document.getElementById("leaderboardCurrentPosition");
  leaderboardList = document.getElementById("leaderboardList");
  leaderboardEmpty = document.getElementById("leaderboardEmpty");
  clearLeaderboardButton = document.getElementById("clearLeaderboardButton");
  leaderboardBackButton = document.getElementById("leaderboardBackButton");
  activePowerUpsList = document.getElementById("activePowerUpsList");
  powerUpAnnouncement = document.getElementById("powerUpAnnouncement");
  achievementPopup = document.getElementById("achievementPopup");
  achievementPopupBadge = document.getElementById("achievementPopupBadge");
  achievementPopupTitle = document.getElementById("achievementPopupTitle");
  achievementPopupDescription = document.getElementById("achievementPopupDescription");
  achievementPopupReward = document.getElementById("achievementPopupReward");
  achievementPopupDismiss = document.getElementById("achievementPopupDismiss");

  if (
    Object.values(hudElements).some((element) => !element) ||
    !gameContainer ||
    !pauseOverlay ||
    !resumePauseButton ||
    !restartLevelButton ||
    !pauseSettingsButton ||
    !pauseMainMenuButton ||
    !gameOverOverlay ||
    !gameOverReason ||
    !gameOverScore ||
    !gameOverCompletedLevels ||
    !playAgainButton ||
    !gameOverMainMenuButton ||
    !gameOverLeaderboardButton ||
    !startButton ||
    !pauseButton ||
    !restartButton ||
    !touchRotateLeftButton ||
    !touchRotateRightButton ||
    !musicToggleButton ||
    !soundToggleButton ||
    !levelSelectButton ||
    !levelSelectOverlay ||
    !levelCompleteOverlay ||
    !levelGrid ||
    !levelCompleteTitle ||
    !levelCompleteMessage ||
    !closeLevelSelectButton ||
    !nextLevelButton ||
    !levelCompleteSelectButton ||
    !settingsButton ||
    !settingsOverlay ||
    !settingsBackButton ||
    !resetProgressButton ||
    !howToPlayButton ||
    !tutorialOverlay ||
    !tutorialLessons ||
    !tutorialProgress ||
    !tutorialProgressBar ||
    !tutorialStepCounter ||
    !tutorialPreviousButton ||
    !tutorialNextButton ||
    !tutorialSkipButton ||
    tutorialSteps.length !== 6 ||
    !musicVolumeInput ||
    !musicVolumeValue ||
    !soundEffectsVolumeInput ||
    !soundEffectsVolumeValue ||
    !fullscreenInput ||
    !brightnessInput ||
    !brightnessValue ||
    !settingsStatus ||
    !achievementsButton ||
    !achievementsOverlay ||
    !achievementsBackButton ||
    !achievementSummary ||
    !achievementProgressSummary ||
    !achievementGrid ||
    !leaderboardButton ||
    !leaderboardOverlay ||
    !leaderboardForm ||
    !leaderboardNameInput ||
    !leaderboardStatus ||
    !leaderboardCurrentPosition ||
    !leaderboardList ||
    !leaderboardEmpty ||
    !clearLeaderboardButton ||
    !leaderboardBackButton ||
    !activePowerUpsList ||
    !powerUpAnnouncement ||
    !achievementPopup ||
    !achievementPopupBadge ||
    !achievementPopupTitle ||
    !achievementPopupDescription ||
    !achievementPopupReward ||
    !achievementPopupDismiss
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
  touchRotateLeftButton.addEventListener("click", () => rotateSelectedReflector(-1));
  touchRotateRightButton.addEventListener("click", () => rotateSelectedReflector(1));
  musicToggleButton.addEventListener("click", toggleMusic);
  soundToggleButton.addEventListener("click", toggleSoundEffects);
  levelSelectButton.addEventListener("click", openLevelSelect);
  closeLevelSelectButton.addEventListener("click", closeLevelSelect);
  nextLevelButton.addEventListener("click", advanceFromLevelComplete);
  levelCompleteSelectButton.addEventListener("click", openLevelSelect);
  resumePauseButton.addEventListener("click", resumeGame);
  restartLevelButton.addEventListener("click", restartCurrentLevel);
  pauseSettingsButton.addEventListener("click", openSettings);
  pauseMainMenuButton.addEventListener("click", returnToMainMenu);
  playAgainButton.addEventListener("click", restartGame);
  gameOverMainMenuButton.addEventListener("click", returnToMainMenu);
  gameOverLeaderboardButton.addEventListener("click", openLeaderboard);
  settingsButton.addEventListener("click", openSettings);
  settingsBackButton.addEventListener("click", closeSettings);
  resetProgressButton.addEventListener("click", resetGameProgress);
  howToPlayButton.addEventListener("click", openTutorial);
  tutorialPreviousButton.addEventListener("click", goBackInTutorial);
  tutorialNextButton.addEventListener("click", advanceTutorial);
  tutorialSkipButton.addEventListener("click", skipTutorial);
  musicVolumeInput.addEventListener("input", updateMusicVolumeSetting);
  soundEffectsVolumeInput.addEventListener("input", updateSoundEffectsVolumeSetting);
  brightnessInput.addEventListener("input", updateBrightnessSetting);
  fullscreenInput.addEventListener("change", () => {
    setFullscreen(fullscreenInput.checked);
  });
  achievementsButton.addEventListener("click", openAchievements);
  achievementsBackButton.addEventListener("click", closeAchievements);
  leaderboardButton.addEventListener("click", openLeaderboard);
  leaderboardForm.addEventListener("submit", savePlayerName);
  clearLeaderboardButton.addEventListener("click", clearLeaderboard);
  leaderboardBackButton.addEventListener("click", closeLeaderboard);
  achievementPopupDismiss.addEventListener("click", dismissAchievementPopup);
  document.addEventListener("fullscreenchange", synchronizeFullscreenSetting);
  renderAudioControls();
  renderSettingsControls();
  renderAchievements();
  renderLeaderboard();
  synchronizeFullscreenSetting();
  initializeInputHandlers();
  renderLevelSelect();
  initializeNewGame();
  applyGameBrightness();
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("orientationchange", resizeCanvas);
  requestAnimationFrame(gameLoop);
}

// Reset all run-specific values and start from the requested unlocked level.
function initializeNewGame(levelNumber = 1) {
  if (!Number.isInteger(levelNumber) || levelNumber < 1 || levelNumber > LEVEL_CONFIGS.length) {
    levelNumber = 1;
  }

  Object.assign(gameState, {
    currentLevel: levelNumber,
    score: 0,
    runCompletedLevels: 0,
    energy: 100,
    timeRemaining: LEVEL_CONFIGS[levelNumber - 1].timeLimit,
    isPlaying: false,
    isPaused: false,
    isGameOver: false,
    isLevelComplete: false,
    endMessage: "",
    elapsedTime: 0,
    sunlightTargetLit: false,
    sunlightEnergyElapsed: 0,
    obstacleWarningTimer: 0,
    obstacleWarningMessage: ""
  });

  applyLevelLayout(levelNumber);
  resumeAfterLevelSelect = false;
  if (hudElements) {
    hudElements.energyPanel.classList.remove("energy-gain", "energy-loss");
  }
  if (levelSelectOverlay) {
    levelSelectOverlay.hidden = true;
  }
  if (levelCompleteOverlay) {
    levelCompleteOverlay.hidden = true;
  }
  if (pauseOverlay) {
    pauseOverlay.hidden = true;
  }
  if (gameOverOverlay) {
    gameOverOverlay.hidden = true;
  }
  updateHUD();
}

function applyLevelLayout(levelNumber) {
  const level = LEVEL_CONFIGS[levelNumber - 1];
  reflectors.forEach((reflector, index) => {
    const layout = level.reflectors[index];
    Object.assign(reflector, reflectorDefaults[index], layout, { targetAngle: layout.angle });
  });
  solarReceivers.forEach((receiver) => {
    receiver.charge = 0;
    receiver.isLit = false;
    receiver.activated = false;
  });
  SUNLIGHT_OBSTACLES.forEach((obstacle) => {
    obstacle.active = !obstacle.minimumLevel || obstacle.minimumLevel <= levelNumber;
    if (obstacle.layoutIndex !== undefined) {
      const [x, y] = level.obstaclePositions[obstacle.layoutIndex];
      obstacle.x = x;
      obstacle.y = y;
      if (obstacle.baseY !== undefined) {
        obstacle.baseY = y;
      }
    } else if (obstacle.movementAmplitude) {
      obstacle.y = obstacle.baseY;
    }
    obstacle.damageCooldown = 0;
    obstacle.impactStrength = 0;
    obstacle.isHit = false;
    obstacle.wasHit = false;
    obstacle.warningStrength = 0;
  });
  selectedReflectorIndex = 0;
  activePointerId = null;
  sunbeamRays = [];
  powerUpItems = level.powerUps.map((powerUp) => ({ ...powerUp, collected: false }));
  powerUpParticles = [];
  powerUpMessageTimer = 0;
  activePowerUpHudSignature = null;
  ACTIVE_POWER_UP_TYPES.forEach((type) => {
    activePowerUps[type] = 0;
  });
  if (powerUpAnnouncement) {
    powerUpAnnouncement.textContent = "Drag a reflector through a glowing pickup.";
  }
  updatePowerUpHud();
  gameState.elapsedTime = 0;
  gameState.sunlightTargetLit = false;
  gameState.sunlightEnergyElapsed = 0;
}

// Begin a new run or continue one that is currently paused.
function startGame() {
  if (gameState.isGameOver || gameState.isLevelComplete || !levelSelectOverlay.hidden) {
    return;
  }

  activateAudio();
  if (gameState.isPaused) {
    resumeGame();
    return;
  }

  gameState.isPlaying = true;
  updateHUD();
}

// Pause active gameplay and show the pause menu. The same control resumes it.
function pauseGame() {
  if (
    !gameState.isPlaying ||
    gameState.isGameOver ||
    gameState.isLevelComplete ||
    (levelSelectOverlay && !levelSelectOverlay.hidden)
  ) {
    return;
  }

  if (gameState.isPaused) {
    resumeGame();
    return;
  }

  gameState.isPaused = true;
  pauseOverlay.hidden = false;
  resumePauseButton.focus();
  updateHUD();
}

// Resume gameplay without changing the remaining time.
function resumeGame() {
  if (!gameState.isPlaying || gameState.isGameOver || gameState.isLevelComplete) {
    return;
  }

  gameState.isPaused = false;
  pauseOverlay.hidden = true;
  updateHUD();
  pauseButton.focus();
}

// Reset the game and start again from level one.
function restartGame() {
  initializeNewGame();
  startButton.focus();
  startGame();
}

function restartCurrentLevel() {
  if (!gameState.isPlaying || gameState.isGameOver) {
    return;
  }

  const levelNumber = gameState.currentLevel;
  applyLevelLayout(levelNumber);
  gameState.timeRemaining = LEVEL_CONFIGS[levelNumber - 1].timeLimit;
  gameState.isPlaying = true;
  gameState.isPaused = false;
  gameState.isLevelComplete = false;
  gameState.endMessage = "";
  pauseOverlay.hidden = true;
  levelSelectOverlay.hidden = true;
  levelCompleteOverlay.hidden = true;
  updateHUD();
  pauseButton.focus();
}

function returnToMainMenu() {
  recordLeaderboardScore();
  initializeNewGame(1);
  startButton.focus();
}

// Add points to the score and keep the displayed score from going below zero.
function updateScore(points) {
  const scoreChange = Number(points);
  if (!Number.isFinite(scoreChange)) {
    return;
  }

  gameState.score = Math.max(0, gameState.score + scoreChange);
  updateHUD();
  if (gameState.score >= 500) {
    awardAchievement("score_sprout");
  }
}

// Reduce energy and end the run if no energy remains.
function reduceEnergy(amount) {
  const energyLoss = Number(amount);
  if (!Number.isFinite(energyLoss) || energyLoss <= 0) {
    return;
  }

  const previousEnergy = gameState.energy;
  gameState.energy = Math.max(0, Math.min(100, gameState.energy - energyLoss));
  if (Math.round(previousEnergy) !== Math.round(gameState.energy)) {
    triggerEnergyFeedback("loss");
  }
  if (gameState.energy === 0) {
    endGame("ENERGY DEPLETED");
    return;
  }

  if (previousEnergy > LOW_ENERGY_THRESHOLD && gameState.energy <= LOW_ENERGY_THRESHOLD) {
    playSoundEffect("lowEnergy");
  }

  updateHUD();
}

// Restore energy up to its starting maximum.
function restoreEnergy(amount) {
  const energyGain = Number(amount);
  if (!Number.isFinite(energyGain) || energyGain <= 0 || gameState.isGameOver) {
    return;
  }

  const previousEnergy = gameState.energy;
  gameState.energy = Math.max(0, Math.min(100, gameState.energy + energyGain));
  const actualEnergyGain = gameState.energy - previousEnergy;
  if (actualEnergyGain > 0) {
    achievementProgress.totalEnergyCollected += actualEnergyGain;
    if (achievementProgress.totalEnergyCollected >= 50) {
      awardAchievement("energy_gatherer");
    }
    if (achievementProgress.totalEnergyCollected >= 150) {
      awardAchievement("energy_reservoir");
    }
    saveAchievementProgress();
  }
  if (Math.round(previousEnergy) !== Math.round(gameState.energy)) {
    triggerEnergyFeedback("gain");
  }
  updateHUD();
}

// Stop active play and display why the run ended.
function endGame(message) {
  if (gameState.isGameOver) {
    return;
  }

  gameState.isPlaying = false;
  gameState.isPaused = false;
  gameState.isGameOver = true;
  gameState.endMessage = message;
  pauseOverlay.hidden = true;
  gameOverOverlay.hidden = false;
  playAgainButton.focus();
  playSoundEffect("gameOver");
  recordLeaderboardScore();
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
  gameState.runCompletedLevels += 1;
  playSoundEffect("levelComplete");
  recordCompletedLevel();
  recordLeaderboardScore();
  maxUnlockedLevel = Math.max(
    maxUnlockedLevel,
    Math.min(LEVEL_CONFIGS.length, gameState.currentLevel + 1)
  );
  saveUnlockedLevel();
  renderLevelSelect();
  showLevelCompleteScreen();
  updateHUD();
}

function recordCompletedLevel() {
  const levelNumber = gameState.currentLevel;
  if (!achievementProgress.completedLevels.includes(levelNumber)) {
    achievementProgress.completedLevels.push(levelNumber);
    saveAchievementProgress();
  }

  const completedCount = achievementProgress.completedLevels.length;
  if (completedCount >= 1) {
    awardAchievement("first_bloom");
  }
  if (completedCount >= 3) {
    awardAchievement("network_weaver");
  }
  if (completedCount >= LEVEL_CONFIGS.length) {
    awardAchievement("heart_of_hyphae");
  }

  awardAchievement("perfect_prism");
  if (gameState.energy >= 80) {
    awardAchievement("careful_cultivator");
  }
  const timeLimit = LEVEL_CONFIGS[levelNumber - 1].timeLimit;
  if (gameState.timeRemaining >= timeLimit - 60) {
    awardAchievement("quick_cap");
  }
}

// Load the next puzzle while keeping the score and energy earned so far.
function switchLevel() {
  if (gameState.isGameOver) {
    return;
  }

  const nextLevel = gameState.currentLevel + 1;
  if (nextLevel > LEVEL_CONFIGS.length) {
    openLevelSelect();
    return;
  }

  gameState.currentLevel = nextLevel;
  applyLevelLayout(nextLevel);
  gameState.timeRemaining = LEVEL_CONFIGS[nextLevel - 1].timeLimit;
  gameState.isLevelComplete = false;
  gameState.isPaused = false;
  gameState.isPlaying = true;
  levelCompleteOverlay.hidden = true;
  levelSelectOverlay.hidden = true;
  updateHUD();
}

function renderLevelSelect() {
  while (levelGrid.firstChild) {
    levelGrid.removeChild(levelGrid.firstChild);
  }

  LEVEL_CONFIGS.forEach((level, index) => {
    const levelNumber = index + 1;
    const isUnlocked = levelNumber <= maxUnlockedLevel;
    const option = document.createElement("button");
    option.type = "button";
    option.className = `level-option${isUnlocked ? " unlocked" : " locked"}`;
    option.disabled = !isUnlocked;
    option.setAttribute(
      "aria-label",
      `Level ${levelNumber}: ${level.name}, ${isUnlocked ? "unlocked" : "locked"}`
    );

    const number = document.createElement("span");
    number.className = "level-option-number";
    number.textContent = `LEVEL ${levelNumber}`;
    const name = document.createElement("span");
    name.className = "level-option-name";
    name.textContent = level.name;
    const status = document.createElement("span");
    status.className = "level-option-status";
    status.textContent = isUnlocked ? "UNLOCKED" : "LOCKED";
    option.append(number, name, status);
    if (isUnlocked) {
      option.addEventListener("click", () => selectLevel(levelNumber));
    }
    levelGrid.appendChild(option);
  });
}

function openLevelSelect() {
  resumeAfterLevelSelect = gameState.isPlaying && !gameState.isPaused;
  if (resumeAfterLevelSelect) {
    gameState.isPaused = true;
  }
  levelCompleteOverlay.hidden = true;
  renderLevelSelect();
  levelSelectOverlay.hidden = false;
  updateHUD();
}

function closeLevelSelect() {
  levelSelectOverlay.hidden = true;
  if (resumeAfterLevelSelect) {
    gameState.isPaused = false;
  }
  resumeAfterLevelSelect = false;
  if (gameState.isLevelComplete) {
    levelCompleteOverlay.hidden = false;
  }
  updateHUD();
}

function selectLevel(levelNumber) {
  if (levelNumber > maxUnlockedLevel || levelNumber < 1 || levelNumber > LEVEL_CONFIGS.length) {
    return;
  }
  initializeNewGame(levelNumber);
  startGame();
}

function showLevelCompleteScreen() {
  const isFinalLevel = gameState.currentLevel === LEVEL_CONFIGS.length;
  levelCompleteTitle.textContent = isFinalLevel
    ? "ALL LEVELS COMPLETE!"
    : `LEVEL ${gameState.currentLevel} COMPLETE!`;
  levelCompleteMessage.textContent = isFinalLevel
    ? "You illuminated every chamber in the Hyphae Network!"
    : `${LEVEL_CONFIGS[gameState.currentLevel].name} is now unlocked.`;
  nextLevelButton.textContent = isFinalLevel ? "Play Level 1 Again" : "Next Level";
  levelCompleteOverlay.hidden = false;
}

function advanceFromLevelComplete() {
  if (gameState.currentLevel === LEVEL_CONFIGS.length) {
    selectLevel(1);
    return;
  }
  switchLevel();
}

// Keep all HUD values and the pause button label in sync with gameState.
function updateHUD() {
  if (!hudElements) {
    return;
  }

  gameContainer.classList.toggle("game-paused", gameState.isPaused || gameState.isGameOver);
  hudElements.currentLevel.textContent = String(gameState.currentLevel);
  hudElements.score.textContent = String(gameState.score);
  const energyPercent = Math.round(gameState.energy);
  hudElements.energy.textContent = `${energyPercent}%`;
  hudElements.energyMeter.setAttribute("aria-valuenow", String(energyPercent));
  hudElements.energyBar.style.width = `${gameState.energy}%`;
  const isLowEnergy = gameState.energy > 0 && gameState.energy <= LOW_ENERGY_THRESHOLD;
  const isEmptyEnergy = gameState.energy === 0;
  hudElements.energyPanel.classList.toggle("energy-low", isLowEnergy);
  hudElements.energyPanel.classList.toggle("energy-empty", isEmptyEnergy);
  hudElements.energyMessage.dataset.state = isEmptyEnergy
    ? "empty"
    : isLowEnergy
      ? "low"
      : "";
  hudElements.energyMessage.textContent = isEmptyEnergy
    ? "ENERGY DEPLETED — restart to play again."
    : isLowEnergy
      ? "LOW ENERGY — aim sunlight at a receiver!"
      : "";
  hudElements.timer.textContent = formatTime(gameState.timeRemaining);
  pauseButton.textContent = gameState.isPaused ? "Resume" : "Pause";
  const canRotateReflectors =
    gameState.isPlaying &&
    !gameState.isPaused &&
    !gameState.isGameOver &&
    !gameState.isLevelComplete;
  touchRotateLeftButton.disabled = !canRotateReflectors;
  touchRotateRightButton.disabled = !canRotateReflectors;
  gameOverReason.textContent = gameState.endMessage || "The chamber ran out of energy.";
  gameOverScore.textContent = String(gameState.score);
  const completedLevels = gameState.runCompletedLevels;
  gameOverCompletedLevels.textContent =
    `${completedLevels} ${completedLevels === 1 ? "chamber" : "chambers"} completed`;
  updatePowerUpHud();
}

function triggerEnergyFeedback(direction) {
  if (!hudElements || !hudElements.energyPanel) {
    return;
  }

  const feedbackClass = direction === "gain" ? "energy-gain" : "energy-loss";
  hudElements.energyPanel.classList.remove("energy-gain", "energy-loss");
  void hudElements.energyPanel.offsetWidth;
  hudElements.energyPanel.classList.add(feedbackClass);
}

// Format remaining time as minutes and zero-padded seconds.
function formatTime(secondsRemaining) {
  const totalSeconds = Math.ceil(Math.max(0, secondsRemaining));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// Scale the game to its container and keep canvas rendering crisp on high-density screens.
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
  const availableWidth = Math.max(0, container.clientWidth - horizontalPadding);
  if (availableWidth === 0) {
    return;
  }

  const isCompactLandscape = window.matchMedia(
    "(orientation: landscape) and (max-height: 560px)"
  ).matches;
  const maxWidthForHeight = isCompactLandscape
    ? window.innerHeight * 0.58 * GAME_ASPECT_RATIO
    : GAME_WIDTH;
  const displayWidth = Math.min(GAME_WIDTH, availableWidth, maxWidthForHeight);
  const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const renderScale = (displayWidth / GAME_WIDTH) * devicePixelRatio;
  const bitmapWidth = Math.max(1, Math.round(GAME_WIDTH * renderScale));
  const bitmapHeight = Math.max(1, Math.round(GAME_HEIGHT * renderScale));

  if (canvas.width !== bitmapWidth) {
    canvas.width = bitmapWidth;
  }
  if (canvas.height !== bitmapHeight) {
    canvas.height = bitmapHeight;
  }

  canvas.style.width = `${displayWidth}px`;
  canvas.style.height = `${displayWidth / GAME_ASPECT_RATIO}px`;
  context.setTransform(renderScale, 0, 0, renderScale, 0, 0);
}

function updatePowerUpTimers(deltaTime) {
  if (gameState.isPlaying && !gameState.isPaused) {
    ACTIVE_POWER_UP_TYPES.forEach((type) => {
      const previousTime = activePowerUps[type];
      if (previousTime <= 0) {
        return;
      }

      activePowerUps[type] = Math.max(0, previousTime - deltaTime);
      if (activePowerUps[type] === 0) {
        announcePowerUp(`${POWER_UP_DEFINITIONS[type].name} has worn off.`);
      }
    });
  }

  powerUpParticles = powerUpParticles.filter((particle) => {
    particle.life = Math.max(0, particle.life - deltaTime);
    particle.x += particle.velocityX * deltaTime;
    particle.y += particle.velocityY * deltaTime;
    particle.velocityY += 24 * deltaTime;
    return particle.life > 0;
  });

  if (powerUpMessageTimer > 0) {
    powerUpMessageTimer = Math.max(0, powerUpMessageTimer - deltaTime);
    if (powerUpMessageTimer === 0 && powerUpAnnouncement) {
      powerUpAnnouncement.textContent = "Drag a reflector through a glowing pickup.";
    }
  }
  updatePowerUpHud();
}

function updatePowerUpPickups() {
  if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  powerUpItems.forEach((powerUp) => {
    if (powerUp.collected) {
      return;
    }

    const collector = reflectors.find(
      (reflector) =>
        Math.hypot(reflector.x - powerUp.x, reflector.y - powerUp.y) <=
        POWER_UP_PICKUP_RADIUS
    );
    if (!collector) {
      return;
    }

    powerUp.collected = true;
    spawnPowerUpParticles(powerUp.x, powerUp.y, POWER_UP_DEFINITIONS[powerUp.type].color);
    activatePowerUp(powerUp);
  });
}

function activatePowerUp(powerUp) {
  const definition = POWER_UP_DEFINITIONS[powerUp.type];
  if (!definition) {
    return;
  }

  playSoundEffect("powerUpCollect");
  if (powerUp.type === "energyBoost") {
    const previousEnergy = gameState.energy;
    restoreEnergy(ENERGY_BOOST_AMOUNT);
    const energyRestored = Math.round(gameState.energy - previousEnergy);
    announcePowerUp(
      energyRestored > 0
        ? `Energy Boost! +${energyRestored}% energy.`
        : "Energy Boost found, but your energy is already full."
    );
  } else {
    activePowerUps[powerUp.type] = Math.min(
      definition.duration * 1.5,
      activePowerUps[powerUp.type] + definition.duration
    );
    announcePowerUp(`${definition.name} active for ${definition.duration} seconds.`);
  }
  updatePowerUpHud();
}

function announcePowerUp(message) {
  if (!powerUpAnnouncement) {
    return;
  }
  powerUpAnnouncement.textContent = message;
  powerUpMessageTimer = POWER_UP_MESSAGE_DURATION;
}

function spawnPowerUpParticles(x, y, color) {
  const particleCount = 10;
  for (let index = 0; index < particleCount; index += 1) {
    const angle = (Math.PI * 2 * index) / particleCount;
    const speed = 34 + (index % 3) * 13;
    powerUpParticles.push({
      x,
      y,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      life: 0.62,
      maxLife: 0.62,
      size: 2 + (index % 3),
      color
    });
  }
}

function updatePowerUpHud() {
  if (!activePowerUpsList) {
    return;
  }

  const activeTypes = ACTIVE_POWER_UP_TYPES.filter((type) => activePowerUps[type] > 0);
  const signature =
    activeTypes
      .map((type) => `${type}:${Math.ceil(activePowerUps[type])}`)
      .join("|") || "none";
  if (signature === activePowerUpHudSignature) {
    return;
  }

  activePowerUpHudSignature = signature;
  activePowerUpsList.replaceChildren();
  if (activeTypes.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "power-up-empty";
    emptyState.textContent = "No active abilities";
    activePowerUpsList.appendChild(emptyState);
    return;
  }

  activeTypes.forEach((type) => {
    const definition = POWER_UP_DEFINITIONS[type];
    const item = document.createElement("li");
    item.textContent =
      `${definition.symbol} ${definition.name} ${Math.ceil(activePowerUps[type])}s`;
    item.setAttribute(
      "aria-label",
      `${definition.name}, ${Math.ceil(activePowerUps[type])} seconds remaining`
    );
    activePowerUpsList.appendChild(item);
  });
}

// Update the intro animation and average frame rate once per second.
function update(deltaTime, timestamp) {
  if (gameState.isPaused || gameState.isGameOver || gameState.isLevelComplete) {
    return;
  }

  gameState.elapsedTime += deltaTime;
  gameState.lightPulse = Math.sin(gameState.elapsedTime * 2.2);
  trackGameTimer(deltaTime);
  updatePowerUpTimers(deltaTime);
  updateReflectors(deltaTime);
  updatePowerUpPickups();
  updateSunlight(deltaTime);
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

function adjustSelectedReflectorAngle(direction) {
  reflectors[selectedReflectorIndex].targetAngle += direction * MANUAL_ROTATION_STEP;
}

function rotateSelectedReflector(direction) {
  if (
    !gameState.isPlaying ||
    gameState.isPaused ||
    gameState.isGameOver ||
    gameState.isLevelComplete
  ) {
    return;
  }

  adjustSelectedReflectorAngle(direction);
  playSoundEffect("reflectorRotate");
}

function handleKeyboardInput(event) {
  if (pauseOverlay && !pauseOverlay.hidden) {
    if (event.code === "Escape") {
      resumeGame();
    }
    return;
  }

  if (leaderboardOverlay && !leaderboardOverlay.hidden) {
    if (event.code === "Escape") {
      closeLeaderboard();
    }
    return;
  }

  if (gameOverOverlay && !gameOverOverlay.hidden) {
    return;
  }

  if (tutorialOverlay && !tutorialOverlay.hidden) {
    if (event.code === "Escape") {
      skipTutorial();
    }
    return;
  }

  if (settingsOverlay && !settingsOverlay.hidden) {
    if (event.code === "Escape") {
      closeSettings();
    }
    return;
  }

  if (achievementsOverlay && !achievementsOverlay.hidden) {
    if (event.code === "Escape") {
      closeAchievements();
    }
    return;
  }

  if (levelSelectOverlay && !levelSelectOverlay.hidden) {
    if (event.code === "Escape") {
      closeLevelSelect();
    }
    return;
  }

  const target = event.target;
  if (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable='true']")
  ) {
    return;
  }

  if (event.code === "Escape") {
    if (!event.repeat && gameState.isPlaying && !gameState.isGameOver && !gameState.isLevelComplete) {
      event.preventDefault();
      if (gameState.isPaused) {
        resumeGame();
      } else {
        pauseGame();
      }
    }
    return;
  }

  const gameControlKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"];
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
    adjustSelectedReflectorAngle(-1);
  } else if (event.code === "ArrowRight") {
    adjustSelectedReflectorAngle(1);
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

  if (
    !event.repeat &&
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)
  ) {
    playSoundEffect("reflectorRotate");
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
  playSoundEffect("reflectorSelect");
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
  const displayWidth = canvas.getBoundingClientRect().width;
  const hitRadius = displayWidth > 0
    ? Math.max(18, (22 * GAME_WIDTH) / displayWidth)
    : 18;

  reflectors.forEach((reflector, index) => {
    const deltaX = position.x - reflector.x;
    const deltaY = position.y - reflector.y;
    const alongReflector =
      deltaX * Math.cos(reflector.angle) + deltaY * Math.sin(reflector.angle);
    const acrossReflector =
      -deltaX * Math.sin(reflector.angle) + deltaY * Math.cos(reflector.angle);
    const surfaceX = clamp(alongReflector, -REFLECTOR_HALF_LENGTH, REFLECTOR_HALF_LENGTH);
    const surfaceY = REFLECTOR_CURVE * surfaceX * surfaceX + REFLECTOR_VERTEX_Y;
    const distance = Math.hypot(
      alongReflector - surfaceX,
      acrossReflector - surfaceY
    );

    if (distance <= hitRadius && distance < nearestDistance) {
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
    reflector.targetAngle += reflector.rotationSpeed * deltaTime;
    const angleDifference =
      ((reflector.targetAngle - reflector.angle + Math.PI) % (Math.PI * 2) +
        Math.PI * 2) %
        (Math.PI * 2) -
      Math.PI;
    reflector.angle += angleDifference * Math.min(1, deltaTime * 12);
  });
}

function updateSunlight(deltaTime) {
  updateSunlightObstacleMotion();
  sunbeamRays = SUNBEAM_ANGLE_OFFSETS.map((angleOffset, index) =>
    traceSunlightRay(angleOffset, index)
  );
  gameState.sunlightTargetLit = sunbeamRays[1].targetHit;
  updateObstacleCollisionEffects(deltaTime);
  updateSolarReceivers(deltaTime);

  if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  gameState.sunlightEnergyElapsed += deltaTime;
  if (gameState.sunlightEnergyElapsed < SUNLIGHT_ENERGY_UPDATE_INTERVAL) {
    return;
  }

  const elapsed = gameState.sunlightEnergyElapsed;
  gameState.sunlightEnergyElapsed = 0;
  if (gameState.sunlightTargetLit) {
    restoreEnergy(SUNLIGHT_ENERGY_RESTORE_RATE * elapsed);
  } else {
    reduceEnergy(SUNLIGHT_ENERGY_DRAIN_RATE * elapsed);
  }
}

function updateSunlightObstacleMotion() {
  SUNLIGHT_OBSTACLES.forEach((obstacle) => {
    if (obstacle.active && obstacle.movementAmplitude) {
      obstacle.y =
        obstacle.baseY +
        Math.sin(gameState.elapsedTime * obstacle.movementRate + obstacle.movementPhase) *
          obstacle.movementAmplitude;
    }
  });
}

function updateObstacleCollisionEffects(deltaTime) {
  gameState.obstacleWarningTimer = Math.max(0, gameState.obstacleWarningTimer - deltaTime);
  const canDamage = gameState.isPlaying && !gameState.isPaused && !gameState.isGameOver;

  SUNLIGHT_OBSTACLES.forEach((obstacle, obstacleIndex) => {
    if (!obstacle.active) {
      obstacle.isHit = false;
      obstacle.wasHit = false;
      obstacle.impactStrength = 0;
      obstacle.warningStrength = 0;
      return;
    }

    obstacle.damageCooldown = Math.max(0, obstacle.damageCooldown - deltaTime);
    const wasHit = obstacle.wasHit;
    obstacle.isHit = sunbeamRays.some((ray) =>
      ray.segments.some((segment) => segment.obstacleIndex === obstacleIndex)
    );
    obstacle.impactStrength = Math.max(0, obstacle.impactStrength - deltaTime * 2.5);
    obstacle.warningStrength = 0;
    if (obstacle.dangerous || obstacle.type === "sporeTrap") {
      const { x: radiusX, y: radiusY } = getObstacleRadii(obstacle);
      const warningDistance = Math.max(radiusX, radiusY) + 56;
      sunbeamRays.forEach((ray) => {
        ray.segments.forEach((segment) => {
          const distance = getPointToSegmentDistance(
            obstacle,
            segment.start,
            segment.end
          );
          obstacle.warningStrength = Math.max(
            obstacle.warningStrength,
            Math.max(0, 1 - distance / warningDistance)
          );
        });
      });
    }

    if (obstacle.isHit) {
      obstacle.impactStrength = Math.min(1, obstacle.impactStrength + deltaTime * 6);
      if (
        obstacle.dangerous &&
        canDamage &&
        activePowerUps.shield <= 0 &&
        !gameState.isGameOver &&
        obstacle.isHit &&
        !wasHit &&
        obstacle.damageCooldown === 0
      ) {
        const damageAmount = obstacle.damageAmount || OBSTACLE_ENERGY_DAMAGE;
        reduceEnergy(damageAmount);
        obstacle.damageCooldown = OBSTACLE_DAMAGE_COOLDOWN;
        obstacle.impactStrength = 1;
        gameState.obstacleWarningTimer = 1.5;
        gameState.obstacleWarningMessage =
          obstacle.type === "sporeTrap"
            ? `SPORE TRAP! ENERGY -${damageAmount}`
            : `DANGER! ENERGY -${damageAmount}`;
      }
      if (
        obstacle.dangerous &&
        canDamage &&
        activePowerUps.shield > 0 &&
        obstacle.isHit &&
        !wasHit
      ) {
        gameState.obstacleWarningTimer = 1.2;
        gameState.obstacleWarningMessage = "SHIELD BLOCKED THE IMPACT!";
      }
    }
    obstacle.wasHit = canDamage && obstacle.isHit;
  });
}

function updateSolarReceivers(deltaTime) {
  solarReceivers.forEach((receiver, receiverIndex) => {
    receiver.isLit = sunbeamRays.some((ray) => ray.receiverHitIndex === receiverIndex);
    if (
      !receiver.isLit ||
      receiver.activated ||
      !gameState.isPlaying ||
      gameState.isPaused ||
      gameState.isGameOver
    ) {
      return;
    }

    const chargeMultiplier = activePowerUps.lightAmplifier > 0 ? 1.5 : 1;
    receiver.charge = Math.min(
      1,
      receiver.charge +
        (deltaTime * chargeMultiplier) /
          LEVEL_CONFIGS[gameState.currentLevel - 1].receiverChargeDuration
    );
    if (receiver.charge === 1) {
      receiver.activated = true;
      playSoundEffect("receiver");
      updateScore(RECEIVER_SCORE_REWARD);
      restoreEnergy(RECEIVER_ENERGY_REWARD);
    }
  });

  if (gameState.isPlaying && solarReceivers.every((receiver) => receiver.activated)) {
    completeLevel();
  }
}

function traceSunlightRay(angleOffset, rayIndex) {
  const angle = SUNLIGHT_ANGLE + angleOffset;
  const direction = { x: Math.cos(angle), y: Math.sin(angle) };
  let origin = {
    x: SUNLIGHT_SOURCE.x,
    y: SUNLIGHT_SOURCE.y + (rayIndex - 1) * 3
  };
  let targetHit = false;
  let receiverHitIndex = -1;
  const segments = [];

  for (let reflectionCount = 0; reflectionCount <= MAX_SUNLIGHT_REFLECTIONS; reflectionCount += 1) {
    let nearestDistance = getRayCanvasExitDistance(origin, direction);
    let hitType = "edge";
    let reflectorHit = null;
    let obstacleHit = null;
    let receiverHit = null;

    if (reflectionCount > 0) {
      receiverHit = findRayReceiverIntersection(origin, direction);
    }
    if (receiverHit && receiverHit.distance < nearestDistance) {
      nearestDistance = receiverHit.distance;
      hitType = "receiver";
    }

    obstacleHit = findRayObstacleIntersection(origin, direction);
    if (obstacleHit && obstacleHit.distance < nearestDistance) {
      nearestDistance = obstacleHit.distance;
      hitType = "obstacle";
    }

    if (reflectionCount < MAX_SUNLIGHT_REFLECTIONS) {
      reflectorHit = findRayReflectorIntersection(origin, direction);
      if (reflectorHit && reflectorHit.distance < nearestDistance) {
        nearestDistance = reflectorHit.distance;
        hitType = "reflector";
      }
    }

    const end = {
      x: origin.x + direction.x * nearestDistance,
      y: origin.y + direction.y * nearestDistance
    };
    const segment = { start: origin, end, hitType };
    if (hitType === "obstacle" && obstacleHit) {
      segment.obstacleIndex = obstacleHit.index;
    }
    segments.push(segment);

    if (hitType === "receiver" && receiverHit) {
      receiverHitIndex = receiverHit.index;
      targetHit = receiverHit.index === 1;
      segments[segments.length - 1].receiverIndex = receiverHit.index;
      break;
    }
    if (hitType !== "reflector" || !reflectorHit) {
      break;
    }

    const reflector = reflectorHit.reflector;
    const tangentAngle =
      reflector.angle + Math.atan(2 * REFLECTOR_CURVE * reflectorHit.localX);
    const incomingAngle = Math.atan2(direction.y, direction.x);
    const reflectedAngle = 2 * tangentAngle - incomingAngle;
    direction.x = Math.cos(reflectedAngle);
    direction.y = Math.sin(reflectedAngle);
    origin = {
      x: end.x + direction.x * 0.75,
      y: end.y + direction.y * 0.75
    };
  }

  return { segments, targetHit, receiverHitIndex };
}

function findRayReceiverIntersection(origin, direction) {
  let nearestHit = null;

  solarReceivers.forEach((receiver, index) => {
    const distance = getRayCircleIntersection(origin, direction, receiver);
    if (distance !== null && (!nearestHit || distance < nearestHit.distance)) {
      nearestHit = { distance, index };
    }
  });

  return nearestHit;
}

function findRayReflectorIntersection(origin, direction) {
  let nearestHit = null;

  reflectors.forEach((reflector) => {
    const cosine = Math.cos(reflector.angle);
    const sine = Math.sin(reflector.angle);
    const offsetX = origin.x - reflector.x;
    const offsetY = origin.y - reflector.y;
    const localOriginX = offsetX * cosine + offsetY * sine;
    const localOriginY = -offsetX * sine + offsetY * cosine;
    const localDirectionX = direction.x * cosine + direction.y * sine;
    const localDirectionY = -direction.x * sine + direction.y * cosine;
    const quadraticA = REFLECTOR_CURVE * localDirectionX * localDirectionX;
    const quadraticB =
      2 * REFLECTOR_CURVE * localOriginX * localDirectionX - localDirectionY;
    const quadraticC =
      REFLECTOR_CURVE * localOriginX * localOriginX +
      REFLECTOR_VERTEX_Y -
      localOriginY;
    let roots = [];

    if (Math.abs(quadraticA) < 1e-8) {
      if (Math.abs(quadraticB) >= 1e-8) {
        roots = [-quadraticC / quadraticB];
      }
    } else {
      const discriminant = quadraticB * quadraticB - 4 * quadraticA * quadraticC;
      if (discriminant >= 0) {
        const squareRoot = Math.sqrt(discriminant);
        roots = [
          (-quadraticB - squareRoot) / (2 * quadraticA),
          (-quadraticB + squareRoot) / (2 * quadraticA)
        ];
      }
    }

    roots.forEach((distance) => {
      if (distance <= 0.5 || (nearestHit && distance >= nearestHit.distance)) {
        return;
      }

      const localX = localOriginX + localDirectionX * distance;
      if (Math.abs(localX) > REFLECTOR_HALF_LENGTH) {
        return;
      }

      nearestHit = { distance, reflector, localX };
    });
  });

  return nearestHit;
}

function findRayObstacleIntersection(origin, direction) {
  let nearestHit = null;

  SUNLIGHT_OBSTACLES.forEach((obstacle, index) => {
    if (!obstacle.active) {
      return;
    }
    const distance = obstacle.rx && obstacle.ry
      ? getRayEllipseIntersection(origin, direction, obstacle)
      : getRayCircleIntersection(origin, direction, obstacle);
    if (distance !== null && (!nearestHit || distance < nearestHit.distance)) {
      nearestHit = { distance, index };
    }
  });

  return nearestHit;
}

function getObstacleRadii(obstacle) {
  return {
    x: obstacle.rx || obstacle.radius,
    y: obstacle.ry || obstacle.radius
  };
}

function getRayEllipseIntersection(origin, direction, ellipse) {
  const offsetX = (origin.x - ellipse.x) / ellipse.rx;
  const offsetY = (origin.y - ellipse.y) / ellipse.ry;
  const directionX = direction.x / ellipse.rx;
  const directionY = direction.y / ellipse.ry;
  const projection = offsetX * directionX + offsetY * directionY;
  const constant = offsetX * offsetX + offsetY * offsetY - 1;
  const discriminant = projection * projection -
    (directionX * directionX + directionY * directionY) * constant;

  if (constant <= 0) {
    return 0;
  }
  if (discriminant < 0) {
    return null;
  }

  const distance =
    (-projection - Math.sqrt(discriminant)) /
    (directionX * directionX + directionY * directionY);
  return distance > 0.5 ? distance : null;
}

function getPointToSegmentDistance(point, start, end) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  const progress = lengthSquared === 0
    ? 0
    : Math.max(
        0,
        Math.min(
          1,
          ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) /
            lengthSquared
        )
      );
  return Math.hypot(
    point.x - (start.x + deltaX * progress),
    point.y - (start.y + deltaY * progress)
  );
}

function getRayCircleIntersection(origin, direction, circle) {
  const offsetX = origin.x - circle.x;
  const offsetY = origin.y - circle.y;
  const projection = offsetX * direction.x + offsetY * direction.y;
  const constant = offsetX * offsetX + offsetY * offsetY - circle.radius * circle.radius;
  const discriminant = projection * projection - constant;

  if (constant <= 0) {
    return 0;
  }
  if (discriminant < 0) {
    return null;
  }

  const distance = -projection - Math.sqrt(discriminant);
  return distance > 0.5 ? distance : null;
}

function getRayCanvasExitDistance(origin, direction) {
  const distances = [];

  if (direction.x > 0) {
    distances.push((GAME_WIDTH - origin.x) / direction.x);
  } else if (direction.x < 0) {
    distances.push(-origin.x / direction.x);
  }
  if (direction.y > 0) {
    distances.push((GAME_HEIGHT - origin.y) / direction.y);
  } else if (direction.y < 0) {
    distances.push(-origin.y / direction.y);
  }

  return Math.min(...distances.filter((distance) => distance >= 0));
}

// Decrease the timer only during active, unpaused gameplay.
function trackGameTimer(deltaTime) {
  if (
    !gameState.isPlaying ||
    gameState.isPaused ||
    gameState.isGameOver ||
    activePowerUps.timeFreeze > 0
  ) {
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
  drawSunlightHazards();
  drawPowerUps();
  drawPowerUpParticles();
  drawGlowingLight();
  drawSunbeams();
  drawReflectors();
  drawSolarReceivers();
  drawGameTitle();
  drawReceiverCompletion();
  drawFpsCounter();
  drawSelectedReflectorStatus();
  drawCollisionWarning();
  drawGameStatus();
}

function drawPowerUps() {
  powerUpItems.forEach((powerUp) => {
    if (powerUp.collected) {
      return;
    }

    const definition = POWER_UP_DEFINITIONS[powerUp.type];
    const pulse = (Math.sin(gameState.elapsedTime * 4 + powerUp.x) + 1) * 0.5;
    const radius = 17 + pulse * 2.5;
    context.save();
    const glow = context.createRadialGradient(
      powerUp.x,
      powerUp.y,
      2,
      powerUp.x,
      powerUp.y,
      radius * 2.2
    );
    glow.addColorStop(0, `${definition.color}a8`);
    glow.addColorStop(1, `${definition.color}00`);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(powerUp.x, powerUp.y, radius * 2.2, 0, Math.PI * 2);
    context.fill();

    context.beginPath();
    context.arc(powerUp.x, powerUp.y, radius + 5, gameState.elapsedTime, gameState.elapsedTime + Math.PI * 1.65);
    context.strokeStyle = `${definition.color}dd`;
    context.lineWidth = 2;
    context.setLineDash([5, 4]);
    context.stroke();
    context.setLineDash([]);

    const orb = context.createRadialGradient(
      powerUp.x - radius * 0.35,
      powerUp.y - radius * 0.4,
      1,
      powerUp.x,
      powerUp.y,
      radius
    );
    orb.addColorStop(0, "#ffffff");
    orb.addColorStop(0.35, definition.color);
    orb.addColorStop(1, "#7656a7");
    context.beginPath();
    context.arc(powerUp.x, powerUp.y, radius, 0, Math.PI * 2);
    context.fillStyle = orb;
    context.strokeStyle = "#fff";
    context.lineWidth = 2;
    context.shadowColor = definition.color;
    context.shadowBlur = 18;
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#fff";
    context.font = "bold 19px Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(definition.symbol, powerUp.x, powerUp.y + 1);

    drawRoundedRect(powerUp.x - 47, powerUp.y + 24, 94, 18, 8);
    context.fillStyle = "rgba(45, 54, 91, 0.84)";
    context.fill();
    context.fillStyle = "#fff";
    context.font = "bold 10px 'Trebuchet MS', Arial, sans-serif";
    context.fillText(definition.name, powerUp.x, powerUp.y + 33);
    context.restore();
  });
}

function drawPowerUpParticles() {
  powerUpParticles.forEach((particle) => {
    context.save();
    context.globalAlpha = particle.life / particle.maxLife;
    context.fillStyle = particle.color;
    context.shadowColor = particle.color;
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
    context.restore();
  });
}

function drawReflectors() {
  reflectors.forEach((reflector, index) => {
    const isSelected = index === selectedReflectorIndex;
    context.save();
    context.translate(reflector.x, reflector.y);

    if (activePowerUps.shield > 0) {
      const shieldPulse = (Math.sin(gameState.elapsedTime * 5 + index) + 1) * 0.5;
      context.beginPath();
      context.arc(0, 0, 48 + shieldPulse * 3, 0, Math.PI * 2);
      context.strokeStyle = `rgba(132, 225, 255, ${0.55 + shieldPulse * 0.3})`;
      context.lineWidth = 3;
      context.shadowColor = "#8eeeff";
      context.shadowBlur = 12;
      context.stroke();
      context.shadowBlur = 0;
    }

    if (isSelected) {
      context.beginPath();
      context.arc(0, 0, 39, 0, Math.PI * 2);
      context.strokeStyle = "#fff07c";
      context.lineWidth = 3;
      context.setLineDash([4, 5]);
      context.stroke();
      context.setLineDash([]);
    }

    context.rotate(reflector.angle);
    drawReflectorDish(reflector, isSelected);
    context.rotate(-reflector.angle);
    drawReflectorLabel(reflector, isSelected);
    context.rotate(reflector.angle);

    context.beginPath();
    context.arc(0, 0, 7, 0, Math.PI * 2);
    context.fillStyle = isSelected ? "#fff07c" : "#fff";
    context.strokeStyle = "#55417e";
    context.lineWidth = 2.5;
    context.fill();
    context.stroke();
    context.restore();
  });
}

function drawReflectorDish(reflector, isSelected) {
  const isGold = reflector.material === "gold";
  const colors = isGold
    ? ["#a85e24", "#ffe892", "#d99432", "#fff4bd"]
    : ["#687d9c", "#ffffff", "#a9c5df", "#f7fdff"];

  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.shadowColor = isSelected ? "#ffe66e" : isGold ? "#ffd66e" : "#b9e8ff";
  context.shadowBlur = isSelected ? 20 : 13;

  context.beginPath();
  context.moveTo(-REFLECTOR_HALF_LENGTH - 4, 9);
  context.quadraticCurveTo(0, -22, REFLECTOR_HALF_LENGTH + 4, 9);
  context.quadraticCurveTo(0, 29, -REFLECTOR_HALF_LENGTH - 4, 9);
  context.closePath();
  context.fillStyle = "#544477";
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = "#443665";
  context.stroke();

  const mirrorGradient = context.createLinearGradient(0, -15, 0, 20);
  mirrorGradient.addColorStop(0, colors[3]);
  mirrorGradient.addColorStop(0.28, colors[1]);
  mirrorGradient.addColorStop(0.68, colors[2]);
  mirrorGradient.addColorStop(1, colors[0]);
  context.beginPath();
  context.moveTo(-REFLECTOR_HALF_LENGTH, 8);
  context.quadraticCurveTo(0, -17, REFLECTOR_HALF_LENGTH, 8);
  context.quadraticCurveTo(0, 24, -REFLECTOR_HALF_LENGTH, 8);
  context.closePath();
  context.fillStyle = mirrorGradient;
  context.fill();
  context.strokeStyle = colors[0];
  context.lineWidth = 2;
  context.stroke();

  context.shadowBlur = 0;
  context.beginPath();
  context.moveTo(-30, 7);
  context.quadraticCurveTo(0, -11, 30, 7);
  context.strokeStyle = "rgba(255, 255, 255, 0.88)";
  context.lineWidth = 2.5;
  context.stroke();
  context.beginPath();
  context.moveTo(-12, 19);
  context.lineTo(0, 28);
  context.lineTo(12, 19);
  context.strokeStyle = "#5b4b79";
  context.lineWidth = 4;
  context.stroke();
  context.beginPath();
  context.ellipse(0, 29, 13, 5, 0, 0, Math.PI * 2);
  context.fillStyle = isGold ? "#e5aa4a" : "#b8d5ea";
  context.strokeStyle = "#554477";
  context.lineWidth = 2;
  context.fill();
  context.stroke();
  context.restore();
}

function drawReflectorLabel(reflector, isSelected) {
  const label = reflector.material === "gold" ? "GOLD" : "SILVER";
  const labelWidth = label === "GOLD" ? 48 : 56;
  context.save();
  context.font = "900 10px 'Trebuchet MS', Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = isSelected ? "#594277" : "rgba(50, 55, 96, 0.78)";
  drawRoundedRect(-labelWidth / 2, 37, labelWidth, 17, 8);
  context.fill();
  context.fillStyle = "#fff9dc";
  context.fillText(label, 0, 45.5);
  context.restore();
}

function drawSelectedReflectorStatus() {
  const selectedReflector = reflectors[selectedReflectorIndex];
  const angleDegrees =
    ((Math.round((selectedReflector.angle * 180) / Math.PI) % 360) + 360) % 360;
  context.save();
  context.textAlign = "left";
  context.textBaseline = "top";
  context.font = "900 12px 'Trebuchet MS', Arial, sans-serif";
  context.fillStyle = "#fff8d8";
  context.shadowColor = "#30235f";
  context.shadowBlur = 5;
  context.fillText(
    `REFLECTOR ${selectedReflectorIndex + 1}  |  ANGLE ${angleDegrees}°  |  SPEED ${selectedReflector.rotationSpeed.toFixed(2)}  |  ${gameState.sunlightTargetLit ? "TARGET LIT" : "TARGET DARK"}`,
    18,
    16
  );
  context.restore();
}

// Paint a bright cavern sky, rolling forest floor, and floating spores.
function drawBackground() {
  const environment = LEVEL_ENVIRONMENTS[gameState.currentLevel - 1] || LEVEL_ENVIRONMENTS[0];
  const sky = context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sky.addColorStop(0, environment.sky[0]);
  sky.addColorStop(0.48, environment.sky[1]);
  sky.addColorStop(1, environment.sky[2]);
  context.fillStyle = sky;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const sunbeam = context.createRadialGradient(500, 320, 10, 500, 320, 420);
  sunbeam.addColorStop(0, "rgba(255, 244, 151, 0.62)");
  sunbeam.addColorStop(0.42, "rgba(255, 221, 159, 0.2)");
  sunbeam.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = sunbeam;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  context.save();
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(GAME_WIDTH, 0);
  context.lineTo(GAME_WIDTH, 66);
  context.bezierCurveTo(840, 98, 786, 45, 695, 72);
  context.bezierCurveTo(565, 112, 462, 55, 350, 78);
  context.bezierCurveTo(225, 105, 121, 51, 0, 92);
  context.closePath();
  const caveCeiling = context.createLinearGradient(0, 0, 0, 100);
  caveCeiling.addColorStop(0, environment.ceiling[0]);
  caveCeiling.addColorStop(1, environment.ceiling[1]);
  context.fillStyle = caveCeiling;
  context.fill();
  context.strokeStyle = "rgba(191, 170, 255, 0.72)";
  context.lineWidth = 5;
  context.stroke();
  context.restore();

  const farHill = context.createLinearGradient(0, 330, 0, 510);
  farHill.addColorStop(0, environment.farHill[0]);
  farHill.addColorStop(1, environment.farHill[1]);
  context.fillStyle = farHill;
  context.beginPath();
  context.moveTo(0, 425);
  context.bezierCurveTo(155, 360, 248, 428, 368, 399);
  context.bezierCurveTo(521, 362, 627, 425, 762, 394);
  context.bezierCurveTo(856, 374, 927, 404, GAME_WIDTH, 374);
  context.lineTo(GAME_WIDTH, GAME_HEIGHT);
  context.lineTo(0, GAME_HEIGHT);
  context.closePath();
  context.fill();

  const ground = context.createLinearGradient(0, 470, 0, GAME_HEIGHT);
  ground.addColorStop(0, environment.ground[0]);
  ground.addColorStop(1, environment.ground[1]);
  context.fillStyle = ground;
  context.beginPath();
  context.moveTo(0, 482);
  context.bezierCurveTo(126, 452, 206, 500, 320, 480);
  context.bezierCurveTo(440, 454, 526, 493, 640, 476);
  context.bezierCurveTo(779, 453, 884, 493, GAME_WIDTH, 465);
  context.lineTo(GAME_WIDTH, GAME_HEIGHT);
  context.lineTo(0, GAME_HEIGHT);
  context.closePath();
  context.fill();
  context.strokeStyle = environment.groundEdge;
  context.lineWidth = 7;
  context.stroke();

  drawForestDetails(environment);
  drawHyphaeNetwork();
}

function drawForestDetails(environment) {
  const spores = [
    [78, 152, 4], [188, 118, 3], [323, 164, 4], [438, 112, 3],
    [606, 151, 4], [737, 123, 3], [882, 169, 4], [947, 224, 3],
    [127, 280, 3], [844, 300, 4], [390, 335, 3], [676, 286, 3]
  ];

  spores.forEach(([x, y, size], index) => {
    const bob = Math.sin(gameState.elapsedTime * 1.4 + index) * 5;
    context.save();
    context.globalAlpha = 0.65 + (Math.sin(gameState.elapsedTime * 2 + index) + 1) * 0.15;
    context.beginPath();
    context.arc(x, y + bob, size, 0, Math.PI * 2);
    context.fillStyle = index % 3 === 0 ? "#fff28b" : index % 3 === 1 ? "#ff9cdb" : "#a8f8ff";
    context.shadowColor = context.fillStyle;
    context.shadowBlur = 12;
    context.fill();
    context.restore();
  });

  drawPebble(194, 516, 1.1, "#9ab0d4");
  drawPebble(227, 523, 0.72, "#b8a2d4");
  drawPebble(784, 518, 1.2, "#94b2cd");
  drawPebble(819, 526, 0.75, "#c2a9d8");

  const mushroomLocations = [
    [74, 512, 92], [160, 527, 57], [909, 516, 94], [832, 530, 61], [429, 570, 43]
  ];
  mushroomLocations.forEach(([x, baseY, size], index) => {
    const [capColor, glowColor] = environment.mushrooms[index];
    drawMushroom(x, baseY, size, capColor, glowColor);
  });

  drawPlant(25, 532, 1.05, "#8af078");
  drawPlant(250, 541, 0.82, "#7be99b");
  drawPlant(756, 539, 0.92, "#a8ef70");
  drawPlant(972, 534, 1.12, "#89f08a");
}

function drawPebble(x, y, scale, color) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.beginPath();
  context.ellipse(0, 0, 19, 12, -0.12, 0, Math.PI * 2);
  const stone = context.createLinearGradient(0, -12, 0, 12);
  stone.addColorStop(0, "#e0e8e7");
  stone.addColorStop(1, color);
  context.fillStyle = stone;
  context.strokeStyle = "#526c87";
  context.lineWidth = 3;
  context.fill();
  context.stroke();
  context.beginPath();
  context.ellipse(-5, -4, 5, 2.5, -0.3, 0, Math.PI * 2);
  context.fillStyle = "rgba(255, 255, 255, 0.62)";
  context.fill();
  context.restore();
}

function drawMushroom(x, baseY, size, capColor, glowColor) {
  context.save();
  context.translate(x, baseY);

  const glow = context.createRadialGradient(0, -size * 0.55, 2, 0, -size * 0.55, size * 1.1);
  glow.addColorStop(0, `${glowColor}55`);
  glow.addColorStop(1, `${glowColor}00`);
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, -size * 0.55, size * 1.1, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.moveTo(-size * 0.19, -size * 0.43);
  context.quadraticCurveTo(-size * 0.16, -size * 0.14, -size * 0.28, 0);
  context.quadraticCurveTo(0, size * 0.08, size * 0.28, 0);
  context.quadraticCurveTo(size * 0.16, -size * 0.14, size * 0.19, -size * 0.43);
  context.closePath();
  const stem = context.createLinearGradient(-size * 0.2, 0, size * 0.2, 0);
  stem.addColorStop(0, "#fff3c9");
  stem.addColorStop(0.5, "#fffdf0");
  stem.addColorStop(1, "#c6f4df");
  context.fillStyle = stem;
  context.strokeStyle = "#57457e";
  context.lineWidth = Math.max(2, size * 0.045);
  context.fill();
  context.stroke();

  context.beginPath();
  context.moveTo(-size * 0.58, -size * 0.43);
  context.quadraticCurveTo(-size * 0.45, -size * 0.91, 0, -size * 0.87);
  context.quadraticCurveTo(size * 0.47, -size * 0.92, size * 0.6, -size * 0.43);
  context.quadraticCurveTo(size * 0.3, -size * 0.27, 0, -size * 0.38);
  context.quadraticCurveTo(-size * 0.31, -size * 0.28, -size * 0.58, -size * 0.43);
  context.closePath();
  const cap = context.createLinearGradient(0, -size * 0.9, 0, -size * 0.3);
  cap.addColorStop(0, "#fff0a0");
  cap.addColorStop(0.22, capColor);
  cap.addColorStop(1, capColor);
  context.fillStyle = cap;
  context.strokeStyle = "#57457e";
  context.lineWidth = Math.max(2, size * 0.045);
  context.shadowColor = glowColor;
  context.shadowBlur = 16;
  context.fill();
  context.stroke();

  context.shadowBlur = 0;
  context.fillStyle = "rgba(255, 255, 255, 0.85)";
  [[-0.29, -0.57], [0.02, -0.68], [0.31, -0.55]].forEach(([spotX, spotY]) => {
    context.beginPath();
    context.ellipse(size * spotX, size * spotY, size * 0.065, size * 0.09, -0.2, 0, Math.PI * 2);
    context.fill();
  });

  context.fillStyle = "#443456";
  context.beginPath();
  context.arc(-size * 0.07, -size * 0.22, Math.max(1.5, size * 0.025), 0, Math.PI * 2);
  context.arc(size * 0.07, -size * 0.22, Math.max(1.5, size * 0.025), 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(0, -size * 0.17, size * 0.045, 0.2, Math.PI - 0.2);
  context.strokeStyle = "#e785a8";
  context.lineWidth = Math.max(1.5, size * 0.025);
  context.stroke();
  context.restore();
}

function drawPlant(x, baseY, scale, color) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.lineCap = "round";
  context.strokeStyle = "#426b69";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(0, 0);
  context.quadraticCurveTo(-4, -26, 0, -51);
  context.stroke();

  [-1, 1].forEach((direction, index) => {
    context.save();
    context.translate(direction * 3, -18 - index * 13);
    context.rotate(direction * -0.55);
    context.beginPath();
    context.ellipse(direction * 8, -8, 8, 18, direction * 0.35, 0, Math.PI * 2);
    context.fillStyle = index === 0 ? color : "#b7f47d";
    context.strokeStyle = "#426b69";
    context.lineWidth = 2.5;
    context.fill();
    context.stroke();
    context.restore();
  });

  context.beginPath();
  context.arc(0, -53, 7, 0, Math.PI * 2);
  context.fillStyle = "#ffe67d";
  context.strokeStyle = "#426b69";
  context.lineWidth = 2.5;
  context.fill();
  context.stroke();
  context.restore();
}

// Draw a few branching lines as glowing paths through the forest floor.
function drawHyphaeNetwork() {
  const networkGlow = 0.55 + (gameState.lightPulse + 1) * 0.12;
  context.save();
  context.beginPath();
  context.moveTo(0, 461);
  context.bezierCurveTo(188, 428, 243, 473, 374, 441);
  context.bezierCurveTo(541, 414, 629, 469, 774, 438);
  context.bezierCurveTo(876, 418, 924, 438, GAME_WIDTH, 415);
  context.moveTo(181, 452);
  context.quadraticCurveTo(214, 411, 255, 420);
  context.moveTo(592, 448);
  context.quadraticCurveTo(620, 399, 666, 411);
  context.strokeStyle = `rgba(111, 255, 235, ${networkGlow})`;
  context.lineWidth = 4;
  context.lineCap = "round";
  context.shadowColor = "#8fffea";
  context.shadowBlur = 20;
  context.stroke();
  context.restore();
}

// Add a slowly pulsing rainbow glow to the forest clearing.
function drawGlowingLight() {
  const radius = 112 + gameState.lightPulse * 10 + (gameState.sunlightTargetLit ? 8 : 0);
  const light = context.createRadialGradient(500, 390, 2, 500, 390, radius);
  light.addColorStop(0, "rgba(255, 255, 198, 0.94)");
  light.addColorStop(0.18, "rgba(145, 255, 220, 0.5)");
  light.addColorStop(0.55, "rgba(127, 223, 255, 0.2)");
  light.addColorStop(1, "rgba(175, 134, 255, 0)");

  context.fillStyle = light;
  context.fillRect(500 - radius, 390 - radius, radius * 2, radius * 2);

  context.save();
  context.beginPath();
  context.arc(500, 390, 3 + gameState.lightPulse * 0.5, 0, Math.PI * 2);
  context.fillStyle = gameState.sunlightTargetLit ? "#fff3a1" : "#fff8b4";
  context.shadowColor = gameState.sunlightTargetLit ? "#ffb544" : "#fff084";
  context.shadowBlur = gameState.sunlightTargetLit ? 34 : 24;
  context.fill();

  if (gameState.sunlightTargetLit) {
    context.beginPath();
    context.arc(500, 390, 25 + gameState.lightPulse * 2, 0, Math.PI * 2);
    context.strokeStyle = "rgba(255, 219, 112, 0.88)";
    context.lineWidth = 3;
    context.stroke();
  }
  context.restore();
}

function drawSunbeams() {
  const amplification = activePowerUps.lightAmplifier > 0 ? 1.5 : 1;
  sunbeamRays.forEach((ray, rayIndex) => {
    ray.segments.forEach((segment, segmentIndex) => {
      const { start, end } = segment;
      const pulse = (Math.sin(gameState.elapsedTime * 5 + rayIndex) + 1) * 0.5;

      context.save();
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
      context.strokeStyle = `rgba(255, 183, 62, ${0.18 + pulse * 0.1})`;
      context.lineWidth = (rayIndex === 1 ? 14 : 9) * amplification;
      context.shadowColor = "#ffb531";
      context.shadowBlur = 22;
      context.stroke();

      const beamGradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
      beamGradient.addColorStop(0, "rgba(255, 244, 153, 0.84)");
      beamGradient.addColorStop(0.55, "rgba(255, 211, 91, 0.9)");
      beamGradient.addColorStop(1, "rgba(255, 153, 55, 0.92)");
      context.strokeStyle = beamGradient;
      context.lineWidth = (rayIndex === 1 ? 3.5 : 2) * amplification;
      context.shadowColor = "#fff0a0";
      context.shadowBlur = 10;
      context.stroke();

      context.setLineDash([6, 17]);
      context.lineDashOffset = -(gameState.elapsedTime * 74 + rayIndex * 9) % 23;
      context.strokeStyle = "rgba(255, 255, 205, 0.88)";
      context.lineWidth = 2;
      context.shadowBlur = 5;
      context.stroke();
      context.setLineDash([]);
      context.restore();

      drawSunbeamSparkles(segment, rayIndex, segmentIndex);
      if (segment.hitType === "obstacle") {
        const obstacle = SUNLIGHT_OBSTACLES[segment.obstacleIndex];
        drawSunbeamImpact(end, pulse, obstacle.dangerous, obstacle.type === "sporeTrap");
      } else if (segment.hitType === "reflector") {
        drawReflectorCollisionEffect(end, pulse);
      }
    });
  });

  drawSunlightSource();
}

function drawSunbeamSparkles(segment, rayIndex, segmentIndex) {
  const deltaX = segment.end.x - segment.start.x;
  const deltaY = segment.end.y - segment.start.y;
  const segmentLength = Math.hypot(deltaX, deltaY);
  if (segmentLength < 24) {
    return;
  }

  for (let sparkleIndex = 0; sparkleIndex < 2; sparkleIndex += 1) {
    const progress =
      (gameState.elapsedTime * 0.24 +
        rayIndex * 0.31 +
        segmentIndex * 0.17 +
        sparkleIndex * 0.5) %
      1;
    const x = segment.start.x + deltaX * progress;
    const y = segment.start.y + deltaY * progress;
    const size = 1.5 + (Math.sin(gameState.elapsedTime * 8 + sparkleIndex) + 1) * 1.1;

    context.save();
    context.globalAlpha = 0.52 + (Math.sin(gameState.elapsedTime * 6 + sparkleIndex) + 1) * 0.2;
    context.strokeStyle = sparkleIndex === 0 ? "#fffbd0" : "#ffdc86";
    context.lineWidth = 1.5;
    context.shadowColor = "#ffe887";
    context.shadowBlur = 8;
    context.beginPath();
    context.moveTo(x - size, y);
    context.lineTo(x + size, y);
    context.moveTo(x, y - size);
    context.lineTo(x, y + size);
    context.stroke();
    context.restore();
  }
}

function drawSunbeamImpact(position, pulse, isDangerous, isSporeTrap) {
  const impactColor = isSporeTrap ? "#ce7bff" : isDangerous ? "#ff4f59" : "#ffdc74";
  context.save();
  context.beginPath();
  context.arc(position.x, position.y, 5 + pulse * 4, 0, Math.PI * 2);
  context.fillStyle = isSporeTrap
    ? "rgba(219, 139, 255, 0.92)"
    : isDangerous
      ? "rgba(255, 91, 87, 0.88)"
      : "rgba(255, 216, 111, 0.84)";
  context.shadowColor = impactColor;
  context.shadowBlur = isDangerous ? 24 : 18;
  context.fill();

  context.beginPath();
  context.arc(position.x, position.y, 9 + pulse * 8, 0, Math.PI * 2);
  context.strokeStyle = isSporeTrap
    ? `rgba(224, 159, 255, ${0.8 - pulse * 0.22})`
    : isDangerous
      ? `rgba(255, 113, 90, ${0.72 - pulse * 0.22})`
      : `rgba(255, 243, 163, ${0.72 - pulse * 0.22})`;
  context.lineWidth = 2;
  context.stroke();

  for (let spark = 0; spark < 4; spark += 1) {
    const angle = gameState.elapsedTime * 5 + spark * Math.PI / 2;
    const innerRadius = 11 + pulse * 2;
    const outerRadius = innerRadius + 5 + pulse * 4;
    context.beginPath();
    context.moveTo(
      position.x + Math.cos(angle) * innerRadius,
      position.y + Math.sin(angle) * innerRadius
    );
    context.lineTo(
      position.x + Math.cos(angle) * outerRadius,
      position.y + Math.sin(angle) * outerRadius
    );
    context.strokeStyle = isSporeTrap
      ? spark % 2 === 0 ? "#f5d1ff" : "#a8f3ff"
      : isDangerous
        ? "#ffad85"
        : "#fff3ad";
    context.lineWidth = 2;
    context.stroke();
  }
  context.restore();
}

function drawReflectorCollisionEffect(position, pulse) {
  const radius = 4 + pulse * 3;
  context.save();
  context.globalAlpha = 0.7 + pulse * 0.3;
  context.strokeStyle = "#fff8c4";
  context.lineWidth = 2;
  context.shadowColor = "#ffdc68";
  context.shadowBlur = 12;
  context.beginPath();
  context.moveTo(position.x - radius, position.y);
  context.lineTo(position.x + radius, position.y);
  context.moveTo(position.x, position.y - radius);
  context.lineTo(position.x, position.y + radius);
  context.stroke();
  context.restore();
}

function drawSunlightHazards() {
  SUNLIGHT_OBSTACLES.forEach((obstacle) => {
    if (!obstacle.active) {
      return;
    }
    if (obstacle.displayAsCrystal) {
      drawDangerousCrystal(obstacle);
      return;
    }

    if (obstacle.type === "rock") {
      drawObstacleRock(obstacle);
    } else if (obstacle.type === "mushroom") {
      drawObstacleMushroom(obstacle);
    } else if (obstacle.type === "sporeTrap") {
      drawSporeTrap(obstacle);
    }
  });
}

function drawDangerousCrystal(obstacle) {
    const pulse = (Math.sin(gameState.elapsedTime * 4) + 1) * 0.5;
    const glowRadius = 32 + obstacle.impactStrength * 20 + pulse * 4;
    const glow = context.createRadialGradient(
      obstacle.x,
      obstacle.y,
      2,
      obstacle.x,
      obstacle.y,
      glowRadius
    );
    glow.addColorStop(0, `rgba(255, 103, 113, ${0.35 + obstacle.impactStrength * 0.45})`);
    glow.addColorStop(1, "rgba(255, 76, 116, 0)");
    context.fillStyle = glow;
    context.fillRect(
      obstacle.x - glowRadius,
      obstacle.y - glowRadius,
      glowRadius * 2,
      glowRadius * 2
    );

    context.save();
    context.translate(obstacle.x, obstacle.y);
    context.rotate(Math.sin(gameState.elapsedTime * 0.7) * 0.08);
    context.beginPath();
    context.moveTo(0, -19);
    context.lineTo(12, -8);
    context.lineTo(9, 7);
    context.lineTo(0, 16);
    context.lineTo(-9, 7);
    context.lineTo(-12, -8);
    context.closePath();
    const crystal = context.createLinearGradient(-12, -15, 12, 14);
    crystal.addColorStop(0, "#ffb7d5");
    crystal.addColorStop(0.5, "#a77aee");
    crystal.addColorStop(1, "#654b9e");
    context.fillStyle = crystal;
    context.strokeStyle = "#514174";
    context.lineWidth = 3;
    context.shadowColor = obstacle.isHit ? "#ff675e" : "#c29bff";
    context.shadowBlur = 12 + obstacle.impactStrength * 16;
    context.fill();
    context.stroke();

    context.beginPath();
    context.moveTo(-3, -9);
    context.lineTo(0, -2);
    context.lineTo(3, -8);
    context.strokeStyle = "rgba(255, 255, 255, 0.86)";
    context.lineWidth = 2;
    context.stroke();

    context.beginPath();
    context.arc(14, -14, 8, 0, Math.PI * 2);
    context.fillStyle = "#ff705e";
    context.strokeStyle = "#fff0a0";
    context.lineWidth = 2;
    context.fill();
    context.stroke();
    context.fillStyle = "#fff";
    context.font = "900 12px 'Trebuchet MS', Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("!", 14, -14);
    context.restore();
}

function drawObstacleRock(obstacle) {
  const { x: radiusX, y: radiusY } = getObstacleRadii(obstacle);
  context.save();
  context.translate(obstacle.x, obstacle.y);
  context.rotate(-0.16);
  context.beginPath();
  context.moveTo(-radiusX * 0.92, radiusY * 0.12);
  context.lineTo(-radiusX * 0.72, -radiusY * 0.62);
  context.lineTo(-radiusX * 0.18, -radiusY);
  context.lineTo(radiusX * 0.56, -radiusY * 0.78);
  context.lineTo(radiusX, -radiusY * 0.08);
  context.lineTo(radiusX * 0.7, radiusY * 0.72);
  context.lineTo(0, radiusY);
  context.lineTo(-radiusX * 0.75, radiusY * 0.66);
  context.closePath();
  const stone = context.createLinearGradient(0, -radiusY, 0, radiusY);
  stone.addColorStop(0, "#bdcce0");
  stone.addColorStop(0.55, "#8298b6");
  stone.addColorStop(1, "#526d8e");
  context.fillStyle = stone;
  context.strokeStyle = "#425675";
  context.lineWidth = 3;
  context.shadowColor = obstacle.isHit ? "#ffe794" : "#8cebd1";
  context.shadowBlur = obstacle.isHit ? 18 : 7;
  context.fill();
  context.stroke();
  context.beginPath();
  context.moveTo(-radiusX * 0.48, -radiusY * 0.48);
  context.lineTo(-radiusX * 0.12, -radiusY * 0.76);
  context.lineTo(radiusX * 0.2, -radiusY * 0.44);
  context.strokeStyle = "rgba(255, 255, 255, 0.65)";
  context.lineWidth = 2;
  context.stroke();
  context.restore();
}

function drawObstacleMushroom(obstacle) {
  const { x: radiusX, y: radiusY } = getObstacleRadii(obstacle);
  const environment = LEVEL_ENVIRONMENTS[gameState.currentLevel - 1] || LEVEL_ENVIRONMENTS[0];
  const mushroomColors =
    environment.mushrooms[gameState.currentLevel % environment.mushrooms.length];
  context.save();
  context.translate(obstacle.x, obstacle.y);
  context.shadowColor = obstacle.isHit ? "#ffe794" : mushroomColors[1];
  context.shadowBlur = obstacle.isHit ? 18 : 11;

  context.beginPath();
  context.moveTo(-radiusX * 0.3, -radiusY * 0.2);
  context.lineTo(radiusX * 0.3, -radiusY * 0.2);
  context.lineTo(radiusX * 0.22, radiusY * 0.83);
  context.quadraticCurveTo(0, radiusY, -radiusX * 0.22, radiusY * 0.83);
  context.closePath();
  context.fillStyle = "#fff2ca";
  context.strokeStyle = "#65466f";
  context.lineWidth = 2.5;
  context.fill();
  context.stroke();

  context.beginPath();
  context.moveTo(-radiusX, -radiusY * 0.23);
  context.quadraticCurveTo(-radiusX * 0.75, -radiusY, 0, -radiusY);
  context.quadraticCurveTo(radiusX * 0.84, -radiusY, radiusX, -radiusY * 0.23);
  context.quadraticCurveTo(radiusX * 0.48, radiusY * 0.06, 0, -radiusY * 0.08);
  context.quadraticCurveTo(-radiusX * 0.5, radiusY * 0.06, -radiusX, -radiusY * 0.23);
  context.closePath();
  const cap = context.createLinearGradient(0, -radiusY, 0, 0);
  cap.addColorStop(0, mushroomColors[1]);
  cap.addColorStop(1, mushroomColors[0]);
  context.fillStyle = cap;
  context.strokeStyle = "#65466f";
  context.fill();
  context.stroke();
  context.shadowBlur = 0;
  context.fillStyle = "#fff7e6";
  [-0.48, -0.02, 0.46].forEach((spot) => {
    context.beginPath();
    context.arc(radiusX * spot, -radiusY * 0.5, Math.max(2, radiusX * 0.09), 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function drawSporeTrap(obstacle) {
  const pulse = (Math.sin(gameState.elapsedTime * 4.5) + 1) * 0.5;
  const { x: radiusX, y: radiusY } = getObstacleRadii(obstacle);
  const glowRadius = radiusX + 16 + obstacle.impactStrength * 14 + obstacle.warningStrength * 8;
  const glow = context.createRadialGradient(
    obstacle.x,
    obstacle.y,
    2,
    obstacle.x,
    obstacle.y,
    glowRadius
  );
  glow.addColorStop(0, `rgba(197, 106, 255, ${0.3 + obstacle.impactStrength * 0.42})`);
  glow.addColorStop(1, "rgba(150, 73, 255, 0)");
  context.fillStyle = glow;
  context.fillRect(
    obstacle.x - glowRadius,
    obstacle.y - glowRadius,
    glowRadius * 2,
    glowRadius * 2
  );

  context.save();
  context.translate(obstacle.x, obstacle.y);
  context.rotate(Math.sin(gameState.elapsedTime * 1.2) * 0.08);
  context.shadowColor = obstacle.isHit ? "#f4a8ff" : "#a64cff";
  context.shadowBlur = 12 + pulse * 6 + obstacle.impactStrength * 18;
  for (let petal = 0; petal < 6; petal += 1) {
    context.save();
    context.rotate((petal * Math.PI) / 3);
    context.beginPath();
    context.ellipse(0, -radiusY * 0.55, radiusX * 0.34, radiusY * 0.45, 0, 0, Math.PI * 2);
    const spore = context.createLinearGradient(0, -radiusY, 0, 0);
    spore.addColorStop(0, "#e8b2ff");
    spore.addColorStop(1, "#873bd2");
    context.fillStyle = spore;
    context.strokeStyle = "#55227f";
    context.lineWidth = 2;
    context.fill();
    context.stroke();
    context.restore();
  }
  context.beginPath();
  context.arc(0, 0, radiusX * 0.42, 0, Math.PI * 2);
  context.fillStyle = obstacle.isHit ? "#fff0a8" : "#ffd5ff";
  context.strokeStyle = "#632795";
  context.lineWidth = 2;
  context.fill();
  context.stroke();
  context.fillStyle = "#56306e";
  context.beginPath();
  context.arc(-radiusX * 0.12, -radiusY * 0.03, 1.8, 0, Math.PI * 2);
  context.arc(radiusX * 0.12, -radiusY * 0.03, 1.8, 0, Math.PI * 2);
  context.fill();
  context.restore();

  if (obstacle.isHit) {
    for (let particle = 0; particle < 5; particle += 1) {
      const angle = gameState.elapsedTime * 2.8 + (particle * Math.PI * 2) / 5;
      const distance = radiusX + 8 + pulse * 5 + (particle % 2) * 4;
      const x = obstacle.x + Math.cos(angle) * distance;
      const y = obstacle.y + Math.sin(angle) * distance;
      context.beginPath();
      context.arc(x, y, 2 + (particle % 2), 0, Math.PI * 2);
      context.fillStyle = particle % 2 === 0 ? "#f4c2ff" : "#a9f5ff";
      context.shadowColor = context.fillStyle;
      context.shadowBlur = 10;
      context.fill();
    }
  }

  if (obstacle.warningStrength > 0.12 && !obstacle.isHit) {
    context.save();
    context.globalAlpha = obstacle.warningStrength * (0.65 + pulse * 0.35);
    context.fillStyle = "#ffcf74";
    context.strokeStyle = "#713b9b";
    context.lineWidth = 2;
    context.shadowColor = "#ff8e72";
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(obstacle.x + radiusX * 0.9, obstacle.y - radiusY * 0.9, 8, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = "#583361";
    context.font = "900 11px 'Trebuchet MS', Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("!", obstacle.x + radiusX * 0.9, obstacle.y - radiusY * 0.9);
    context.restore();
  }
}

function drawCollisionWarning() {
  if (gameState.obstacleWarningTimer <= 0) {
    return;
  }

  context.save();
  context.globalAlpha = Math.min(1, gameState.obstacleWarningTimer);
  drawRoundedRect(690, 38, 292, 34, 15);
  const warning = context.createLinearGradient(690, 38, 982, 72);
  warning.addColorStop(0, "rgba(255, 112, 90, 0.96)");
  warning.addColorStop(1, "rgba(180, 62, 104, 0.96)");
  context.fillStyle = warning;
  context.fill();
  context.strokeStyle = "#fff0a0";
  context.lineWidth = 2;
  context.stroke();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "900 13px 'Trebuchet MS', Arial, sans-serif";
  context.fillStyle = "#fff8df";
  context.fillText(gameState.obstacleWarningMessage, 836, 55);
  context.restore();
}

function drawSunlightSource() {
  const sourcePulse = (Math.sin(gameState.elapsedTime * 4) + 1) * 0.5;
  const glow = context.createRadialGradient(
    SUNLIGHT_SOURCE.x,
    SUNLIGHT_SOURCE.y,
    2,
    SUNLIGHT_SOURCE.x,
    SUNLIGHT_SOURCE.y,
    38 + sourcePulse * 5
  );
  glow.addColorStop(0, "rgba(255, 255, 197, 0.9)");
  glow.addColorStop(0.36, "rgba(255, 209, 99, 0.38)");
  glow.addColorStop(1, "rgba(255, 190, 86, 0)");
  context.fillStyle = glow;
  context.fillRect(
    SUNLIGHT_SOURCE.x - 44,
    SUNLIGHT_SOURCE.y - 44,
    88,
    88
  );

  context.save();
  context.translate(SUNLIGHT_SOURCE.x, SUNLIGHT_SOURCE.y);
  context.rotate(gameState.elapsedTime * 0.12);
  for (let rayIndex = 0; rayIndex < 8; rayIndex += 1) {
    context.rotate(Math.PI / 4);
    context.beginPath();
    context.moveTo(-2, -16);
    context.lineTo(0, -23 - sourcePulse * 2);
    context.lineTo(2, -16);
    context.closePath();
    context.fillStyle = "#ffd760";
    context.fill();
  }
  context.restore();

  context.save();
  context.beginPath();
  context.arc(SUNLIGHT_SOURCE.x, SUNLIGHT_SOURCE.y, 15, 0, Math.PI * 2);
  const sunGradient = context.createRadialGradient(
    SUNLIGHT_SOURCE.x - 5,
    SUNLIGHT_SOURCE.y - 7,
    1,
    SUNLIGHT_SOURCE.x,
    SUNLIGHT_SOURCE.y,
    17
  );
  sunGradient.addColorStop(0, "#fffbd1");
  sunGradient.addColorStop(0.55, "#ffe16e");
  sunGradient.addColorStop(1, "#f7a43c");
  context.fillStyle = sunGradient;
  context.strokeStyle = "#fff1a1";
  context.lineWidth = 2;
  context.shadowColor = "#ffd85f";
  context.shadowBlur = 12;
  context.fill();
  context.stroke();
  context.restore();
}

function drawSolarReceivers() {
  solarReceivers.forEach((receiver, index) => {
    const pulse = (Math.sin(gameState.elapsedTime * 4 + index) + 1) * 0.5;
    const glowRadius = receiver.radius + (receiver.activated ? 26 : receiver.isLit ? 18 : 10);
    const glow = context.createRadialGradient(
      receiver.x,
      receiver.y,
      2,
      receiver.x,
      receiver.y,
      glowRadius
    );
    glow.addColorStop(0, receiver.activated ? `${receiver.color}bb` : `${receiver.color}66`);
    glow.addColorStop(1, `${receiver.color}00`);
    context.fillStyle = glow;
    context.fillRect(
      receiver.x - glowRadius,
      receiver.y - glowRadius,
      glowRadius * 2,
      glowRadius * 2
    );

    context.save();
    context.translate(receiver.x, receiver.y);
    context.lineWidth = 3;
    context.strokeStyle = "#584276";
    context.fillStyle = "#e9ab49";
    context.beginPath();
    context.ellipse(0, 17, 18, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(-12, 14);
    context.lineTo(-8, 7);
    context.lineTo(8, 7);
    context.lineTo(12, 14);
    context.closePath();
    context.fillStyle = "#ffd76b";
    context.fill();
    context.stroke();

    context.beginPath();
    context.arc(0, 0, 14 + (receiver.isLit ? pulse * 1.5 : 0), 0, Math.PI * 2);
    context.fillStyle = "#705286";
    context.fill();
    context.strokeStyle = "#fff0a0";
    context.lineWidth = 3;
    context.stroke();

    const orb = context.createRadialGradient(-4, -5, 1, 0, 0, 12);
    orb.addColorStop(0, "#ffffff");
    orb.addColorStop(0.42, receiver.color);
    orb.addColorStop(1, receiver.activated ? "#f47fbf" : "#df9a37");
    context.beginPath();
    context.moveTo(0, -9);
    context.lineTo(7, 0);
    context.lineTo(0, 9);
    context.lineTo(-7, 0);
    context.closePath();
    context.fillStyle = orb;
    context.shadowColor = receiver.color;
    context.shadowBlur = receiver.activated ? 24 : receiver.isLit ? 16 : 8;
    context.fill();
    context.strokeStyle = "#fff8d5";
    context.lineWidth = 1.5;
    context.stroke();
    context.shadowBlur = 0;

    context.beginPath();
    context.arc(0, 0, receiver.radius + 5, -Math.PI / 2, Math.PI * 1.5);
    context.strokeStyle = "rgba(70, 56, 103, 0.68)";
    context.lineWidth = 4;
    context.stroke();
    if (receiver.charge > 0) {
      context.beginPath();
      context.arc(
        0,
        0,
        receiver.radius + 5,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * receiver.charge
      );
      context.strokeStyle = receiver.activated ? "#79ffe0" : "#fff3a1";
      context.lineWidth = 4;
      context.shadowColor = receiver.color;
      context.shadowBlur = receiver.isLit || receiver.activated ? 12 : 4;
      context.stroke();
      context.shadowBlur = 0;
    }

    if (receiver.activated) {
      for (let sparkle = 0; sparkle < 3; sparkle += 1) {
        const sparkleAngle = gameState.elapsedTime * 1.5 + sparkle * (Math.PI * 2 / 3);
        const sparkleX = Math.cos(sparkleAngle) * (receiver.radius + 12);
        const sparkleY = Math.sin(sparkleAngle) * (receiver.radius + 12);
        context.beginPath();
        context.arc(sparkleX, sparkleY, 2 + pulse, 0, Math.PI * 2);
        context.fillStyle = sparkle % 2 === 0 ? "#fff6a6" : "#83ffe5";
        context.fill();
      }
    }
    context.restore();

    const percentage = Math.round(receiver.charge * 100);
    let progress = `R${index + 1} ${percentage}%`;
    if (receiver.activated) {
      progress = `R${index + 1} ACTIVE`;
    } else if (receiver.isLit) {
      progress = `R${index + 1} CHARGING ${percentage}%`;
    }
    const labelWidth = progress.length * 6.5 + 14;
    context.save();
    context.font = "900 10px 'Trebuchet MS', Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(57, 48, 96, 0.88)";
    drawRoundedRect(receiver.x - labelWidth / 2, receiver.y + receiver.radius + 12, labelWidth, 17, 8);
    context.fill();
    context.fillStyle = receiver.activated ? "#aaffed" : "#fff8dd";
    context.fillText(progress, receiver.x, receiver.y + receiver.radius + 20.5);
    context.restore();
  });
}

function drawReceiverCompletion() {
  if (!solarReceivers.every((receiver) => receiver.activated)) {
    return;
  }

  context.save();
  drawRoundedRect(320, 91, 360, 48, 18);
  const banner = context.createLinearGradient(320, 91, 680, 139);
  banner.addColorStop(0, "rgba(94, 195, 159, 0.96)");
  banner.addColorStop(1, "rgba(142, 106, 203, 0.96)");
  context.fillStyle = banner;
  context.fill();
  context.strokeStyle = "#fff0a0";
  context.lineWidth = 3;
  context.stroke();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "900 18px 'Trebuchet MS', Arial, sans-serif";
  context.fillStyle = "#fff8d8";
  context.shadowColor = "#69508f";
  context.shadowBlur = 7;
  context.fillText("ALL RECEIVERS ACTIVATED!", GAME_WIDTH / 2, 115);
  context.restore();
}

// Display the game name and its subtitle on the canvas.
function drawGameTitle() {
  context.save();
  drawRoundedRect(203, 185, 594, 133, 28);
  const banner = context.createLinearGradient(203, 185, 797, 318);
  banner.addColorStop(0, "rgba(94, 77, 151, 0.84)");
  banner.addColorStop(0.52, "rgba(86, 88, 161, 0.82)");
  banner.addColorStop(1, "rgba(50, 133, 153, 0.84)");
  context.fillStyle = banner;
  context.fill();
  context.strokeStyle = "#fff1a1";
  context.lineWidth = 4;
  context.stroke();

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = "#4b357c";
  context.shadowBlur = 7;
  context.lineJoin = "round";
  context.lineWidth = 7;
  context.strokeStyle = "#55427d";
  context.fillStyle = "#fff49a";
  context.font = "900 38px 'Trebuchet MS', 'Comic Sans MS', sans-serif";
  context.strokeText("HYPHAE NETWORK", GAME_WIDTH / 2, 224);
  context.fillText("HYPHAE NETWORK", GAME_WIDTH / 2, 224);
  context.font = "900 28px 'Trebuchet MS', 'Comic Sans MS', sans-serif";
  context.fillStyle = "#ffb5df";
  context.strokeText("CATOPTRIC", GAME_WIDTH / 2, 263);
  context.fillText("CATOPTRIC", GAME_WIDTH / 2, 263);

  context.shadowBlur = 0;
  context.fillStyle = "#effff2";
  context.font = "bold 13px 'Trebuchet MS', Arial, sans-serif";
  context.letterSpacing = "2px";
  context.fillText("ILLUMINATE THE UNDERGROUND", GAME_WIDTH / 2, 302);
  context.restore();
}

function drawRoundedRect(x, y, width, height, radius) {
  const cornerRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + cornerRadius, y);
  context.lineTo(x + width - cornerRadius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + cornerRadius);
  context.lineTo(x + width, y + height - cornerRadius);
  context.quadraticCurveTo(x + width, y + height, x + width - cornerRadius, y + height);
  context.lineTo(x + cornerRadius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - cornerRadius);
  context.lineTo(x, y + cornerRadius);
  context.quadraticCurveTo(x, y, x + cornerRadius, y);
  context.closePath();
}

// Show the rolling FPS estimate in the top-right corner.
function drawFpsCounter() {
  context.save();
  context.textAlign = "right";
  context.textBaseline = "top";
  context.font = "bold 12px 'Trebuchet MS', Arial, sans-serif";
  context.fillStyle = "#fff8d8";
  context.shadowColor = "#30235f";
  context.shadowBlur = 5;
  context.fillText(`FPS: ${gameState.fps || "--"}`, GAME_WIDTH - 18, 16);
  context.restore();
}

// Show a clear prompt while the player is on the opening screen.
function drawGameStatus() {
  if (gameState.isPlaying || gameState.isLevelComplete || gameState.isPaused || gameState.isGameOver) {
    return;
  }

  context.save();
  context.fillStyle = "rgba(57, 48, 113, 0.3)";
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawRoundedRect(220, 220, 560, 160, 30);
  const statusPanel = context.createLinearGradient(220, 220, 780, 380);
  statusPanel.addColorStop(0, "rgba(110, 82, 171, 0.94)");
  statusPanel.addColorStop(1, "rgba(48, 135, 151, 0.94)");
  context.fillStyle = statusPanel;
  context.fill();
  context.strokeStyle = "#fff1a1";
  context.lineWidth = 5;
  context.stroke();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowColor = "#4b357c";
  context.shadowBlur = 10;
  context.lineWidth = 6;
  context.lineJoin = "round";
  context.strokeStyle = "#55427d";
  context.fillStyle = "#fff49a";
  context.font = "900 38px 'Trebuchet MS', 'Comic Sans MS', sans-serif";
  context.strokeText("READY TO GLOW?", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);
  context.fillText("READY TO GLOW?", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);
  context.shadowBlur = 0;
  context.fillStyle = "#ffffff";
  context.font = "bold 17px 'Trebuchet MS', Arial, sans-serif";
  context.fillText("PRESS START TO BEGIN", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 31);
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
