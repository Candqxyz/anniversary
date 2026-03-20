/* ============================================================
   SCRIPT.JS  –  Anniversario  (mobile-ready)
   ============================================================ */

/* ---- helpers ------------------------------------------------ */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/* ============================================================
   1. CALENDAR
   ============================================================ */
const CORRECT_DAY   = 22;
const CORRECT_MONTH = 2;   // 0-indexed → marzo
const CORRECT_YEAR  = 2021;

let calYear  = 2021;
let calMonth = 0;
let selectedDay = null, selectedMonth = null, selectedYear = null;

const MONTH_NAMES = [
  'Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno',
  'Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'
];

function renderCalendar() {
  const label = document.getElementById('cal-month-label');
  const grid  = document.getElementById('cal-grid');
  label.textContent = `${MONTH_NAMES[calMonth]} ${calYear}`;
  grid.innerHTML = '';

  const firstDay    = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;

  for (let i = 0; i < startOffset; i++) {
    const blank = document.createElement('button');
    blank.className = 'cal-day empty';
    blank.disabled = true;
    grid.appendChild(blank);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const btn = document.createElement('button');
    btn.className = 'cal-day';
    btn.textContent = d;
    if (d === selectedDay && calMonth === selectedMonth && calYear === selectedYear) {
      btn.classList.add('selected');
    }
    btn.addEventListener('click', () => selectDay(d));
    grid.appendChild(btn);
  }
}

function selectDay(d) {
  selectedDay   = d;
  selectedMonth = calMonth;
  selectedYear  = calYear;
  const disp = document.getElementById('selected-date-display');
  disp.textContent = `📅 ${String(d).padStart(2,'0')}/${String(calMonth+1).padStart(2,'0')}/${calYear}`;
  document.getElementById('error-msg').classList.add('hidden');
  renderCalendar();
}

document.getElementById('prev-month').addEventListener('click', () => {
  calMonth--; if (calMonth < 0)  { calMonth = 11; calYear--; }
  renderCalendar();
});
document.getElementById('next-month').addEventListener('click', () => {
  calMonth++; if (calMonth > 11) { calMonth = 0;  calYear++; }
  renderCalendar();
});

document.getElementById('btn-enter').addEventListener('click', () => {
  if (selectedDay === CORRECT_DAY &&
      selectedMonth === CORRECT_MONTH &&
      selectedYear  === CORRECT_YEAR) {
    document.getElementById('error-msg').classList.add('hidden');
    showScreen('screen-game');
  } else {
    const err = document.getElementById('error-msg');
    err.classList.remove('hidden');
    err.style.animation = 'none';
    void err.offsetWidth;
    err.style.animation = '';
  }
});

renderCalendar();

/* ============================================================
   2. DINO GAME
   ============================================================ */
const gameArea   = document.getElementById('game-area');
const player     = document.getElementById('player');
const obsCounter = document.getElementById('obs-count');
const btnStart   = document.getElementById('btn-start-game');
const tapZone    = document.getElementById('tap-zone');

const OBS_COUNT_TARGET = 6;

let gameRunning      = false;
let jumping          = false;
let obstaclesPassed  = 0;
let currentObstacle  = null;
let obsTimer         = null;
let jumpTimeout      = null;
let rafId            = null;

const obstacleEmojis = ['🌵','🌵','🌵','🌵','🌵','🌵'];

/* --- Dynamic jump height: proportional to game-area height --- */
function getJumpHeight() {
  const h = gameArea.offsetHeight;
  // jump about 85% of the game area height
  return Math.round(h * 0.65);
}

function updateJumpHeight() {
  const px = getJumpHeight();
  gameArea.style.setProperty('--jump-h', `-${px}px`);
  document.documentElement.style.setProperty('--jump-h', `-${px}px`);
}

window.addEventListener('resize', updateJumpHeight);

