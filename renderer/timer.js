const CIRCUMFERENCE = 2 * Math.PI * 90; // ~565.49

const MODES = {
  work:       { label: '工作', time: 25 * 60 },
  'short-break': { label: '短休', time: 5 * 60 },
  'long-break':  { label: '长休', time: 15 * 60 }
};

let currentMode = 'work';
let totalSeconds = MODES[currentMode].time;
let remainingSeconds = totalSeconds;
let timerId = null;
let pomodoroCount = 0;

const timeDisplay = document.getElementById('timeDisplay');
const modeLabel = document.getElementById('modeLabel');
const progressRing = document.getElementById('progressRing');
const countDisplay = document.getElementById('countDisplay');
const btnStart = document.getElementById('btnStart');
const btnPause = document.getElementById('btnPause');
const btnReset = document.getElementById('btnReset');
const modeBtns = document.querySelectorAll('.mode-btn');

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(remainingSeconds);
  const elapsed = totalSeconds - remainingSeconds;
  const offset = (elapsed / totalSeconds) * CIRCUMFERENCE;
  progressRing.style.strokeDashoffset = offset;
}

function updateModeUI() {
  modeLabel.textContent = MODES[currentMode].label;
  modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === currentMode));
}

function pause() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
}

function reset() {
  pause();
  currentMode = 'work';
  totalSeconds = MODES[currentMode].time;
  remainingSeconds = totalSeconds;
  updateDisplay();
  updateModeUI();
  window.electronAPI.updateTray(formatTime(remainingSeconds));
}

function switchMode(mode) {
  pause();
  currentMode = mode;
  totalSeconds = MODES[mode].time;
  remainingSeconds = totalSeconds;
  updateDisplay();
  updateModeUI();
  window.electronAPI.updateTray(formatTime(remainingSeconds));
}

function onComplete() {
  pause();
  window.electronAPI.timerComplete(currentMode);

  if (currentMode === 'work') {
    pomodoroCount++;
    countDisplay.textContent = pomodoroCount;
    // Every 4th work session → long break, otherwise short break
    if (pomodoroCount % 4 === 0) {
      switchMode('long-break');
    } else {
      switchMode('short-break');
    }
  } else {
    // After any break, go back to work
    switchMode('work');
  }
}

function start() {
  if (timerId) return; // already running
  timerId = setInterval(() => {
    remainingSeconds--;
    updateDisplay();
    window.electronAPI.updateTray(formatTime(remainingSeconds));

    if (remainingSeconds <= 0) {
      onComplete();
    }
  }, 1000);
}

// Button events
btnStart.addEventListener('click', start);
btnPause.addEventListener('click', () => { pause(); });
btnReset.addEventListener('click', reset);

// Mode switch buttons
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    switchMode(btn.dataset.mode);
  });
});

// Init
updateDisplay();
updateModeUI();
window.electronAPI.updateTray(formatTime(remainingSeconds));
