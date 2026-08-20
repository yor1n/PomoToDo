//========== bagian 1: to-do list ==========

//todo 1: bikin array kosong buat nyimpen semua task
//tiap task nanti bentuknya object: { id, text, done, pomodoroCount }
let tasks = [];

//todo 2: ambil elemen-elemen yang dibutuhin dari dom
//hint: pakai document.getElementById untuk taskForm, taskInput, taskList,
//emptyState, pendingCount, completedCount, activeTaskLabel
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const pendingCountEl = document.getElementById("pendingCount");
const completedCountEl = document.getElementById("completedCount");

//id task yang lagi aktif dipilih buat pomodoro (belum dipakai di bagian ini)
let activeTaskId = null;

//todo 3: bikin fungsi buat generate id unik tiap task baru
//cara paling gampang: pakai Date.now() (angka waktu saat ini, selalu beda)
function generateId() {
  //todo: return sesuatu yang unik
  return Date.now();
}

//todo 4: bikin fungsi renderTasks()
//fungsi ini yang tanggung jawab nampilin isi array `tasks` ke <ul id="taskList">
//langkah-langkahnya:
// 1. kosongin dulu isi taskList (taskList.innerHTML = "")
// 2. kalau tasks.length === 0, munculin emptyState, kalau tidak, sembunyiin
// 3. loop tiap task di array `tasks`, buat elemen <li> buat masing-masing
// 4. tempel <li> itu ke taskList
// 5. update pendingCountEl dan completedCountEl berdasarkan isi tasks
function renderTasks() {
  taskList.innerHTML = "";
  if (tasks.length === 0) {
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
  }

  tasks.forEach(function(task) {
    console.log(task);
    const li = createTaskElement(task);
    taskList.appendChild(li);
  });
  let pendingCount = tasks.filter(task => task.done === false).length;
  let completedCount = tasks.filter(task => task.done === true).length;
  pendingCountEl.textContent = pendingCount;
  completedCountEl.textContent = completedCount;
  saveTasks();
}

//todo 5: bikin fungsi buat generate 1 elemen <li> dari 1 object task
//hint: pakai document.createElement("li"), lalu set className & innerHTML
//innerHTML-nya harus punya:
//   - checkbox (buat toggle done) dengan data-id={task.id}
//   - text task, kalau done kasih class "line-through text-slate-400"
//   - tombol hapus dengan data-id={task.id}
function createTaskElement(task) {
  const li = document.createElement("li");
  const isActive = task.id === activeTaskId;
  li.className = "flex items-center justify-between bg-[#FBF4EC] rounded-xl px-3 py-2" + (isActive ? " ring-2 ring-[#3B3BFF]" : "");
  li.dataset.id = task.id; 
  li.innerHTML = `
    <input type="checkbox" data-id="${task.id}" ${task.done ? "checked" : ""} class="accent-[#E8734A]" />
    <div class="flex items-center gap-2">
      <span class="${task.done ? "line-through text-slate-400" : ""}">${task.text}</span>
      <span class="text-xs text-slate-400">🍅 ${task.pomodoroCount}</span>
    </div>
    <button data-id="${task.id}" class="text-red-400 hover:text-red-500">✕</button>
  `;
  return li;
}

//todo 6: event listener buat form submit (nambah task baru)
//jangan lupa e.preventDefault() biar halaman ga reload
//ambil value dari taskInput, kalau kosong jangan diproses (pakai .trim())
//push task baru ke array tasks, kosongin taskInput, panggil renderTasks()
taskForm?.addEventListener("submit", function (e) {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (text === "") return;
  tasks.push({
    id: generateId(),
    text: text,
    done: false,
    pomodoroCount: 0,
  });
  taskInput.value = "";
  renderTasks();
});

