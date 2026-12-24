import "./focus-timer";

// STUDYOS - Study Planner & Tracker App

interface StudyTask {
  id: number;
  title: string;
  course: string;
  completed: boolean;
}

// Small console demonstration retained from the original project.
const tasks: StudyTask[] = [];

function addTask(title: string, course: string): void {
  tasks.push({ id: Date.now(), title, course, completed: false });
  console.log("Study task added:", tasks[tasks.length - 1]);
}

function displayTasks(): void {
  console.log("My Study Tasks:");
  tasks.forEach((task) => {
    console.log(
      `${task.title} - ${task.course} - ${task.completed ? "Completed" : "Pending"}`,
    );
  });
}

addTask("Read Chapter 1", "Computer Science");
displayTasks();

// ==============================
// COURSE MANAGEMENT
// ==============================

interface StudyCourse {
  id: number;
  code: string;
  title: string;
  lecturer: string;
  credits: number;
  semester: string;
}

const courses: StudyCourse[] = [];
let editingCourseId: number | null = null;

function saveCourses(): void {
  localStorage.setItem("studyos-courses", JSON.stringify(courses));
}

function loadCourses(): void {
  const savedCourses = localStorage.getItem("studyos-courses");
  if (!savedCourses) return;

  try {
    const parsed: unknown = JSON.parse(savedCourses);
    if (Array.isArray(parsed)) {
      parsed.forEach((item: StudyCourse) => {
        if (
          item &&
          typeof item.id === "number" &&
          typeof item.code === "string" &&
          typeof item.title === "string" &&
          typeof item.lecturer === "string" &&
          typeof item.credits === "number" &&
          typeof item.semester === "string"
        )
          courses.push(item);
      });
    }
  } catch {
    console.error("Could not load saved courses.");
  }
}

const courseDialog =
  document.querySelector<HTMLDialogElement>("#course-dialog");
const addCourseButton =
  document.querySelector<HTMLButtonElement>("#add-course-btn");
const closeCourseButton = document.querySelector<HTMLButtonElement>(
  "#close-course-dialog",
);
const cancelCourseButton =
  document.querySelector<HTMLButtonElement>("#cancel-course");
const courseForm = document.querySelector<HTMLFormElement>("#course-form");
const courseList = document.querySelector<HTMLDivElement>("#course-list");
const totalCourses = document.querySelector<HTMLElement>("#total-courses");
const totalCredits = document.querySelector<HTMLElement>("#total-credits");

function resetCourseForm(): void {
  courseForm?.reset();
  editingCourseId = null;
  const title = courseDialog?.querySelector("h2");
  if (title) title.textContent = "Add a New Course";
  const submit = courseForm?.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  );
  if (submit) submit.textContent = "Save Course";
}

addCourseButton?.addEventListener("click", () => {
  resetCourseForm();
  courseDialog?.showModal();
});
closeCourseButton?.addEventListener("click", () => {
  courseDialog?.close();
  resetCourseForm();
});
cancelCourseButton?.addEventListener("click", () => {
  courseDialog?.close();
  resetCourseForm();
});

