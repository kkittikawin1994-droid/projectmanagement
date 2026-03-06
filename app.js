const STORAGE_KEY = "project-activity-tracker-v1";

const elements = {
  currentTime: document.getElementById("currentTime"),
  summaryCards: document.getElementById("summaryCards"),
  alertFeed: document.getElementById("alertFeed"),
  taskList: document.getElementById("taskList"),
  nowList: document.getElementById("nowList"),
  todayList: document.getElementById("todayList"),
  dependencyView: document.getElementById("dependencyView"),
  timelineView: document.getElementById("timelineView"),
  timelineDate: document.getElementById("timelineDate"),
  taskForm: document.getElementById("taskForm"),
  formTitle: document.getElementById("formTitle"),
  cancelEditButton: document.getElementById("cancelEditButton"),
  notificationButton: document.getElementById("notificationButton"),
  seedButton: document.getElementById("seedButton"),
  resetButton: document.getElementById("resetButton"),
  searchInput: document.getElementById("searchInput"),
  dependencies: document.getElementById("dependencies"),
};

const state = {
  tasks: [],
  editingTaskId: null,
  searchTerm: "",
  notifiedKeys: new Set(),
};

const sampleTasks = [
  {
    id: crypto.randomUUID(),
    title: "Kickoff ทีมและล็อก requirement",
    project: "Website Revamp",
    description: "สรุปเป้าหมายหลักและยืนยัน scope กับ stakeholder",
    startTime: shiftFromNow(-6),
    endTime: shiftFromNow(-5),
    estimatedHours: 1,
    reminderMinutes: 30,
    status: "done",
    priority: "high",
    dependencies: [],
  },
  {
    id: crypto.randomUUID(),
    title: "ออกแบบ sitemap และ task breakdown",
    project: "Website Revamp",
    description: "แตกงานเป็น phase และลิงก์ dependency",
    startTime: shiftFromNow(-4),
    endTime: shiftFromNow(-2),
    estimatedHours: 2,
    reminderMinutes: 45,
    status: "done",
    priority: "high",
    dependencies: [],
  },
  {
    id: crypto.randomUUID(),
    title: "จัดทำ wireframe หน้า Landing",
    project: "Website Revamp",
    description: "ทำโครงหน้าและ flow หลัก",
    startTime: shiftFromNow(-1),
    endTime: shiftFromNow(2),
    estimatedHours: 3,
    reminderMinutes: 30,
    status: "in_progress",
    priority: "high",
    dependencies: [],
  },
  {
    id: crypto.randomUUID(),
    title: "รีวิว wireframe กับ PM",
    project: "Website Revamp",
    description: "สรุป feedback เพื่อ lock layout",
    startTime: shiftFromNow(3),
    endTime: shiftFromNow(4),
    estimatedHours: 1,
    reminderMinutes: 30,
    status: "planned",
    priority: "medium",
    dependencies: [],
  },
  {
    id: crypto.randomUUID(),
    title: "เขียน UI components",
    project: "Website Revamp",
    description: "เริ่มลงมือพัฒนา component หลังรีวิวเสร็จ",
    startTime: shiftFromNow(5),
    endTime: shiftFromNow(9),
    estimatedHours: 4,
    reminderMinutes: 60,
    status: "planned",
    priority: "high",
    dependencies: [],
  },
];

sampleTasks[3].dependencies = [sampleTasks[2].id];
sampleTasks[4].dependencies = [sampleTasks[3].id];

initialize();

function initialize() {
  loadTasks();
  bindEvents();
  if (!state.tasks.length) {
    state.tasks = structuredClone(sampleTasks);
    saveTasks();
  }
  elements.timelineDate.value = formatDateInputValue(new Date());
  render();
  setInterval(render, 60 * 1000);
}

function bindEvents() {
  elements.taskForm.addEventListener("submit", handleSubmit);
  elements.cancelEditButton.addEventListener("click", resetForm);
  elements.notificationButton.addEventListener("click", enableNotifications);
  elements.seedButton.addEventListener("click", seedSampleData);
  elements.resetButton.addEventListener("click", clearAllData);
  elements.timelineDate.addEventListener("change", renderTimeline);
  elements.searchInput.addEventListener("input", (event) => {
    state.searchTerm = event.target.value.trim().toLowerCase();
    renderTaskList();
  });
  elements.taskList.addEventListener("click", handleTaskActions);
  elements.nowList.addEventListener("click", handleQuickActions);
  elements.todayList.addEventListener("click", handleQuickActions);
}

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    state.tasks = [];
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    state.tasks = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to parse saved tasks", error);
    state.tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function render() {
  updateNotificationButton();
  renderClockAndAlerts();
  renderSummary();
  renderDependencyOptions();
  renderQueue();
  renderTaskList();
  renderDependencies();
  renderTimeline();
  emitBrowserNotifications();
}

