const categories = {
  base: {
    name: "进制", icon: "#", eyebrow: "数字工具", defaults: ["10", "2"],
    units: { "2": "二进制 (2)", "8": "八进制 (8)", "10": "十进制 (10)", "16": "十六进制 (16)", "36": "三十六进制 (36)" }
  },
  length: {
    name: "长度", icon: "↔", defaults: ["m", "ft"],
    systems: { metric: ["mm", "cm", "m", "km"], imperial: ["in", "ft", "yd", "mi"] },
    units: { mm: ["毫米", .001], cm: ["厘米", .01], m: ["米", 1], km: ["千米", 1000], in: ["英寸", .0254], ft: ["英尺", .3048], yd: ["码", .9144], mi: ["英里", 1609.344] }
  },
  area: {
    name: "面积", icon: "□", defaults: ["sqm", "sqft"],
    systems: { metric: ["sqmm", "sqcm", "sqm", "ha", "sqkm"], imperial: ["sqft", "acre"] },
    units: { sqmm: ["平方毫米", 1e-6], sqcm: ["平方厘米", 1e-4], sqm: ["平方米", 1], ha: ["公顷", 10000], sqkm: ["平方千米", 1e6], sqft: ["平方英尺", .09290304], acre: ["英亩", 4046.8564224] }
  },
  weight: {
    name: "重量", icon: "⚖", defaults: ["kg", "lb"],
    systems: { metric: ["mg", "g", "kg", "t"], imperial: ["oz", "lb"], chinese: ["jin", "liang"] },
    units: { mg: ["毫克", 1e-6], g: ["克", .001], kg: ["千克", 1], t: ["吨", 1000], jin: ["斤", .5], liang: ["两", .05], oz: ["盎司", .028349523125], lb: ["磅", .45359237] }
  },
  speed: {
    name: "速度", icon: "»", defaults: ["kmh", "mph"],
    systems: { metric: ["ms", "kmh"], imperial: ["mph", "knot", "fts"] },
    units: { ms: ["米/秒", 1], kmh: ["千米/时", 1 / 3.6], mph: ["英里/时", .44704], knot: ["节", .5144444444], fts: ["英尺/秒", .3048] }
  },
  temperature: {
    name: "温度", icon: "°", defaults: ["c", "f"],
    systems: { metric: ["c", "k"], imperial: ["f"] },
    units: { c: "摄氏度 (°C)", f: "华氏度 (°F)", k: "开尔文 (K)" }
  },
  volume: {
    name: "体积", icon: "◇", defaults: ["l", "gal"],
    systems: { metric: ["ml", "l", "cbm"], imperial: ["tsp", "tbsp", "cup", "gal"] },
    units: { ml: ["毫升", .001], l: ["升", 1], cbm: ["立方米", 1000], tsp: ["茶匙", .0049289216], tbsp: ["汤匙", .0147867648], cup: ["杯", .2365882365], gal: ["美制加仑", 3.785411784] }
  },
  time: {
    name: "时间", icon: "◷", defaults: ["h", "min"],
    units: { ms: ["毫秒", .001], s: ["秒", 1], min: ["分钟", 60], h: ["小时", 3600], day: ["天", 86400], week: ["周", 604800], year: ["年 (365天)", 31536000] }
  },
  data: {
    name: "数据", icon: "▤", defaults: ["gb", "mb"],
    units: { bit: ["比特 (bit)", .125], b: ["字节 (B)", 1], kb: ["千字节 (KB)", 1024], mb: ["兆字节 (MB)", 1048576], gb: ["吉字节 (GB)", 1073741824], tb: ["太字节 (TB)", 1099511627776] }
  }
};

const nav = document.querySelector("#categoryNav");
const fromValue = document.querySelector("#fromValue");
const fromUnit = document.querySelector("#fromUnit");
const toUnit = document.querySelector("#toUnit");
const toValue = document.querySelector("#toValue");
const title = document.querySelector("#converterTitle");
const eyebrow = document.querySelector("#converterEyebrow");
const formulaHint = document.querySelector("#formulaHint");
const quickResults = document.querySelector("#quickResults");
const copyButton = document.querySelector("#copyButton");
let activeCategory = "length";

function unitLabel(category, key) {
  const unit = category.units[key];
  return Array.isArray(unit) ? unit[0] : unit;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "无法计算";
  if (value === 0) return "0";
  const magnitude = Math.abs(value);
  if (magnitude >= 1e12 || magnitude < 1e-7) return value.toExponential(8).replace(/\.0+e/, "e");
  return new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 12, useGrouping: true }).format(value);
}

