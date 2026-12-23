// STUDYOS - Study Planner & Tracker App

interface StudyTask {
  id: number;
  title: string;
  course: string;
  completed: boolean;
}

// Store study tasks
const tasks: StudyTask[] = [];

// Add a new study task
function addTask(title: string, course: string): void {
  const task: StudyTask = {
    id: Date.now(),
    title,
    course,
    completed: false,
  };

  tasks.push(task);
  console.log("Study task added:", task);
}

// Display all study tasks
function displayTasks(): void {
  console.log("My Study Tasks:");

  tasks.forEach((task) => {
    console.log(
      `${task.title} - ${task.course} - ${
        task.completed ? "Completed" : "Pending"
      }`,
    );
  });
}

// Example task
addTask("Read Chapter 1", "Computer Science");

displayTasks();