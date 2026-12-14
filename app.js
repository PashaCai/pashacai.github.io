"use strict";
// Keep image viewing, video playback and keyboard navigation available.
for (const type of ["contextmenu", "dragstart"]) {
  document.addEventListener(type, (event) => {
    if (event.target.closest?.("img, video")) event.preventDefault();
  }, true);
}
const catalog = window.catalog || [];
const repos = window.githubProjects || [];
const work = catalog.filter((p) => p.kind === "work");
const students = catalog.filter((p) => p.kind === "student");
const main = document.querySelector("main");
const header = document.querySelector("header");
const nav = document.querySelector(".nav");
const menuBtn = document.querySelector("#menuBtn");
const dialog = document.querySelector("dialog");
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const external = (url, label, cls = "action") =>
  /^https:\/\//i.test(url || "")
    ? '<a class="' +
      cls +
      '" href="' +
      esc(url) +
      '" target="_blank" rel="noopener noreferrer">' +
      esc(label) +
      "</a>"
    : "";
const ref = (p) => "#/project/" + encodeURIComponent(p.id);
const img = (src, alt, lazy = true) =>
  '<img draggable="false" ' +
  (lazy ? 'loading="lazy" ' : "") +
  'decoding="async" src="' +
  esc(src) +
  '" alt="' +
  esc(alt) +
  '">';
const poster = (p) => p.cover || p.images?.[0] || p.poster;
const link = (url, label, cls = "") =>
  '<a class="' + cls + '" href="' + esc(url) + '">' + esc(label) + "</a>";
const navItems = [
  ["/", "首页"],
  ["/works", "个人作品"],
  ["/cases", "学生案例"],
  ["/code", "网页实验"],
  ["/practice", "教学与实践"],
  ["/journal", "实践手记"],
  ["/about", "关于我"],
];
const footItems = [...navItems.slice(1), ["/contact", "联系"]];
const service = [
  [
    "visual",
    "视觉传达",
    "从视觉研究到平面、书籍与识别系统，关注图像如何在不同媒介中被阅读。",
    "平面设计 / 书籍 / 视觉识别",
  ],
  [
    "creative",
    "创意计算",
    "通过代码、传感器和实时图像探索交互。工具涵盖 JavaScript、Arduino、Blender 与 UE5。",
    "网页实验 / 交互装置 / 生成设计",
  ],
  [
    "teaching",
    "艺术与设计教学",
    "教授视觉传达、数字媒体、交互设计与摄影，搭建 A-Level 平面设计和摄影课程。",
    "A-Level / 平面设计 / 摄影",
  ],
  [
    "portfolio",
    "作品集指导",
    "从研究问题出发，推进媒介实验、项目深化与作品集编排，支持海外艺术院校申请。",
    "研究方向 / 项目发展 / 作品集",
  ],
];
const articles = [
  {
    id: "creative-computing",
    name: "从视觉传达到创意计算",
    type: "学习与实践",
    intro: "图像、代码和空间构成了我的学习路径。",
    sections: [
      [
        "视觉的基础",
        "2018 至 2022 年，我在河北大学学习视觉传达设计，主修平面设计。书籍、版式和视觉识别构成了早期的实践基础。",
      ],
      [
        "计算作为媒介",
        "2022 至 2024 年，我在伦敦艺术大学攻读创意设计计算硕士。网页、实时引擎与硬件交互，让设计能够回应观众的动作与输入。",
      ],
    ],
  },
  {
    id: "detachment",
    name: "《Detachment》与“感知之门”",
    type: "展览记录",
    intro:
      "2023 年 1 月至 3 月，作品《Detachment》受邀参加伦敦艺术大学“感知之门”艺术展。",
    sections: [
      ["参展信息", "展览：感知之门。参展身份：艺术家。参展作品：Detachment。"],
      [
        "研究背景",
        "这次展出发生在伦敦艺术大学创意设计计算硕士学习期间，与我的新媒体、装置和交互设计实践相连。",
      ],
    ],
  },
  {
    id: "portfolio-teaching",
    name: "从研究问题到作品集",
    type: "教学实践",
    intro: "作品集指导贯穿研究方向、项目实验、视觉表达与院校申请。",
    sections: [
      [
        "确定问题",
        "在视觉传达、数字媒体和摄影的教学中，我帮助学生梳理研究方向，将概念落实为可以推进的项目。",
      ],
      [
        "从实验到表达",
        "课程将构思、视觉表达与技术实现放进同一条工作流程。学生案例保留了不同作者选择的媒介与呈现方式。",
      ],
      ["申请阶段", "作品集定位、项目深化和投递策略共同构成申请指导的内容。"],
    ],
  },
];
const kicker = (t) => '<span class="kicker">' + esc(t) + "</span>";
const heading = (en, cn, more = "", url = "") =>
  '<div class="sectionhead"><div>' +
  kicker(en) +
  "<h2>" +
  esc(cn) +
  "</h2></div>" +
  (url ? link(url, more, "action") : "") +
  "</div>";
const intro = (en, title, subtitle) =>
  '<div class="pageintro"><div>' +
  kicker(en) +
  "<h1>" +
  esc(title) +
  "</h1></div><p>" +
  esc(subtitle) +
  "</p></div>";
const cta = () =>
  '<section class="cta">' +
  kicker("Contact") +
  "<h2>聊聊你的项目。</h2>" +
  link("#/contact", "项目合作与教学咨询", "action") +
  "</section>";