function displayCourses(): void {
  if (!courseList || !totalCourses || !totalCredits) return;

  courseList.innerHTML = "";
  totalCourses.textContent = String(courses.length);
  totalCredits.textContent = String(
    courses.reduce((sum, course) => sum + course.credits, 0),
  );

  if (courses.length === 0) {
    courseList.innerHTML = `<div class="empty-state"><div class="empty-icon">▤</div><h3>No courses added yet</h3><p>Add your university courses to start organising your semester.</p></div>`;
    updateDashboardStats();
    return;
  }

  courses.forEach((course) => {
    const card = document.createElement("article");
    card.className = "course-card";

    const heading = document.createElement("h3");
    heading.textContent = course.code;
    const title = document.createElement("p");
    title.textContent = course.title;
    const lecturer = document.createElement("p");
    lecturer.textContent = `Lecturer: ${course.lecturer}`;
    const details = document.createElement("p");
    details.textContent = `${course.credits} Credit Hours | ${course.semester}`;

    const actions = document.createElement("div");
    actions.className = "course-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit Course";
    editButton.className = "edit-course-btn";
    editButton.addEventListener("click", () => {
      editingCourseId = course.id;
      document.querySelector<HTMLInputElement>("#course-code")!.value =
        course.code;
      document.querySelector<HTMLInputElement>("#course-title")!.value =
        course.title;
      document.querySelector<HTMLInputElement>("#course-lecturer")!.value =
        course.lecturer;
      document.querySelector<HTMLInputElement>("#course-credits")!.value =
        String(course.credits);
      document.querySelector<HTMLSelectElement>("#course-semester")!.value =
        course.semester;
      const dialogTitle = courseDialog?.querySelector("h2");
      if (dialogTitle) dialogTitle.textContent = "Edit Course";
      const submit = courseForm?.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      );
      if (submit) submit.textContent = "Update Course";
      courseDialog?.showModal();
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete Course";
    deleteButton.className = "delete-course-btn";
    deleteButton.addEventListener("click", () => {
      if (!confirm(`Are you sure you want to delete ${course.code}?`)) return;
      const index = courses.findIndex((item) => item.id === course.id);
      if (index !== -1) {
        courses.splice(index, 1);
        saveCourses();
        displayCourses();
        populateAssignmentCourseOptions();
      }
    });

    actions.append(editButton, deleteButton);
    card.append(heading, title, lecturer, details, actions);
    courseList.appendChild(card);
  });

  updateDashboardStats();
}

courseForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const code =
    document
      .querySelector<HTMLInputElement>("#course-code")
      ?.value.trim()
      .toUpperCase() ?? "";
  const title =
    document.querySelector<HTMLInputElement>("#course-title")?.value.trim() ??
    "";
  const lecturer =
    document
      .querySelector<HTMLInputElement>("#course-lecturer")
      ?.value.trim() ?? "";
  const credits = Number(
    document.querySelector<HTMLInputElement>("#course-credits")?.value,
  );
  const semester =
    document.querySelector<HTMLSelectElement>("#course-semester")?.value ?? "";

  if (
    !code ||
    !title ||
    !lecturer ||
    !semester ||
    !Number.isInteger(credits) ||
    credits < 1 ||
    credits > 30
  ) {
    alert("Please enter valid course details.");
    return;
  }

  if (editingCourseId !== null) {
    const index = courses.findIndex((course) => course.id === editingCourseId);
    if (index !== -1)
      courses[index] = {
        id: editingCourseId,
        code,
        title,
        lecturer,
        credits,
        semester,
      };
  } else {
    courses.push({ id: Date.now(), code, title, lecturer, credits, semester });
  }

  saveCourses();
  displayCourses();
  populateAssignmentCourseOptions();
  courseDialog?.close();
  resetCourseForm();
});

// ==============================
// ASSIGNMENTS MANAGEMENT
// ==============================

type AssignmentPriority = "Low" | "Medium" | "High";

interface StudyAssignment {
  id: string;
  title: string;
  courseId: number;
  courseCode: string;
  dueDate: string;
  priority: AssignmentPriority;
  description: string;
  completed: boolean;
  createdAt: string;
}

const assignments: StudyAssignment[] = [];
let editingAssignmentId: string | null = null;

function saveAssignments(): void {
  localStorage.setItem("studyos-assignments", JSON.stringify(assignments));
}

function loadAssignments(): void {
  const saved = localStorage.getItem("studyos-assignments");
  if (!saved) return;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      parsed.forEach((item: StudyAssignment) => {
        if (
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.courseId === "number" &&
          typeof item.courseCode === "string" &&
          typeof item.dueDate === "string" &&
          ["Low", "Medium", "High"].includes(item.priority) &&
          typeof item.description === "string" &&
          typeof item.completed === "boolean"
        )
          assignments.push({ ...item, createdAt: item.createdAt ?? "" });
      });
    }
  } catch {
    console.error("Could not load saved assignments.");
  }
}

const assignmentDialog =
  document.querySelector<HTMLDialogElement>("#assignment-dialog");
const assignmentForm =
  document.querySelector<HTMLFormElement>("#assignment-form");
const assignmentList =
  document.querySelector<HTMLDivElement>("#assignment-list");
const assignmentCourseSelect =
  document.querySelector<HTMLSelectElement>("#assignment-course");
const addAssignmentButton = document.querySelector<HTMLButtonElement>(
  "#add-assignment-btn",
);