function renderClockAndAlerts() {
  const now = new Date();
  elements.currentTime.textContent = now.toLocaleString("th-TH", {
    dateStyle: "full",
    timeStyle: "short",
  });
  renderAlerts();
}

function renderSummary() {
  const tasks = state.tasks;
  const nowTasks = tasks.filter((task) => isCurrentTask(task));
  const todayTasks = tasks.filter((task) => touchesDay(task, new Date()) && task.status !== "done");
  const blockedTasks = tasks.filter((task) => isBlocked(task) && task.status !== "done");
  const overdueTasks = tasks.filter((task) => isOverdue(task));

  const cards = [
    { label: "กำลังทำอยู่ตอนนี้", value: nowTasks.length, tone: "active", detail: "อยู่ในช่วงเวลาปัจจุบัน" },
    { label: "ค้างในวันนี้", value: todayTasks.length, tone: "upcoming", detail: "งานที่ยังไม่ปิดภายในวันนี้" },
    { label: "ติด dependency", value: blockedTasks.length, tone: "upcoming", detail: "ยังเริ่มไม่ได้จนกว่างานก่อนหน้าจะเสร็จ" },
    { label: "เลยกำหนด", value: overdueTasks.length, tone: "overdue", detail: "ต้องรีบเคลียร์เพื่อลดงานค้าง" },
  ];

  elements.summaryCards.innerHTML = cards
    .map(
      (card) => `
        <article class="summary-card ${card.tone}">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
          <p>${card.detail}</p>
        </article>
      `
    )
    .join("");
}

function renderAlerts() {
  const now = new Date();
  const alerts = [];
  const currentTasks = state.tasks.filter((task) => isCurrentTask(task));
  const overdueTasks = state.tasks.filter((task) => isOverdue(task));
  const upcomingTasks = state.tasks.filter((task) => isWithinReminderWindow(task, now));
  const blockedToday = state.tasks.filter((task) => touchesDay(task, now) && isBlocked(task) && task.status !== "done");

  currentTasks.forEach((task) => {
    alerts.push({
      level: "info",
      text: `ตอนนี้ควรทำ "${task.title}" (${formatRange(task.startTime, task.endTime)})`,
    });
  });

  overdueTasks.forEach((task) => {
    alerts.push({
      level: "danger",
      text: `งาน "${task.title}" เลยกำหนดแล้วและยังไม่เสร็จ`,
    });
  });

  upcomingTasks.forEach((task) => {
    alerts.push({
      level: "warn",
      text: `ใกล้ถึงเวลา "${task.title}" ภายใน ${task.reminderMinutes} นาที`,
    });
  });

  blockedToday.forEach((task) => {
    alerts.push({
      level: "warn",
      text: `งาน "${task.title}" ยังเริ่มไม่ได้เพราะ dependency ยังไม่เสร็จ`,
    });
  });

  if (!alerts.length) {
    elements.alertFeed.innerHTML = `
      <div class="alert-card info">
        ไม่มีแจ้งเตือนเร่งด่วนในตอนนี้ ระบบจะอัปเดตตามเวลาปัจจุบันอัตโนมัติ
      </div>
    `;
    return;
  }

  elements.alertFeed.innerHTML = alerts
    .slice(0, 8)
    .map(
      (alert) => `
        <div class="alert-card ${alert.level}">
          ${alert.text}
        </div>
      `
    )
    .join("");
}

function renderQueue() {
  const nowTasks = sortByStart(state.tasks.filter((task) => isCurrentTask(task)));
  const todayTasks = sortByStart(
    state.tasks.filter((task) => touchesDay(task, new Date()) && task.status !== "done")
  );

  renderMiniCards(elements.nowList, nowTasks, "ไม่มีงานที่อยู่ในช่วงเวลาตอนนี้");
  renderMiniCards(elements.todayList, todayTasks, "วันนี้ยังไม่มีงานที่ตั้งเวลาไว้");
}