//todo 7: event listener buat toggle & hapus task
//karena elemen <li> di-generate dinamis, pakai EVENT DELEGATION:
//pasang satu listener di taskList, cek e.target buat tau yang diklik apa
taskList?.addEventListener("click", function (e) {
  //todo: kalau yang diklik checkbox -> toggle task.done sesuai data-id, lalu renderTasks()
  if (e.target.matches("input[type='checkbox']")) {
    const taskId = parseInt(e.target.dataset.id);
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      task.done = !task.done;
      renderTasks();
    }
  }
  //todo: kalau yang diklik tombol hapus -> filter tasks buang yang id-nya cocok, lalu renderTasks()
  if (e.target.matches("button")) {
    const taskId = parseInt(e.target.dataset.id);
    tasks = tasks.filter(task => task.id !== taskId);
    renderTasks();
  }

  const li = e.target.closest("li");
  if (li && !e.target.matches("input, button")) {
    activeTaskId = Number(li.dataset.id);
    const task = tasks.find(t => t.id === activeTaskId);
    activeTaskLabel.textContent = task ? task.text : "belum dipilih";
    renderTasks();
  }
});

//========== bagian 2: timer pomodoro ==========
 
//todo 8: ambil elemen-elemen dom yang dibutuhin buat timer
//hint: timeDisplay, startBtn, resetBtn, settingsBtn, settingsPanel,
//focusInput, breakInput, restInput, dan semua .mode-tab (pakai querySelectorAll)
const timeDisplay = document.getElementById("timeDisplay");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsPanel = document.getElementById("settingsPanel");
const focusInput = document.getElementById("focusInput");
const breakInput = document.getElementById("breakInput");
const restInput = document.getElementById("restInput");
const modeTabs = document.querySelectorAll(".mode-tab");
 
//todo 9: state buat nyimpen kondisi timer sekarang
//currentMode: "focus" | "break" | "rest"
//secondsLeft: sisa detik di mode sekarang (mulai dari 25 menit = 25*60 detik)
//isRunning: apakah timer lagi jalan atau nggak
//intervalId: buat nyimpen referensi setInterval, biar nanti bisa di-stop
let remainingTime = {
  focus: 25 * 60,
  break: 5 * 60,
  rest: 15 * 60,
};
let currentMode = "focus";
let secondsLeft = remainingTime[currentMode];
let isRunning = false;
let intervalId = null;
 
