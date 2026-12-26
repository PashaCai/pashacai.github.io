"use strict";
// Keep image viewing, video playback and keyboard navigation available.
for (const type of ["contextmenu", "dragstart"]) {
  document.addEventListener(type, (event) => {
    if (event.target.closest?.("img, video, .viewer canvas")) event.preventDefault();
  }, true);
}
const catalog = window.catalog || [];
const repos = window.githubProjects || [];
const work = catalog.filter((p) => p.kind === "work");
const students = catalog.filter((p) => p.kind === "student");
// A shared game stays linked to its original teaching case, outside the owner's repository count.
const collaborations = students.filter(p=>p.playUrl).map(p=>({
  project:p, group:"web", name:p.title, role:p.credit, demo:p.playUrl,
  description:p.summary, image:p.images[0], imageAlt:p.title
}));
const experiments = [...repos.slice(0,1), ...collaborations, ...repos.slice(1)];
const main = document.querySelector("main");
const header = document.querySelector("header");
const nav = document.querySelector(".nav");
const menuBtn = document.querySelector("#menuBtn");
const dialog = document.querySelector("#lightbox");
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
    "我指导过 50 余名本科生申请硕士、30 余名高中生申请本科，指导内容涵盖选题研究、媒介实验、项目深化与作品集编排。",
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
  "ocean-oasis": [0, 45, 47, 1.92], "order-and-irrationality": [4, 42, 100, 1.16],
  sacrifice: [0, 50, 47, 1.9],
  facepuzzle:[0,50,34], "soybean-growth-guide":[0,26], cheers:[0,75],
  "westwood-nana":[0,27], "design-alchemy":[0,28],"n-01":[0,0],"play-with-biosignals":[0,92],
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
  const demo = projectDemo(p);
  const name =
    student && !p.playUrl && !p.credit.startsWith("学生作品") ? p.credit.split(" · ")[0] : "";
  return (
    '<article class="card reveal"><a href="' +
    ref(p) +
    '">' +
    '<div class="card-cover">'+thumb(p)+
    (demo ? '<span>互动体验 ↗</span>' : p.model ? '<span>可旋转 · 3D</span>' : p.video ? '<span>观看影像 ↗</span>' : '')+
    '</div>'+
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
      ? (p.playUrl ? esc(p.credit) : "学生作品 · 蔡瑞指导")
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
const playable = experiments.filter(r => r.demo);
const playKey = r => r.project?.id || r.repo;
const playName = r => r.project ? r.name.split(" · ")[0] : r.name;
const playHints = {
  Puzzle:"从不同肖像里挑选五官，拼好后转动三维头像。",
  "n-01":"从邮件和卷宗中找线索，再写下你的推断。",
  "noise-atlas":"拖动鼠标，试着改变粒子的流向。",
  "shu-craft-lab":"先选胎、调色，再沿着刻好的线条上金。",
  Helo:"拖动画布找布样，或输入颜色和面料名。",
  "HELO--Mobile":"选一张照片匹配布样，滑动抽屉比较纹理。",
  Cheers:"跟着教程调一杯饮品，再试试模拟报平安。",
  "NOISE-PAIN":"切换录音，拖动蓝色轮廓，比较声音的形状。",
  "Order-in-Disorder":"旋转两层点阵，找出交叠处浮现的莫尔纹。",
  "SMOKING-DIARY":"掷骰子前进，翻开落点那天的照片和日记。",
  "wanghaoyu-photography":"往下滚动，让照片聚成地球，点地点看当地影像。",
  "owerwatch---highlight":"选择角色，启动中央圆环，观看高光片段。"
};
const demoKeys = {facepuzzle:"Puzzle", cheers:"Cheers", disorder:"Order-in-Disorder", "web-installation":"Order-in-Disorder"};
const projectDemo = p => playable.find(r => playKey(r) === (demoKeys[p.id] || p.id));
const demoRef = r => r.project ? ref(r.project) : r.repo === "Puzzle" ? "#/project/facepuzzle" : "#/code/" + encodeURIComponent(r.name);
const modelRef = p => ref(p) + "?view=3d";
// Each experiment gets one place in the interactive selection even if two projects use it.
const exhibits = catalog.map(p => ({
  id:p.id, kind:p.kind, title:p.title, href:ref(p), demo:projectDemo(p),
  model:p.model ? {href:modelRef(p), size:(p.camera.bytes/1e6).toFixed(1)} : null,
  caption:(p.playUrl ? p.credit : p.kind==="student" ? "学生案例" : "个人作品")+" / "+p.category
}));
const interactive = playable.map(r => {
  const linked = exhibits.find(p => p.demo===r && p.id!=="disorder");
  if (linked) return linked;
  const item = {id:"web-"+playKey(r), kind:"web", title:playName(r), href:demoRef(r),
    caption:"网页实验 / "+r.role, image:r.image, demo:r};
  exhibits.push(item);
  return item;
});
// Interleave the scenes so the first row demonstrates both ways of exploring.
exhibits.filter(p=>p.model).forEach((p,i)=>interactive.splice(1+i*3,0,p));
function titlePlate(r) {
  const photo=r.repo==="wanghaoyu-photography";
  return '<span class="plate '+(photo?'globe':'ring')+'" aria-hidden="true"><i></i><b>'+(photo?'摄影地图':'PLAY OF THE GAME')+'</b></span>';
}
function playButton(r, label = "站内体验", style = "play-link action") {
  if (!r?.demo) return "";
  const name = esc(playName(r));
  return `<button type="button" class="${style}" data-experiment="${esc(playKey(r))}"
    aria-haspopup="dialog" aria-label="${esc(label)} · ${name}">${esc(label)}</button>`;
}
function playCover(r, style = "demo-cover") {
  const card = style === "repoimage";
  return `<button type="button" class="${style} play-cover" data-experiment="${esc(playKey(r))}"
    aria-haspopup="dialog" aria-label="体验 ${esc(playName(r))}">
    ${r.image ? img(r.image, r.imageAlt || r.name) : titlePlate(r)}
    <span class="play-mark" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" d="M3 2v12l11-6z"/></svg>${card ? "" : "开始体验"}</span>
  </button>`;
}
function repoCard(r) {
  const href = demoRef(r);
  const cover = r.demo ? playCover(r, "repoimage") : !r.image ? "" :
    '<a class="repoimage" href="' + href + '">' + img(r.image, r.imageAlt || r.name) + "</a>";
  return `<article class="repo">
    ${cover}${kicker(r.role || r.language || "GitHub")}
    <h3>${link(href, r.name)}</h3><p>${esc(r.description)}</p>
    <div class="repo-actions">${playButton(r)}${link(href, r.project ? "游戏与设计过程" : "项目详情", "action")}</div>
  </article>`;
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
  ["dusk"], ["corridor"],
  ["disorder", [4, 77.6, 50]],
  ["abnormal", [0, 51, 46]],
  ["weaving", [8, 90, 50]],
  ["concept", [0, 43, 52]],
  ["belief", [9, 5, 50]],
  ["web-installation"],
  ["working-demo"],
  ["rain"], ["ue5-game"],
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
function atlasMarkup() {
  const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
  return `<section class="atlas" aria-label="作品漫游" hidden>
    <div class="atlas-field" tabindex="0" role="group" aria-label="方向键移动，回车打开作品" aria-describedby="atlas-help">
      <canvas aria-hidden="true"></canvas>
      <div class="atlas-tiles"></div>
    </div>
    <div class="atlas-head">
      <button class="tour-open" type="button" data-atlas="tour" aria-haspopup="dialog">
        <span aria-hidden="true"><i></i><i></i><i></i></span>我的展线 ${icon("M6 18 18 6M7 6h11v11")}
      </button>
      <div class="atlas-tabs" role="group" aria-label="选择漫游作品">
        ${[["all","全部",catalog.length],["work","个人",work.length],["student","学生",students.length],["play","互动",interactive.length]].map(([kind,name,n])=>`<button type="button" data-pool="${kind}" aria-pressed="${kind==="all"}">${name}<sup>${n}</sup></button>`).join("")}
      </div>
      <div class="atlas-tools">
        <button type="button" data-atlas="reset" aria-label="回到起点" title="回到起点">${icon('M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Z')}</button>
        <button type="button" data-atlas="expand" aria-pressed="false" title="全屏漫游" aria-label="全屏漫游">${icon('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')}</button>
      </div>
    </div>
    <div class="atlas-actions">
      <a class="atlas-visit" href="#/works"></a>
      <button class="atlas-visit" type="button" aria-haspopup="dialog" hidden></button>
      <button type="button" class="tour-pin" aria-pressed="false" title="加入展线">${icon("M5 12h14M12 5v14")}</button>
    </div>
    <div id="atlas-help">${icon('M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3m-4 4-3 3-3-3m-4-4-3-3 3-3')}<span>拖动探索，点击查看</span></div>
    <div class="atlas-foot">
      <a class="atlas-label" href="#/works" aria-live="polite" aria-atomic="true"><small></small><span><b></b> ↗</span></a>
      <div class="atlas-steps">
        <output aria-live="off"></output>
        <button type="button" data-atlas="prev" aria-label="漫游上一件">${icon('M20 12H4m6-6-6 6 6 6')}</button>
        <button type="button" data-atlas="next" aria-label="漫游下一件">${icon('M4 12h16m-6-6 6 6-6 6')}</button>
      </div>
    </div>
    <dialog class="tour" aria-labelledby="tour-heading">
      <div class="tour-header">
        <div><small>Personal Selection</small><h2 id="tour-heading">我的展线</h2></div>
        <button type="button" data-atlas="close" aria-label="关闭展线" autofocus>${icon("M5 5l14 14M5 19 19 5")}</button>
      </div>
      <p class="tour-intro"></p>
      <ol class="tour-stops"></ol>
      <div class="tour-controls">
        <button type="button" data-atlas="suggest">帮我选三件</button>
        <button type="button" data-atlas="share">复制展线链接</button>
        <a class="tour-start" href="#/" hidden>从第一件开始 →</a>
      </div>
      <input class="tour-url" readonly hidden aria-label="展线链接">
      <span class="tour-message" role="status"></span>
    </dialog>
    <div class="atlas-feedback" role="status"></div>
    <div class="atlas-hover" aria-hidden="true"></div>
  </section>`;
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
    atlasMarkup() +
    '<section class="hero">' +
    '<h1 class="hero-title"><span>Visual <br>Communication</span><span>Creative <br>Computing</span></h1>' +
    '<div class="heroaside"><p>我是蔡瑞，设计师与艺术教育者。<br>我用书籍、影像和交互装置，<br>探索图像如何从纸面走进空间。</p>' +
    '<a class="signature" aria-label="关于蔡瑞" href="#/about">about me</a></div></section>' +
    showreel() + sceneShelf() + focusStory() +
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
      .filter((r) => ['noise-atlas','shu-craft-lab','Helo','NOISE-PAIN'].includes(r.repo))
      .map(repoCard)
      .join("") +
    "</div></section>" +
    '<section class="section rule twocol teaching"><div>' +
    kicker("Education") +
    '<h2 class="subhead">教学与学生作品</h2><p class="lede">我已指导 50 余名本科生申请硕士、30 余名高中生申请本科。这里收录了他们的作品和我们共同创作的项目。</p>' +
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
let spotIndex = Math.max(0,students.findIndex(p=>p.playUrl));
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
    ["scenes", "三维场景", (p)=>Boolean(p.model)],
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
    ["portfolio", "作品集项目", (p) => !p.category.startsWith("A-Level")],
  ],
  code: [
    ["web","网页互动",r=>r.group==="web"],
    ["spatial","三维与硬件",r=>r.group==="spatial"],
    ["ml","机器学习",r=>r.group==="ml"],
    ["study","课程与档案",r=>r.group==="study"]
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
        ? "我指导的 A-Level 课程作品、艺术院校申请项目，以及和学生共同创作的游戏。"
        : "五组可旋转的三维场景、两部动画短片，以及书籍、海报、交互装置与影像。",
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
  if(id==="facepuzzle")return facePage();
  if(p.playUrl)return gameDetail(p);
  if(p.model)return scenePage(p);
  const experiment = projectDemo(p);
  const pair = {"web-installation":"disorder",disorder:"web-installation"}[id];
  const rank = q => q.id===pair ? 3 : q.category===p.category ? 2 :
    sectionFor(p.kind==="student"?"cases":"works", q)===sectionFor(p.kind==="student"?"cases":"works", p) ? 1 : 0;
  const offset = catalog.indexOf(p);
  const similar = [...catalog.slice(offset+1),...catalog.slice(0,offset)]
    .filter(q => q.kind===p.kind)
    .sort((a,b)=>rank(b)-rank(a)).slice(0,3);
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
    (experiment ? playButton(experiment, "体验作品") : "") +
    (pair ? link(demoRef(experiment), "创作与研究", "action") : "") +
    '</div><button class="heroimage" data-image="' +
    (framing[p.id]?.[0] || 0) +
    '" aria-label="查看完整图版">' +
    thumb(p, framing[p.id], false) +
    '</button></div><section class="section rule" style="padding-top:35px">' +
    mediaPlayer(p) +
    (p.totalPages
      ? '<p class="meta" style="margin:0 0 20px">' + (p.captions ? '项目图版 · ' : '作品集选页 · ') +
        p.images.length +
        " / " +
        p.totalPages +
        " 页</p>"
      : "") +
    '<div class="gallery' +
    (p.captions ? " spreads boards" : (["belief", "weaving", "disorder", "abnormal", "concept"].includes(id) || p.images[0].startsWith("media/new-students/"))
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
          ' 张图' + (p.captions ? ' · ' + esc(p.captions[i]) : '') + '">' +
          img(src, p.title + " · " + (p.captions?.[i] || i + 1)) +
          "<span>" + (p.captions ? '<strong>' + esc(p.captions[i]) + '</strong>' : '') +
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
  ["2025.02 至今","洛素国际艺术中心","教学部艺术设计教师。主导 A-Level 平面设计与摄影课程建设，在成都外国语学校主讲 A-Level 摄影。教授视觉传达、数字媒体、交互设计与摄影，指导选题研究、媒介实验、作品编排与院校申请。"],
  ["2021.08 – 2022.01","河北大学","视觉设计实习生。为百年校庆设计网页宣传横幅与邀请函。"],
  ["2020.11 – 2020.12","河北广播电视台","视觉设计实习生。为旗下燕赵春天艺术团设计标志。"],
  ["2019.01 – 2019.11","九江市恒和通科技有限公司","兼职视觉设计师。负责品牌标志、产品包装与网页设计。"]
];
function about(){
 const projects=[
   ["N-01 · 网页解谜游戏","我与学生共同创作了一款以数字媒体依赖为主题的游戏。玩家在虚拟桌面查阅邮件和卷宗，梳理信息，完成调查报告。","#/project/n-01"],
   ["FacePuzzle","从纸质拼图和对照海报到可以旋转的三维面孔。我指导学生以自己和偶像的五官做拼贴，探讨容貌焦虑与自我认同。","#/project/facepuzzle"],
   ["缘德隆客家漆器「蜀作 · 髹」","为成都市成华区首批非遗工坊「缘德隆」搭建教学平台。将区级非遗代表性传承人袁德龙的 11 道髹漆工序与戗金技法整理为 12 步交互体验。用 Three.js 制作三维展柜，结合工坊参与文殊院、武侯祠修复的影像，设计五步匾额修复模拟。","#/code/"+encodeURIComponent('蜀作 · 髹')],
   ["留学 App","负责留学申请产品从信息架构、界面设计到前端实现的全过程。借助 AIGC 完成 9 个模块与 35 个主页面，涵盖院校检索、专业对比、收藏和申请提醒，交付移动端原型及后端对接文档。"],
   ["三维场景与短片","用 Blender 搭建《暮室》《雨街》《红塔》《连廊》《瓦舍》。在两部短片里用光线和镜头带领观众看细节，在网页里则把视角交给观众。","#/works?group=scenes"],
   ["噪点图谱 · Noise Atlas","为高中艺术课堂搭建的十个创意编程实验。学生可以改变粒子的运动方向，用身体留下重影，再修改代码观察画面如何变化。","#/code/"+encodeURIComponent("噪点图谱 · Noise Atlas")]
 ]
 const section=(en,title,body)=>`<section class="section rule twocol biography"><div class="sticky">${kicker(en)}<h2 class="subhead">${title}</h2></div><div>${body}</div></section>`
 return `<div class="aboutlead"><div>${kicker("Chengdu / Design & education")}<h1>蔡瑞<br><i>Cai Rui</i></h1><p>视觉设计师、创意计算实践者与艺术教师。</p>
 <p class="bodycopy">我在成都工作。读视觉传达时，我习惯用纸张和装订安排阅读顺序。后来在伦敦艺术大学学习创意计算，我开始用声音、代码和三维空间来讲故事。如今在课堂上，我和学生一起为各自的想法选择媒介。</p>
 <div class="cv-counts"><div><b>80+</b>累计指导学生</div><div><b>50+</b>本科生申请硕士</div><div><b>30+</b>高中生申请本科</div></div></div>${img("media/portrait.webp","蔡瑞个人肖像",false)}</div>`+
 section("Teaching","教学与课程",`<h3>院校申请与录取</h3>
 <p>我已指导 50 余名本科生申请硕士、30 余名高中生申请本科，累计交付 150 项以上作品集项目。</p>
 <p>学生获英国皇家艺术学院、伦敦艺术大学、爱丁堡大学、利兹大学、南安普顿大学、犹他大学、迪吉彭理工学院、香港大学及香港中文大学等院校的硕士录取。</p>
 <p>我还指导一位专升本学生跨专业申请，帮助其在 3 个月内获得澳门高校设计学硕士录取。</p>
 <h3>三个校区的艺术课堂</h3>
 <p>我独立开发并主讲成都外国语学校百草路校区、新津校区和成都市实验外国语学校温江校区的艺术选修课与社团课，也为三个校区设计 Mini Project、艺术研学和专题项目课程。</p>
 <p>在 6 天、30 小时的「AI × 艺术」课程中，我带领学生把想法做成交互艺术、游戏或个人网站原型，最后进行现场展演。</p>
 <h3>国际课程与竞赛</h3><p>熟悉 A-Level 与 AP 艺术课程体系。指导的学生在 A-Level 摄影与平面设计课程中多次取得 A* 和 A，并在国内外艺术设计竞赛中获奖，包括安徒生奖。</p>
 ${link('#/cases','浏览 '+students.length+' 个学生案例','action')}`)+
 section("Experience","工作经历",historyRows.map(([date,title,desc])=>`<div class="cv-row">${kicker(date)}<h3>${title}</h3><p>${desc}</p></div>`).join(""))+
 section("Selected projects","项目选集",projects.map(([name,desc,url])=>`<div class="cv-row"><h3>${url?link(url,name+" ↗"):esc(name)}</h3><p>${esc(desc)}</p></div>`).join("")+link("#/code","查看 GitHub 项目","action"))+
 section("Education & awards","教育与荣誉",`<div class="cv-row">${kicker("2022.09 – 2024.04")}<h3>伦敦艺术大学</h3><p>创意设计计算硕士 · Creative Computing，专业前 10%。2023 年 1 月至 3 月，个人作品《Detachment》受邀在伦敦艺术大学「感知之门」艺术展展出。</p></div>
 <div class="cv-row">${kicker("2018.09 – 2022.06")}<h3>河北大学</h3><p>视觉传达设计本科，专业前 1%。</p><ul><li>2022 届河北大学优秀毕业生</li><li>2018–2019、2019–2020、2020–2021 学年连续三次获河北大学优秀学生奖学金二等奖</li><li>2020–2021 学年河北大学三好学生</li><li>所在川蜀调研团队获评 2019 年河北大学暑假社会实践先进小分队</li></ul></div>`)+
 section("Tools & methods","工具与方法",`<h3>AIGC 与设计协作</h3><p>使用 ChatGPT、Codex、Claude、Gemini 与 DeepSeek，熟悉 WorkBuddy 平台。按调研、内容策划、视觉设计和前端开发组织多智能体工作流，逐步核对生成结果。</p><h3>图像、空间与代码</h3><p>Adobe 系列、Blender、3ds Max、Unreal Engine 5、TouchDesigner、Arduino、JavaScript、Python、C++，以及 FNN 与 CNN 模型训练。</p>`)+cta()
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
    const { controls, visible } = collection("code", experiments, current.params);
    return (
      intro(
        "GitHub",
        "网页与代码实验",
        "这里收录了我在 23 个公开仓库中的项目，以及和学生共同创作的《N-01》。其中 12 个作品可在本站直接体验。",
      ) +
      '<section class="section collection">' +
      controls +
      '<div class="projectlist">' +
      visible.slice().sort((a,b)=>Number(!!(b.demo||b.image))-Number(!!(a.demo||a.image))).map(repoCard).join("") +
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
  const r = repos.find((q) => q.name === id || q.repo===id);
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
    '<p class="bodycopy project-role">'+esc(r.role)+'</p>' + external(r.url, "GitHub 仓库") +
    "　 " +
    playButton(r) +
    (r.researchUrl ? "　 " + external(r.researchUrl, r.extraLabel) : "") +
    (r.repo==="Order-in-Disorder" ? '　 '+link('#/project/disorder','平面设计','action')+'　 '+link('#/project/web-installation','互动装置','action'):'') +
    (r.repo==="Cheers" ? '　 '+link('#/project/cheers','浏览学生设计图版','action'):'') +
    (r.demo ? '<div class="demo-block">' + playCover(r) + "</div>" : "") +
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
let stopScene=()=>{};
function sceneShelf(){
  return `<section class="wrap scene-shelf">${heading('Spatial studies / 01–05','三维场景与动画','浏览五组模型','#/works?group=scenes')}
  <div class="shelf">${work.filter(p=>p.model).map((p,i)=>`<a href="${ref(p)}">${img(p.images[0],p.title)}<span><b>${two(i+1)}　${p.title}</b>${p.video?"动画 · ":""}3D ↗</span></a>`).join('')}</div></section>`
}

function focusStory(){
  return `<section class="wrap focusstory"><a href="#/project/facepuzzle">${img('media/facepuzzle/003.webp','You Are You · FacePuzzle 横幅')}</a><div>${kicker("Student project / Visual identity")}<h2 class="subhead">FacePuzzle</h2><p>把别人的笑容换到自己脸上，会更喜欢这张脸吗？从纸质拼图、海报到可以转动的三维面孔，看一组学生作品如何讨论容貌焦虑。</p>${link('#/project/facepuzzle','看海报与互动体验','action')}</div></section>`
}

function sheet(p,i,label){
  return `<button type="button" data-image="${i}" aria-label="放大${esc(label)}">${img(p.images[i],label)}<span>${esc(label)}<i aria-hidden="true">＋</i></span></button>`
}

function gameDetail(p){
 const item = collaborations.find(r => r.project.id === p.id);
 const captions=['项目概念','研究与数据','游戏流程与视觉参考','低保真线框','界面设计演变']
 return `<article class="wrap case-game">
 <div class="game-lead"><div>${trail('cases',p)}
 ${kicker('Interactive investigation / Web game')}
 <h1>N-01</h1><p class="meta">${esc(p.credit)}　/　网页解谜游戏</p>
 <p class="bodycopy">${esc(p.summary)}</p>
 ${playButton(item,'站内试玩','game-play action play-link')}
 <p class="game-note">${esc(p.playNote)}</p></div>
 <button class="game-poster" data-image="0" aria-label="放大 N-01 项目概念图">${img(p.images[0],'N-01 · An Interactive Investigation',false)}</button></div>
 <section class="rule game-study">${heading('Design process','从调研到界面','更多网页实验','#/code')}
 <div class="gallery spreads">${p.images.slice(1).map((_,i)=>sheet(p,i+1,two(i+1)+'　/　'+captions[i+1])).join('')}</div></section>
 <div class="fp-end">${link('#/cases','更多学生作品','action')}${playButton(item,'试玩 N-01')}</div></article>`+cta()
}

function facePage(){
  const p=catalog.find(v=>v.id==='facepuzzle'),r=repos.find(x=>x.repo==='Puzzle')
  const block=(n,title,text,a,b,la,lb)=>`<section class="fp-spread rule"><div>${kicker(n)}<h2 class="subhead">${title}</h2><p>${text}</p></div><div class="fp-pair">${sheet(p,a,la)}${sheet(p,b,lb)}</div></section>`
  return `<article class="wrap fp">
    <div class="fp-head">${trail('cases',p)}<h1>FacePuzzle<span> You Are You</span></h1>
    <div><p>借一双眼睛，换一个笑容。拼出来的这张脸，哪一部分还像自己？</p><p class="meta">学生艺术实验　/　蔡瑞指导　/　视觉传达与交互设计</p></div></div>
    <div class="fp-banner">${sheet(p,2,'You Are You　 /　横幅广告')}</div>
    <section class="fp-intro"><div>${kicker('01 / Interactive portrait')}<h2 class="subhead">先拼一张脸</h2><p>${esc(r.description)}</p>
    ${playButton(r)} ${external(r.url,'GitHub')}</div>
    <div class="fp-demo">${playCover(r)}</div></section>
    ${block('02 / Diptych I','眼睛','左边是喜欢的明星的眼睛，右边是自己笑起来会眯成一条缝的眼睛。两张海报沿用相同的拼图轮廓，黄色和紫色互换了位置。',0,1,'Her Eyes.','My Eyes.')}
    ${block('03 / Diptych II','笑容','借来的笑容严丝合缝地嵌进了拼图，最后被留下的却是原来的那一个。黑色和紫色两张海报把这个选择并排展示。',3,4,'I Tried Her Smile.','I Kept Mine.')}
    ${block('04 / Paper puzzle','纸上拼图','最后是两张可以剪开重组的纸质拼图。自己的表情和明星的五官拥有相同的接口，观众可以从两组碎片中重新选择。',5,6,'My Pieces','Star Pieces')}
    <div class="fp-end">${link('#/cases','回到学生案例','action')}${link('#/code','更多网页实验','action')}</div>
  </article>`+cta()
}

function scenePage(p) {
 const group=work.filter(x=>x.model)
 const index=group.indexOf(p)
 return `<article class="wrap scenes${current.params.get("view")==="3d"?" interactive":""}" data-name="${p.id}" data-type="${p.video?'film':'architecture'}">
 <div class="scenehead"><div>${trail('works',p)}<h1>${p.title} <em>${p.en}</em></h1></div>
 <nav aria-label="切换场景">${group.map((q,i)=>`<a href="${ref(q)}" ${p.id===q.id?'aria-current="page"':''}><sup>${two(i+1)}</sup>${q.title}</a>`).join('')}</nav></div>
 <section class="viewer" aria-label="互动三维模型">
 <div class="viewport"><button data-load-model>${img(p.images[0],p.title+' 渲染图',false)}<span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="M12 1 22 6.5V17.5L12 23 2 17.5V6.5Z M2 6.5 12 12 22 6.5M12 12V23"/></svg><b data-state aria-live="polite">查看 3D 模型</b><small>${(p.camera.bytes/1000000).toFixed(1)} MB</small></span></button></div>
 <div class="viewerbar"><span data-hint>拖动旋转　/　滚轮或双指缩放　/　右键平移</span>
 <div><button data-turn aria-pressed="false">自动旋转</button><button data-reset>复位</button><button data-expand>全屏</button></div></div></section>
 <div class="scene-story"><div>${kicker('Scene '+two(index+1)+' / 05')}<h2 class="subhead">${p.video?'场景与短片':'建筑与空间'}</h2><p class="meta">蔡瑞　/　Blender　/　Three.js${p.video?'　/　00:15':''}</p></div><div><p>${p.summary}</p><p class="scene-note">互动版保留了原场景的空间结构，部分材质与远景为网页显示做了简化。${p.video?'下方短片保留了原片的灯光与声音。':''}</p></div></div>
 ${mediaPlayer(p)}
 <div class="gallery stills">${p.images.map((_,i)=>sheet(p,i,p.title+'　/　'+two(i+1))).join('')}</div>
 <div class="scene-next">${link('#/works?group=scenes','全部场景','action')}${link(ref(group[(index+1)%5]),'下一组　'+group[(index+1)%5].title,'action')}</div></article>`
}

function setupViewer(){
 const root=main.querySelector('.viewer')
 if(!root)return
 const lifetime=new AbortController(),{signal}=lifetime
 stopScene=()=>{lifetime.abort();document.body.classList.remove('expanded')}
 const expand=root.querySelector('[data-expand]')
 const change=()=>{const open=!!document.fullscreenElement||root.classList.contains('expanded');expand.textContent=open?'退出全屏':'全屏'}
 const fallback=()=>{document.body.classList.toggle('expanded',root.classList.toggle('expanded'));change()}
 expand.onclick=async()=>{
   if(root.classList.contains('expanded'))return fallback()
   if(document.fullscreenElement)return document.exitFullscreen()
   try{await root.requestFullscreen()}catch{fallback()}
 }
 document.addEventListener('fullscreenchange',change,{signal})
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&root.classList.contains('expanded'))fallback()},{signal})
 const load=root.querySelector('[data-load-model]')
 load.onclick=async()=>{
   load.disabled=true
   const state=root.querySelector('[data-state]')
   state.textContent='正在加载模型…'
   try{
     const viewer=await import('./vendor/viewer.js?v=261215b')
     if(!signal.aborted) await viewer.mount(root,work.find(v=>v.id===current.id),signal)
   }catch(error){
     if(signal.aborted)return
     load.disabled=false
     state.textContent='重试加载'
     root.querySelector('[data-hint]').textContent=error.message==='WebGL'?'当前浏览器未开启 WebGL 2，可用下方图版浏览场景。':'加载未完成，请检查网络后重试，或浏览下方图版。'
     console.error(error)
   }
 }
 if(current.params.get("view")==="3d")load.click();
}
let stopAtlas;
function render() {
  stopAtlas?.();
  player.close(false);
  stopScene();stopScene=()=>{};
  stopReel();
  stopReel = () => {};
  const previous = current;
  current = parseRoute();
  if(current.page==="code" && current.id?.toLowerCase()==="n-01"){
    history.replaceState(null,"","#/project/n-01");
    current=parseRoute();
  }
  if(current.page==="code"&&["facepuzzle","puzzle"].includes(current.id?.toLowerCase())){
    history.replaceState(null,"","#/project/facepuzzle");
    current=parseRoute();
  }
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
  html = (window.workAtlas?.returnLink(page,location.hash) || "") + html;
  main.innerHTML = html;
  stopAtlas = window.workAtlas?.mount(main.querySelector(".atlas"),
    {exhibits,interactive,playKey,titlePlate,esc,selection:params.get("tour"),poolName:params.get("pool")}, () => paused || reduced.matches);
  setupViewer();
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
  if (previous.page !== page || previous.id !== id || (page==="" && params.has("tour"))) {
    window.scrollTo({ top: 0, behavior: "instant" });
    lastY = 0;
    scrollDistance = 0;
    header.classList.remove("compact");
    if(!main.querySelector("dialog[open],.atlas-full") && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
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
  const selected = catalog.find(p => p.id === current.id);
  const page = selected?.selectedPages?.[lightIndex];
  const caption = selected?.captions?.[lightIndex];
  dialog.querySelector("figcaption").textContent =
    lightIndex +
    1 +
    " / " +
    gallery.length +
    (caption ? "　" + caption : page ? "　原稿第 " + page + " 页" : "");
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
// One live frame for the entire portfolio. Nothing loads until a visitor chooses a work.
const player = (() => {
  const modal = document.querySelector("#experience");
  const shell = modal.querySelector(".experience-shell");
  const stage = modal.querySelector(".experience-stage");
  const title = modal.querySelector("#experience-title");
  const counter = modal.querySelector("#experience-counter");
  const expand = modal.querySelector('[data-player="expand"]');
  const closeButton = modal.querySelector('[data-player="close"]');
  let position = 0;
  let timer;
  let returnTo = null;

  function resetStage() {
    clearTimeout(timer);
    // Removing an iframe disposes its browsing context, including its audio and streams.
    stage.replaceChildren();
  }
  function permissions(item, url) {
    const camera = ["Puzzle", "noise-atlas", "n-01"].includes(playKey(item));
    const policy = {
      camera, microphone: item.repo === "noise-atlas",
      "clipboard-write": item.repo === "Cheers",
      geolocation: false, fullscreen: true, autoplay: true,
    };
    return Object.entries(policy)
      .map(([key, ok]) => key + " " + (ok ? url.origin : "'none'")).join("; ");
  }

  // Match the portfolio's media controls on same-origin pages, without changing the projects.
  function prepareEmbed(frame, item) {
    const doc = frame.contentDocument;
    if (!doc?.head) return;
    const style = doc.createElement("style");
    style.textContent = 'a[download], [onclick="downloadSymbol()"] {display:none!important}';
    if (item.repo === "Puzzle") {
      style.textContent += '.archive-card > button:has(+ button) {display:none!important}';
      for (const el of doc.querySelectorAll(".archive-footnote, dialog p")) {
        if (el.childElementCount === 0 && el.textContent.includes("Download ")) {
          el.textContent = el.textContent.split("Download ")[0].trim();
        }
      }
    }
    doc.head.append(style);
    doc.querySelectorAll("video[controls]").forEach(v => v.controlsList?.add("nodownload"));
    doc.addEventListener("contextmenu", e => {
      if (e.target.closest?.("img, video, canvas")) e.preventDefault();
    }, true);
  }

  function loadWork(item) {
    resetStage();
    const url = new URL(item.demo);
    const game = playKey(item) === "n-01";
    if (url.origin !== (game ? "https://elinahu.github.io" : "https://pashacai.github.io")) {
      stage.textContent = "此作品的展示地址需要核对。";
      return;
    }
    const frame = document.createElement("iframe");
    frame.title = playName(item) + " · 互动作品";
    frame.referrerPolicy = "no-referrer";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation");
    frame.allow = permissions(item, url);
    const cover = document.createElement("div");
    cover.className = "experience-wait";
    cover.innerHTML = `<div class="wait-content" role="status">
      <div class="wait-track"></div>
      <p>正在加载 ${esc(playName(item))}</p>
      ${game ? "<small>游戏约 65 MB，首次打开可能需要一点时间。</small>" : ""}
    </div>`;
    function ready() {
      if (!frame.isConnected) return;
      clearTimeout(timer);
      cover.remove();
    }
    function help() {
      if (!cover.isConnected) return;
      cover.querySelector(".wait-content").insertAdjacentHTML("beforeend",
        '<button type="button" data-player="reload">重新加载</button>');
    }
    frame.addEventListener("load", () => {
      if (!frame.isConnected) return;
      ready();
      prepareEmbed(frame, item);
    });
    frame.addEventListener("error", () => {
      if (!cover.isConnected) return;
      clearTimeout(timer);
      cover.querySelector("p").textContent = "暂时无法载入作品";
      help();
    }, {once:true});
    timer = setTimeout(help, game ? 45000 : 16000);
    frame.src = url.href;
    stage.append(frame, cover);
  }

  function display(i) {
    position = (i + playable.length) % playable.length;
    const item = playable[position];
    title.textContent = playName(item);
    const note = modal.querySelector(".experience-note");
    note.querySelector("p").textContent = playHints[playKey(item)] || item.description;
    const detail = note.querySelector("a");
    detail.href = demoRef(item);
    detail.textContent = location.hash===detail.hash ? "返回作品" : "作品详情 ↗";
    counter.textContent = two(position + 1) + " / " + two(playable.length);
    // A neighbouring work must never start the camera-based game on its own.
    if (playKey(item) === "n-01") {
      resetStage();
      stage.innerHTML = `<div class="game-gate">
        ${img(item.image, item.imageAlt, false)}
        <div>${kicker("N-01 / Web game")}<h3>进入调查现场</h3>
          <p>${esc(item.project.playNote)}</p>
          <button type="button" data-player="start">开始游戏</button>
        </div></div>`;
    } else {
      loadWork(item);
    }
  }

  function syncSize() {
    const expanded = document.fullscreenElement === shell || modal.classList.contains("maximized");
    expand.title = expanded ? "退出全屏" : "全屏";
    expand.setAttribute("aria-label", expand.title);
    expand.setAttribute("aria-pressed", String(expanded));
    expand.querySelector("path").setAttribute("d", expanded
      ? "M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"
      : "M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6");
  }
  async function toggleSize() {
    if (document.fullscreenElement === shell) {
      await document.exitFullscreen();
    } else if (modal.classList.contains("maximized")) {
      modal.classList.remove("maximized");
    } else {
      try { await shell.requestFullscreen(); }
      catch { if (modal.open) modal.classList.add("maximized"); }
    }
    syncSize();
  }
  function close(restore = true) {
    if (!modal.open) return;
    if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
    resetStage();
    modal.classList.remove("maximized");
    modal.close();
    const target = returnTo;
    returnTo = null;
    if (restore && target?.isConnected) {
      target.focus({preventScroll:true});
      observeFilm();
    }
  }
  function open(trigger) {
    const i = playable.findIndex(r => playKey(r) === trigger.dataset.experiment);
    if (i < 0 || modal.open) return;
    returnTo = trigger;
    videoObserver?.disconnect();
    main.querySelectorAll("video, audio").forEach(media => media.pause());
    syncSize();
    modal.showModal();
    display(i);
  }
  modal.addEventListener("cancel", event => {event.preventDefault(); close();});
  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest(".experience-note a")) {close(); return;}
    const button = event.target.closest("button[data-player]");
    if (!button) return;
    switch (button.dataset.player) {
      case "previous": display(position - 1); break;
      case "next": display(position + 1); break;
      case "reload":
        if (stage.querySelector("iframe")) loadWork(playable[position]);
        else display(position);
        break;
      case "start": closeButton.focus({preventScroll:true}); loadWork(playable[position]); break;
      case "expand": toggleSize(); break;
      case "close": close(); break;
    }
  });
  document.addEventListener("fullscreenchange", syncSize);
  window.addEventListener("pagehide", () => close(false));
  return { open, close };
})();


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
  if (el.hasAttribute("data-experiment")) {
    player.open(el);
    return;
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
    if (nav.classList.contains("open") || dialog.open || document.querySelector("#experience").open) return;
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