function renderMiniCards(container, tasks, emptyMessage) {
  if (!tasks.length) {
    container.innerHTML = emptyStateMarkup(emptyMessage);
    return;
  }

  container.innerHTML = tasks
    .map(
      (task) => `
        <article class="mini-card">
          <div class="mini-card__top">
            <div>
              <strong>${escapeHtml(task.title)}</strong>
              <p class="mini-card__project">${escapeHtml(task.project || "Uncategorized")}</p>
            </div>
            <span class="pill ${statusTone(task)}">${labelForStatus(task.status)}</span>
          </div>
          <div class="pill-row">
            <span class="pill priority-${task.priority}">${labelForPriority(task.priority)}</span>
            ${isBlocked(task) ? `<span class="pill upcoming">Blocked</span>` : ""}
          </div>
          <div class="task-card__schedule">
            <div class="data-chip">
              <span>เวลา</span>
              <strong>${formatRange(task.startTime, task.endTime)}</strong>
            </div>
            <div class="data-chip">
              <span>ประมาณ</span>
              <strong>${task.estimatedHours} ชม.</strong>
            </div>
          </div>
          <div class="task-actions">
            <button class="small-button" data-action="edit" data-id="${task.id}" type="button">แก้ไข</button>
            <button class="small-button primary" data-action="toggle-status" data-id="${task.id}" type="button">
              ${task.status === "done" ? "เปิดอีกครั้ง" : "เสร็จแล้ว"}
            </button>
          </div>
        </article>
      `
    )
    .join("");
}

function renderTaskList() {
  const filtered = sortByStart(
    state.tasks.filter((task) => {
      if (!state.searchTerm) return true;
      const haystack = `${task.title} ${task.project} ${task.description}`.toLowerCase();
      return haystack.includes(state.searchTerm);
    })
  );

  if (!filtered.length) {
    elements.taskList.innerHTML = emptyStateMarkup("ไม่พบ activity ที่ตรงกับคำค้น");
    return;
  }

  elements.taskList.innerHTML = filtered
    .map((task) => renderTaskCard(task))
    .join("");
}

function renderTaskCard(task) {
  const blocked = isBlocked(task);
  const overdue = isOverdue(task);

  return `
    <article class="task-card ${blocked ? "blocked" : ""} ${overdue ? "overdue" : ""}">
      <div class="task-card__top">
        <div>
          <h3>${escapeHtml(task.title)}</h3>
          <p class="task-card__project">${escapeHtml(task.project || "Uncategorized")}</p>
        </div>
        <div class="pill-row">
          <span class="pill priority-${task.priority}">${labelForPriority(task.priority)}</span>
          <span class="pill ${statusTone(task)}">${labelForStatus(task.status)}</span>
        </div>
      </div>
      <p class="task-card__description">${escapeHtml(task.description || "ไม่มีรายละเอียด")}</p>
      <div class="task-card__schedule">
        <div class="data-chip">
          <span>เริ่ม</span>
          <strong>${formatDateTime(task.startTime)}</strong>
        </div>
        <div class="data-chip">
          <span>สิ้นสุด</span>
          <strong>${formatDateTime(task.endTime)}</strong>
        </div>
        <div class="data-chip">
          <span>ประมาณ</span>
          <strong>${task.estimatedHours} ชม.</strong>
        </div>
        <div class="data-chip">
          <span>เตือนก่อน</span>
          <strong>${task.reminderMinutes} นาที</strong>
        </div>
      </div>
      ${
        task.dependencies.length
          ? `<div class="dependency-pills">
            ${task.dependencies
              .map((dependencyId) => {
                const dependency = getTask(dependencyId);
                if (!dependency) return "";
                return `<span class="pill">${escapeHtml(dependency.title)}</span>`;
              })
              .join("")}
          </div>`
          : ""
      }
      ${
        blocked
          ? `<p class="status-note">ยังเริ่มไม่ได้จนกว่างานก่อนหน้าจะเสร็จ</p>`
          : ""
      }
      <div class="task-actions">
        <button class="small-button" data-action="edit" data-id="${task.id}" type="button">แก้ไข</button>
        <button class="small-button" data-action="delete" data-id="${task.id}" type="button">ลบ</button>
        <button class="small-button primary" data-action="toggle-status" data-id="${task.id}" type="button">
          ${task.status === "done" ? "เปิดอีกครั้ง" : "เสร็จแล้ว"}
        </button>
      </div>
    </article>
  `;
}