function getLocalDateString(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function getAssignmentStatus(
  assignment: StudyAssignment,
): "Completed" | "Overdue" | "Pending" {
  if (assignment.completed) return "Completed";
  return assignment.dueDate < getLocalDateString() ? "Overdue" : "Pending";
}

function populateAssignmentCourseOptions(selectedId?: number): void {
  if (!assignmentCourseSelect) return;
  assignmentCourseSelect.innerHTML = `<option value="">Select a registered course</option>`;
  courses.forEach((course) => {
    const option = document.createElement("option");
    option.value = String(course.id);
    option.textContent = `${course.code} — ${course.title}`;
    assignmentCourseSelect.appendChild(option);
  });
  if (selectedId !== undefined)
    assignmentCourseSelect.value = String(selectedId);
}

function resetAssignmentForm(): void {
  assignmentForm?.reset();
  editingAssignmentId = null;
  populateAssignmentCourseOptions();
  const title = document.querySelector<HTMLElement>("#assignment-dialog-title");
  if (title) title.textContent = "Add an Assignment";
  const submit = document.querySelector<HTMLButtonElement>(
    "#save-assignment-btn",
  );
  if (submit) submit.textContent = "Save Assignment";
}

function openAssignmentDialog(assignment?: StudyAssignment): void {
  if (courses.length === 0) {
    alert("Please add a course before creating an assignment.");
    document.querySelector("#courses")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  resetAssignmentForm();
  populateAssignmentCourseOptions(assignment?.courseId);

  if (assignment) {
    editingAssignmentId = assignment.id;
    document.querySelector<HTMLInputElement>("#assignment-title")!.value =
      assignment.title;
    document.querySelector<HTMLInputElement>("#assignment-due-date")!.value =
      assignment.dueDate;
    document.querySelector<HTMLSelectElement>("#assignment-priority")!.value =
      assignment.priority;
    document.querySelector<HTMLTextAreaElement>(
      "#assignment-description",
    )!.value = assignment.description;
    const title = document.querySelector<HTMLElement>(
      "#assignment-dialog-title",
    );
    if (title) title.textContent = "Edit Assignment";
    const submit = document.querySelector<HTMLButtonElement>(
      "#save-assignment-btn",
    );
    if (submit) submit.textContent = "Update Assignment";
  }

  assignmentDialog?.showModal();
}

addAssignmentButton?.addEventListener("click", () => openAssignmentDialog());
document
  .querySelector<HTMLButtonElement>("#close-assignment-dialog")
  ?.addEventListener("click", () => {
    assignmentDialog?.close();
    resetAssignmentForm();
  });
document
  .querySelector<HTMLButtonElement>("#cancel-assignment")
  ?.addEventListener("click", () => {
    assignmentDialog?.close();
    resetAssignmentForm();
  });

assignmentForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const title =
    document
      .querySelector<HTMLInputElement>("#assignment-title")
      ?.value.trim() ?? "";
  const courseId = Number(assignmentCourseSelect?.value);
  const course = courses.find((item) => item.id === courseId);
  const dueDate =
    document.querySelector<HTMLInputElement>("#assignment-due-date")?.value ??
    "";
  const priority = document.querySelector<HTMLSelectElement>(
    "#assignment-priority",
  )?.value as AssignmentPriority;
  const description =
    document
      .querySelector<HTMLTextAreaElement>("#assignment-description")
      ?.value.trim() ?? "";

  if (
    !title ||
    !course ||
    !dueDate ||
    dueDate < "2000-01-01" ||
    !["Low", "Medium", "High"].includes(priority)
  ) {
    alert(
      "Please complete the assignment title, course, due date and priority.",
    );
    return;
  }

  if (editingAssignmentId) {
    const index = assignments.findIndex(
      (item) => item.id === editingAssignmentId,
    );
    if (index !== -1) {
      assignments[index] = {
        ...assignments[index],
        title,
        courseId,
        courseCode: course.code,
        dueDate,
        priority,
        description,
      };
    }
  } else {
    assignments.push({
      id: crypto.randomUUID(),
      title,
      courseId,
      courseCode: course.code,
      dueDate,
      priority,
      description,
      completed: false,
      createdAt: new Date().toISOString(),
    });
  }

  saveAssignments();
  displayAssignments();
  assignmentDialog?.close();
  resetAssignmentForm();
});

function formatDueDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function displayAssignments(): void {
  if (!assignmentList) return;
  assignmentList.innerHTML = "";

  const sorted = [...assignments].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  const pendingCount = assignments.filter(
    (item) => !item.completed && getAssignmentStatus(item) === "Pending",
  ).length;
  const overdueCount = assignments.filter(
    (item) => getAssignmentStatus(item) === "Overdue",
  ).length;

  const totalElement = document.querySelector<HTMLElement>("#assignment-total");
  const pendingElement = document.querySelector<HTMLElement>(
    "#assignment-pending",
  );
  const overdueElement = document.querySelector<HTMLElement>(
    "#assignment-overdue",
  );
  if (totalElement) totalElement.textContent = String(assignments.length);
  if (pendingElement) pendingElement.textContent = String(pendingCount);
  if (overdueElement) overdueElement.textContent = String(overdueCount);

  if (sorted.length === 0) {
    assignmentList.innerHTML = `<div class="empty-state"><div class="empty-icon">☷</div><h3>No assignments yet</h3><p>Add an assignment to start tracking your deadlines.</p></div>`;
    updateDashboardStats();
    return;
  }

  sorted.forEach((assignment) => {
    const status = getAssignmentStatus(assignment);
    const card = document.createElement("article");
    card.className = `assignment-card${assignment.completed ? " is-completed" : ""}`;

    const top = document.createElement("div");
    top.className = "assignment-card-top";
    const info = document.createElement("div");
    info.className = "assignment-info";
    const heading = document.createElement("h3");
    heading.textContent = assignment.title;
    const course = document.createElement("p");
    course.className = "assignment-course";
    course.textContent = assignment.courseCode;
    info.append(heading, course);

    const badge = document.createElement("span");
    badge.className = `status-badge status-${status.toLowerCase()}`;
    badge.textContent = status;
    top.append(info, badge);

    const meta = document.createElement("div");
    meta.className = "assignment-meta";
    const due = document.createElement("span");
    due.textContent = `Due: ${formatDueDate(assignment.dueDate)}`;
    const priority = document.createElement("span");
    priority.className = `priority priority-${assignment.priority.toLowerCase()}`;
    priority.textContent = `${assignment.priority} priority`;
    meta.append(due, priority);

    card.append(top, meta);

    if (assignment.description) {
      const description = document.createElement("p");
      description.className = "assignment-description";
      description.textContent = assignment.description;
      card.appendChild(description);
    }

    const actions = document.createElement("div");
    actions.className = "assignment-actions";

    const completeButton = document.createElement("button");
    completeButton.type = "button";
    completeButton.className = "complete-assignment-btn";
    completeButton.textContent = assignment.completed
      ? "Mark Pending"
      : "Mark Complete";
    completeButton.addEventListener("click", () => {
      assignment.completed = !assignment.completed;
      saveAssignments();
      displayAssignments();
    });

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-course-btn";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () =>
      openAssignmentDialog(assignment),
    );

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-course-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => {
      if (!confirm(`Delete "${assignment.title}"?`)) return;
      const index = assignments.findIndex((item) => item.id === assignment.id);
      if (index !== -1) assignments.splice(index, 1);
      saveAssignments();
      displayAssignments();
    });

    actions.append(completeButton, editButton, deleteButton);
    card.appendChild(actions);
    assignmentList.appendChild(card);
  });

  updateDashboardStats();
}

function updateDashboardStats(): void {
  const coursesStat = document.querySelector<HTMLElement>("#stat-courses");
  const pendingStat = document.querySelector<HTMLElement>("#stat-pending");
  const completedStat = document.querySelector<HTMLElement>("#stat-completed");

  if (coursesStat) coursesStat.textContent = String(courses.length);
  if (pendingStat)
    pendingStat.textContent = String(
      assignments.filter((item) => !item.completed).length,
    );
  if (completedStat)
    completedStat.textContent = String(
      assignments.filter((item) => item.completed).length,
    );

  const completed = assignments.filter((item) => item.completed).length;
  const percentage =
    assignments.length === 0
      ? 0
      : Math.round((completed / assignments.length) * 100);
  const progress = document.querySelector<HTMLElement>("#progress-percent");
  const heading = document.querySelector<HTMLElement>("#progress-heading");
  const description = document.querySelector<HTMLElement>(
    "#progress-description",
  );
  if (progress) {
    progress.textContent = `${percentage}%`;
    const circle = progress.parentElement as HTMLElement;
    circle.style.background = `conic-gradient(var(--gold) ${percentage * 3.6}deg, var(--blue-light) 0deg)`;
    circle.style.border = "none";
  }
  if (heading)
    heading.textContent =
      assignments.length > 0 && percentage === 100
        ? "Excellent work!"
        : "Keep making progress!";
  if (description)
    description.textContent = `${completed} of ${assignments.length} assignments completed.`;
}

