/* ================== NAV / UI ================== */

/* 메뉴 토글 */
function toggleMenu() {
  const navMenu = document.getElementById("nav__menu");
  navMenu.classList.toggle("show");
}

document.getElementById("nav-toggle")?.addEventListener("click", toggleMenu);
document.querySelectorAll(".nav__link").forEach((link) =>
  link.addEventListener("click", () => {
    document.getElementById("nav__menu")?.classList.remove("show");
  })
);

/* active-link underline */
const headerHeight = document.querySelector(".header").offsetHeight;

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;

        document.querySelectorAll(".nav__link").forEach((link) => {
          link.classList.toggle(
            "active-link",
            link.getAttribute("href") === `#${id}`
          );
        });
      }
    });
  },
  {
    rootMargin: `-${headerHeight}px 0px -60% 0px`,
    threshold: 0.25,
  }
);

document
  .querySelectorAll(".section")
  .forEach((section) => observer.observe(section));

/* ================== GLOBAL STATE ================== */
let threshold = Number(localStorage.getItem("threshold")) || 28;
let interval = Number(localStorage.getItem("interval")) || 5;
let timer = null;

/* ================== ELEMENTS ================== */
const latestTempEl = document.getElementById("latestTemp");
const latestMacEl = document.getElementById("latestMac");
const stateBox = document.getElementById("stateBox");
const stateLabel = document.getElementById("stateLabel");

thresholdInput.value = threshold;
currentThreshold.innerText = threshold;
intervalInput.value = interval;
currentInterval.innerText = interval;

/* ================== STATE LOGIC ================== */
function judgeState(temp) {
  if (temp <= threshold) return ["양호", "#21ba45"];
  if (temp <= threshold + 5) return ["관심", "#9c27b0"];
  if (temp < threshold + 10) return ["주의", "#f2c037"];
  return ["위험", "#b71c1c"];
}

/* ================== CHART ================== */
const chart = new Chart(document.getElementById("chart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "Temperature (°C)",
        data: [],
        borderColor: "#e53935",
        tension: 0.3,
      },
      {
        label: "Threshold (°C)",
        data: [],
        borderColor: "#0336ff",
        borderDash: [6, 4],
        pointRadius: 0,
      },
    ],
  },
  options: {
    responsive: true,
    scales: {
      y: { beginAtZero: false },
    },
  },
});

/* ================== FETCH ================== */
async function fetchLatest() {
  const res = await fetch("/temperature/latest");
  const data = await res.json();
  if (!data.temperature) return null;

  latestTempEl.innerText = `${data.temperature} °C`;
  latestMacEl.innerText = `MAC: ${data.mac}`;

  const [text, color] = judgeState(data.temperature);
  stateBox.style.backgroundColor = color;
  stateLabel.innerText = text;

  return data.temperature;
}

/* ===== 차트에 “마지막 데이터만 1개” 추가 ===== */
async function addLatestToChart() {
  const temp = await fetchLatest();
  if (temp == null) return;

  const label = new Date().toLocaleTimeString();

  chart.data.labels.push(label);
  chart.data.datasets[0].data.push(temp);
  chart.data.datasets[1].data.push(threshold);

  // 필요 시 최대 개수 제한
  if (chart.data.labels.length > 100) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
    chart.data.datasets[1].data.shift();
  }

  chart.update();
}

/* ================== LOOP ================== */
function startLoop() {
  if (timer) clearInterval(timer);
  addLatestToChart();
  timer = setInterval(addLatestToChart, interval * 1000);
}

/* ================== EVENTS ================== */
saveThreshold.onclick = () => {
  threshold = Number(thresholdInput.value);
  localStorage.setItem("threshold", threshold);
  currentThreshold.innerText = threshold;
};

document.getElementById("saveInterval").onclick = () => {
  const val = Number(intervalInput.value);

  fetch("/sensor/interval", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interval: val }),
  });

  interval = val;
  localStorage.setItem("interval", val);
  currentInterval.innerText = val;

  startLoop();
};

/* ================= Floating Button ================= */
function handleFloatingButton() {
  const btn = document.getElementById("floating-button");
  if (!btn) return;

  btn.style.display = "none";

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", () => {
    btn.style.display = window.scrollY > 200 ? "flex" : "none";
  });
}

/* ================== START ================== */
handleFloatingButton();
startLoop();