// Framing is only applied to thumbnails. Full images remain available in the viewer.
// [catalog image index, horizontal focal point, vertical focal point, magnification]
const framing = {
  belief: [0, 40, 52],
  weaving: [8, 90, 50],
  disorder: [4, 77.6, 50],
  abnormal: [0, 50, 45],
  concept: [4, 74, 50],
  "web-installation": [1],
  "ue5-game": [2, 46, 50],
  documentary: [2],
  "working-demo": [2, 53, 56, 1.65],
  "pdf-00": [3],
  "pdf-01": [3, 50, 51],
  "pdf-02": [0, 98, 50],
  "pdf-03": [3, 5, 2, 2.16],
  "pdf-04": [0, 50, 91, 1.35],
  "pdf-05": [1, 7, 42, 2.16],
  "pdf-06": [0, 64, 14, 1.86],
  "pdf-07": [1, 5, 50, 2.15],
  "pdf-08": [0, 35, 50],
  "pdf-09": [0],
  "pdf-10": [4, 20, 50],
  "pdf-11": [0, 0, 50],
  "pdf-12": [0, 72, 65, 1.3],
  "pdf-13": [3, 0, 50],
  "pdf-14": [3, 99, 57, 1.2],
  "pdf-15": [0, 0, 50, 1.12],
  "pdf-16": [0, 10, 50],
  "pdf-17": [3, 100, 50, 1.23],
  "pdf-18": [3, 97, 60, 1.15],
  "pdf-19": [4, 81, 50],
  "pdf-20": [3, 60, 50],
  "pdf-21": [4, 0, 100, 1.53],
  "pdf-22": [0, 0, 50, 1.12],
  "green-wonderland": [0, 70, 10, 2.22],
};
function thumb(p, spec = framing[p.id] || [0], lazy = true) {
  const [index, x = 50, y = 50, scale = 1] = spec;
  return (
    '<span class="frame" style="--at:' +
    x +
    "% " +
    y +
    "%;--zoom:" +
    scale +
    '">' +
    img(p.images[index], p.title, lazy) +
    "</span>"
  );
}
const shortTitle = (p) =>
  ({
    disorder: "Order in Disorder",
    weaving: "Weaving",
    concept: "Animation",
    "web-installation": "无序之序",
    "working-demo": "Working Demo",
  })[p.id] || p.title;
const two = (i) => String(i).padStart(2, "0");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;
let stopReel = () => {};
const arrow = (direction) =>
  '<svg aria-hidden="true" viewBox="0 0 40 20" width="40" height="20" fill="none" stroke="currentColor" stroke-width="1.4" class="' +
  direction +
  '"><path d="M1 10H38M29 1l9 9-9 9"/></svg>';
const arrowButton = (attribute, dir, text) =>
  "<button " +
  attribute +
  '="' +
  dir +
  '" aria-label="' +
  text +
  '">' +
  arrow(dir < 0 ? "left" : "right") +
  "</button>";
