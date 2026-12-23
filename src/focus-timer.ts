// STUDYOS - Focus Timer Module

type TimerMode = "focus" | "short" | "long";
type TimerStatus = "idle" | "running" | "paused";

interface FocusSession {
  id: number;
  duration: number;
  completedAt: string;
}

interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remainingMs: number;
  endTime: number | null;
  completedFocusSessions: number;
}

const TIMER_STORAGE = "studyos-focus-timer";
const SESSION_STORAGE = "studyos-focus-sessions";

const DURATIONS: Record<TimerMode, number> = {
  focus: 25 * 60 * 1000,
  short: 5 * 60 * 1000,
  long: 15 * 60 * 1000,
};

const modeNames: Record<TimerMode, string> = {
  focus: "Focus Session",
  short: "Short Break",
  long: "Long Break",
};

const timerDisplay = document.querySelector<HTMLElement>("#timer-display");
const timerStatus = document.querySelector<HTMLElement>("#timer-status");
const progressRing = document.querySelector<HTMLElement>(
  "#timer-progress-ring",
);

const startButton = document.querySelector<HTMLButtonElement>("#timer-start");
const pauseButton = document.querySelector<HTMLButtonElement>("#timer-pause");
const resetButton = document.querySelector<HTMLButtonElement>("#timer-reset");

const focusCountDisplay = document.querySelector<HTMLElement>(
  "#focus-session-count",
);
const todayTimeDisplay =
  document.querySelector<HTMLElement>("#focus-today-time");
const totalTimeDisplay =
  document.querySelector<HTMLElement>("#focus-total-time");
const historyContainer = document.querySelector<HTMLElement>("#focus-history");

const modeButtons =
  document.querySelectorAll<HTMLButtonElement>("[data-timer-mode]");

let state: TimerState = {
  mode: "focus",
  status: "idle",
  remainingMs: DURATIONS.focus,
  endTime: null,
  completedFocusSessions: 0,
};

let sessions: FocusSession[] = [];
let interval: number | null = null;

function loadData(): void {
  try {
    const savedState = localStorage.getItem(TIMER_STORAGE);

    if (savedState) {
      const parsed = JSON.parse(savedState) as Partial<TimerState>;

      if (
        parsed.mode &&
        ["focus", "short", "long"].includes(parsed.mode) &&
        parsed.status &&
        ["idle", "running", "paused"].includes(parsed.status)
      ) {
        state = {
          mode: parsed.mode,
          status: parsed.status,
          remainingMs:
            typeof parsed.remainingMs === "number"
              ? parsed.remainingMs
              : DURATIONS[parsed.mode],
          endTime: typeof parsed.endTime === "number" ? parsed.endTime : null,
          completedFocusSessions:
            typeof parsed.completedFocusSessions === "number"
              ? parsed.completedFocusSessions
              : 0,
        };
      }
    }

    const savedSessions = localStorage.getItem(SESSION_STORAGE);

    if (savedSessions) {
      const parsed = JSON.parse(savedSessions) as FocusSession[];

      if (Array.isArray(parsed)) {
        sessions = parsed.filter(
          (session) =>
            typeof session.id === "number" &&
            typeof session.duration === "number" &&
            typeof session.completedAt === "string",
        );
      }
    }
  } catch {
    console.warn("STUDYOS: Could not load Focus Timer data.");
  }
}

function saveData(): void {
  localStorage.setItem(TIMER_STORAGE, JSON.stringify(state));
  localStorage.setItem(SESSION_STORAGE, JSON.stringify(sessions));
}

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatStudyTime(minutes: number): string {
  if (minutes === 0) return "0 hrs";

  if (minutes < 60) {
    return `${minutes} min`;
  }

  return `${(minutes / 60).toFixed(1)} hrs`;
}

function getTodaySessions(): FocusSession[] {
  const today = new Date().toDateString();

  return sessions.filter(
    (session) => new Date(session.completedAt).toDateString() === today,
  );
}

function updateDashboardHours(): void {
  const totalMinutes = sessions.reduce(
    (total, session) => total + session.duration,
    0,
  );

  const dashboardHours = document.querySelector<HTMLElement>("#stat-hours");

  if (dashboardHours) {
    dashboardHours.textContent = formatStudyTime(totalMinutes);
  }
}

function updateStatistics(): void {
  const todaySessions = getTodaySessions();

  const todayMinutes = todaySessions.reduce(
    (total, session) => total + session.duration,
    0,
  );

  const totalMinutes = sessions.reduce(
    (total, session) => total + session.duration,
    0,
  );

  if (focusCountDisplay) {
    focusCountDisplay.textContent = String(todaySessions.length);
  }

  if (todayTimeDisplay) {
    todayTimeDisplay.textContent = formatStudyTime(todayMinutes);
  }

  if (totalTimeDisplay) {
    totalTimeDisplay.textContent = formatStudyTime(totalMinutes);
  }

  updateDashboardHours();
}