//todo 10: bikin fungsi formatTime(totalSeconds)
//tugasnya: ubah angka detik (misal 125) jadi format "MM:SS" (misal "02:05")
//hint: menit = Math.floor(totalSeconds / 60), sisa detik = totalSeconds % 60
//kalau menit atau detiknya cuma 1 digit, kasih "0" di depan
//contoh: 5 detik harus jadi "05", bukan "5"
function formatTime(totalSeconds) {
  //todo: isi di sini, return string "MM:SS"
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
 
//todo 11: bikin fungsi updateDisplay()
//tugasnya cuma 1 baris: ambil hasil formatTime(secondsLeft), taruh ke timeDisplay.textContent
function updateDisplay() {
  timeDisplay.textContent = formatTime(secondsLeft);
}
 
//todo 12: bikin fungsi getDurationForMode(mode)
//tugasnya: baca angka dari input yang sesuai (focusInput/breakInput/restInput)
//berdasarkan `mode`, terus kembalikan dalam DETIK (angka menit * 60)
//hint: pakai if/else if, atau kalau mau lebih ringkas boleh pakai switch
function getDurationForMode(mode) {
  if (mode === "focus") {
    return parseInt(focusInput.value) * 60;
  } else if (mode === "break") {
    return parseInt(breakInput.value) * 60;
  } else if (mode === "rest") {
    return parseInt(restInput.value) * 60;
  }
}
 
//todo 13: event listener buat tiap tombol tab mode (Focus/Break/Rest)
//loop modeTabs pakai forEach, tiap tab dikasih listener click
//pas diklik: currentMode = tab.dataset.mode, secondsLeft = getDurationForMode(currentMode)
//terus updateDisplay(), dan update tampilan tab mana yang aktif (lihat todo 14)
modeTabs?.forEach(function (tab) {
  tab.addEventListener("click", function () {
    remainingTime[currentMode] = secondsLeft;
    currentMode = tab.dataset.mode;
    secondsLeft = remainingTime[currentMode];
    updateDisplay();
    setActiveTabStyle();
  });
});
 
//todo 14: bikin fungsi setActiveTabStyle()
//tugasnya: loop lagi semua modeTabs, kasih class biru+putih ke tab yang cocok
//sama currentMode, dan class abu-abu ke yang lain
//class aktif: "flex-1 py-2 rounded-lg bg-[#3B3BFF] text-white transition"
//class nonaktif: "flex-1 py-2 rounded-lg text-slate-400 hover:text-slate-200 transition"
function setActiveTabStyle() {
  //todo: isi di sini
  modeTabs.forEach(function (tab) {
    if (tab.dataset.mode === currentMode) {
      tab.className = "flex-1 py-2 rounded-lg bg-[#3B3BFF] text-white transition";
    } else {
      tab.className = "flex-1 py-2 rounded-lg text-slate-400 hover:text-slate-200 transition";
    }
  });
}
 
//todo 15: fungsi tick() -> dipanggil tiap 1 detik selama timer jalan
//kurangin secondsLeft 1, panggil updateDisplay()
//kalau secondsLeft udah 0 -> panggil stopTimer() (lihat todo 17), kasih tau user (alert sementara)
function tick() {
  secondsLeft--;
  updateDisplay();
  if (secondsLeft === 0){
    stopTimer();
    alert("Waktu habis!");
    const task = tasks.find(t => t.id === activeTaskId);
    if (task && currentMode === "focus") {
      task.pomodoroCount++;
      renderTasks();
    }
  }
}
 
//todo 16: fungsi startTimer()
//kalau isRunning masih false: set isRunning = true,
//intervalId = setInterval(tick, 1000) -> ini yang bikin tick() kepanggil tiap 1000ms
function startTimer() {
  //todo: isi di sini
  if (!isRunning) {
    isRunning = true;
    intervalId = setInterval(tick, 1000);
  }
}
 
//todo 17: fungsi stopTimer()
//set isRunning = false, clearInterval(intervalId) -> ini yang nge-stop interval-nya
function stopTimer() {
  //todo: isi di sini
  isRunning = false;
  clearInterval(intervalId);
}
 
//todo 18: fungsi resetTimer()
//stopTimer() dulu, terus secondsLeft = getDurationForMode(currentMode), updateDisplay()
function resetTimer() {
  //todo: isi di sini
  stopTimer();
  secondsLeft = getDurationForMode(currentMode);
  updateDisplay();
}
 
//todo 19: pasang listener ke startBtn, resetBtn, settingsBtn
//startBtn diklik -> startTimer()
//resetBtn diklik -> resetTimer()
//settingsBtn diklik -> toggle class "hidden" di settingsPanel
startBtn?.addEventListener("click", function () {
  //todo: isi di sini
  if (!isRunning) {
    startTimer();
    startBtn.textContent = "Pause";
  } else {
    stopTimer();
    startBtn.textContent = "Start";
  }
});
 
resetBtn?.addEventListener("click", function () {
  //todo: isi di sini
  resetTimer();
});
 
settingsBtn?.addEventListener("click", function () {
  //todo: isi di sini
  settingsPanel.classList.toggle("hidden");
});
 
//panggil sekali di awal biar tampilan timer sesuai state awal
updateDisplay();
setActiveTabStyle();

loadTasks();
renderTasks();

//========== bagian 4: localStorage ==========
 
//todo 25: bikin fungsi saveTasks()
//tugasnya: ubah array `tasks` jadi string pakai JSON.stringify,
//simpan ke localStorage pakai key "tasks"
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}
 
//todo 26: panggil saveTasks() di dalam renderTasks(), di baris paling akhir
//(cari function renderTasks() yang udah ada, tambahin 1 baris di akhirnya)
//alasannya: renderTasks() selalu dipanggil tiap kali ada perubahan di `tasks`
//(abis nambah/toggle/hapus), jadi ini titik paling pas buat auto-save



//todo 27: bikin fungsi loadTasks()
//tugasnya: baca dari localStorage pakai key "tasks"
//hint: const saved = localStorage.getItem("tasks");
//kalau `saved` ada isinya (bukan null), parse pakai JSON.parse, assign ke `tasks`
//kalau nggak ada (localStorage masih kosong / user baru pertama kali buka),
//biarkan `tasks` tetap array kosong seperti semula
function loadTasks() {
  const saved = localStorage.getItem("tasks");
  if (saved) {
    tasks = JSON.parse(saved);
  }
}
 
//todo 28: panggil loadTasks() SEBELUM baris renderTasks() yang paling pertama
//(cari baris paling bawah bagian 1: "renderTasks();" -- tambahin loadTasks() sebelumnya)