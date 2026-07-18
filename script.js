(function () {
  "use strict";

  const sampleText = `25-26学年度2学期
3
学分
金融会计
任选
W
1
学分
新时代劳动理论
全校任选
合格
25-26学年度1学期
4
学分
线性代数 (B)
专业必修
88
3
学分
机器学习与资产定价
任选
95.5
3
学分
金融经济学导论
任选
93
3
学分
金融工程概论
专业必修
92
3
学分
公司金融
任选
99
2
学分
金融企业会计
任选
95
1
学分
网球
全校必修
W
3
学分
数据科学导引B
任选
97
24-25学年度3学期
2
学分
数据可视化导论
全校任选
100
24-25学年度2学期
3
学分
宏观经济学
专业必修
87
3
学分
国际金融
任选
94
3
学分
计量经济学
专业必修
90
3
学分
投资学
任选
96
3
学分
固定收益证券
任选
93.5
2
学分
金融市场学
限选
95
2
学分
应用时间序列分析
任选
95
2
学分
英语名著与电影
全校必修
96
24-25学年度1学期
3
学分
概率统计 (B)
专业必修
96
1
学分
博雅人文讲堂
全校任选
合格
3
学分
微观经济学
专业必修
91
3
学分
货币银行学
任选
90
2
学分
货币经济学
任选
95
3
学分
财务会计
任选
92
23-24学年度2学期
5
学分
高等数学 (B) (二)
专业必修
86.5
3
学分
经济学原理 (Ⅱ)
专业必修
89
3
学分
政治经济学（下）
专业必修
90
1
学分
乒乓球
全校必修
91
3
学分
计算概论（C）
全校必修
92
23-24学年度1学期
5
学分
高等数学 (B) (一)
专业必修
90
2
学分
地震概论
通选课
99
2
学分
大学国文
通选课
93.6
3
学分
经济学原理 (Ⅰ)
专业必修
92.5
3
学分
政治经济学 (上)
专业必修
86
2
学分
博雅英语阅读
全校必修
88.5
3
学分
思想道德与法治
全校必修
88
2
学分
形势与政策
全校必修
合格`;

  const years = Array.from({ length: 21 }, (_, index) => {
    const start = 15 + index;
    const end = start + 1;
    return `${String(start).padStart(2, "0")}-${String(end).padStart(2, "0")}`;
  });

  const statusTokens = new Set(["W", "I", "IP", "EX", "EXEMPT", "EXEMPTION", "退课", "缓考", "免修", "合格", "不合格", "P", "F", "PASS", "FAIL"]);
  const metaTokens = new Set([
    "专业必修",
    "专业选修",
    "限选",
    "任选",
    "全校任选",
    "全校必修",
    "通选课",
    "公共必修",
    "公共选修",
    "必修",
    "选修"
  ]);

  let courses = [];
  let nextId = 1;
  let editingId = null;

  const $ = (id) => document.getElementById(id);

  function fillYearSelect(select) {
    select.innerHTML = years.map((year) => `<option value="${year}">${year}学年度</option>`).join("");
    select.value = "25-26";
  }

  function buildSemester(year, term) {
    return `${year}学年度${term}学期`;
  }

  function parseSemesterText(semester) {
    const match = String(semester || "").match(/^(\d{2}-\d{2})学年度([123])学期$/);
    if (!match) {
      return { year: "25-26", term: "1" };
    }
    return { year: match[1], term: match[2] };
  }

  function roundCredits(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return 0;
    }
    return Math.max(0, Math.round(number));
  }

  function normalizeScore(value) {
    const raw = String(value ?? "").trim();
    if (!raw) {
      return "";
    }

    const upper = raw.toUpperCase();
    if (upper === "W" || upper === "WITHDRAW" || raw === "退课") {
      return "W";
    }
    if (upper === "I" || raw === "缓考") {
      return "I";
    }
    if (upper === "EX" || upper === "EXEMPT" || upper === "EXEMPTION" || raw === "免修") {
      return "EX";
    }
    if (upper === "P" || upper === "IP" || upper === "PASS" || raw === "合格") {
      return "合格";
    }
    if (upper === "F" || upper === "FAIL" || raw === "不合格") {
      return "不合格";
    }

    const number = Number(raw);
    if (Number.isFinite(number)) {
      return String(number);
    }
    return raw;
  }

  function displayScore(score) {
    const normalized = normalizeScore(score);
    if (normalized === "合格") {
      return "P";
    }
    if (normalized === "不合格") {
      return "F";
    }
    if (normalized === "EX") {
      return "EX";
    }
    return normalized || "—";
  }

  function statusLabel(score) {
    const normalized = normalizeScore(score);
    if (normalized === "W") {
      return "退课";
    }
    if (normalized === "I") {
      return "缓考";
    }
    if (normalized === "EX") {
      return "免修";
    }
    if (normalized === "合格") {
      return "合格";
    }
    if (normalized === "不合格") {
      return "不合格";
    }
    return "";
  }

  function isPassedCredit(score) {
    const normalized = normalizeScore(score);
    if (normalized === "" || normalized === "W" || normalized === "I" || normalized === "不合格") {
      return false;
    }
    return true;
  }

  function gpaFromScore(score) {
    const number = Number(score);
    if (!Number.isFinite(number) || number < 0 || number > 100) {
      return null;
    }
    return 4 - (3 * Math.pow(100 - number, 2)) / 1600;
  }

  function scoreColorRatio(score) {
    const number = Number(score);
    if (!Number.isFinite(number)) {
      return null;
    }
    return Math.max(0, Math.min(1, (number - 60) / 40));
  }

  function hslColor(hue, saturation, lightness) {
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  }

  function isDarkTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function rainbowGradient(dark) {
    if (dark) {
      return "linear-gradient(90deg, hsl(48, 58%, 68%) 0%, hsl(72, 48%, 67%) 8.33%, hsl(112, 45%, 66%) 16.66%, hsl(156, 44%, 66%) 25%, hsl(190, 48%, 68%) 33.33%, hsl(224, 46%, 70%) 41.66%, hsl(258, 44%, 72%) 50%, hsl(292, 44%, 71%) 58.33%, hsl(258, 44%, 72%) 66.66%, hsl(224, 46%, 70%) 75%, hsl(190, 48%, 68%) 83.33%, hsl(112, 45%, 66%) 91.66%, hsl(48, 58%, 68%) 100%)";
    }
    return "linear-gradient(90deg, hsl(48, 68%, 78%) 0%, hsl(72, 58%, 76%) 8.33%, hsl(112, 56%, 74%) 16.66%, hsl(156, 54%, 74%) 25%, hsl(190, 56%, 76%) 33.33%, hsl(224, 54%, 78%) 41.66%, hsl(258, 50%, 80%) 50%, hsl(292, 52%, 79%) 58.33%, hsl(258, 50%, 80%) 66.66%, hsl(224, 54%, 78%) 75%, hsl(190, 56%, 76%) 83.33%, hsl(112, 56%, 74%) 91.66%, hsl(48, 68%, 78%) 100%)";
  }

  function scoreGradient(score) {
    const number = Number(score);
    const dark = isDarkTheme();
    if (number === 100) {
      return rainbowGradient(dark);
    }

    const ratio = scoreColorRatio(score);
    if (ratio === null) {
      return "var(--purple)";
    }

    const hue = 120 * ratio;
    const stop = `${Math.max(ratio, 0.01) * 100}%`;
    const first = hslColor(hue, dark ? 68 : 100, dark ? 62 : 75);
    const second = hslColor(hue, dark ? 70 : 100, dark ? 57 : 70);
    const third = hslColor(hue, dark ? 52 : 60, dark ? 50 : 65);
    return `linear-gradient(to right, ${first}, ${second} ${stop}, ${third} ${stop})`;
  }

  function scoreTextColor(score) {
    const number = Number(score);
    if (Number.isFinite(number)) {
      return { fg: "#111", muted: "rgba(0, 0, 0, 0.7)" };
    }
    if (isDarkTheme()) {
      return { fg: "#f4f8ee", muted: "rgba(244, 248, 238, 0.76)" };
    }
    return { fg: "#111", muted: "rgba(0, 0, 0, 0.7)" };
  }

  function formatNumber(value, digits) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
      return "—";
    }
    return Number(value).toFixed(digits);
  }

  function semesterOrderKey(semester) {
    const match = String(semester).match(/(\d{2})-(\d{2})学年度(\d)学期/);
    if (!match) {
      return "000";
    }
    return `${match[1]}${match[2]}${match[3]}`;
  }

  function groupBySemester() {
    const grouped = new Map();
    for (const course of courses) {
      const semester = course.semester || buildSemester("25-26", "1");
      if (!grouped.has(semester)) {
        grouped.set(semester, []);
      }
      grouped.get(semester).push(course);
    }

    return Array.from(grouped.entries()).sort((a, b) => {
      const left = semesterOrderKey(a[0]);
      const right = semesterOrderKey(b[0]);
      return right.localeCompare(left, "zh-CN");
    });
  }

  function scoreSortKey(course) {
    const normalized = normalizeScore(course.score);
    const number = Number(normalized);
    if (Number.isFinite(number)) {
      return { bucket: 0, value: -number };
    }

    const statusOrder = {
      "合格": 0,
      EX: 1,
      I: 2,
      W: 3,
      "不合格": 4,
      "": 5
    };

    return { bucket: 1, value: statusOrder[normalized] ?? 6 };
  }

  function compareCoursesByScore(a, b) {
    const left = scoreSortKey(a);
    const right = scoreSortKey(b);

    if (left.bucket !== right.bucket) {
      return left.bucket - right.bucket;
    }

    if (left.value !== right.value) {
      return left.value - right.value;
    }

    return a.id - b.id;
  }

  function calcStats(list) {
    let passedCredits = 0;
    let gpaCredits = 0;
    let weightedGpa = 0;
    let weightedScore = 0;

    for (const course of list) {
      const credits = roundCredits(course.credits);
      const normalized = normalizeScore(course.score);
      const gpa = gpaFromScore(normalized);

      if (isPassedCredit(normalized)) {
        passedCredits += credits;
      }

      if (gpa !== null) {
        gpaCredits += credits;
        weightedGpa += credits * gpa;
        weightedScore += credits * Number(normalized);
      }
    }

    return {
      passedCredits,
      gpaCredits,
      gpa: gpaCredits > 0 ? weightedGpa / gpaCredits : null,
      avgScore: gpaCredits > 0 ? weightedScore / gpaCredits : null,
      count: list.length
    };
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function addCourse(course) {
    courses.push({
      id: nextId,
      name: course.name || "",
      semester: course.semester || buildSemester("25-26", "1"),
      credits: roundCredits(course.credits),
      score: normalizeScore(course.score),
      meta: course.meta || course.type || ""
    });
    nextId += 1;
  }

  function showNotice(message) {
    const notice = $("notice");
    notice.textContent = message;
    notice.style.display = "block";
    window.clearTimeout(showNotice.timer);
    showNotice.timer = window.setTimeout(() => {
      notice.style.display = "none";
    }, 3200);
  }

  function updateSummary() {
    const stats = calcStats(courses);
    $("totalPassedCredits").textContent = stats.passedCredits;
    $("totalGpaCredits").textContent = stats.gpaCredits;
    $("totalGpa").textContent = formatNumber(stats.gpa, 2);
    $("totalAvgScore").textContent = formatNumber(stats.avgScore, 2);
    $("courseCount").textContent = stats.count;
  }

  function renderCourse(course) {
    const gpa = gpaFromScore(course.score);
    const gpaText = gpa === null ? statusLabel(course.score) || "不计 GPA" : `GPA ${formatNumber(gpa, 2)}`;
    const metaParts = [course.meta, statusLabel(course.score)].filter(Boolean);
    const meta = metaParts.length > 0 ? metaParts.join(" · ") : "—";
    const safeName = escapeHtml(course.name || "未命名课程");
    const colors = scoreTextColor(course.score);
    const perfectClass = Number(course.score) === 100 ? " is-perfect" : "";
    return `
      <div class="course-row${perfectClass}" style="--score-bg: ${scoreGradient(course.score)}; --score-fg: ${colors.fg}; --score-muted: ${colors.muted}">
        <div class="course-content">
          <div class="course-credit">
            <div class="num">${roundCredits(course.credits)}</div>
            <div class="unit">学分</div>
          </div>
          <div class="course-main">
            <div class="course-name" title="${safeName}">${safeName}</div>
            <div class="course-meta">${escapeHtml(meta)}</div>
          </div>
          <div class="course-score">
            <div class="score">${escapeHtml(displayScore(course.score))}</div>
            <div class="course-gpa">${escapeHtml(gpaText)}</div>
          </div>
        </div>
        <div class="course-actions">
          <button type="button" data-action="edit" data-id="${course.id}" aria-label="编辑 ${safeName}" title="编辑">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4.2L19.4 8.8l-4.2-4.2L4 15.8V20Zm2-3.4 9.2-9.2 1.4 1.4L7.4 18H6v-1.4ZM16.6 3.2l4.2 4.2 1.2-1.2c.6-.6.6-1.5 0-2.1L19.9 2c-.6-.6-1.5-.6-2.1 0l-1.2 1.2Z"/></svg>
          </button>
          <button type="button" class="danger" data-action="delete" data-id="${course.id}" aria-label="删除 ${safeName}" title="删除">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21c-1.1 0-2-.9-2-2V8H5V6h4V4c0-.6.4-1 1-1h4c.6 0 1 .4 1 1v2h4v2h-1v11c0 1.1-.9 2-2 2H8ZM8 8v11h8V8H8Zm3-3v1h2V5h-2Zm-1 5h2v7h-2v-7Zm4 0h-2v7h2v-7Z"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  function renderSemester(semester, list) {
    const stats = calcStats(list);
    const sortedList = [...list].sort(compareCoursesByScore);
    const passedCredits = `${stats.passedCredits}`;
    const avgText = formatNumber(stats.avgScore, 2);
    const gpaText = formatNumber(stats.gpa, 2);

    return `
      <section class="semester-block">
        <header class="semester-head">
          <div class="semester-credit">
            <div class="num">${passedCredits}</div>
            <div class="unit">学分</div>
          </div>
          <div class="semester-name">
            <div>${escapeHtml(semester)}</div>
            <div class="semester-sub">${stats.count} 门课程 / 计 GPA 学分 ${stats.gpaCredits}</div>
          </div>
          <div class="semester-gpa">
            <div class="gpa">${avgText}</div>
            <div class="avg">绩点 ${gpaText}</div>
          </div>
        </header>
        <div class="course-list">${sortedList.map(renderCourse).join("")}</div>
      </section>
    `;
  }

  function render() {
    updateSummary();
    const gradebook = $("gradebook");

    if (courses.length === 0) {
      gradebook.innerHTML = '<div class="empty-state">暂无课程。可以手动添加，或粘贴成绩单文本自动识别。</div>';
      return;
    }

    gradebook.innerHTML = groupBySemester().map(([semester, list]) => renderSemester(semester, list)).join("");
  }

  function cleanTranscriptText(text) {
    return String(text || "")
      .replace(/\r/g, "\n")
      .replace(/[|；;]+/g, "\n")
      .replace(/\s+\/\s+/g, "\n")
      .replace(/(\d{2}-\d{2}学年度[123]学期)/g, "\n$1\n")
      .replace(/(\d+(?:\.\d+)?)\s*学分/g, "\n$1\n学分\n")
      .replace(/\n{2,}/g, "\n");
  }

  function isSemesterLine(line) {
    return /^\d{2}-\d{2}学年度[123]学期$/.test(line);
  }

  function isNumberLine(line) {
    return /^\d+(?:\.\d+)?$/.test(line);
  }

  function isScoreLike(line) {
    const normalized = normalizeScore(line);
    if (statusTokens.has(String(line).trim().toUpperCase()) || statusTokens.has(normalized)) {
      return true;
    }
    const number = Number(normalized);
    return Number.isFinite(number) && number >= 0 && number <= 100;
  }

  function parseTranscriptText(text) {
    const lines = cleanTranscriptText(text)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const parsed = [];
    let currentSemester = buildSemester($("semesterYear").value, $("semesterTerm").value);

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];

      if (isSemesterLine(line)) {
        currentSemester = line;
        continue;
      }

      if (!isNumberLine(line) || lines[index + 1] !== "学分") {
        continue;
      }

      const credits = roundCredits(line);
      index += 2;

      const name = lines[index] || "";
      if (!name || isSemesterLine(name) || (isNumberLine(name) && lines[index + 1] === "学分")) {
        index -= 1;
        continue;
      }

      let meta = "";
      let score = "";
      const next = lines[index + 1] || "";
      const afterNext = lines[index + 2] || "";

      if (isScoreLike(next)) {
        score = next;
        index += 1;
      } else {
        meta = next && !isSemesterLine(next) ? next : "";
        score = isScoreLike(afterNext) ? afterNext : "";
        index += score ? 2 : 1;
      }

      parsed.push({
        name,
        semester: currentSemester,
        credits,
        score: normalizeScore(score),
        meta: metaTokens.has(meta) ? meta : meta
      });
    }

    return parsed;
  }

  function handleParse(replace) {
    const parsed = parseTranscriptText($("rawText").value);
    if (parsed.length === 0) {
      $("parsePreview").textContent = "没有识别到课程，请检查文本中是否包含学期、学分、课程名和分数。";
      return;
    }

    if (replace) {
      courses = [];
      nextId = 1;
    }

    for (const course of parsed) {
      addCourse(course);
    }

    $("parsePreview").textContent = `已识别 ${parsed.length} 门课程${replace ? "，并覆盖当前表格。" : "，并追加到当前表格。"}`;
    render();
  }

  function addCourseFromForm(event) {
    event.preventDefault();
    const name = $("courseName").value.trim();
    const semester = buildSemester($("semesterYear").value, $("semesterTerm").value);
    const credits = roundCredits($("credits").value);
    const score = normalizeScore($("score").value);

    if (!name) {
      showNotice("请至少填写课程名称。");
      return;
    }

    addCourse({ name, semester, credits, score, meta: "" });
    $("courseName").value = "";
    $("credits").value = "";
    $("score").value = "";
    render();
  }

  function addBlankCourse() {
    addCourse({
      name: "未命名课程",
      semester: buildSemester($("semesterYear").value, $("semesterTerm").value),
      credits: 0,
      score: "",
      meta: ""
    });
    render();
  }

  function openEditDialog(id) {
    const course = courses.find((item) => item.id === id);
    if (!course) {
      return;
    }

    editingId = id;
    const parsed = parseSemesterText(course.semester);
    $("editName").value = course.name;
    $("editSemesterYear").value = parsed.year;
    $("editSemesterTerm").value = parsed.term;
    $("editCredits").value = course.credits;
    $("editScore").value = course.score;
    $("editMeta").value = course.meta;
    $("editDialog").showModal();
  }

  function saveEdit(event) {
    event.preventDefault();
    const course = courses.find((item) => item.id === editingId);
    if (!course) {
      $("editDialog").close();
      return;
    }

    course.name = $("editName").value.trim() || "未命名课程";
    course.semester = buildSemester($("editSemesterYear").value, $("editSemesterTerm").value);
    course.credits = roundCredits($("editCredits").value);
    course.score = normalizeScore($("editScore").value);
    course.meta = $("editMeta").value.trim();
    $("editDialog").close();
    editingId = null;
    render();
  }

  function handleGradebookClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }

    const id = Number(button.dataset.id);
    if (button.dataset.action === "delete") {
      courses = courses.filter((course) => course.id !== id);
      render();
      return;
    }

    if (button.dataset.action === "edit") {
      openEditDialog(id);
    }
  }

  function bindEvents() {
    $("courseForm").addEventListener("submit", addCourseFromForm);
    $("addBlankBtn").addEventListener("click", addBlankCourse);
    $("loadSampleBtn").addEventListener("click", () => {
      $("rawText").value = sampleText;
      handleParse(true);
    });
    $("clearAllBtn").addEventListener("click", () => {
      if (window.confirm("确定要清空全部课程吗？")) {
        courses = [];
        nextId = 1;
        render();
      }
    });
    $("parseAppendBtn").addEventListener("click", () => handleParse(false));
    $("parseReplaceBtn").addEventListener("click", () => handleParse(true));
    $("gradebook").addEventListener("click", handleGradebookClick);
    $("editForm").addEventListener("submit", saveEdit);
    $("cancelEditBtn").addEventListener("click", () => {
      editingId = null;
      $("editDialog").close();
    });
  }

  function init() {
    fillYearSelect($("semesterYear"));
    fillYearSelect($("editSemesterYear"));
    bindEvents();
    render();

    const themeQuery = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    if (themeQuery) {
      if (themeQuery.addEventListener) {
        themeQuery.addEventListener("change", render);
      } else if (themeQuery.addListener) {
        themeQuery.addListener(render);
      }
    }

    window.__gpaCalculator = {
      gpaFromScore,
      normalizeScore,
      parseTranscriptText,
      calcStats,
      getCourses: () => courses.slice()
    };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
