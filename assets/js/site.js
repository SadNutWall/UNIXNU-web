(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const en = new URLSearchParams(location.search).get("lang") === "en";
  const t = (zh, english) => (en ? english : zh);
  const language = byId("language");
  if (en) {
    document.documentElement.lang = "en";
    document.querySelectorAll("[data-en]").forEach((el) => (el.textContent = el.dataset.en));
    for (const attr of ["aria-label", "alt", "placeholder", "content"]) {
      const source = "data-en-" + attr;
      document
        .querySelectorAll("[" + source + "]")
        .forEach((el) => el.setAttribute(attr, el.getAttribute(source)));
    }
    language.lang = "zh-CN";
    document.querySelectorAll(".exam-link").forEach((link) => (link.search = "?lang=en"));
  }
  function updateLanguageLink() {
    const url = new URL(location.href);
    if (en) url.searchParams.delete("lang");
    else url.searchParams.set("lang", "en");
    language.href = url.href;
  }
  updateLanguageLink();
  window.addEventListener("hashchange", updateLanguageLink);

  /* ---------- 轮播 ---------- */
  const slides = Array.from(document.querySelectorAll(".slide"));
  const dotsWrap = document.getElementById("dots");
  let current = 0,
    timer = null;
  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", en ? "Go to slide " + (i + 1) : "切换到第 " + (i + 1) + " 张");
    b.addEventListener("click", () => go(i));
    dotsWrap.appendChild(b);
  });
  const dots = Array.from(dotsWrap.children);
  function go(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, idx) => {
      s.classList.toggle("active", idx === current);
      s.inert = idx !== current;
    });
    dots.forEach((d, idx) => {
      d.classList.toggle("active", idx === current);
      d.setAttribute("aria-current", String(idx === current));
    });
    restart();
  }
  function next() {
    go(current + 1);
  }
  function prev() {
    go(current - 1);
  }
  function start() {
    stop();
    timer = setInterval(next, 5500);
  }
  function stop() {
    clearInterval(timer);
  }
  function restart() {
    stop();
    if (!hero.matches(":hover")) start();
  }
  document.getElementById("nextSlide").addEventListener("click", next);
  document.getElementById("prevSlide").addEventListener("click", prev);
  const hero = document.querySelector(".hero");
  hero.addEventListener("mouseenter", stop);
  hero.addEventListener("mouseleave", start);
  go(0);

  /* ---------- 顶部阴影 + 回到顶部 ---------- */
  const header = document.getElementById("header");
  const toTop = document.getElementById("toTop");
  window.addEventListener(
    "scroll",
    () => {
      header.classList.toggle("scrolled", window.scrollY > 10);
      toTop.classList.toggle("show", window.scrollY > 500);
    },
    { passive: true },
  );
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* ---------- 数字滚动 ---------- */
  const counters = document.querySelectorAll("[data-count]");
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const target = +el.dataset.count;
        const dur = 1400,
          start = performance.now();
        function tick(now) {
          const p = Math.min((now - start) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString(document.documentElement.lang);
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        io.unobserve(el);
      });
    },
    { threshold: 0.4 },
  );
  counters.forEach((c) => io.observe(c));

  /* 移动端使用同一个搜索框，切换布局时保留输入内容。 */
  const nav = byId("nav");
  const burger = byId("burger");
  const form = byId("searchForm");
  const input = byId("searchInput");
  const mobile = matchMedia("(max-width:1024px)");
  const parents = nav.querySelectorAll("a[aria-controls]");
  function setMenu(open) {
    nav.classList.toggle("mobile-open", open);
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? t("关闭菜单", "Close menu") : t("打开菜单", "Open menu"));
    parents.forEach((link) => {
      link.parentElement.classList.remove("open");
      if (mobile.matches) link.setAttribute("aria-expanded", "false");
      else link.removeAttribute("aria-expanded");
    });
    nav.scrollTop = 0;
  }
  function layoutMenu() {
    setMenu(false);
    if (mobile.matches) byId("mobileSearch").append(form);
    else burger.before(form);
  }
  layoutMenu();
  mobile.addEventListener("change", layoutMenu);
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("mobile-open")));
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!mobile.matches || !link) return;
    if (link.hasAttribute("aria-controls")) {
      event.preventDefault();
      const expanded = link.parentElement.classList.toggle("open");
      link.setAttribute("aria-expanded", String(expanded));
      return;
    }
    setMenu(false);
    burger.focus({ preventScroll: true });
  });
  document.addEventListener("click", (event) => {
    if (nav.classList.contains("mobile-open") && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("mobile-open")) {
      setMenu(false);
      burger.focus();
    }
    const item = event.target.closest('[role="button"][data-news]');
    if (item && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      item.click();
    }
  });

  /* 目录和搜索共用一份索引，从当前语言的卡片和详情中读取内容。 */
  const articles = en ? enArticles : zhArticles;
  const labels = {
    news: t("全部新闻", "All news"),
    colleges: t("学院介绍", "College guide"),
    research: t("科研成果", "Research highlights"),
    topics: t("全部专题", "All topics"),
    events: t("活动日历", "Events calendar"),
    admissions: t("招生信息", "Admissions"),
  };
  const pages = {
    ...articles,
    intro: {
      title: t("学校简介", "About UniXNU"),
      kicker: t("学校概况", "Overview"),
      meta: "UniXNU University",
      body: [
        document.querySelector(".footer-about").textContent,
        ...Array.from(
          document.querySelectorAll(".college-copy"),
          (el) => el.querySelector("b").textContent + " · " + el.querySelector("span").textContent,
        ),
      ],
    },
    privacy: {
      title: t("隐私政策", "Privacy"),
      kicker: "UniXNU University",
      body: [
        t(
          "本站的搜索在浏览器内完成，搜索词不会提交给服务器。语言选项通过网址中的 lang 参数切换。",
          "Search runs in your browser. The page does not send search terms to a server. The lang parameter in the URL sets the language.",
        ),
        t(
          "模拟考试的考生信息、答案和最近 15 次成绩仅保存在当前浏览器中。清除本站数据会删除这些记录。",
          "The mock exam stores your optional profile, answers and last 15 results only in this browser. Clearing site data removes these records.",
        ),
        t(
          "外部链接将打开其他网站。使用外部服务时，请查阅相应网站的隐私政策。",
          "External links open other websites. Please see their privacy policies before using those services.",
        ),
      ],
    },
    terms: {
      title: t("使用条款", "Terms of use"),
      kicker: "UniXNU University",
      body: [
        t(
          "UniXNU 是一所虚拟大学。本站的新闻、招生、活动和统计数据用于展示校园设定，不提供真实的报名或录取服务。",
          "UniXNU is a virtual university. Its news, admissions information, events and statistics describe a fictional campus. The site does not accept applications or offer admission.",
        ),
      ],
    },
  };
  const entries = [];
  const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  function addEntry(entry, extra = "") {
    const { title, meta, summary, group, id } = entry;
    const body = pages[id]?.body || [];
    entry.key = normalize([title, meta, summary, labels[group], extra, ...body].join(" "));
    entries.push(entry);
  }
  const exam = {
    group: "admissions",
    title: t("2027 年本科入学模拟考试", "2027 Undergraduate Mock Entrance Exam (Chinese)"),
    meta: labels.admissions,
    summary: t(
      "在线答题 · 12 题 · 120 分钟 · 满分 100 分。交卷后查看自动评分与逐题解析，开放题为估分。",
      "12 questions · 120 minutes · 100 points. Get scores and explanations on submission. Open responses receive estimated scores.",
    ),
    href: document.querySelector(".exam-link").getAttribute("href"),
  };
  addEntry(exam, "入学考试 模拟试卷 在线考试 试题 entrance exam practice test");
  document.querySelectorAll("[data-news],#colleges article,#research article").forEach((card) => {
    const group = card.closest("section").id;
    const id = card.dataset.news || card.id;
    const info = articles[id];
    const title = info?.title || card.querySelector("h3").textContent;
    const meta = info?.meta || labels[group];
    const summary = card.querySelector("p").textContent;
    const shortcut = document.querySelector('.college-link[href="#' + id + '"]');
    addEntry(
      { id, group, title, meta, summary, href: "#" + (info ? group : id) },
      [card.textContent, shortcut?.textContent, info?.kicker].join(" "),
    );
  });
  for (const id of ["intro", "privacy", "terms"]) {
    addEntry({
      id,
      title: pages[id].title,
      meta: pages[id].kicker,
      href: id === "intro" ? "#about" : "#footer",
    });
  }
  const figures = Array.from(
    counters,
    (el) => el.dataset.count + " " + el.nextElementSibling.textContent,
  ).join(" · ");
  addEntry(
    { title: t("学校数据", "Key figures"), summary: figures, href: "#about" },
    document.querySelector(".stats-note").textContent,
  );
  addEntry({
    title: t("联系我们", "Contact us"),
    summary: document.querySelector(".footer-contact").textContent.trim(),
    href: "#footer",
  });
  slides.forEach((slide, index) => {
    const title = Array.from(slide.querySelectorAll("h2 span"), (el) => el.textContent).join(" · ");
    addEntry({ title, summary: slide.querySelector("p").textContent, href: "#top", slide: index });
  });

  /* 共用原有弹窗样式。打开详情时保留列表和滚动位置。 */
  const dialog = byId("modalMask");
  const panel = dialog.querySelector(".modal");
  const close = byId("modalClose");
  const back = byId("modalBack");
  const body = byId("modalBody");
  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function showPanel({ title, kicker, meta }, nodes, onBack) {
    byId("modalTitle").textContent = title;
    byId("modalKicker").textContent = kicker || "";
    byId("modalMeta").textContent = meta || "";
    byId("modalMeta").hidden = !meta;
    back.hidden = !onBack;
    back.onclick = onBack || null;
    body.replaceChildren(...nodes);
    panel.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    (onBack ? back : close).focus({ preventScroll: true });
  }
  function showPage(id, onBack) {
    const page = pages[id];
    const nodes = page.body.map((text) => element("p", text));
    if (id === "t1") {
      const link = element("a", exam.title + " →");
      link.href = exam.href;
      link.className = "result";
      nodes.push(link);
    }
    showPanel(page, nodes, onBack);
  }
  function showList(title, items) {
    const links = items.map((item, index) => {
      const link = element("a", "");
      link.href = item.href;
      link.className = "result";
      if (item.meta) link.append(element("small", item.meta));
      link.append(element("strong", item.title));
      if (item.summary) link.append(element("span", item.summary));
      link.addEventListener("click", (event) => {
        if (pages[item.id]) {
          event.preventDefault();
          const offset = panel.scrollTop;
          showPage(item.id, () => {
            showList(title, items);
            panel.scrollTop = offset;
            body.children[index].focus({ preventScroll: true });
          });
        } else {
          if (item.slide !== undefined) go(item.slide);
          dialog.close();
        }
      });
      return link;
    });
    if (!links.length)
      links.push(
        element("p", t("未找到匹配内容，请尝试其他关键词。", "No matches. Try a different keyword.")),
      );
    const meta = t(
      "共 " + items.length + " 条",
      items.length + (items.length === 1 ? " result" : " results"),
    );
    showPanel({ title, meta, kicker: "UniXNU University" }, links);
  }
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-news],[data-page],[data-list]");
    if (!trigger) return;
    event.preventDefault();
    const { news, page, list } = trigger.dataset;
    if (list) {
      const items = entries.filter(
        (item) =>
          item.group === list || (list === "admissions" && ["n6", "t1", "t2", "t4", "e3"].includes(item.id)),
      );
      showList(labels[list], items);
    } else showPage(news || page);
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  const toast = byId("searchToast");
  let toastTimer;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = input.value.trim();
    clearTimeout(toastTimer);
    toast.classList.remove("show");
    if (!query) {
      toast.textContent = t("请输入要搜索的关键词", "Enter a search term");
      toast.classList.add("show");
      toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
      input.focus();
      return;
    }
    if (mobile.matches) {
      setMenu(false);
      burger.focus({ preventScroll: true });
    }
    const key = normalize(query);
    showList(
      t("搜索结果", "Search results") + " · " + query,
      entries.filter((item) => item.key.includes(key)),
    );
  });

  /* 只高亮当前区块对应的主导航，避免多个弹窗入口同时高亮。 */
  const sections = document.querySelectorAll("section[id]");
  const links = nav.querySelectorAll(":scope > li > a:not([data-list]):not([data-page])");
  function highlight() {
    let current = "top";
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= header.offsetHeight + 24) current = section.id;
    }
    if (
      current === "news" ||
      current === "colleges" ||
      window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
    )
      current = "about";
    links.forEach((link) => link.classList.toggle("active", link.hash === "#" + current));
  }
  window.addEventListener("scroll", highlight, { passive: true });
  highlight();
})();
