"use strict";

// 试题为中文，回到官网时沿用入口页的语言。
if (new URLSearchParams(location.search).get("lang") === "en") {
  document.querySelectorAll(".home-link").forEach((link) => (link.search = "?lang=en"));
}

const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const paths = {
  home: "M3 10l9-7 9 7v10h-6v-6H9v6H3z",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  down: "M6 9l6 6 6-6",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",
  book: "M12 6c-3-2-7-2-10-1v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6",
  award: "M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-1 7 5-3 5 3-1-7M12 6v6m-3-3h6",
  flag: "M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1",
  timer: "M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 14l3-4M9 2h6m-3 0v3m6 2 2-2",
  check: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6",
  cross: "M5 5l14 14M5 19 19 5",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  cloud: "M7 18H6A5 5 0 0 1 5 8a7 7 0 0 1 13-1 5.5 5.5 0 0 1 1 11h-1M9 15l3 3 5-6",
};
const icon = (key, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
$$("[data-icon]").forEach((e) => (e.innerHTML = icon(e.dataset.icon, e.dataset.icon === "down" ? 15 : 18)));
const h = (t) =>
  String(t ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const main = $("#main"),
  modal = $("#modal");
const NS = "unixnu.2027.v1.",
  DURATION = 7200000,
  fresh = () => ({ at: 1, a: {}, marks: [], start: 0, finish: 0, id: "" });
// 兼容已有的 v1 记录。分开处理存储不可用和个别记录损坏。
let usable = true,
  recovered = false,
  lastAttempt = null;
function stored(key) {
  try {
    return localStorage.getItem(NS + key);
  } catch {
    usable = false;
    return null;
  }
}
function read(key, fallback, valid) {
  const raw = stored(key);
  if (key === "attempt") lastAttempt = raw;
  if (raw === null) return fallback;
  try {
    const data = JSON.parse(raw);
    if (valid(data)) return data;
  } catch {
    // 不删除其他可用的记录。
  }
  recovered = true;
  return fallback;
}
function write(key, value) {
  try {
    const raw = JSON.stringify(value);
    localStorage.setItem(NS + key, raw);
    if (key === "attempt") lastAttempt = raw;
  } catch {
    usable = false;
    showStorageStatus();
  }
}
const questionNumber = (n) => Number.isInteger(n) && n >= 1 && n <= 12;
function validAttempt(r) {
  return (
    questionNumber(r?.at) &&
    Array.isArray(r.marks) &&
    r.marks.every(questionNumber) &&
    Number.isFinite(r.start) &&
    Number.isFinite(r.finish) &&
    r.start >= 0 &&
    r.finish >= 0 &&
    r.a &&
    typeof r.a === "object" &&
    !Array.isArray(r.a) &&
    Object.entries(r.a).every(([key, val]) =>
      ["frames", "times"].includes(key)
        ? Array.isArray(val) && val.every((v) => typeof v === "string")
        : typeof val === "string",
    )
  );
}
function loadRecords() {
  return read("records", [], Array.isArray)
    .filter((record) => {
      if (validAttempt(record) && record.finish) return true;
      recovered = true;
      return false;
    })
    .slice(0, 15);
}
const loadProfile = () =>
  read("profile", {}, (data) => data && typeof data === "object" && !Array.isArray(data));
let state = read("attempt", fresh(), validAttempt),
  records = loadRecords(),
  profile = loadProfile(),
  view = null,
  toastId;
function save() {
  write("attempt", state);
}
function showStorageStatus() {
  const notice = $("#storageStatus");
  notice.hidden = usable && !recovered;
  notice.textContent = !usable
    ? "当前浏览器无法保存进度。请保持页面开启，交卷后及时打印成绩。"
    : recovered
      ? "部分本机记录格式异常，已跳过损坏的数据。请核对当前答题进度。"
      : "";
}
// 返回旧标签页或浏览器恢复页面时，以最新保存的试卷为准，避免覆盖已交卷的记录。
function syncAttempt() {
  if (!usable) return false;
  const latest = stored("attempt");
  if (!usable || latest === lastAttempt) return false;
  state = read("attempt", fresh(), validAttempt);
  records = loadRecords();
  modal.close();
  if (state.finish) report(state);
  else paper();
  showStorageStatus();
  toast("已同步其他页面的答题进度");
  return true;
}
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").className = "show";
  clearTimeout(toastId);
  toastId = setTimeout(() => ($("#toast").className = ""), 2100);
}
const title = (n) => (n < 9 ? "单项选择题" : ["数据分析", "系统推理", "实验设计", "议论写作"][n - 9]),
  max = (n) => (n < 9 ? 3 : [18, 18, 16, 24][n - 9]);
const frameNames = [..."ABCDEF"],
  extra = ["0.5", "1.5", "2.5", "3.5", "4.5", "5.5"];
const fields = (n) =>
  n <= 8
    ? ["q" + n]
    : [
        "am ac ap bm bc bp base found judge a0 a1 b0 b1 threshold low same high",
        "f1 f2 f3 f4 f5 f6 wait frames longest adds times proof",
        "delta factors plan phone tablet priority reason",
        "headline essay",
      ][n - 9].split(" ");
function status(n, a = state.a) {
  let f = fields(n),
    count = f.filter((k) => (Array.isArray(a[k]) ? a[k].length : String(a[k] ?? "").trim())).length;
  return count === f.length ? "filled" : count ? "partial" : "empty";
}
const completed = () => dots(12).filter((n) => status(n) === "filled").length;
const act = (key, label, cls = "", disabled = false) =>
  `<button type="button" data-action="${key}" class="${cls}" ${disabled ? "disabled" : ""}>${label}</button>`;
const table = (cols, ...rows) =>
  `<table><thead><tr>${cols.map((v) => "<th>" + v + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("")}</tbody></table>`;
function input(k, label, placeholder = "", type = "text") {
  return `<label class="field"><span>${label}</span><input type="text" ${type === "num" ? 'inputmode="decimal"' : ""} id="${k}" data-key="${k}" maxlength="${type === "num" ? 18 : 100}" value="${h(state.a[k])}" placeholder="${placeholder}" autocomplete="off"></label>`;
}
const num = (k, l, p = "请输入数值") => input(k, l, p, "num");
const area = (k, l, p = "", limit = 2500) =>
  `<label class="field written"><span>${l}</span><textarea id="${k}" data-key="${k}" maxlength="${limit}" placeholder="${p}">${h(state.a[k])}</textarea></label>`;
const sel = (k, l, o, wide = false) =>
  `<label class="field ${wide ? "wide" : ""}"><span>${l}</span><select data-key="${k}" id="${k}"><option value="">请选择</option>${o.map((v) => `<option ${state.a[k] === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
const multi = (k, l, o) =>
  `<div class="field">${l}（多选）</div><div class="multi" role="group" aria-label="${l}">${o.map((v) => `<label class="option"><input type="checkbox" data-key="${k}" value="${v}" ${state.a[k]?.includes(v) ? "checked" : ""}>${v}</label>`).join("")}</div>`;
function timeline() {
  return `<svg class="scale" role="img" aria-label="各帧送达时刻依次为 0.4、0.8、2.6、3.1、3.6、5.2 个周期" viewBox="0 0 540 108" text-anchor="middle" fill="#395974" font-size="13"><path d="M21 73h498" stroke="currentColor"/>${[0, ...dots(6)].map((i) => `<path d="M${21 + 83 * i} 12v67" stroke="#b0c4d7"/><text x="${21 + 83 * i}" y="96">${i}</text>`).join("")}${[0.4, 0.8, 2.6, 3.1, 3.6, 5.2].map((t, i) => `<g transform="translate(${21 + 83 * t} 0)"><text y="28" font-weight="bold" font-size="15">${frameNames[i]}</text><text y="50">${t}</text><path d="M0 55v18" stroke="currentColor"/><circle cy="73" r="3"/></g>`).join("")}</svg>`;
}
function question(n, review = false) {
  const stem = (t) => `<div class="stem"><strong>${n}.</strong><div>${t}</div></div>`;
  if (n < 9) {
    let [prompt, opts] = mc[n - 1];
    let intro = [5, 6].includes(n)
      ? `<div class="material" lang="en"><strong>LAB NOTE　/　DISPLAY TEST 07</strong>${lab}</div>`
      : "";
    let rules =
      n === 8
        ? '<div class="material">① 程序崩溃，标为“失败”。<br>② 丢帧数超过 3 或温度达到 45 ℃，标为“复测”。<br>③ 其余情况标为“通过”。</div>'
        : "";
    return (
      intro +
      stem(prompt) +
      rules +
      (review
        ? ""
        : `<div class="choices" role="radiogroup" aria-label="第 ${n} 题选项">${opts
            .map((o, i) => {
              let v = "ABCD"[i];
              return `<label class="option"><input type="radio" name="q${n}" data-key="q${n}" value="${v}" ${state.a["q" + n] === v ? "checked" : ""}><span class="letter">${v}</span>${o}</label>`;
            })
            .join("")}</div>`)
    );
  }
  let [topic, body, parts] = longQs[n - 9];
  let start = stem(topic) + "<p>" + body + "</p>";
  const part = (i, points) => `<div class="part">（${i}）${parts[i - 1]} <span>${points} 分</span></div>`;
  const choose = ["甲", "乙", "两者等价"];
  if (n === 9)
    start +=
      table(
        ["方案", "对异常水样发出预警的次数", "对正常水样发出预警的次数"],
        ["甲", 32, 32],
        ["乙", 38, 68],
      ) +
      '<div class="material">异常水样未触发预警算漏报，正常水样触发预警算误报。准确率指判断正确的水样数占全部水样数的比例。</div>';
  if (n === 10)
    start +=
      timeline() +
      '<div class="phoneData">送达时刻（周期）' +
      table(frameNames, ["0.4", "0.8", "2.6", "3.1", "3.6", "5.2"]) +
      "</div>";
  if (n === 11)
    start +=
      table(
        ["设备", "程序", "每张图平均耗时", "字符识别正确率", "起始机身温度"],
        ["FUXI 手机", "标准版", "100 毫秒", "99.1%", "35 ℃"],
        ["SHENG 平板", "轻量版", "60 毫秒", "98.7%", "24 ℃"],
      ) +
      '<div class="material">甲组建议两台设备都改用轻量版。他们认为，换成轻量版就能让任何一台设备的识别耗时减少 40%，而且对正确率的影响可以忽略。</div>';
  if (n === 12)
    start +=
      '<div class="material">请以学生编辑的身份，给编辑部写一篇 400 至 500 字的议论稿，自拟标题。说明你会怎样呈现这一个字，比较两条证据的分量，回应一种反对意见，并提出将来修订的办法。</div>';
  if (review)
    return (
      start +
      parts
        .map((_, i) =>
          part(
            i + 1,
            [
              [6, 5, 7],
              [6, 6, 6],
              [5, 7, 4],
            ][n - 9][i],
          ),
        )
        .join("")
    );
  if (n === 9)
    return (
      start +
      part(1, 6) +
      ["甲", "乙"]
        .map((x, j) => {
          let k = j ? "b" : "a";
          return `<div class="fields">${num(k + "m", x + " · 漏报次数")}${num(k + "c", x + " · 判断正确的总数")}${num(k + "p", x + " · 准确率（%）")}</div>`;
        })
        .join("") +
      part(2, 5) +
      `<div class="fields">${num("base", "从不预警的准确率（%）")}${num("found", "甲发现异常的比例（%）")}</div>${area("judge", "评价上述说法", "结合两个方案的数据说明理由。")}` +
      part(3, 7) +
      '<p class="hint">总损失按「常数项 + 系数 × k」填写。</p>' +
      ["甲", "乙"]
        .map(
          (x, j) =>
            `<div class="fields">${num(j ? "b0" : "a0", x + " · 常数项")}${num(j ? "b1" : "a1", x + " · k 的系数")}</div>`,
        )
        .join("") +
      num("threshold", "两方案损失相等时的 k 值") +
      `<div class="fields">${sel("low", "k 小于临界值", choose)}${sel("same", "k 等于临界值", choose)}${sel("high", "k 大于临界值", choose)}</div>`
    );
  if (n === 10)
    return (
      start +
      part(1, 6) +
      `<div class="fields frame">${dots(6)
        .map((i) => sel("f" + i, "时刻 " + i, frameNames))
        .join("")}</div>` +
      part(2, 6) +
      area("wait", "计算过程", "写出各帧的等待时间，或说明如何由周期数换算为毫秒。") +
      multi("frames", "等待至少 10 毫秒的帧", frameNames) +
      num("longest", "最长等待时间（毫秒）", "保留两位小数") +
      part(3, 6) +
      num("adds", "最少增加的刷新次数") +
      multi("times", "需要增加刷新的时刻", extra) +
      area("proof", "理由与验证", "说明为什么不能更少，并验证方案可行。")
    );
  if (n === 11)
    return (
      start +
      part(1, 5) +
      num("delta", "两组平均耗时的降幅（%）") +
      area("factors", "影响比较的因素", "指出两项因素，分别说明可能的影响。") +
      part(2, 7) +
      area("plan", "试验方案", "写明设备和程序组合、控制条件、重复安排及记录指标。") +
      part(3, 4) +
      `<div class="fields">${["手机标准版", "平板轻量版"].map((x, i) => sel(i ? "tablet" : "phone", x, ["两项均达标", "仅耗时超标", "仅正确率偏低", "两项均不达标"])).join("")}${sel("priority", "优先测试的组合", ["手机轻量版", "平板标准版", "手机标准版", "平板轻量版"], true)}</div>` +
      area("reason", "优先测试的理由", "结合门槛和实测数据说明理由。")
    );
  return (
    start +
    input("headline", "标题", "请自拟标题") +
    area("essay", "正文", "在此撰写议论稿。", 3000) +
    `<div class="count"><span id="chars">${len(state.a.essay)}</span> 字 / 建议 400 至 500 字</div><p class="hint">字数包含标点，不含标题和空白。交卷后将按五项写作要求给出参考分。</p>`
  );
}

function mapHTML() {
  const c = completed(),
    partial = dots(12).some((n) => status(n) === "partial");
  return `<div class="mapHead row"><h3>答题卡</h3><span>已答 ${c} / 12</span></div><div class="bar"><div style="width:${(100 * c) / 12}%"></div></div>
 <div class="nums">${dots(12)
   .map(
     (n) =>
       `<button class="num ${status(n)} ${n === state.at ? "current" : ""} ${state.marks.includes(n) ? "tag" : ""}" data-action="go${n}" aria-current="${n === state.at ? "step" : "false"}" aria-label="第 ${n} 题，${{ filled: "已答", partial: "部分作答", empty: "未答" }[status(n)]}${state.marks.includes(n) ? "，已标记" : ""}">${n}</button>`,
   )
   .join("")}</div>
 <div class="legend"><span><b class="dot current"></b>当前</span><span><b class="dot filled"></b>已答</span><span><b class="dot"></b>未答</span><span><b class="dot tag"></b>标记</span></div>${partial ? '<div class="hint">底部有蓝条的题目尚未答完。</div>' : ""}`;
}
const saveNote = () =>
  !usable
    ? "本机无法保存，请保持页面开启"
    : state.start
      ? icon("cloud", 17) + " 答题进度已自动保存至本机"
      : icon("timer", 17) + " 首次作答后开始计时";
function paper() {
  view = null;
  $("#online").textContent = "在线答题";
  const n = state.at,
    flagged = state.marks.includes(n);
  main.innerHTML = `<article class="paper"><div class="row qhead"><h2 tabindex="-1">${"一二三四五"[Math.max(0, n - 8)]}、${title(n)}<small>${n < 9 ? "共 8 题，每题 3 分" : "共 1 题，" + max(n) + " 分"}</small></h2>
 <button class="flag ${flagged ? "marked" : ""}" data-action="flag" aria-pressed="${flagged}">${icon("flag", 17)}${flagged ? "已标记" : "标记本题"}</button></div>
 ${question(n)}
 <div class="footline">${act("go" + (n - 1), "上一题", "btn", n === 1)}<span class="counter"><strong>${n}</strong> / 12</span>${n === 12 ? act("submit", "提交试卷", "btn primary") : act("go" + (n + 1), "下一题", "btn primary")}</div></article>
 <aside><div class="compact"><span class="clocktitle">${icon("timer")}<span class="ticker" role="timer" aria-label="剩余时间"></span></span>${act("map", icon("grid", 16) + '<span id="mobilecount">答题卡 ' + completed() + "/12</span>")}${act("submit", "交卷", "btn primary")}</div>
 <div class="side"><div class="time row"><span class="clocktitle">${icon("timer", 21)}剩余时间</span><strong class="ticker" role="timer" aria-label="剩余时间"></strong></div>
 <div id="map">${mapHTML()}</div>${act("submit", icon("file", 18) + "提交试卷", "btn primary submit")}</div><div class="save" id="saveNote">${saveNote()}</div></aside>`;
  tick();
}
function jump(n) {
  if (n < 1 || n > 12) return;
  state.at = n;
  save();
  paper();
  main.querySelector("h2")?.focus({ preventScroll: true });
  if (main.getBoundingClientRect().top < 0 || innerWidth <= 850) window.scrollTo(0, main.offsetTop - 3);
}
const fmt = (secs) =>
  [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
const left = () =>
  state.start ? Math.max(0, Math.ceil((state.start + DURATION - Date.now()) / 1000)) : 7200;
function tick() {
  if (state.finish) return;
  const seconds = left();
  if (!seconds) {
    submit(true);
    return;
  }
  $$(".ticker").forEach((e) => {
    e.textContent = fmt(seconds);
    e.classList.toggle("urgent", seconds <= 300);
  });
}
main.addEventListener("input", (e) => {
  const el = e.target,
    k = el.dataset.key;
  if (!k || state.finish || view || syncAttempt()) return;
  if (!left()) {
    submit(true);
    return;
  }
  if (!state.start) {
    state.start = Date.now();
    $("#saveNote").innerHTML = saveNote();
    toast("计时开始，剩余 120 分钟");
  }
  const before = status(state.at);
  state.a[k] =
    el.type === "checkbox" ? $$('input[data-key="' + k + '"]:checked').map((i) => i.value) : el.value;
  save();
  if (k === "essay") $("#chars").textContent = len(el.value);
  if (status(state.at) !== before) {
    $("#map").innerHTML = mapHTML();
    $("#mobilecount").textContent = "答题卡 " + completed() + "/12";
  }
  if (!usable) $("#saveNote").innerHTML = saveNote();
});
function popup(title, body, buttons = "") {
  modal.innerHTML = `<div class="row"><h2 id="modalhead">${title}</h2><button class="close" aria-label="关闭" data-action="close">${icon("cross", 22)}</button></div><div class="modalbody">${body}</div>${buttons ? '<div class="actions">' + buttons + "</div>" : ""}`;
  if (!modal.open) modal.showModal();
  else modal.querySelector(".close").focus();
  modal.scrollTop = 0;
}
const ok = act("close", "知道了", "btn primary");
const cancel = act("close", "取消", "btn");
function confirmSubmit() {
  const undone = dots(12).filter((n) => status(n) !== "filled");
  const review = [...new Set([...undone, ...state.marks])].sort((a, b) => a - b);
  const shortcuts = review
    .map((n) => {
      const flagged = state.marks.includes(n);
      const label = "第 " + n + " 题" + (undone.includes(n) ? "，未完成" : "") + (flagged ? "，已标记" : "");
      return `<button class="review-question" data-action="go${n}" aria-label="${label}">${n}${flagged ? " ⚑" : ""}</button>`;
    })
    .join("");
  popup(
    "确认交卷",
    `<p>已完成 <strong>${completed()} / 12</strong> 题，标记了 ${state.marks.length} 题。</p>${undone.length ? `<p class="warn">仍有 ${undone.length} 题未完成，未填部分按零分计。</p>` : ""}${review.length ? `<p class="hint">点击题号复查，⚑ 表示已标记。</p><div class="review-links">${shortcuts}</div>` : ""}<p>交卷后无法修改答案。开放题为估分。</p>`,
    act("close", "继续答题", "btn") + act("confirm", "确认交卷", "btn primary"),
  );
}
function submit(auto) {
  if (state.finish || syncAttempt()) return;
  modal.close();
  const now = Date.now();
  state.finish = auto ? state.start + DURATION : now;
  state.id = String(now);
  state.auto = auto;
  state.student = profile.name || "匿名考生";
  records = [state, ...records.filter((v) => v.id !== state.id)].slice(0, 15);
  write("records", records);
  save();
  report(state);
  if (auto) toast("考试时间已到，已自动交卷");
}
function historyDialog() {
  popup(
    "成绩记录",
    records.length
      ? '<p class="hint">此浏览器最近 15 次交卷记录</p>' +
          records
            .map(
              (r, i) =>
                `<div class="hist row"><div>${h(r.student)}　<strong>${score(r).total} 分</strong><div class="hint">${date(r.finish)}</div></div>${act("record" + i, "查看", "btn")}</div>`,
            )
            .join("")
      : "<p>暂无成绩。完成交卷后，可在这里查看分数与逐题解析。</p>",
    ok,
  );
}
function displayName() {
  $("#name").textContent = profile.name || "考生信息";
}
main.addEventListener(
  "toggle",
  (e) => {
    if (e.target.tagName === "DETAILS" && $("#exp"))
      $("#exp").textContent = $$("details").every((d) => d.open) ? "收起全部" : "展开全部";
  },
  true,
);
const date = (t) => new Date(t).toLocaleString("zh-CN", { hour12: false });
function handle(key) {
  if (key !== "close" && syncAttempt()) return;
  if (key === "close") {
    modal.close();
    return;
  }
  if (key === "help")
    return popup(
      "考试须知",
      "<ol><li>综合能力卷共 12 题，满分 100 分。第 1 至 8 题为单选，其余为综合题与写作。</li><li>首次填写答案时开始 120 分钟倒计时。离开页面仍计时，时间到自动交卷。若已关闭，返回时结算。</li><li>可用答题卡跳题，标记需要复查的题目。综合题的所有答题框填完后计为已答。</li><li>数值及选择按答案判分。文字题按关键词、数字与结构估分，不能准确判断全部等价表述和论证质量。请结合细则复核。</li><li>考生信息可留空。答案与成绩只存于当前浏览器，清除网站数据会删除记录。模拟卷不作为正式录取依据。</li></ol>",
      ok,
    );
  if (key === "profile")
    return popup(
      "考生信息",
      `<p class="hint">选填，仅保存在本机。成绩单显示考生姓名。</p><label class="field">姓名<input id="pname" value="${h(profile.name)}" maxlength="24" placeholder="匿名考生"></label><label class="field">准考证号<input id="pno" value="${h(profile.no)}" maxlength="32" placeholder="选填"></label><label class="field">考场号<input id="proom" value="${h(profile.room)}" maxlength="16" placeholder="选填"></label>`,
      cancel + act("setProfile", "保存", "btn primary"),
    );
  if (key === "setProfile") {
    profile = { name: $("#pname").value.trim(), no: $("#pno").value.trim(), room: $("#proom").value.trim() };
    write("profile", profile);
    displayName();
    modal.close();
    toast(usable ? "考生信息已保存" : "本次页面有效");
    return;
  }
  if (key === "history") return historyDialog();
  if (key.startsWith("record")) {
    modal.close();
    report(records[Number(key.slice(6))]);
    return;
  }
  if (key === "back") {
    if (state.finish) report(state);
    else {
      paper();
      window.scrollTo(0, 0);
    }
    return;
  }
  if (key === "retake" && state.finish)
    return popup(
      "重新考试",
      "<p>本次成绩保留在成绩记录中。新一轮考试将清空答题卡，首次填写答案后重新计时。</p>",
      cancel + act("reset", "重新开始", "btn primary"),
    );
  if (key === "reset" && state.finish) {
    state = fresh();
    save();
    modal.close();
    paper();
    window.scrollTo(0, 0);
    return;
  }
  if (key === "print") return window.print();
  if (key === "expand") {
    const open = $$("details").some((d) => !d.open);
    $$("details").forEach((d) => (d.open = open));
    $("#exp").textContent = open ? "收起全部" : "展开全部";
    return;
  }
  if (state.finish || view) return;
  if (key === "map")
    return popup(
      "答题进度",
      mapHTML() + '<div class="save">' + saveNote() + "</div>",
      act("submit", "提交试卷", "btn primary"),
    );
  if (key === "submit") return confirmSubmit();
  if (key === "confirm") return submit(!left());
  if (key.startsWith("go")) {
    modal.close();
    jump(Number(key.slice(2)));
    return;
  }
  if (key === "flag") {
    let n = state.at,
      on = !state.marks.includes(n);
    state.marks = on ? [...state.marks, n] : state.marks.filter((m) => m !== n);
    save();
    $(".flag").classList.toggle("marked", on);
    $(".flag").setAttribute("aria-pressed", on);
    $(".flag").innerHTML = icon("flag", 17) + (on ? "已标记" : "标记本题");
    $("#map").innerHTML = mapHTML();
  }
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (btn && !btn.disabled) handle(btn.dataset.action);
});
$("#online").onclick = () => {
  if (view && view !== state) handle("back");
  else if (state.finish) handle("retake");
  else
    main.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
};
function resumeExam() {
  if (!document.hidden && !syncAttempt()) tick();
}
document.addEventListener("visibilitychange", resumeExam);
window.addEventListener("pageshow", resumeExam);
window.addEventListener("storage", (event) => {
  if (event.key === null || event.key === NS + "profile") {
    profile = loadProfile();
    displayName();
  }
  if (event.key === null || event.key === NS + "records") records = loadRecords();
  if (event.key === null || event.key === NS + "attempt") resumeExam();
});

function detail(item, r) {
  const { n, exact, estimate, lines } = item,
    a = r.a,
    pt = exact + estimate;
  const show = (k) => h(Array.isArray(a[k]) ? a[k].join("、") : a[k]) || "未答";
  const join = (list) => list.split(" ").map(show).join(" / ");
  let review = "";
  if (n <= 8) {
    const [right, explain] = keys[n - 1];
    review = `<div class="answerlist">${mc[n - 1][1]
      .map((t, i) => {
        const l = "ABCD"[i],
          mine = a["q" + n] === l;
        return `<div class="${right === l ? "right" : mine ? "wrong" : ""}">${l}. ${t} ${mine ? "（你的选择）" : ""}${right === l ? "（正确答案）" : ""}</div>`;
      })
      .join(
        "",
      )}</div>${!a["q" + n] ? "<p>本题未答</p>" : ""}<div class="reference"><strong>解析</strong>${explain}</div>`;
  } else {
    const mine = [
      `甲（漏报 / 正确数 / 准确率）　${join("am ac ap")}
乙（漏报 / 正确数 / 准确率）　${join("bm bc bp")}
基准准确率 / 甲发现异常的比例　${join("base found")}
${show("judge")}
甲的损失　${show("a0")} + ${show("a1")}k
乙的损失　${show("b0")} + ${show("b1")}k
临界值　${show("threshold")}
小于 / 等于 / 大于临界值　${join("low same high")}`,
      `画面顺序　${join("f1 f2 f3 f4 f5 f6")}
计算过程　${show("wait")}
至少 10 毫秒　${show("frames")}　最长等待　${show("longest")}
增加刷新　${show("adds")} 次　时刻　${show("times")}
理由　${show("proof")}`,
      `耗时降幅　${show("delta")}
影响因素　${show("factors")}
试验方案　${show("plan")}
手机标准版 / 平板轻量版　${join("phone tablet")}
优先测试　${show("priority")}
理由　${show("reason")}`,
      `${show("headline")}　（正文 ${len(a.essay)} 字）\n${show("essay")}`,
    ][n - 9];
    const ref = [
      "甲漏报 8 次，判对 32 + 928 = 960 份，准确率 96%。乙漏报 2 次，判对 38 + 892 = 930 份，准确率 93%。<br><br>从不预警也有 96% 的准确率，却会漏掉全部异常。甲发现了 32 ÷ 40 = 80% 的异常。相同的准确率对应不同的发现能力，论据不足。<br><br>甲损失 32 + 8k，乙损失 68 + 2k。两式相减得 6k − 36。0 &lt; k &lt; 6 选甲，k = 6 时两者等价，k &gt; 6 选乙。",
      "显示顺序为 B、B、C、E、E、F。时刻 2 和 5 无新帧。<br><br>排队时，各帧等待周期数为显示时刻减送达时刻，依次为 0.6、1.2、0.4、0.9、1.4、0.8。10 毫秒恰好为 1.2 个周期，所以 B、E 达标。最长等待为 1.4 × 1 000 ÷ 120 ≈ 11.67 毫秒。<br><br>A 须在 0.4 至 0.8 之间显示，D 须在 3.1 至 3.6 之间显示。两段互不重叠且没有原定刷新，至少增加两次。在 0.5、3.5 刷新后，B、C、E、F 仍可在 1、3、4、6 显示。",
      "降幅为 (100 − 60) ÷ 100 = 40%。设备不同可能影响散热和速度，初温不同可能使较热设备更早降频。单次测试也可能有偶然误差。<br><br>两台设备均测两个版本，在每台设备内分别比较。统一图片、分辨率和初温，多轮交替先后顺序，记录每张图平均耗时及字符识别正确率。<br><br>手机标准版仅耗时超标，平板轻量版仅正确率偏低。可以先测平板标准版，利用 20 毫秒余量争取提升 0.3 个百分点。也可以先测手机轻量版，检验能否把耗时降到 80 毫秒以内并保证正确率不低于 99.0%。",
      "可以保留缺字、标明推测，或将两种读法并列。重点在于比较证据，解释如何让读者区分原文和推断，回应异议，说明何时及如何修订。<br><br><strong>示例稿</strong>" +
        h(example).replaceAll("\n", "<br>"),
    ][n - 9];
    review = `<strong>你的答案</strong><pre>${mine}</pre>${lines.map(([label, v, m, soft]) => `<div class="scoreline"><span>${label}${soft ? "（估分）" : ""}</span><b class="${v === m ? "good" : "warn"}">${v} / ${m}</b></div>`).join("")}<div class="reference"><strong>参考解析</strong>${ref}</div>`;
  }
  return `<details><summary><strong class="${pt === max(n) ? "good" : "warn"}">${pt} / ${max(n)} 分</strong>第 ${n} 题　${title(n)}${r.marks.includes(n) ? "　⚑" : ""}</summary><div class="detail">${question(n, true)}${review}</div></details>`;
}
function report(r) {
  view = r;
  $("#online").textContent = state.finish ? (state === r ? "重新考试" : "本次成绩") : "继续答题";
  const v = score(r),
    dur = r.start ? Math.min(7200, Math.max(0, Math.round((r.finish - r.start) / 1000))) : 0;
  const back =
    r !== state
      ? act("back", state.finish ? "本次成绩" : "继续答题", "btn primary")
      : act("retake", "重新考试", "btn primary");
  main.innerHTML = `<section class="report"><div class="summary"><div><h2 tabindex="-1">模拟成绩</h2><div class="score">${v.total}<small> / 100 分</small></div></div><div class="stats"><strong>客观得分　${v.exact} / 57　　开放题估分　${v.estimate} / 43</strong><div class="hint">${h(r.student)}　·　${date(r.finish)}　·　用时 ${fmt(dur)}${r.auto ? "　·　超时交卷" : ""}</div></div><div class="actions">${act("print", "打印成绩", "btn")}${back}</div></div>
 <p class="material">选择、数值及结构化答案按标准答案计分。文字部分根据关键词、数字和文章结构估分，可能漏判等价表达或高估论证质量。请结合<a href="guide.pdf" download="UniXNU参考答案与评分细则.pdf"><u>评分细则（PDF）</u></a>复核。</p>
 <div class="row"><h2>逐题解析</h2>${act("expand", '<span id="exp">展开全部</span>', "flag")}</div>${v.results.map((i) => detail(i, r)).join("")}<div class="return">${back}</div></section>`;
  main.querySelector("h2").focus({ preventScroll: true });
  if (main.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
}
// 打印全部解析，关闭打印窗口后恢复原来的展开状态。
let folded = [];
window.addEventListener("beforeprint", () => {
  folded = $$(".report details:not([open])");
  folded.forEach((detail) => (detail.open = true));
});
window.addEventListener("afterprint", () => {
  folded.forEach((detail) => (detail.open = false));
  folded = [];
});
showStorageStatus();
displayName();
if (state.finish) report(state);
else paper();
setInterval(() => {
  if (state.start && !state.finish) tick();
}, 1000);