function renderDependencies() {
  const tasks = sortByStart(state.tasks);
  if (!tasks.length) {
    elements.dependencyView.innerHTML = emptyStateMarkup("ยังไม่มี dependency");
    return;
  }

  elements.dependencyView.innerHTML = tasks
    .map((task) => {
      const dependencyItems = task.dependencies
        .map((dependencyId) => getTask(dependencyId))
        .filter(Boolean);

      return `
        <article class="dependency-card ${isBlocked(task) ? "blocked" : ""}">
          <div class="dependency-card__top">
            <div>
              <h3 class="dependency-card__title">${escapeHtml(task.title)}</h3>
              <p class="dependency-card__caption">${escapeHtml(task.project || "Uncategorized")}</p>
            </div>
            <span class="pill ${isBlocked(task) ? "upcoming" : "ready"}">
              ${isBlocked(task) ? "Blocked" : "Ready"}
            </span>
          </div>
          <div class="dependency-card__body">
            ${
            dependencyItems.length
              ? `<ul class="dependency-list">
                ${dependencyItems
                  .map(
                    (dependency) =>
                      `<li>${escapeHtml(dependency.title)} · ${labelForStatus(dependency.status)}</li>`
                  )
                  .join("")}
              </ul>`
              : `<p class="meta-line">เริ่มได้ทันที ไม่มีงานก่อนหน้า</p>`
          }
          </div>
        </article>
      `;
    })
    .join("");
}

function renderTimeline() {
  const selectedDate = elements.timelineDate.value || formatDateInputValue(new Date());
  const dayStart = new Date(`${selectedDate}T00:00`);
  const hours = Array.from({ length: 24 }, (_, hour) => hour);

  elements.timelineView.innerHTML = `
    <p class="timeline-date-header">${dayStart.toLocaleDateString("th-TH", { dateStyle: "full" })}</p>
    ${hours
      .map((hour) => {
        const slotStart = new Date(dayStart);
        slotStart.setHours(hour, 0, 0, 0);
        const slotEnd = new Date(slotStart);
        slotEnd.setHours(hour + 1, 0, 0, 0);
        const slotTasks = sortByStart(
          state.tasks.filter((task) => overlaps(task.startTime, task.endTime, slotStart, slotEnd))
        );

        return `
          <div class="timeline-row">
            <div class="hour-label">${String(hour).padStart(2, "0")}:00</div>
            <div class="timeline-slot">
              ${
                slotTasks.length
                  ? slotTasks
                      .map(
                        (task) => `
                          <div class="timeline-task ${isOverdue(task) ? "overdue" : ""}">
                            <strong>${escapeHtml(task.title)}</strong>
                            <div>${formatRange(task.startTime, task.endTime)}</div>
                            <div class="meta-line">${escapeHtml(task.project || "Uncategorized")}</div>
                          </div>
                        `
                      )
                      .join("")
                  : `<span class="field-hint">ไม่มีงานในช่วงนี้</span>`
              }
            </div>
          </div>
        `;
      })
      .join("")}
  `;
}