// ==============================
// TIMETABLE MANAGEMENT
// ==============================

type SessionType = "Lecture" | "Tutorial" | "Laboratory" | "Study" | "Other";

type WeekDay =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

interface StudySession {
  id: string;
  title: string;
  courseId: number;
  courseCode: string;
  type: SessionType;
  day: WeekDay;
  startTime: string;
  endTime: string;
  location: string;
  notes: string;
}

const weekDays: WeekDay[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const sessions: StudySession[] = [];
let editingSessionId: string | null = null;

function saveSessions(): void {
  localStorage.setItem("studyos-timetable", JSON.stringify(sessions));
}

function loadSessions(): void {
  const saved = localStorage.getItem("studyos-timetable");
  if (!saved) return;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return;
    parsed.forEach((item: StudySession) => {
      if (
        item &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.courseId === "number" &&
        typeof item.courseCode === "string" &&
        ["Lecture", "Tutorial", "Laboratory", "Study", "Other"].includes(
          item.type,
        ) &&
        weekDays.includes(item.day) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(item.startTime) &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(item.endTime) &&
        item.startTime < item.endTime &&
        typeof item.location === "string" &&
        typeof item.notes === "string"
      )
        sessions.push(item);
    });
  } catch {
    console.error("Could not load saved timetable sessions.");
  }
}

const sessionDialog =
  document.querySelector<HTMLDialogElement>("#session-dialog");
const sessionForm = document.querySelector<HTMLFormElement>("#session-form");
const sessionCourseSelect =
  document.querySelector<HTMLSelectElement>("#session-course");
const timetableWeek = document.querySelector<HTMLDivElement>("#timetable-week");
const addSessionButton =
  document.querySelector<HTMLButtonElement>("#add-session-btn");
const dayFilter = document.querySelector<HTMLSelectElement>(
  "#timetable-day-filter",
);

function populateSessionCourseOptions(selectedId?: number): void {
  if (!sessionCourseSelect) return;
  sessionCourseSelect.innerHTML = `<option value="">Select a registered course</option>`;
  courses.forEach((course) => {
    const option = document.createElement("option");
    option.value = String(course.id);
    option.textContent = `${course.code} — ${course.title}`;
    sessionCourseSelect.appendChild(option);
  });
  if (selectedId !== undefined) sessionCourseSelect.value = String(selectedId);
}

function resetSessionForm(): void {
  sessionForm?.reset();
  editingSessionId = null;
  populateSessionCourseOptions();
  const title = document.querySelector<HTMLElement>("#session-dialog-title");
  if (title) title.textContent = "Add a Timetable Session";
  const submit = document.querySelector<HTMLButtonElement>("#save-session-btn");
  if (submit) submit.textContent = "Save Session";
}