function card(p) {
  const student = p.kind === "student";
  const name =
    student && !p.credit.startsWith("学生作品") ? p.credit.split(" · ")[0] : "";
  return (
    '<article class="card reveal"><a href="' +
    ref(p) +
    '">' +
    thumb(p) +
    '<div class="cardhead"><h3>' +
    esc(p.title) +
    "</h3>" +
    (name
      ? '<span class="student-name">' + esc(name) + "</span>"
      : '<i aria-hidden="true">↗</i>') +
    "</div>" +
    '<div class="category"><span>' +
    esc(p.category) +
    "</span><span>" +
    (student
      ? "学生作品 · 蔡瑞指导"
      : p.id === "pdf-00"
        ? "2018–2022"
        : esc(sectionFor("works", p)?.[1] || "个人作品")) +
    "</span></div></a></article>"
  );
}
function cards(items) {
  return '<div class="grid">' + items.map(card).join("") + "</div>";
}
function mediaPlayer(p, ambient = false) {
  return p?.video
    ? '<video class="film" ' +
        (ambient ? "data-ambient muted loop " : "") +
        'controls controlslist="nodownload" draggable="false" playsinline preload="metadata" poster="' +
        esc(poster(p)) +
        '"><source src="' +
        esc(p.video) +
        '" type="video/mp4"></video>'
    : "";
}
function repoCard(r) {
  return (
    '<article class="repo">' +
    (r.image
      ? '<a class="repoimage" href="#/code/' +
        encodeURIComponent(r.name) +
        '">' +
        img(r.image, r.imageAlt) +
        "</a>"
      : "") +
    kicker(r.language || "GitHub") +
    "<h3>" +
    link("#/code/" + encodeURIComponent(r.name), r.name) +
    "</h3><p>" +
    esc(r.description) +
    "</p>" +
    link("#/code/" + encodeURIComponent(r.name), "项目详情 →", "action") +
    external(r.demo, "在线体验") +
    "</article>"
  );
}
function notes() {
  return (
    '<div class="notes">' +
    articles
      .map(
        (a) =>
          '<a href="#/journal/' +
          a.id +
          '"><small>' +
          esc(a.type) +
          "</small><strong>" +
          esc(a.name) +
          "</strong><span>↗</span></a>",
      )
      .join("") +
    "</div>"
  );
}
// Each gallery entry links to the original, uncropped artwork.
const slides = [
  ["disorder", [4, 77.6, 50]],
  ["abnormal", [0, 51, 46]],
  ["weaving", [8, 90, 50]],
  ["concept", [0, 43, 52]],
  ["belief", [9, 5, 50]],
  ["web-installation"],
  ["working-demo"],
  ["ue5-game"],
  ["documentary"],
];
function showreel() {
  const frames = slides.map(([id, spec], i) => {
    const p = work.find((v) => v.id === id);
    return (
      '<a class="slide" href="' +
      ref(p) +
      '">' +
      thumb(p, spec, i > 3 && i < slides.length - 2) +
      '<span class="caption"><span>' +
      esc(shortTitle(p)) +
      "</span><small>" +
      esc(p.category) +
      "</small></span></a>"
    );
  });
  return (
    '<section class="reel" aria-label="个人作品轮播" aria-roledescription="轮播">' +
    '<div class="window" tabindex="0" aria-label="使用左右方向键浏览作品"><div class="ribbon">' +
    frames.join("") +
    "</div></div>" +
    '<div class="reelbar"><a class="archive-label" aria-label="全部个人作品" href="#/works">Selected Works</a><div class="meter"><b></b></div>' +
    '<span class="current">01 / ' +
    two(slides.length) +
    '</span><div class="switches">' +
    arrowButton("data-slide", -1, "上一件作品") +
    arrowButton("data-slide", 1, "下一件作品") +
    "</div></div></section>"
  );
}
function home() {
  const film = work.find((p) => p.id === "web-installation");
  const picks = [
    "belief",
    "working-demo",
    "concept",
    "weaving",
    "abnormal",
    "documentary",
  ].map((id) => work.find((p) => p.id === id));
  return (
    '<section class="hero">' +
    '<h1 class="hero-title"><span>Visual <br>Communication</span><span>Creative <br>Computing</span></h1>' +
    '<div class="heroaside"><p>我是蔡瑞，设计师与艺术教育者。<br>我用书籍、影像和交互装置，<br>探索图像如何从纸面走进空间。</p>' +
    '<a class="signature" aria-label="关于蔡瑞" href="#/about">about me</a></div></section>' +
    showreel() +
    '<section class="section highlights">' +
    heading("Portfolio", "个人作品", "全部个人作品", "#/works") +
    cards(picks) +
    "</section>" +
    '<section class="section feature"><div>' +
    kicker("Creative practice") +
    '<h2>无序之序</h2><p class="bodycopy">' +
    esc(film.summary) +
    "</p>" +
    link(ref(film), "观看作品", "action") +
    link("#/practice", "教学与实践", "action") +
    "</div><div>" +
    mediaPlayer(film, true) +
    "</div></section>" +
    '<section class="section">' +
    heading("Web experiments", "网页实验", "全部 GitHub 项目", "#/code") +
    '<div class="projectlist">' +
    repos
      .filter((r) => r.demo)
      .map(repoCard)
      .join("") +
    "</div></section>" +
    '<section class="section rule twocol teaching"><div>' +
    kicker("Education") +
    '<h2 class="subhead">教学与学生作品</h2><p class="lede">A-Level 平面设计、摄影与艺术院校作品集指导。</p>' +
    link("#/cases", "查看学生案例", "action") +
    "</div>" +
    spotlight(spotIndex) +
    "</section>" +
    '<section class="section rule">' +
    heading("Journal", "实践手记", "全部手记", "#/journal") +
    notes() +
    "</section>" +
    cta()
  );
}
let spotIndex = 5;
function spotlight(i) {
  const p = students[i];
  return (
    '<div class="panel" id="spotlight" tabindex="0" aria-label="学生案例，使用方向键切换">' +
    '<a href="' +
    ref(p) +
    '">' +
    thumb(p, framing[p.id], false) +
    "<h3>" +
    esc(p.title) +
    "</h3></a>" +
    '<p class="meta">' +
    esc(p.credit) +
    '</p><div class="switches">' +
    arrowButton("data-swap", -1, "上一个案例") +
    "<span>" +
    two(i + 1) +
    " / " +
    two(students.length) +
    "</span>" +
    arrowButton("data-swap", 1, "下一个案例") +
    "</div></div>"
  );
}
// Stable category URLs let visitors share or revisit a filtered collection.
const sections = {
  works: [
    [
      "print",
      "书籍与平面",
      (p) => ["书籍设计", "生成设计"].includes(p.category),
    ],
    [
      "interactive",
      "交互与游戏",
      (p) => ["交互装置", "交互游戏", "创意编程"].includes(p.category),
    ],
    [
      "film",
      "影像与动画",
      (p) => ["纪录影像", "动画概念"].includes(p.category),
    ],
    ["archive", "作品集档案", (p) => p.category === "作品集档案"],
  ],
  cases: [
    ["alevel", "A-Level 课程", (p) => p.category.startsWith("A-Level")],
    ["portfolio", "作品集指导", (p) => !p.category.startsWith("A-Level")],
  ],
  code: [
    ["web", "网页互动", (r) => Boolean(r.demo)],
    [
      "spatial",
      "三维与硬件",
      (r) => !r.demo && /UE5|Three\.js/.test(r.language),
    ],
    ["ml", "机器学习", (r) => r.language.includes("TensorFlow")],
  ],
};
function sectionFor(page, item) {
  return sections[page].find(([, , match]) => match(item));
}
function trail(page, item) {
  const title = navItems.find(([path]) => path === "/" + page)[1];
  const group = sectionFor(page, item);
  return (
    '<nav class="trail" aria-label="所属分类">' +
    link("#/" + page, title) +
    (group
      ? '<span aria-hidden="true">/</span>' +
        link("#/" + page + "?group=" + group[0], group[1])
      : "") +
    "</nav>"
  );
}
function collection(page, pool, params) {
  const groups = sections[page];
  const currentGroup = groups.find(([key]) => key === params.get("group"));
  const filtered = currentGroup ? pool.filter(currentGroup[2]) : pool;
  const categories = [
    ...new Set(filtered.map((item) => item.category).filter(Boolean)),
  ];
  const selected = categories.includes(params.get("category"))
    ? params.get("category")
    : "";
  const visible = selected
    ? filtered.filter((p) => p.category === selected)
    : filtered;
  const items = [["", "全部", () => true], ...groups];
  const groupsHtml = items
    .map(([id, label, test]) => {
      const url = "#/" + page + (id ? "?group=" + id : "");
      const active = id === (currentGroup?.[0] || "");
      return (
        '<a href="' +
        url +
        '" data-group="' +
        id +
        '" ' +
        (active ? 'aria-current="true"' : "") +
        ">" +
        esc(label) +
        "<sup>" +
        two(pool.filter(test).length) +
        "</sup></a>"
      );
    })
    .join("");
  const refine = page === "cases" ? "全部专业" : "全部媒介";
  const options = categories
    .map(
      (c) =>
        '<option value="' +
        esc(c) +
        '" ' +
        (c === selected ? "selected" : "") +
        ">" +
        esc(c) +
        " (" +
        filtered.filter((p) => p.category === c).length +
        ")</option>",
    )
    .join("");
  const dropdown =
    categories.length > 1
      ? '<select aria-label="' +
        refine +
        '" data-filter="category">' +
        '<option value="">' +
        refine +
        "</option>" +
        options +
        "</select>"
      : "";
  const controls =
    '<div class="categories"><nav aria-label="项目分类">' +
    groupsHtml +
    "</nav>" +
    (dropdown ? '<div class="refine">' + dropdown + "</div>" : "") +
    '</div><div class="result-meta" role="status">' +
    (selected
      ? esc(selected) +
        " · " +
        visible.length +
        " 个项目 <button data-clear>清除筛选 ×</button>"
      : '<span class="sr-only">显示 ' + visible.length + " 个项目</span>") +
    "</div>";
  return { controls, visible };
}
function listing(isStudent, params) {
  const page = isStudent ? "cases" : "works";
  const { controls, visible } = collection(
    page,
    isStudent ? students : work,
    params,
  );
  return (
    intro(
      isStudent ? "Teaching archive" : "Portfolio",
      isStudent ? "学生案例" : "个人作品",
      isStudent
        ? "我指导的 A-Level 课程与艺术院校申请项目。"
        : "从书籍与海报，到交互装置、游戏和影像。",
    ) +
    '<section class="section collection">' +
    controls +
    cards(visible) +
    "</section>" +
    cta()
  );
}
function detail(id) {
  const p = catalog.find((q) => q.id === id);
  if (!p) return missing();
  const experiment = ["disorder", "web-installation"].includes(id)
    ? repos.find((repo) => repo.name === "Order in Disorder")
    : null;
  const similar = catalog
    .filter((q) => q.id !== id && q.kind === p.kind)
    .sort(
      (a, b) =>
        Number(b.category === p.category) - Number(a.category === p.category),
    )
    .slice(0, 3);
  return (
    '<article><div class="detailhead"><div>' +
    trail(p.kind === "student" ? "cases" : "works", p) +
    "<h1>" +
    p.title.split(" · ").map(esc).join("<br>") +
    '</h1><p class="bodycopy">' +
    esc(p.summary) +
    '</p><div class="row meta">' +
    esc(p.category) +
    '</div><div class="row meta">' +
    esc(
      p.credit ||
        (p.kind === "student" ? "学生创作 · 蔡瑞指导" : "蔡瑞 · 个人作品"),
    ) +
    "</div>" +
    (experiment
      ? link(
          "#/code/" + encodeURIComponent(experiment.name),
          "打开交互实验",
          "action",
        )
      : "") +
    '</div><button class="heroimage" data-image="' +
    (framing[p.id]?.[0] || 0) +
    '" aria-label="查看完整图版">' +
    thumb(p, framing[p.id], false) +
    '</button></div><section class="section rule" style="padding-top:35px">' +
    mediaPlayer(p) +
    (p.totalPages
      ? '<p class="meta" style="margin:0 0 20px">作品集选页 · ' +
        p.images.length +
        " / " +
        p.totalPages +
        " 页</p>"
      : "") +
    '<div class="gallery' +
    (["belief", "weaving", "disorder", "abnormal", "concept"].includes(id)
      ? " spreads"
      : "") +
    '">' +
    p.images
      .map(
        (src, i) =>
          '<button data-image="' +
          i +
          '" aria-label="放大第 ' +
          (i + 1) +
          ' 张图">' +
          img(src, p.title + " · " + (i + 1)) +
          "<span>" +
          (p.selectedPages
            ? "原稿第 " + p.selectedPages[i] + " 页"
            : two(i + 1) + " / " + two(p.images.length)) +
          "<i>＋</i></span>" +
          "</button>",
      )
      .join("") +
    '</div></section></article><section class="section rule">' +
    heading(
      "Explore",
      "继续浏览",
      p.kind === "student" ? "所有学生案例" : "全部个人作品",
      p.kind === "student" ? "#/cases" : "#/works",
    ) +
    cards(similar) +
    "</section>" +
    cta()
  );
}
const historyRows = [
  [
    "2025–至今",
    "洛素国际艺术中心",
    "教师 · 视觉传达、数字媒体、交互设计与摄影。担任成都外国语学校 A-Level 摄影课程主讲教师。",
  ],
  [
    "2022–2024",
    "伦敦艺术大学",
    "创意设计计算硕士，专业前 10%。2023 年以《Detachment》受邀参加“感知之门”艺术展。",
  ],
  [
    "2021–2022",
    "河北大学百年校庆",
    "视觉设计师 · 网页端宣传横幅与邀请函视觉设计。",
  ],
  ["2020", "河北广播电视台", "视觉设计师 · 燕赵春天艺术团标志设计。"],
  [
    "2019",
    "九江市恒和通科技有限公司",
    "兼职视觉设计师 · 品牌识别、包装与网页视觉。",
  ],
  [
    "2018–2022",
    "河北大学",
    "视觉传达设计本科，专业前 1%，2022 届校优秀毕业生。自 2018–2019 学年起连续三学年获河北大学优秀学生奖学金二等奖，获评 2020–2021 学年校三好学生。所在调研团队获评 2019 年校暑假社会实践先进小分队。",
  ],
];
function about() {
  return (
    '<div class="aboutlead"><div>' +
    kicker("About the designer") +
    '<h1>蔡瑞<br><i>Cai Rui</i></h1><p>视觉设计师、创意计算实践者与艺术教师。</p><p class="bodycopy">我从视觉传达出发，在平面、影像、网页和交互装置之间工作。现在，我也将这些媒介带入课堂，指导学生从研究问题发展自己的作品。</p><div class="row"><strong data-count="' +
    work.length +
    '">' +
    work.length +
    '</strong> 个个人作品条目　 /　 <strong data-count="' +
    students.length +
    '">' +
    students.length +
    "</strong> 个学生案例</div></div>" +
    img("media/portrait.webp", "蔡瑞个人肖像", false) +
    '</div><section class="section rule twocol"><div class="sticky">' +
    kicker("Experience") +
    '<h2 class="subhead">经历与教育</h2></div><div>' +
    historyRows
      .map(
        (r, i) =>
          "<details " +
          (i === 0 ? "open" : "") +
          "><summary><small>" +
          r[0] +
          "</small>　" +
          r[1] +
          "</summary><p>" +
          r[2] +
          "</p></details>",
      )
      .join("") +
    '</div></section><section class="section rule">' +
    heading("Practice", "工具与媒介") +
    '<div class="row">Adobe Creative Suite　/　Blender　/　3ds Max　/　Unreal Engine 5　/　Arduino</div><div class="row">JavaScript　/　Python　/　C++　/　AIGC　/　FNN 与 CNN 模型训练</div></section>' +
    cta()
  );
}
function practice() {
  return (
    intro(
      "Practice & teaching",
      "教学与实践",
      "个人创作、跨媒介实验和艺术教育贯穿我的工作。",
    ) +
    '<section class="wrap"><div class="filters">' +
    service
      .map((s) => '<button data-scroll="' + s[0] + '">' + s[1] + " ↓</button>")
      .join("") +
    "</div>" +
    service
      .map((s, i) => {
        const p = catalog.find(
          (v) => v.id === ["belief", "disorder", "pdf-06", "pdf-14"][i],
        );
        return (
          '<section id="s-' +
          s[0] +
          '" class="service reveal"><div>' +
          kicker(s[0]) +
          "<h2>" +
          s[1] +
          '</h2><p class="bodycopy">' +
          s[2] +
          '</p><div class="row meta">' +
          s[3] +
          "</div>" +
          link(i < 2 ? "#/works" : "#/cases", "浏览相关作品 →", "action") +
          "</div>" +
          (p ? '<a href="' + ref(p) + '">' + thumb(p) + "</a>" : "") +
          "</section>"
        );
      })
      .join("") +
    "</section>" +
    cta()
  );
}
function codePage(id) {
  if (!id) {
    const { controls, visible } = collection("code", repos, current.params);
    return (
      intro(
        "GitHub",
        "网页与代码实验",
        "可在线体验的网页，以及三维场景、硬件交互与机器学习项目。",
      ) +
      '<section class="section collection">' +
      controls +
      '<div class="projectlist">' +
      visible.map(repoCard).join("") +
      "</div>" +
      (window.githubProfile
        ? external(
            window.githubProfile.url,
            "GitHub / " + window.githubProfile.login,
            "action github-link",
          )
        : "") +
      "</section>" +
      cta()
    );
  }
  const r = repos.find((q) => q.name === id);
  if (!r) return missing();
  return (
    '<div class="pageintro"><div>' +
    trail("code", r) +
    "<h1>" +
    esc(r.name) +
    "</h1></div><p>" +
    esc(r.description) +
    "</p></div>" +
    '<section class="section rule" style="padding-top:38px">' +
    kicker(r.language || "GitHub") +
    external(r.url, "查看源码") +
    "　 " +
    external(r.demo, "新窗口体验") +
    (r.researchUrl ? "　 " + external(r.researchUrl, "研究项目") : "") +
    (r.demo
      ? '<div class="demo-block"><button class="demo-cover" data-demo>' +
        (r.image ? img(r.image, r.imageAlt) : "") +
        '<span>加载交互预览</span></button><div id="demo"></div></div>'
      : "") +
    "</section>" +
    cta()
  );
}
function journal(id) {
  if (!id)
    return (
      intro("Journal", "实践手记", "学习经历、展览记录与教学实践。") +
      '<section class="section" style="padding-top:0">' +
      notes() +
      "</section>" +
      cta()
    );
  const a = articles.find((v) => v.id === id);
  if (!a) return missing();
  return (
    intro(a.type, a.name, a.intro) +
    '<article class="editorial">' +
    a.sections.map((s) => "<h2>" + s[0] + "</h2><p>" + s[1] + "</p>").join("") +
    '</article><section class="section rule">' +
    heading("Keep reading", "继续阅读") +
    notes() +
    "</section>" +
    cta()
  );
}
const missing = () =>
  intro("404", "页面未找到", "这个项目或页面地址无效。") +
  '<div class="section">' +
  link("#/works", "返回个人作品", "action") +
  "</div>";