/* --- Spawn obstacle --- */
function spawnObstacle(isFinal) {
  if (!gameRunning) return;

  const obs = document.createElement('div');
  obs.className = 'obstacle';

  const gameH = gameArea.offsetHeight;
  const maxObsH = gameH * 0.38;
  const minObsH = gameH * 0.22;

  const w = isFinal ? 52 : Math.round(28 + Math.random() * 16);
  const h = isFinal ? 60 : Math.round(minObsH + Math.random() * (maxObsH - minObsH));

  obs.style.width  = w + 'px';
  obs.style.height = h + 'px';

  if (isFinal) {
    obs.classList.add('me-obstacle');
    const img = document.createElement('img');
    img.src = 'kazuha.png';
    img.alt = 'Lui';
    img.style.cssText = 'width:100%;height:100%;object-fit:contain;';
    img.onerror = function() {
      this.style.display = 'none';
      const fb = document.createElement('img');
      fb.src = 'kazuha.png';
      fb.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      obs.appendChild(fb);
    };
    obs.appendChild(img);
  } else {
    const span = document.createElement('span');
    const emojiSize = Math.min(h, 40);
    span.style.cssText = `font-size:${emojiSize}px;line-height:1;`;
    span.textContent = obstacleEmojis[obstaclesPassed % obstacleEmojis.length];
    obs.appendChild(span);
  }

  const speed = 2100 + obstaclesPassed * 60;
  obs.style.animationDuration = speed + 'ms';
  obs.classList.add('moving');
  gameArea.appendChild(obs);
  currentObstacle = obs;

  obs.addEventListener('animationend', () => {
    if (!gameRunning) return;
    if (!isFinal) {
      obstaclesPassed++;
      obsCounter.textContent = obstaclesPassed;
      obs.remove();
      currentObstacle = null;
      if (obstaclesPassed < OBS_COUNT_TARGET) {
        scheduleNext();
      } else {
        setTimeout(() => spawnObstacle(true), 800);
      }
    } else {
      // lei ha saltato il 7° ostacolo (me)!
      obs.remove();
      currentObstacle = null;
      gameRunning = false;
      cancelAnimationFrame(rafId);
      clearTimeout(obsTimer);

      setTimeout(() => {
        const msg = document.createElement('div');
        msg.style.cssText = `
          position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
          background:rgba(0,0,0,.55); border-radius:13px; z-index:50;
          font-family:'Dancing Script',cursive; color:white; text-align:center;
          padding:1rem; opacity:0; transition:opacity 1s ease;
          flex-direction:column; gap:.6rem;
        `;
        msg.innerHTML = `
          <span style="font-size:clamp(1.1rem,4vw,1.5rem);line-height:1.3">
            💔 Mi stai tradendo? Davvero? Con la tizia di ig?<br>Ricarica e riprova!
          </span>
          <button onclick="location.reload()" style="
            background:var(--rose,#e8517a);color:white;border:none;border-radius:50px;
            padding:.6rem 1.6rem;font-size:.95rem;cursor:pointer;
            font-family:'Lato',sans-serif;font-weight:700;margin-top:.3rem;min-height:44px;
          ">↺ Ricarica</button>
        `;
        gameArea.appendChild(msg);
        requestAnimationFrame(() => requestAnimationFrame(() => { msg.style.opacity = '1'; }));
      }, 5000);
    }
  });
}

function scheduleNext() {
  const delay = 600 + Math.random() * 400;
  obsTimer = setTimeout(() => spawnObstacle(false), delay);
}

/* --- Jump --- */
function doJump() {
  if (jumping || !gameRunning) return;
  jumping = true;
  updateJumpHeight();
  player.classList.add('jumping');
  clearTimeout(jumpTimeout);
  jumpTimeout = setTimeout(() => {
    player.classList.remove('jumping');
    jumping = false;
  }, 650);
}

/* --- Collision --- */
function collisionLoop() {
  if (!gameRunning) return;

  if (currentObstacle) {
    const pr = player.getBoundingClientRect();
    const or = currentObstacle.getBoundingClientRect();

    const px1 = pr.left  + 8,  px2 = pr.right  - 8;
    const py1 = pr.top   + 8,  py2 = pr.bottom - 4;
    const ox1 = or.left  + 4,  ox2 = or.right  - 4;
    const oy1 = or.top   + 4,  oy2 = or.bottom - 4;

    const hit = px2 > ox1 && px1 < ox2 && py2 > oy1 && py1 < oy2;

    if (hit) {
      endGame(currentObstacle.classList.contains('me-obstacle'));
      return;
    }
  }

  rafId = requestAnimationFrame(collisionLoop);
}

/* --- Start / End --- */
function startGame() {
  gameRunning     = true;
  jumping         = false;
  obstaclesPassed = 0;
  currentObstacle = null;
  obsCounter.textContent = '0';

  gameArea.querySelectorAll('.obstacle').forEach(o => o.remove());
  gameArea.querySelectorAll('.game-over-overlay').forEach(o => o.remove());
  player.classList.remove('jumping');

  updateJumpHeight();

  btnStart.disabled = true;
  btnStart.textContent = '▶ In corso…';

  scheduleNext();
  rafId = requestAnimationFrame(collisionLoop);
}

function endGame(won) {
  gameRunning = false;
  cancelAnimationFrame(rafId);
  clearTimeout(obsTimer);
  clearTimeout(jumpTimeout);

  if (won) {
    gameArea.querySelectorAll('.obstacle').forEach(o => o.remove());
    setTimeout(() => showScreen('screen-win'), 600);
  } else {
    gameArea.querySelectorAll('.obstacle').forEach(o => {
      o.style.animationPlayState = 'paused';
    });
    const overlay = document.createElement('div');
    overlay.className = 'game-over-overlay';
    overlay.innerHTML = `<span>💥 Riprova!</span><button id="retry-btn">↺ Di nuovo</button>`;
    gameArea.appendChild(overlay);
    document.getElementById('retry-btn').addEventListener('click', () => {
      overlay.remove();
      btnStart.disabled = false;
      btnStart.textContent = '▶ Ricomincia';
    });
    btnStart.disabled = false;
    btnStart.textContent = '▶ Ricomincia';
  }
}

/* --- Controls --- */
// Keyboard
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    doJump();
  }
});

// Touch – tap-zone (transparent overlay on game area)
tapZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  doJump();
}, { passive: false });

// Fallback click on game area
gameArea.addEventListener('click', (e) => {
  // avoid double-firing with touchstart
  if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
  doJump();
});

btnStart.addEventListener('click', () => {
  if (!gameRunning) startGame();
});

/* ============================================================
   3. WIN & PRIZE
   ============================================================ */
document.getElementById('btn-win-continue').addEventListener('click', () => {
  showScreen('screen-prize');
});
document.getElementById('btn-prize-continue').addEventListener('click', () => {
  window.location.href = 'domande.html';
});