function parseBaseInteger(value, radix) {
  const normalized = value.trim().toLowerCase();
  if (!normalized || !/^-?[0-9a-z]+$/.test(normalized)) return null;
  const negative = normalized.startsWith("-");
  const digits = negative ? normalized.slice(1) : normalized;
  if ([...digits].some(char => parseInt(char, 36) >= radix)) return null;
  const result = parseInt(digits, radix);
  return Number.isSafeInteger(result) ? (negative ? -result : result) : null;
}

function convertTemperature(value, from, to) {
  const celsius = from === "c" ? value : from === "f" ? (value - 32) * 5 / 9 : value - 273.15;
  return to === "c" ? celsius : to === "f" ? celsius * 9 / 5 + 32 : celsius + 273.15;
}

function convert(value, from, to) {
  const category = categories[activeCategory];
  if (!String(value).trim()) return null;
  if (activeCategory === "base") {
    const decimal = parseBaseInteger(value, Number(from));
    return decimal === null ? null : decimal.toString(Number(to)).toUpperCase();
  }
  const number = Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(number)) return null;
  if (activeCategory === "temperature") return formatNumber(convertTemperature(number, from, to));
  return formatNumber(number * category.units[from][1] / category.units[to][1]);
}

function renderUnits() {
  const category = categories[activeCategory];
  const plainOptions = keys => keys.map(key => `<option value="${key}">${unitLabel(category, key)}</option>`).join("");
  const options = category.systems
    ? [
        `<optgroup label="公制单位">${plainOptions(category.systems.metric)}</optgroup>`,
        `<optgroup label="英制单位">${plainOptions(category.systems.imperial)}</optgroup>`,
        category.systems.chinese ? `<optgroup label="市制单位">${plainOptions(category.systems.chinese)}</optgroup>` : ""
      ].join("")
    : plainOptions(Object.keys(category.units));
  fromUnit.innerHTML = options;
  toUnit.innerHTML = options;
  [fromUnit.value, toUnit.value] = category.defaults;
}

function renderQuickResults() {
  const category = categories[activeCategory];
  const keys = Object.keys(category.units).filter(key => key !== fromUnit.value).slice(0, 6);
  quickResults.innerHTML = keys.map(key => {
    const result = convert(fromValue.value, fromUnit.value, key);
    return `<div class="quick-item"><span>${unitLabel(category, key)}</span><strong>${result ?? "—"}</strong></div>`;
  }).join("");
}

function update() {
  const result = convert(fromValue.value, fromUnit.value, toUnit.value);
  toValue.textContent = result ?? "请输入有效数值";
  const category = categories[activeCategory];
  formulaHint.textContent = result === null ? "请检查输入格式" : `${fromValue.value || 0} ${unitLabel(category, fromUnit.value)} = ${result} ${unitLabel(category, toUnit.value)}`;
  renderQuickResults();
}

function setCategory(key) {
  activeCategory = key;
  const category = categories[key];
  document.querySelectorAll(".category-button").forEach(button => button.classList.toggle("active", button.dataset.key === key));
  title.textContent = `${category.name}转换`;
  eyebrow.textContent = category.eyebrow || "常用换算";
  fromValue.inputMode = key === "base" ? "text" : "decimal";
  fromValue.value = "1";
  renderUnits();
  update();
}

Object.entries(categories).forEach(([key, category]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "category-button";
  button.dataset.key = key;
  button.innerHTML = `<span class="category-icon" aria-hidden="true">${category.icon}</span><span>${category.name}</span>`;
  button.addEventListener("click", () => setCategory(key));
  nav.append(button);
});

fromValue.addEventListener("input", update);
fromUnit.addEventListener("change", update);
toUnit.addEventListener("change", update);
document.querySelector("#swapButton").addEventListener("click", () => {
  [fromUnit.value, toUnit.value] = [toUnit.value, fromUnit.value];
  if (toValue.textContent !== "请输入有效数值") fromValue.value = toValue.textContent.replace(/,/g, "");
  update();
});

document.querySelector("#clearButton").addEventListener("click", () => {
  fromValue.value = "";
  update();
  fromValue.focus();
});

copyButton.addEventListener("click", async () => {
  if (toValue.textContent === "请输入有效数值") return;
  await navigator.clipboard.writeText(toValue.textContent);
  copyButton.textContent = "已复制";
  copyButton.classList.add("copied");
  setTimeout(() => { copyButton.textContent = "复制"; copyButton.classList.remove("copied"); }, 1400);
});

setCategory(activeCategory);