function updateHistory(): void {
  if (!historyContainer) return;

  if (sessions.length === 0) {
    historyContainer.innerHTML = `
      <div class="focus-empty">
        <span>◷</span>
        <p>No completed focus sessions yet.</p>
        <small>Complete your first session to see your history here.</small>
      </div>
    `;
    return;
  }

  const recentSessions = [...sessions]
    .sort(
      (a, b) =>
        new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
    )
    .slice(0, 8);

  historyContainer.innerHTML = recentSessions
    .map((session) => {
      const date = new Date(session.completedAt);

      return `
      <div class="focus-history-item">
        <div class="focus-history-icon">✓</div>
        <div class="focus-history-info">
          <strong>Focus session completed</strong>
          <small>${date.toLocaleDateString()} · ${date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}</small>
        </div>
        <span class="focus-history-duration">${session.duration} min</span>
      </div>
    `;
    })
    .join("");
}

function updateModeButtons(): void {
  modeButtons.forEach((button) => {
    const selected = button.dataset.timerMode === state.mode;

    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

function updateDisplay(): void {
  const remaining =
    state.status === "running" && state.endTime !== null
      ? Math.max(0, state.endTime - Date.now())
      : state.remainingMs;

  if (timerDisplay) {
    timerDisplay.textContent = formatTime(remaining);
  }

  if (timerStatus) {
    if (state.status === "running") {
      timerStatus.textContent = `${modeNames[state.mode]} in progress`;
    } else if (state.status === "paused") {
      timerStatus.textContent = "Timer paused";
    } else {
      timerStatus.textContent = `Ready for ${modeNames[state.mode].toLowerCase()}`;
    }
  }

  const progress = 1 - remaining / DURATIONS[state.mode];
  const percentage = Math.min(100, Math.max(0, progress * 100));

  if (progressRing) {
    progressRing.style.setProperty("--progress", `${percentage * 3.6}deg`);
  }

  if (startButton) {
    startButton.textContent = state.status === "paused" ? "Resume" : "Start";
    startButton.disabled = state.status === "running";
  }

  if (pauseButton) {
    pauseButton.disabled = state.status !== "running";
  }

  if (resetButton) {
    resetButton.disabled = state.status === "idle";
  }

  updateModeButtons();
}

function stopInterval(): void {
  if (interval !== null) {
    window.clearInterval(interval);
    interval = null;
  }
}

function selectMode(mode: TimerMode): void {
  stopInterval();

  state.mode = mode;
  state.status = "idle";
  state.remainingMs = DURATIONS[mode];
  state.endTime = null;

  saveData();
  updateDisplay();
}

function completeSession(): void {
  stopInterval();

  if (state.mode === "focus") {
    const completedSession: FocusSession = {
      id: Date.now(),
      duration: 25,
      completedAt: new Date().toISOString(),
    };

    sessions.push(completedSession);
    state.completedFocusSessions += 1;

    const nextMode: TimerMode =
      state.completedFocusSessions % 4 === 0 ? "long" : "short";

    state.mode = nextMode;

    alert(
      nextMode === "long"
        ? "Excellent work! Four focus sessions completed. Time for a long break."
        : "Focus session completed! Time for a short break.",
    );
  } else {
    state.mode = "focus";
  }

  state.status = "idle";
  state.remainingMs = DURATIONS[state.mode];
  state.endTime = null;

  saveData();
  updateDisplay();
  updateStatistics();
  updateHistory();
}

function tick(): void {
  if (state.status !== "running" || state.endTime === null) return;

  state.remainingMs = Math.max(0, state.endTime - Date.now());

  if (state.remainingMs <= 0) {
    completeSession();
    return;
  }

  updateDisplay();
}

function startTimer(): void {
  if (state.status === "running") return;

  if (state.status === "paused") {
    state.endTime = Date.now() + state.remainingMs;
  } else {
    state.endTime = Date.now() + state.remainingMs;
  }

  state.status = "running";

  saveData();
  updateDisplay();

  stopInterval();
  interval = window.setInterval(tick, 250);
}

function pauseTimer(): void {
  if (state.status !== "running" || state.endTime === null) return;

  state.remainingMs = Math.max(0, state.endTime - Date.now());

  if (state.remainingMs <= 0) {
    completeSession();
    return;
  }

  state.status = "paused";
  state.endTime = null;

  stopInterval();
  saveData();
  updateDisplay();
}

function resetTimer(): void {
  stopInterval();

  state.status = "idle";
  state.remainingMs = DURATIONS[state.mode];
  state.endTime = null;

  saveData();
  updateDisplay();
}

function initializeTimer(): void {
  loadData();

  if (state.status === "running") {
    if (state.endTime === null) {
      state.status = "idle";
      state.remainingMs = DURATIONS[state.mode];
    } else if (state.endTime <= Date.now()) {
      state.remainingMs = 0;
      completeSession();
    } else {
      state.remainingMs = state.endTime - Date.now();
      interval = window.setInterval(tick, 250);
    }
  }

  startButton?.addEventListener("click", startTimer);
  pauseButton?.addEventListener("click", pauseTimer);
  resetButton?.addEventListener("click", resetTimer);

  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.timerMode;

      if (mode === "focus" || mode === "short" || mode === "long") {
        selectMode(mode);
      }
    });
  });

  updateDisplay();
  updateStatistics();
  updateHistory();
}

initializeTimer();
