// 直接运行静态页面使用的题库和评分函数，不依赖浏览器或第三方库。
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");

const scripts = ["exam-data.js", "exam-score.js"].map((file) =>
  readFileSync(join(__dirname, "../assets/js", file), "utf8"),
);
const { score, example } = runInNewContext([...scripts, "({score, example})"].join("\n"));
const grade = (a) => score({ a });

test("空卷与各题分值", () => {
  const { results, total } = grade({});
  assert.equal(total, 0);
  assert.deepEqual(
    Array.from(results, (item) => item.lines.reduce((sum, line) => sum + line[2], 0)),
    [3, 3, 3, 3, 3, 3, 3, 3, 18, 18, 16, 24],
  );
});

test("完整参考答卷，分别核对客观分和估分", () => {
  const a = {
    am: "8",
    ac: "960",
    ap: "96%",
    bm: "2",
    bc: "930",
    bp: "93",
    base: "96",
    found: "80",
    judge: "两者准确率相同，不能说明甲有效。",
    a0: "32",
    a1: "8",
    b0: "68",
    b1: "2",
    threshold: "6",
    low: "甲",
    same: "两者等价",
    high: "乙",
    wait: "显示时刻减送达时刻，乘以1000/120",
    frames: ["B", "E"],
    longest: "11.67",
    adds: "2",
    times: ["0.5", "3.5"],
    proof: "A 必须在 B 前，D 必须在 E 前，两个区间不重合，其余均可显示。",
    delta: "40",
    factors: "设备性能不同影响速度，初温高可能降频。",
    plan: "两台设备分别测试标准和轻量两版，控制相同图片和温度，测试三轮，比较耗时和正确率。",
    phone: "仅耗时超标",
    tablet: "仅正确率偏低",
    priority: "平板标准版",
    reason: "利用20毫秒余量提高正确率",
    headline: "给一个看不清的字留个位置",
    essay: example.slice(example.indexOf("\n") + 1),
  };
  Array.from("CBADDBCA").forEach((letter, i) => (a["q" + (i + 1)] = letter));
  Array.from("BBCEEF").forEach((letter, i) => (a["f" + (i + 1)] = letter));
  const { exact, estimate, total } = grade(a);
  assert.deepEqual([exact, estimate, total], [57, 43, 100]);
});

test("数值格式兼容全角符号，错误单位和错误数值不得分", () => {
  assert.equal(grade({ ap: "９６％", longest: "11.67 毫秒" }).exact, 3);
  assert.equal(grade({ ap: "96ms", longest: "11.66" }).exact, 0);
});

test("多选少选得部分分，错选清零，重复项不重复加分", () => {
  assert.equal(grade({ frames: ["E", "E"] }).exact, 1);
  assert.equal(grade({ frames: ["B", "E", "D"] }).exact, 0);
  assert.equal(grade({ times: ["3.5", "0.5"] }).exact, 2);
});

test("单轮实验不计重复测试分，重复单字作文不得分", () => {
  assert.equal(grade({ plan: "测试一轮", essay: "水".repeat(450) }).estimate, 0);
  assert.equal(grade({ plan: "测试三轮" }).estimate, 1);
});