function renderDependencyOptions() {
  const options = sortByStart(state.tasks)
    .filter((task) => task.id !== state.editingTaskId)
    .map(
      (task) => `
        <option value="${task.id}">
          ${escapeHtml(task.title)} (${labelForStatus(task.status)})
        </option>
      `
    )
    .join("");

  elements.dependencies.innerHTML = options;

  if (state.editingTaskId) {
    const task = getTask(state.editingTaskId);
    if (!task) return;
    Array.from(elements.dependencies.options).forEach((option) => {
      option.selected = task.dependencies.includes(option.value);
    });
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const formData = new FormData(elements.taskForm);
  const startTime = new Date(formData.get("startTime"));
  const endTime = new Date(formData.get("endTime"));

  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    alert("กรุณาระบุเวลาเริ่มและสิ้นสุดให้ถูกต้อง");
    return;
  }

  if (startTime >= endTime) {
    alert("เวลาสิ้นสุดต้องช้ากว่าเวลาเริ่ม");
    return;
  }

  const dependencyIds = Array.from(elements.dependencies.selectedOptions).map((option) => option.value);
  const payload = {
    id: state.editingTaskId || crypto.randomUUID(),
    title: String(formData.get("title")).trim(),
    project: String(formData.get("project")).trim(),
    description: String(formData.get("description")).trim(),
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    estimatedHours: Number(formData.get("estimatedHours")) || 1,
    reminderMinutes: Number(formData.get("reminderMinutes")) || 0,
    status: formData.get("status"),
    priority: formData.get("priority"),
    dependencies: dependencyIds,
  };

  if (createsDependencyCycle(payload.id, payload.dependencies)) {
    alert("dependency วนลูปกันอยู่ กรุณาเลือกงานก่อนหน้าใหม่");
    return;
  }

  if (state.editingTaskId) {
    state.tasks = state.tasks.map((task) => (task.id === payload.id ? payload : task));
  } else {
    state.tasks.push(payload);
  }

  saveTasks();
  resetForm();
  render();
}

function handleTaskActions(event) {
  const target = event.target.closest("button[data-action]");
  if (!target) return;
  performTaskAction(target.dataset.action, target.dataset.id);
}

function handleQuickActions(event) {
  const target = event.target.closest("button[data-action]");
  if (!target) return;
  performTaskAction(target.dataset.action, target.dataset.id);
}

function performTaskAction(action, id) {
  if (action === "edit") {
    startEditing(id);
    return;
  }

  if (action === "delete") {
    state.tasks = state.tasks
      .filter((task) => task.id !== id)
      .map((task) => ({
        ...task,
        dependencies: task.dependencies.filter((dependencyId) => dependencyId !== id),
      }));
    saveTasks();
    if (state.editingTaskId === id) {
      resetForm();
    }
    render();
    return;
  }

  if (action === "toggle-status") {
    state.tasks = state.tasks.map((task) => {
      if (task.id !== id) return task;
      return {
        ...task,
        status: task.status === "done" ? "planned" : "done",
      };
    });
    saveTasks();
    render();
  }
}

function startEditing(id) {
  const task = getTask(id);
  if (!task) return;
  state.editingTaskId = id;
  elements.formTitle.textContent = `แก้ไข activity: ${task.title}`;
  elements.cancelEditButton.classList.remove("hidden");
  document.getElementById("taskId").value = task.id;
  document.getElementById("title").value = task.title;
  document.getElementById("project").value = task.project;
  document.getElementById("description").value = task.description;
  document.getElementById("startTime").value = formatDateTimeInputValue(task.startTime);
  document.getElementById("endTime").value = formatDateTimeInputValue(task.endTime);
  document.getElementById("status").value = task.status;
  document.getElementById("priority").value = task.priority;
  document.getElementById("estimatedHours").value = task.estimatedHours;
  document.getElementById("reminderMinutes").value = task.reminderMinutes;
  renderDependencyOptions();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  state.editingTaskId = null;
  elements.taskForm.reset();
  document.getElementById("estimatedHours").value = 1;
  document.getElementById("reminderMinutes").value = 60;
  document.getElementById("status").value = "planned";
  document.getElementById("priority").value = "medium";
  elements.formTitle.textContent = "เพิ่ม activity ใหม่";
  elements.cancelEditButton.classList.add("hidden");
  renderDependencyOptions();
}

function seedSampleData() {
  state.tasks = structuredClone(sampleTasks);
  state.notifiedKeys.clear();
  saveTasks();
  resetForm();
  render();
}

function clearAllData() {
  state.tasks = [];
  state.notifiedKeys.clear();
  saveTasks();
  resetForm();
  render();
}

function getTask(id) {
  return state.tasks.find((task) => task.id === id);
}

function isCurrentTask(task) {
  if (task.status === "done" || isBlocked(task)) return false;
  const now = new Date();
  return new Date(task.startTime) <= now && new Date(task.endTime) >= now;
}

function isOverdue(task) {
  return task.status !== "done" && new Date(task.endTime) < new Date();
}

function isBlocked(task) {
  if (!task.dependencies.length || task.status === "done") return false;
  return task.dependencies.some((dependencyId) => getTask(dependencyId)?.status !== "done");
}

