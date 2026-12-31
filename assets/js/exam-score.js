"use strict";

// 评分仅依赖题库和本次答案，供交卷与历史成绩共用。
const dots = (n) => Array.from({ length: n }, (_, j) => j + 1);
const len = (s) => [...(s || "").replace(/\s/g, "")].length;

function score(r) {
  const a = r.a,
    results = [];
  const norm = (k) =>
    String(a[k] ?? "")
      .normalize("NFKC")
      .replace(/\s+/g, "")
      .toLowerCase();
  const eq = (k, v, pct = false) => {
    let s = norm(k);
    if (k === "longest") s = s.replace(/(?:毫秒|ms)$/, "");
    if (pct) s = s.replace(/%$/, "");
    return /^\d+(?:\.\d+)?$/.test(s) && Number(s) === v;
  };
  const hits = (s, ...tests) => tests.reduce((z, t) => z + Number(t.test(s)), 0);
  let current;
  const start = (n) => {
    current = { n, exact: 0, estimate: 0, lines: [] };
    results.push(current);
  };
  function line(label, v, m, soft = false) {
    v = Number(v);
    current[soft ? "estimate" : "exact"] += v;
    current.lines.push([label, v, m, soft]);
  }
  for (let n = 1; n <= 8; n++) {
    start(n);
    line("选择题", a["q" + n] === keys[n - 1][0] ? 3 : 0, 3);
  }
  start(9);
  for (let [k, x, u, v, w] of [
    ["a", "甲", 8, 960, 96],
    ["b", "乙", 2, 930, 93],
  ]) {
    line(x + "的漏报次数、判断正确数、准确率", +eq(k + "m", u) + eq(k + "c", v) + eq(k + "p", w, true), 3);
  }
  line("从不预警的准确率和甲发现异常的比例", 2 * eq("base", 96, true) + Number(eq("found", 80, true)), 3);
  line(
    "比较两套方案并判断论据是否充分",
    hits(
      norm("judge"),
      /不充分|不合理|不能|无法|不成立|不够|不足|不代表|片面|不一定|不等于|不可靠|不说明|未必|有误|不正确|不同意|不对|不准确|不反映|难以|未能|不意味着/,
      /相同|同样|一样|相等|一样高|全漏|漏报|正常.*多|不平衡|占比|没有发现|发现不了|无法发现|0%|一个也|零|差异|都.*96|均.*96/,
    ),
    2,
    true,
  );
  line("甲、乙的总损失", Number(eq("a0", 32) && eq("a1", 8)) + Number(eq("b0", 68) && eq("b1", 2)), 2);
  line("临界值", 2 * eq("threshold", 6), 2);
  line(
    "三个区间内的方案选择",
    Number(a.low === "甲") + Number(a.same === "两者等价") + Number(a.high === "乙"),
    3,
  );
  start(10);
  line("各次刷新显示的画面", dots(6).filter((i) => a["f" + i] === "BBCEEF"[i - 1]).length, 6);
  const wait = norm("wait"),
    proof = norm("proof");
  line(
    "计算等待时间并换算单位",
    hits(
      wait,
      /减|相减|[−-]|差|0\.6.*1\.2|1\.2.*1\.4|等待.*周期/,
      /120|8\.33|25[÷/]3|1\.2.*10|10.*1\.2|11\.67/,
    ),
    2,
    true,
  );
  function multiScore(k, target) {
    return (a[k] || []).some((x) => !target.includes(x)) ? 0 : new Set(a[k] || []).size;
  }
  line("等待至少 10 毫秒的帧", multiScore("frames", ["B", "E"]), 2);
  line("最长等待时间", eq("longest", 11.67) ? 2 : 0, 2);
  line("最少次数与额外刷新时刻", Number(eq("adds", 2)) + multiScore("times", ["0.5", "3.5"]), 3);
  line(
    "解释两段必需的刷新窗口并验证可行性",
    hits(
      proof,
      /a.*b|0\.4.*0\.8|a.*0\.5/,
      /d.*e|3\.1.*3\.6|d.*3\.5/,
      /其余|剩下|其他|b.*c.*e.*f|全部|均可|都能|都可|依次|六帧|每帧|1[、,]3[、,]4[、,]6/,
    ),
    3,
    true,
  );
  start(11);
  line("耗时降幅", eq("delta", 40, true), 1);
  const factors = norm("factors"),
    plan = norm("plan"),
    reason = norm("reason");
  const facScores = [
    +/设备|机型|硬件|手机|平板|系统|配置/.test(factors) +
      Number(
        /设备|机型|硬件|手机|平板|系统|配置/.test(factors) &&
          /散热|性能|运行|速度|耗时|快慢|算力|处理|差异|更快|更慢/.test(factors),
      ),
    +/温度|初温|机温|35.*24/.test(factors) +
      Number(
        /温度|初温|机温|35.*24/.test(factors) && /降频|频率|热|速度|耗时|慢|性能|影响|变快/.test(factors),
      ),
    +/一轮|一次|重复|偶然|轮数/.test(factors) +
      Number(/一轮|一次|重复|偶然|轮数/.test(factors) && /偶然|随机|误差|波动|代表性|不稳定/.test(factors)),
  ];
  facScores.sort((a, b) => b - a);
  line("两项影响因素及其作用", facScores[0] + facScores[1], 4, true);
  line(
    "四组测试及同设备比较",
    hits(
      plan,
      /四组|四种|4种|4组|标准.*轻量|轻量.*标准|两个版本|两版|两种程序/,
      /各自|各测|分别|同一|同台|设备内|每台|都.*测|各.*运行|各.*测试|交叉|对照/,
    ),
    2,
    true,
  );
  line(
    "控制输入、初温等条件",
    hits(
      plan,
      /图片|输入|图像|数据集|样本|素材|图集|测试集|分辨率/,
      /温度|初温|机温|散热|环境|供电|后台|电量|功耗|设置|亮度/,
    ),
    2,
    true,
  );
  line(
    "重复测试",
    /反复|重复|多次|多轮|若干|几轮|轮流|交替|(?:[2-9]|[1-9]\d+|[二两三四五六七八九十])[轮次]/.test(plan),
    1,
    true,
  );
  line(
    "耗时和识别正确率",
    hits(plan, /用时|时间|耗时|时长|延迟|速度/, /正确率|准确率|精度|识别率|错字|错误率/),
    2,
    true,
  );
  line("两组未达到的指标", Number(a.phone === "仅耗时超标") + Number(a.tablet === "仅正确率偏低"), 2);
  const priority = ["手机轻量版", "平板标准版"].includes(a.priority);
  line("优先测试的组合", priority, 1);
  line(
    "用数据说明优先顺序",
    priority &&
      /20|0\.3|0\.1|99|80|98\.7|60|100/.test(reason) &&
      /余量|耗时|时间|提升|降|提高|更快|达标|能否|正确|速度|准确/.test(reason),
    1,
    true,
  );
  start(12);
  const s = norm("essay"),
    count = len(a.essay),
    valid = count >= 35 && new Set(s).size >= 18;
  const assess = (label, v, m) => line(label, valid ? v : 0, m, true);
  assess(
    "编辑决定和不确定性标注",
    hits(
      s,
      /正文|原文|展[本板示]|呈现|保留|留空|补字|并列|方框|缺字|空格/,
      /□|待考|存疑|不确定|推[测定断]|猜|问号|疑字|未定|不明|未决|异文|可疑/,
      /注[释明解]|标[注明示]|旁[注边]|提示|附|图像|影像|放大|原图/,
      /读者|访客|游客|观众|阅读|查阅|浏览|误读/,
    ),
    4,
  );
  assess(
    "两条证据的价值、局限与相互比较",
    hits(
      s,
      /邻页|相邻|邻近|附近|多次|频率|词频|前后|上下文/,
      /语境|不同|不等于|不能|不代表|出现.*多|未必|不一定|无法/,
      /抄本|抄写|五十|50年|晚出|晚于|后出/,
      /误抄|抄错|错误|讹|相隔|间隔|依据|来源|抄写者|改动|传抄|失真|篡改|猜测/,
      /直接|更有|较强|间接|相比|可信|权重|可靠|价值|证明|旁证|更能|优先|线索/,
      /开/.test(s) && /闭/.test(s) ? /闸|潮|水位|水利|河/ : /a^/,
    ),
    6,
  );
  const oppose = /有人|反对|异议|质疑|担[心忧]|主张|或许会|可能会|也许会|有人说|一种意见/.test(s);
  assess(
    "回应一种反对意见",
    oppose
      ? 2 +
          hits(
            s,
            /但|然而|可以|我认为|对此|其实|不妨|只要|解决|回应|建议/,
            /读|理解|误导|观众|影响|界面|观感|流畅|准确|连贯|体验|可信/,
          )
      : 0,
    4,
  );
  assess(
    "复核依据、修订条件与记录",
    hits(
      s,
      /查[找证阅核]|核[查对读验实]|复核|查证|征集|追查|比对|请教|寻找|搜集/,
      /原图|版本|早本|底本|原书|早期|史料|专家|馆员|古籍|文献|影像/,
      /若|一旦|证实|确认|如果|一致|证据充分|确定后|查明|核实后/,
      /日期|记录|注明|保留.*注|日志|留痕|公示|修订说明|标明时间|历史版本/,
    ),
    4,
  );
  const sentences = s.split(/[。！？!?]/).filter((t) => t.length >= 6);
  assess(
    "结构与表达（按分段和句式近似评价）",
    Number(/[\n]|首先|其次|因此|综上/.test(a.essay || "")) +
      Number(sentences.length >= 5 && count >= 250) +
      Number(new Set(s).size > 90) +
      Number(new Set(sentences).size >= 6 && new Set(s).size > 115),
    4,
  );
  assess(
    "标题、编辑身份与字数规范",
    Number(!!norm("headline") && /我|编辑|本[稿文]|建议|我们/.test(s)) + Number(count >= 400 && count <= 500),
    2,
  );
  let exact = results.reduce((z, v) => z + v.exact, 0),
    estimate = results.reduce((z, v) => z + v.estimate, 0);
  return { results, exact, estimate, total: exact + estimate };
}
