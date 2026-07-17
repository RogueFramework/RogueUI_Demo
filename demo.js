const state = {
  selected: 1,
  mouse: true,
  menuTitle: "VEHICLE CONTROL",
  menuSubtitle: "PERSONAL GARAGE",
  items: [
    { type: "separator", label: "Current vehicle" },
    { type: "button", label: "Spawn vehicle", value: "Sultan RS", description: "Take the selected vehicle out of storage." },
    { type: "checkbox", label: "Start engine", checked: true, description: "Start the engine when the vehicle spawns." },
    { type: "list", label: "Primary colour", values: ["Graphite", "Silver", "Crimson", "Ice White"], index: 0, description: "Choose the primary body colour." },
    { type: "slider", label: "Suspension", value: 3, min: 0, max: 5, description: "Adjust the installed suspension level." },
    { type: "progress", label: "Fuel", value: 74, description: "Current vehicle fuel level." },
    { type: "button", label: "Performance tuning", submenu: true, description: "Open engine and transmission upgrades." },
    { type: "button", label: "Impounded", value: "$2,500", disabled: true, description: "This vehicle is currently unavailable." },
  ],
  rootItems: null,
};

const byId = (id) => document.getElementById(id);
const selectable = () => state.items.map((item, index) => ({ item, index })).filter(({ item }) => item.type !== "separator" && !item.disabled);

function valueMarkup(item) {
  if (item.type === "checkbox") return `<span class="checkbox ${item.checked ? "checked" : ""}"></span>`;
  if (item.type === "list") return `<span class="arrows"><b>‹</b>${item.values[item.index]}<b>›</b></span>`;
  if (item.type === "slider") return `<span class="mini-meter"><i style="width:${(item.value - item.min) / (item.max - item.min) * 100}%"></i></span><span>${item.value}</span>`;
  if (item.type === "progress") return `<span class="mini-meter"><i style="width:${item.value}%"></i></span>`;
  if (item.submenu) return `<span class="chevron">›</span>`;
  return item.value || "";
}

function ensureSelection(direction = 1) {
  if (state.items[state.selected]?.type !== "separator" && !state.items[state.selected]?.disabled) return;
  const available = selectable();
  state.selected = direction > 0 ? available[0].index : available.at(-1).index;
}

function renderMenu() {
  ensureSelection();
  byId("menu-title").textContent = state.menuTitle;
  byId("menu-subtitle").textContent = state.menuSubtitle;
  byId("menu-count").textContent = `${state.selected + 1} / ${state.items.length}`;
  byId("menu-items").setAttribute("aria-activedescendant", `menu-item-${state.selected}`);
  byId("menu-items").innerHTML = state.items.map((item, index) => {
    if (item.type === "separator") return `<li class="separator"><span>${item.label}</span></li>`;
    const classes = [index === state.selected ? "selected" : "", item.disabled ? "disabled" : ""].join(" ");
    return `<li id="menu-item-${index}" role="menuitem" aria-current="${index === state.selected}" aria-disabled="${item.disabled}" data-index="${index}" data-selectable="${!item.disabled}" class="${classes}"><span>${item.label}</span><span class="item-value">${valueMarkup(item)}</span></li>`;
  }).join("");
  byId("menu-description").textContent = state.items[state.selected]?.description || "";
}

function logEvent(message) {
  const row = document.createElement("li");
  row.innerHTML = `<time>${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time>${message}`;
  byId("event-log").prepend(row);
  while (byId("event-log").children.length > 4) byId("event-log").lastElementChild.remove();
}

function setInput(name) {
  byId("input-name").textContent = name;
  byId("input-indicator").style.background = name === "Mouse" ? "var(--blue)" : "var(--accent)";
}

function move(direction) {
  const available = selectable();
  const current = available.findIndex(({ index }) => index === state.selected);
  state.selected = available[(current + direction + available.length) % available.length].index;
  renderMenu();
  logEvent(`indexChange → ${state.selected + 1}`);
}

function adjust(direction) {
  const item = state.items[state.selected];
  if (item.type === "list") {
    item.index = (item.index + direction + item.values.length) % item.values.length;
    logEvent(`listChange → ${item.values[item.index]}`);
  } else if (item.type === "slider") {
    item.value = Math.max(item.min, Math.min(item.max, item.value + direction));
    logEvent(`sliderChange → ${item.value}`);
  } else return;
  renderMenu();
}

function selectItem() {
  const item = state.items[state.selected];
  if (!item || item.disabled || item.type === "separator") return;
  if (item.type === "checkbox") {
    item.checked = !item.checked;
    logEvent(`checkboxChange → ${item.checked}`);
  } else if (item.submenu) {
    openSubmenu();
    return;
  } else {
    logEvent(`itemSelect → ${item.label}`);
    notify("success", "Menu selection", `${item.label} selected`);
  }
  renderMenu();
}

function openSubmenu() {
  state.rootItems = state.items;
  state.items = [
    { type: "separator", label: "Performance" },
    { type: "list", label: "Engine", values: ["Stock", "Street", "Sport", "Race"], index: 2, description: "Installed engine tuning package." },
    { type: "list", label: "Transmission", values: ["Stock", "Street", "Sport"], index: 1, description: "Installed transmission package." },
    { type: "slider", label: "Turbo pressure", value: 6, min: 0, max: 10, description: "Preview a tunable numeric control." },
  ];
  state.selected = 1; state.menuTitle = "PERFORMANCE"; state.menuSubtitle = "SULTAN RS";
  renderMenu(); logEvent("menuChanged → Performance");
}