let formStep = 0;
let formData = {};
const formSteps = [
  "联系方式",
  "项目内容",
  "目标与预期",
  "时间与预算",
  "沟通偏好",
];
function control(name, label, type = "text", required = true, options = []) {
  const val = esc(formData[name] || "");
  let field;
  if (type === "select")
    field =
      '<select name="' +
      name +
      '" id="f-' +
      name +
      '" ' +
      (required ? "required" : "") +
      '><option value="">请选择</option>' +
      options
        .map(
          (o) =>
            "<option " +
            (formData[name] === o ? "selected" : "") +
            ">" +
            esc(o) +
            "</option>",
        )
        .join("") +
      "</select>";
  else if (type === "textarea")
    field =
      '<textarea name="' +
      name +
      '" id="f-' +
      name +
      '" rows="3" ' +
      (required ? "required" : "") +
      ">" +
      val +
      "</textarea>";
  else
    field =
      '<input name="' +
      name +
      '" id="f-' +
      name +
      '" value="' +
      val +
      '" type="' +
      type +
      '" ' +
      (required ? "required" : "") +
      ">";
  return (
    '<label for="f-' +
    name +
    '">' +
    label +
    (required ? " *" : "") +
    "</label>" +
    field
  );
}
function inquiry() {
  const steps = [
    () =>
      control("name", "你的称呼") +
      control("email", "联系邮箱", "email") +
      control("phone", "电话（选填）", "tel", false),
    () =>
      control("brief", "项目概况", "textarea") +
      '<fieldset class="options"><legend>合作方向（可多选）</legend>' +
      service
        .map(
          (s) =>
            '<label><input type="checkbox" name="services" value="' +
            s[1] +
            '" ' +
            ((formData.services || []).includes(s[1]) ? "checked" : "") +
            ">" +
            s[1] +
            "</label>",
        )
        .join("") +
      "</fieldset>",
    () =>
      control("goal", "你希望达成什么目标？", "textarea") +
      control("outcome", "理想的成果（选填）", "textarea", false),
    () =>
      control("timeline", "期望时间", "select", true, [
        "一个月内",
        "1–3 个月",
        "3 个月以上",
        "时间灵活",
      ]) + control("budget", "预算或合作形式（选填）", "text", false),
    () =>
      control("channel", "希望如何联系？", "select", true, [
        "邮件",
        "电话",
        "线上会议",
      ]) +
      control("source", "从哪里了解到我？（选填）", "text", false) +
      control("note", "其他补充（选填）", "textarea", false),
  ];
  return (
    '<form id="inquiry"><small>' +
    String(formStep + 1).padStart(2, "0") +
    " / 05</small><h2>" +
    formSteps[formStep] +
    "</h2>" +
    steps[formStep]() +
    (formStep
      ? '<button type="button" data-back class="btn">← 上一步</button>'
      : "") +
    '<button class="btn" type="submit">' +
    (formStep === 4 ? "整理邮件草稿" : "下一步 →") +
    "</button></form>"
  );
}
function contact() {
  return (
    '<section class="contact"><aside>' +
    kicker("Contact") +
    '<h1>Let’s <i>talk.</i></h1><p>欢迎交流设计合作、创意技术实验与作品集指导。</p>' +
    external("https://github.com/PashaCai", "GitHub / PashaCai") +
    '<p class="small">填写五步咨询表单，生成邮件草稿。请使用简历中的联系邮箱填写收件人，表单不会自动发送。</p></aside><div id="formPanel">' +
    inquiry() +
    "</div></section>"
  );
}
function readForm(form) {
  const data = new FormData(form);
  for (const [k, v] of data) if (k !== "services") formData[k] = v;
  if (formStep === 1) formData.services = data.getAll("services");
}
let current = { page: "", id: "", params: new URLSearchParams() },
  gallery = [],
  lightIndex = 0,
  observer;