function isWithinReminderWindow(task, now) {
  if (task.status === "done" || isBlocked(task)) return false;
  const start = new Date(task.startTime);
  const reminderStart = new Date(start.getTime() - task.reminderMinutes * 60 * 1000);
  return now >= reminderStart && now < start;
}

function touchesDay(task, day) {
  const taskStart = new Date(task.startTime);
  const taskEnd = new Date(task.endTime);
  const startOfDay = new Date(day);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(day);
  endOfDay.setHours(23, 59, 59, 999);
  return taskStart <= endOfDay && taskEnd >= startOfDay;
}

function overlaps(taskStart, taskEnd, rangeStart, rangeEnd) {
  const start = new Date(taskStart);
  const end = new Date(taskEnd);
  return start < rangeEnd && end > rangeStart;
}

function createsDependencyCycle(taskId, dependencyIds) {
  const seen = new Set();
  const stack = [...dependencyIds];

  while (stack.length) {
    const currentId = stack.pop();
    if (!currentId || seen.has(currentId)) continue;
    if (currentId === taskId) return true;
    seen.add(currentId);
    const currentTask = getTask(currentId);
    if (currentTask?.dependencies?.length) {
      stack.push(...currentTask.dependencies);
    }
  }

  return false;
}

function sortByStart(tasks) {
  return [...tasks].sort((left, right) => new Date(left.startTime) - new Date(right.startTime));
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatRange(startValue, endValue) {
  const start = new Date(startValue);
  const end = new Date(endValue);
  return `${start.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  })} - ${end.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function labelForPriority(priority) {
  return {
    high: "High",
    medium: "Medium",
    low: "Low",
  }[priority] || priority;
}

function labelForStatus(status) {
  return {
    planned: "Planned",
    in_progress: "In Progress",
    done: "Done",
  }[status] || status;
}

function statusTone(task) {
  if (isOverdue(task)) return "overdue";
  if (isBlocked(task)) return "upcoming";
  if (task.status === "done") return "ready";
  if (task.status === "in_progress") return "active";
  return "ready";
}

function updateNotificationButton() {
  if (!("Notification" in window)) {
    elements.notificationButton.textContent = "เบราว์เซอร์นี้ไม่รองรับแจ้งเตือน";
    elements.notificationButton.disabled = true;
    return;
  }

  if (Notification.permission === "granted") {
    elements.notificationButton.textContent = "แจ้งเตือนเบราว์เซอร์เปิดอยู่";
    elements.notificationButton.disabled = true;
    return;
  }

  if (Notification.permission === "denied") {
    elements.notificationButton.textContent = "แจ้งเตือนถูกบล็อกในเบราว์เซอร์";
    elements.notificationButton.disabled = true;
    return;
  }

  elements.notificationButton.textContent = "เปิดแจ้งเตือนเบราว์เซอร์";
  elements.notificationButton.disabled = false;
}

async function enableNotifications() {
  if (!("Notification" in window)) return;
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    emitBrowserNotifications(true);
  }
  updateNotificationButton();
}

function emitBrowserNotifications(force = false) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const now = new Date();
  const dueNowTasks = state.tasks.filter((task) => isCurrentTask(task));
  const reminderTasks = state.tasks.filter((task) => isWithinReminderWindow(task, now));

  dueNowTasks.forEach((task) => {
    const key = `due-now:${task.id}:${formatDateInputValue(now)}:${now.getHours()}`;
    if (!force && state.notifiedKeys.has(key)) return;
    state.notifiedKeys.add(key);
    new Notification(`ถึงเวลาทำ ${task.title}`, {
      body: `${formatRange(task.startTime, task.endTime)} • ${task.project || "ไม่มีหมวด"}`,
    });
  });

  reminderTasks.forEach((task) => {
    const key = `reminder:${task.id}:${task.startTime}`;
    if (!force && state.notifiedKeys.has(key)) return;
    state.notifiedKeys.add(key);
    new Notification(`อีกไม่นานจะถึง ${task.title}`, {
      body: `เริ่ม ${formatDateTime(task.startTime)} • เตือนล่วงหน้า ${task.reminderMinutes} นาที`,
    });
  });
}

function emptyStateMarkup(message) {
  return `<div class="empty-state"><p>${message}</p></div>`;
}

function formatDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateTimeInputValue(value) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function shiftFromNow(hours) {
  const date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + hours);
  return date.toISOString();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