function openSessionDialog(session?: StudySession): void {
  if (courses.length === 0) {
    alert("Please add a course before creating a timetable session.");
    document.querySelector("#courses")?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  resetSessionForm();
  populateSessionCourseOptions(session?.courseId);
  if (session) {
    editingSessionId = session.id;
    document.querySelector<HTMLInputElement>("#session-title")!.value =
      session.title;
    document.querySelector<HTMLSelectElement>("#session-type")!.value =
      session.type;
    document.querySelector<HTMLSelectElement>("#session-day")!.value =
      session.day;
    document.querySelector<HTMLInputElement>("#session-start")!.value =
      session.startTime;
    document.querySelector<HTMLInputElement>("#session-end")!.value =
      session.endTime;
    document.querySelector<HTMLInputElement>("#session-location")!.value =
      session.location;
    document.querySelector<HTMLTextAreaElement>("#session-notes")!.value =
      session.notes;
    const title = document.querySelector<HTMLElement>("#session-dialog-title");
    if (title) title.textContent = "Edit Timetable Session";
    const submit =
      document.querySelector<HTMLButtonElement>("#save-session-btn");
    if (submit) submit.textContent = "Update Session";
  }
  sessionDialog?.showModal();
}

addSessionButton?.addEventListener("click", () => openSessionDialog());
document
  .querySelector<HTMLButtonElement>("#close-session-dialog")
  ?.addEventListener("click", () => {
    sessionDialog?.close();
    resetSessionForm();
  });
document
  .querySelector<HTMLButtonElement>("#cancel-session")
  ?.addEventListener("click", () => {
    sessionDialog?.close();
    resetSessionForm();
  });
dayFilter?.addEventListener("change", displayTimetable);

sessionForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const title =
    document.querySelector<HTMLInputElement>("#session-title")?.value.trim() ??
    "";
  const courseId = Number(sessionCourseSelect?.value);
  const course = courses.find((item) => item.id === courseId);
  const type = document.querySelector<HTMLSelectElement>("#session-type")
    ?.value as SessionType;
  const day = document.querySelector<HTMLSelectElement>("#session-day")
    ?.value as WeekDay;
  const startTime =
    document.querySelector<HTMLInputElement>("#session-start")?.value ?? "";
  const endTime =
    document.querySelector<HTMLInputElement>("#session-end")?.value ?? "";
  const location =
    document
      .querySelector<HTMLInputElement>("#session-location")
      ?.value.trim() ?? "";
  const notes =
    document
      .querySelector<HTMLTextAreaElement>("#session-notes")
      ?.value.trim() ?? "";

  if (
    !title ||
    !course ||
    !weekDays.includes(day) ||
    !startTime ||
    !endTime ||
    startTime >= endTime ||
    !["Lecture", "Tutorial", "Laboratory", "Study", "Other"].includes(type)
  ) {
    alert(
      "Please enter valid session details. The end time must be later than the start time.",
    );
    return;
  }

  const conflict = sessions.find(
    (item) =>
      item.id !== editingSessionId &&
      item.day === day &&
      startTime < item.endTime &&
      endTime > item.startTime,
  );
  if (conflict) {
    alert(
      `This session overlaps with ${conflict.title} (${conflict.startTime}–${conflict.endTime}) on ${day}. Please choose another time.`,
    );
    return;
  }

  if (editingSessionId) {
    const index = sessions.findIndex((item) => item.id === editingSessionId);
    if (index !== -1)
      sessions[index] = {
        id: editingSessionId,
        title,
        courseId,
        courseCode: course.code,
        type,
        day,
        startTime,
        endTime,
        location,
        notes,
      };
  } else {
    sessions.push({
      id: crypto.randomUUID(),
      title,
      courseId,
      courseCode: course.code,
      type,
      day,
      startTime,
      endTime,
      location,
      notes,
    });
  }

  saveSessions();
  displayTimetable();
  sessionDialog?.close();
  resetSessionForm();
});