function parseRoute() {
  const [path, q = ""] = location.hash.slice(1).split("?");
  const [page = "", raw = ""] = (path || "/").replace(/^\//, "").split("/");
  let id;
  try {
    id = decodeURIComponent(raw);
  } catch {
    id = raw;
  }
  return { page, id, params: new URLSearchParams(q) };
}
function closeMenu() {
  nav.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false");
  menuBtn.textContent = "菜单";
}
function render() {
  stopReel();
  stopReel = () => {};
  const previous = current;
  current = parseRoute();
  if (current.page === "works") {
    const legacy = current.params.get("kind");
    if (
      legacy === "student" ||
      (!legacy &&
        students.some((s) => s.category === current.params.get("category")) &&
        !work.some((p) => p.category === current.params.get("category")))
    )
      current.page = "cases";
    current.params.delete("kind");
    if (legacy || current.page === "cases")
      history.replaceState(
        null,
        "",
        "#/" + current.page + (current.params.size ? "?" + current.params : ""),
      );
  }
  closeMenu();
  if (dialog.open) dialog.close();
  const { page, id, params } = current;
  const filterFocus = document.activeElement?.dataset.filter;
  const groupFocus = document.activeElement?.dataset.group;
  main.dataset.page = page || "home";
  let html;
  switch (page) {
    case "":
      html = home();
      break;
    case "works":
      html = listing(false, params);
      break;
    case "cases":
      html = listing(true, params);
      break;
    case "project":
      html = detail(id);
      break;
    case "about":
      html = about();
      break;
    case "practice":
      html = practice();
      break;
    case "code":
      html = codePage(id);
      break;
    case "journal":
      html = journal(id);
      break;
    case "contact":
      html = contact();
      break;
    default:
      html = missing();
  }
  main.innerHTML = html;
  initReel();
  if (filterFocus && page === previous.page)
    main
      .querySelector('[data-filter="' + filterFocus + '"]')
      ?.focus({ preventScroll: true });
  if (groupFocus !== undefined && page === previous.page)
    main
      .querySelector("[data-group][aria-current]")
      ?.focus({ preventScroll: true });
  document.title =
    (page
      ? (main.querySelector("h1")?.innerText.replace(/\n/g, " · ") ||
          "作品档案") + " · "
      : "") + "蔡瑞 Cai Rui";
  header.classList.remove("away");
  const active =
    page === "project"
      ? catalog.find((p) => p.id === id)?.kind === "student"
        ? "cases"
        : "works"
      : page;
  document.querySelectorAll("#navlinks a, .footnav a").forEach((a) => {
    if (a.getAttribute("href") === "#/" + active)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (previous.page !== page || previous.id !== id) {
    window.scrollTo({ top: 0, behavior: "instant" });
    lastY = 0;
    scrollDistance = 0;
    header.classList.remove("compact");
    main.focus({ preventScroll: true });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      main.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        easing: "ease-out",
      });
    }
  }
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("seen");
        if (e.target.dataset.count) {
          const el = e.target,
            total = +el.dataset.count,
            start = performance.now();
          function tick(now) {
            const progress = Math.min(1, (now - start) / 650);
            el.textContent = Math.round(total * progress);
            if (progress < 1) requestAnimationFrame(tick);
          }
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            requestAnimationFrame(tick);
        }
        observer.unobserve(e.target);
      });
    },
    { threshold: 0.025 },
  );
  main
    .querySelectorAll(".reveal,[data-count]")
    .forEach((el) => observer.observe(el));
}
function updateFilters(key, value) {
  const p = current.params;

  if (value) p.set(key, value);
  else p.delete(key);
  location.hash = "/" + current.page + (p.size ? "?" + p : "");
}
function showImg(index) {
  lightIndex = (index + gallery.length) % gallery.length;
  const pic = dialog.querySelector("img");
  pic.src = gallery[lightIndex];
  pic.alt =
    (main.querySelector("h1")?.textContent || "作品") +
    " · " +
    (lightIndex + 1);
  const page = catalog.find((p) => p.id === current.id)?.selectedPages?.[
    lightIndex
  ];
  dialog.querySelector("figcaption").textContent =
    lightIndex +
    1 +
    " / " +
    gallery.length +
    (page ? "　原稿第 " + page + " 页" : "");
  dialog
    .querySelectorAll(".prev,.next")
    .forEach((b) => (b.hidden = gallery.length < 2));
}
function swap(direction) {
  if (!students.length) return;
  spotIndex = (spotIndex + direction + students.length) % students.length;
  const spot = document.querySelector("#spotlight");
  if (spot) {
    spot.outerHTML = spotlight(spotIndex);
    document.querySelector("#spotlight")?.focus({ preventScroll: true });
  }
}
const navlinks = document.querySelector("#navlinks");
navlinks.innerHTML =
  navItems.map(([p, t]) => link("#" + p, t)).join("") +
  link("#/contact", "联系", "contactlink");