function goBack() {
  if (state.rootItems) {
    state.items = state.rootItems; state.rootItems = null; state.selected = 6;
    state.menuTitle = "VEHICLE CONTROL"; state.menuSubtitle = "PERSONAL GARAGE";
    renderMenu(); logEvent("menuChanged → Vehicle Control");
  } else {
    byId("demo-menu").classList.toggle("concealed");
    logEvent(byId("demo-menu").classList.contains("concealed") ? "menuClosed" : "menuOpened");
  }
}

const notificationCopy = {
  info: ["Vehicle status", "Tracking signal is active"], success: ["Garage", "Vehicle is ready"],
  warning: ["Fuel level", "Refuel within 15 kilometres"], error: ["Action unavailable", "Vehicle is currently impounded"],
};

function notify(type, title, copy) {
  const toast = document.createElement("article");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i></i><div><strong>${title}</strong><p>${copy}</p></div>`;
  byId("notifications").prepend(toast);
  logEvent(`notification → ${type}`);
  setTimeout(() => toast.remove(), document.body.classList.contains("reduced-motion") ? 2500 : 4500);
}

function showMessage(size) {
  const node = byId("big-message");
  node.className = `big-message ${size}`;
  byId("message-kicker").textContent = size === "large" ? "CONTRACT" : "VEHICLE STATUS";
  byId("message-title").textContent = size === "large" ? "MISSION PASSED" : "DELIVERY COMPLETE";
  byId("message-copy").textContent = size === "large" ? "Downtown delivery complete" : "+ $12,500";
  void node.offsetWidth;
  node.classList.add("visible");
  logEvent(`message → ${size}`);
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (document.activeElement.tagName === "INPUT" && key !== "escape") return;
  if (document.activeElement.tagName === "BUTTON" && ["enter", " "].includes(key)) return;
  if (["arrowup", "w"].includes(key)) move(-1);
  else if (["arrowdown", "s"].includes(key)) move(1);
  else if (["arrowleft", "a"].includes(key)) adjust(-1);
  else if (["arrowright", "d"].includes(key)) adjust(1);
  else if (["enter", " "].includes(key)) selectItem();
  else if (["escape", "backspace"].includes(key)) goBack();
  else return;
  setInput("Keyboard"); event.preventDefault();
});

byId("menu-items").addEventListener("mouseover", (event) => {
  const row = event.target.closest("[data-index]");
  if (!row || !state.mouse || row.classList.contains("disabled")) return;
  const index = Number(row.dataset.index);
  if (state.selected !== index) { state.selected = index; renderMenu(); }
  setInput("Mouse");
});
byId("menu-items").addEventListener("click", (event) => {
  const row = event.target.closest("[data-index]"); if (!row || !state.mouse) return;
  state.selected = Number(row.dataset.index);
  if (["list", "slider"].includes(state.items[state.selected].type)) adjust(1); else selectItem();
  setInput("Mouse");
});
byId("menu-items").addEventListener("contextmenu", (event) => {
  const row = event.target.closest("[data-index]"); if (!row || !state.mouse) return;
  event.preventDefault(); state.selected = Number(row.dataset.index); adjust(-1); setInput("Mouse");
});
byId("menu-items").addEventListener("wheel", (event) => {
  if (!state.mouse) return; event.preventDefault(); move(event.deltaY > 0 ? 1 : -1); setInput("Mouse");
}, { passive: false });

document.querySelectorAll("[data-notify]").forEach((button) => button.addEventListener("click", () => {
  const [title, copy] = notificationCopy[button.dataset.notify]; notify(button.dataset.notify, title, copy); setInput("Mouse");
}));
document.querySelectorAll("[data-message]").forEach((button) => button.addEventListener("click", () => showMessage(button.dataset.message)));
document.querySelectorAll(".view-tabs [data-view]").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".view-tabs button").forEach((tab) => tab.classList.toggle("active", tab === button));
  byId("showcase").dataset.view = button.dataset.view;
}));

const visibilityBindings = { "toggle-help": "help-prompt", "toggle-screen": "screen-text", "toggle-world": "world-text", "toggle-progress": "progress-stack" };
Object.entries(visibilityBindings).forEach(([control, target]) => byId(control).addEventListener("change", (event) => byId(target).classList.toggle("hidden", !event.target.checked)));
byId("toggle-mouse").addEventListener("change", (event) => { state.mouse = event.target.checked; logEvent(`mouseControls → ${state.mouse}`); });
byId("toggle-contrast").addEventListener("change", (event) => document.body.classList.toggle("high-contrast", event.target.checked));
byId("toggle-motion").addEventListener("change", (event) => document.body.classList.toggle("reduced-motion", event.target.checked));
byId("collapse-panel").addEventListener("click", () => { document.querySelector(".control-panel").classList.add("concealed"); byId("show-panel").classList.remove("hidden"); });
byId("show-panel").addEventListener("click", () => { document.querySelector(".control-panel").classList.remove("concealed"); byId("show-panel").classList.add("hidden"); });

renderMenu();
notify("info", "Showcase ready", "Use keyboard, controller-style keys, or mouse input");
logEvent("interfaceReady");
if (matchMedia("(max-width: 760px)").matches) {
  document.querySelector(".control-panel").classList.add("concealed");
  byId("show-panel").classList.remove("hidden");
}