function formatTime(time: string): string {
  const [hourText, minute] = time.split(":");
  const hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute} ${suffix}`;
}

function displayTimetable(): void {
  if (!timetableWeek) return;
  timetableWeek.innerHTML = "";
  const total = document.querySelector<HTMLElement>("#session-total");
  if (total) total.textContent = String(sessions.length);

  const selectedDay = dayFilter?.value ?? "All";
  const daysToShow =
    selectedDay === "All"
      ? weekDays
      : weekDays.filter((day) => day === selectedDay);
  const hasVisibleSessions = sessions.some((session) =>
    daysToShow.includes(session.day),
  );

  if (!hasVisibleSessions) {
    const empty = document.createElement("div");
    empty.className = "empty-state timetable-empty";
    const icon = document.createElement("div");
    icon.className = "empty-icon";
    icon.textContent = "▦";
    const heading = document.createElement("h3");
    heading.textContent =
      selectedDay === "All"
        ? "No sessions scheduled"
        : `No sessions on ${selectedDay}`;
    const description = document.createElement("p");
    description.textContent =
      "Add your lectures and study sessions to build your weekly timetable.";
    empty.append(icon, heading, description);
    timetableWeek.appendChild(empty);
    return;
  }

  daysToShow.forEach((day) => {
    const daySessions = sessions
      .filter((session) => session.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const column = document.createElement("section");
    column.className = "timetable-day";
    const heading = document.createElement("h3");
    heading.className = "timetable-day-heading";
    heading.textContent = day;
    const count = document.createElement("span");
    count.textContent = String(daySessions.length);
    heading.appendChild(count);
    column.appendChild(heading);

    if (daySessions.length === 0) {
      const empty = document.createElement("p");
      empty.className = "timetable-day-empty";
      empty.textContent = "No sessions";
      column.appendChild(empty);
    }

    daySessions.forEach((session) => {
      const card = document.createElement("article");
      card.className = "timetable-session-card";
      const time = document.createElement("p");
      time.className = "timetable-session-time";
      time.textContent = `${formatTime(session.startTime)} – ${formatTime(session.endTime)}`;
      const title = document.createElement("h4");
      title.textContent = session.title;
      const course = document.createElement("p");
      course.className = "timetable-session-course";
      course.textContent = `${session.courseCode} · ${session.type}`;
      card.append(time, title, course);
      if (session.location) {
        const place = document.createElement("p");
        place.className = "timetable-session-detail";
        place.textContent = `⌖ ${session.location}`;
        card.appendChild(place);
      }
      if (session.notes) {
        const note = document.createElement("p");
        note.className = "timetable-session-detail";
        note.textContent = session.notes;
        card.appendChild(note);
      }

      const actions = document.createElement("div");
      actions.className = "timetable-session-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "edit-course-btn";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => openSessionDialog(session));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-course-btn";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => {
        if (!confirm(`Delete the ${session.title} session?`)) return;
        const index = sessions.findIndex((item) => item.id === session.id);
        if (index !== -1) sessions.splice(index, 1);
        saveSessions();
        displayTimetable();
      });
      actions.append(edit, remove);
      card.appendChild(actions);
      column.appendChild(card);
    });
    timetableWeek.appendChild(column);
  });
}
// EXAMINATIONS
const examDialog = document.querySelector<HTMLDialogElement>("#exam-dialog");
const examCourse = document.querySelector<HTMLSelectElement>("#exam-course");

document.querySelector("#add-exam-btn")?.addEventListener("click", () => {
  examCourse?.replaceChildren(
    ...courses.map((c) => new Option(`${c.code} - ${c.title}`, String(c.id))),
  );
  examDialog?.showModal();
});

document.querySelector("#cancel-exam")?.addEventListener("click", () => {
  examDialog?.close();
});
interface Exam {
  id: number;
  courseId: number;
  date: string;
  time: string;
  venue: string;
}

const exams: Exam[] = JSON.parse(localStorage.getItem("studyos-exams") ?? "[]");
const examValue = (id: string) =>
  document.querySelector<HTMLInputElement | HTMLSelectElement>(id)!.value;

function displayExams(): void {
  const list = document.querySelector("#exam-list");
  if (!list) return;
if (exams.length === 0) {
  list.textContent = "No exams added yet.";
  return;
}

  exams.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const today = new Date().setHours(0, 0, 0, 0);

  list.replaceChildren(
    ...exams.map((exam) => {
      const course = courses.find((c) => c.id === exam.courseId);
      const examDay = new Date(`${exam.date}T00:00`).getTime();
      const days = Math.round((examDay - today) / 86400000);
      const when =
        days < 0 ? "Past" : days === 0 ? "Today" : `${days} day(s) left`;
      const item = document.createElement("p");
      item.textContent = `${course?.code ?? "Deleted course"} | ${exam.date} ${exam.time} | ${exam.venue} | ${when}`;
     const remove = document.createElement("button");
remove.type = "button";
remove.className = "secondary-button";
remove.textContent = "Delete";
remove.addEventListener("click", () => {
  if (!confirm("Delete this exam?")) return;
  exams.splice(exams.indexOf(exam), 1);
  localStorage.setItem("studyos-exams", JSON.stringify(exams));
  displayExams();
});
item.append(" ", remove);
      return item;
    }),
  );
}

document.querySelector("#exam-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  exams.push({
    id: Date.now(),
    courseId: Number(examValue("#exam-course")),
    date: examValue("#exam-date"),
    time: examValue("#exam-time"),
    venue: examValue("#exam-venue").trim(),
  });
  localStorage.setItem("studyos-exams", JSON.stringify(exams));
  displayExams();
  examDialog?.close();
});
// ==============================
// INITIALISE APP
// ==============================

loadCourses();
loadAssignments();
loadSessions();
displayCourses();
populateAssignmentCourseOptions();
populateSessionCourseOptions();
displayAssignments();
displayTimetable();
displayExams();
updateDashboardStats();