document.querySelector(".footnav").innerHTML = footItems
  .map(([p, t]) => link("#" + p, t))
  .join("");
matchMedia("(max-width:860px)").addEventListener("change", closeMenu);
const motion = document.querySelector("#motion");
function updateMotion() {
  document.documentElement.classList.toggle("paused", paused);
  motion.title = paused ? "播放自动滚动" : "暂停自动滚动";
  motion.setAttribute("aria-label", motion.title);
  motion.innerHTML = paused
    ? '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M4 2l10 6-10 6z"/></svg>'
    : '<svg viewBox="0 0 16 16"><path stroke="currentColor" stroke-width="2.5" d="M5 2v12M11 2v12"/></svg>';
}
motion.onclick = () => {
  paused = !paused;
  updateMotion();
  if (paused) main.querySelector("[data-ambient]")?.pause();
  else observeFilm();
};
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  updateMotion();
});
updateMotion();
const phrase =
  "<span>项目合作与教学咨询 <i>✳</i> GET IN TOUCH <i>✳</i></span>";
document.querySelector(".ticker .track").innerHTML = (
  "<div>" +
  phrase.repeat(10) +
  "</div>"
).repeat(2);
document.querySelector(".to-top").onclick = () =>
  window.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" });

function initReel() {
  const reel = main.querySelector(".reel");
  if (!reel) return;
  const view = reel.querySelector(".window"),
    row = view.firstElementChild;
  const originals = [...row.children],
    n = originals.length;
  // One spare row at either end keeps the leading and trailing peeks live during wraparound.
  const copy = () =>
    originals.map((a) => {
      const clone = a.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.tabIndex = -1;
      return clone;
    });
  row.prepend(...copy());
  row.append(...copy());
  let index = 0,
    step = 0,
    origin = 0,
    timer,
    drag = null,
    blocked = false;
  function place(move, delta = 0) {
    row.style.transition =
      move && !reduced.matches
        ? "transform 780ms cubic-bezier(.22,.68,.18,1)"
        : "none";
    row.style.transform =
      "translate3d(" + (origin - step * (n + index) + delta) + "px,0,0)";
    const number = ((index + n) % n) + 1;
    const first = n + index;
    const count = view.clientWidth > 860 ? 3 : 1;
    [...row.children].forEach((item, i) => {
      item.classList.toggle("in-view", i >= first && i < first + count);
    });
    reel.querySelector(".current").textContent = two(number) + " / " + two(n);
    reel.querySelector(".meter b").style.width = (number / n) * 100 + "%";
  }
  function measure() {
    const w = originals[0].getBoundingClientRect().width;
    step = w + parseFloat(getComputedStyle(row).columnGap);
    origin = (view.clientWidth - w) / 2 - (view.clientWidth > 860 ? step : 0);
    place(false);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(view);
  measure();
  function normalize() {
    if (index >= 0 && index < n) return;
    index = (index + n) % n;
    place(false);
    void row.offsetWidth;
  }
  row.addEventListener("transitionend", (e) => {
    if (e.target === row) normalize();
  });
  function change(dir) {
    normalize();
    index += dir;
    place(true);
    if (reduced.matches) normalize();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const r = reel.getBoundingClientRect();
      if (
        !paused &&
        !document.hidden &&
        !drag &&
        !reel.matches(":focus-within") &&
        !(matchMedia("(hover:hover)").matches && reel.matches(":hover")) &&
        r.bottom > 100 &&
        r.top < innerHeight
      )
        change(1);
      else schedule();
    }, 6800);
  }
  schedule();
  reel
    .querySelectorAll("[data-slide]")
    .forEach((b) => (b.onclick = () => change(+b.dataset.slide)));
  reel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      if (e.target.closest(".slide")) view.focus({ preventScroll: true });
      change(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  view.addEventListener("focusin", (e) => {
    const i = originals.indexOf(e.target);
    if (
      i < 0 ||
      !e.target.matches(":focus-visible") ||
      e.target.classList.contains("in-view")
    )
      return;
    index = i;
    place(false);
  });
  view.addEventListener("scroll", () => {
    view.scrollLeft = 0;
  });
  view.addEventListener("dragstart", (e) => e.preventDefault());
  view.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    blocked = false;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, delta: 0 };
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!blocked && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 5) {
      drag = null;
      return;
    }
    if (!blocked && Math.abs(dx) < 6) return;
    if (!blocked && view.hasPointerCapture(e.pointerId) === false)
      view.setPointerCapture(e.pointerId);
    blocked = true;
    drag.delta = Math.sign(dx) * Math.min(Math.abs(dx), step);
    place(false, drag.delta);
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    // A swipe can suppress the following synthetic click on touch screens.
    if (
      !blocked &&
      e.type === "pointerup" &&
      e.pointerType === "touch" &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7
    ) {
      const item = e.target.closest(".slide");
      if (item) location.hash = item.hash;
    }
    if (blocked)
      change(
        e.type === "pointerup" && Math.abs(drag.delta) > 36
          ? -Math.sign(drag.delta)
          : 0,
      );
    drag = null;
  }
  view.addEventListener("pointerup", release);
  view.addEventListener("pointercancel", release);
  view.addEventListener("pointerleave", (e) => {
    if (!blocked) release(e);
  });
  view.addEventListener(
    "click",
    (e) => {
      if (blocked && e.detail) {
        e.preventDefault();
        blocked = false;
      }
    },
    true,
  );
  stopReel = () => {
    clearTimeout(timer);
    resize.disconnect();
  };
}
menuBtn.onclick = () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.textContent = open ? "关闭" : "菜单";
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("button,a");

  if (el?.classList.contains("skip")) {
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
    return;
  }
  if (el?.tagName === "A" && el.closest("header")) {
    closeMenu();
    if (el.hash === location.hash)
      window.scrollTo({
        top: 0,
        behavior: reduced.matches ? "instant" : "smooth",
      });
  }
  if (!el) return;
  if (el.hasAttribute("data-image")) {
    const p = catalog.find((v) => v.id === current.id);
    gallery = p?.images || [];
    if (gallery.length) {
      showImg(+el.dataset.image);
      dialog.showModal();
    }
  }
  if (el.matches(".close")) dialog.close();
  if (el.matches(".prev")) showImg(lightIndex - 1);
  if (el.matches(".next")) showImg(lightIndex + 1);
  if (el.dataset.scroll)
    document.getElementById("s-" + el.dataset.scroll)?.scrollIntoView();
  if (el.hasAttribute("data-clear")) updateFilters("category", "");
  if (el.dataset.swap) swap(+el.dataset.swap);
  if (el.hasAttribute("data-demo")) {
    const r = repos.find((v) => v.name === current.id);
    if (r && /^https:\/\//.test(r.demo)) {
      const frame = document.createElement("iframe");
      frame.src = r.demo;
      frame.title = r.name + " 网页预览";
      frame.loading = "lazy";
      frame.allowFullscreen = true;
      frame.sandbox =
        "allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation";
      frame.style.cssText =
        "width:100%;height:min(75vh,760px);border:0;background:white";
      document.querySelector("#demo").append(frame);
      el.remove();
    }
  }
  if (el.hasAttribute("data-back")) {
    readForm(el.form);
    formStep--;
    document.querySelector("#formPanel").innerHTML = inquiry();
  }
  if (el.hasAttribute("data-edit")) {
    document.querySelector("#formPanel").innerHTML = inquiry();
  }
});
main.addEventListener("change", (e) => {
  if (e.target.dataset.filter)
    updateFilters(e.target.dataset.filter, e.target.value);
});
main.addEventListener("input", (e) => {
  if (e.target.form?.id === "inquiry") readForm(e.target.form);
});
main.addEventListener("submit", (e) => {
  if (e.target.id !== "inquiry") return;
  e.preventDefault();
  readForm(e.target);
  const panel = document.querySelector("#formPanel");
  if (formStep < 4) {
    formStep++;
    panel.innerHTML = inquiry();
    panel
      .querySelector("input,textarea,select")
      ?.focus({ preventScroll: true });
    return;
  }
  const fields = {
    name: "称呼",
    email: "邮箱",
    phone: "电话",
    brief: "项目概况",
    services: "合作方向",
    goal: "目标",
    outcome: "预期成果",
    timeline: "时间",
    budget: "预算",
    channel: "沟通方式",
    source: "来源",
    note: "补充",
  };
  const body = Object.entries(fields)
    .filter(([key]) => formData[key]?.length)
    .map(([key, label]) => label + "　" + String(formData[key]))
    .join("\n");
  const href =
    "mailto:?subject=" +
    encodeURIComponent("项目咨询 · " + formData.name) +
    "&body=" +
    encodeURIComponent(body);
  panel.innerHTML =
    '<div class="panel"><h2>邮件草稿已准备好</h2><p>打开邮件客户端后，填写蔡瑞简历中的联系邮箱，确认内容后发送。</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
    esc(body) +
    "</pre>" +
    link(href, "打开邮件客户端", "action") +
    "　<button data-edit>返回编辑</button></div>";
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && nav.classList.contains("open")) {
    const last = navlinks.lastElementChild;
    if (e.target === last && !e.shiftKey) {
      e.preventDefault();
      menuBtn.focus();
    } else if (e.target === menuBtn && e.shiftKey) {
      e.preventDefault();
      last.focus();
    }
  }
  if (e.key === "Escape") {
    if (nav.classList.contains("open")) menuBtn.focus();
    closeMenu();
  }
  if (dialog.open && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    showImg(lightIndex + (e.key === "ArrowRight" ? 1 : -1));
  } else if (
    e.target.closest("#spotlight") &&
    ["ArrowLeft", "ArrowRight"].includes(e.key)
  ) {
    e.preventDefault();
    swap(e.key === "ArrowRight" ? 1 : -1);
  }
});
let lightStart = null;
dialog.addEventListener(
  "touchstart",
  (e) => {
    lightStart = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true },
);
dialog.addEventListener(
  "touchend",
  (e) => {
    if (!lightStart) return;
    const dx = e.changedTouches[0].clientX - lightStart.clientX;
    const dy = e.changedTouches[0].clientY - lightStart.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3)
      showImg(lightIndex + (dx < 0 ? 1 : -1));
    lightStart = null;
  },
  { passive: true },
);
let startX = 0;
main.addEventListener(
  "touchstart",
  (e) => {
    if (e.target.closest("#spotlight")) startX = e.touches[0].clientX;
  },
  { passive: true },
);
main.addEventListener(
  "touchend",
  (e) => {
    if (
      e.target.closest("#spotlight") &&
      Math.abs(e.changedTouches[0].clientX - startX) > 45
    )
      swap(e.changedTouches[0].clientX < startX ? 1 : -1);
  },
  { passive: true },
);
let lastY = scrollY,
  scrollDistance = 0;
window.addEventListener(
  "scroll",
  () => {
    const y = Math.max(0, scrollY);
    const delta = y - lastY;
    lastY = y;
    if (nav.classList.contains("open") || dialog.open) return;
    scrollDistance =
      Math.sign(delta) === Math.sign(scrollDistance)
        ? scrollDistance + delta
        : delta;
    header.classList.toggle("compact", y > 75);
    if (y < 100 || scrollDistance < -14) header.classList.remove("away");
    else if (y > 155 && scrollDistance > 28) header.classList.add("away");
  },
  { passive: true },
);
if (
  matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)")
    .matches
) {
  const c = document.querySelector("#cursor");
  window.addEventListener("pointermove", (e) => {
    c.style.display = "block";
    c.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
  });
  document.addEventListener("pointerleave", () => (c.style.display = "none"));
}
let videoObserver;
function observeFilm() {
  videoObserver?.disconnect();
  const video = main.querySelector("[data-ambient]");
  if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  video.muted = true;
  videoObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !paused) video.play().catch(() => {});
      else video.pause();
    },
    { threshold: 0.45 },
  );
  videoObserver.observe(video);
}
function route() {
  render();
  observeFilm();
}
window.addEventListener("hashchange", route);
route();
