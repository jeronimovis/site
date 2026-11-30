(function () {
  "use strict";
  var doc = document.documentElement;
  var pages = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var menuLinks = Array.prototype.slice.call(document.querySelectorAll(".menu-list a[data-page]"));
  var crumb = document.getElementById("crumb");
  var bar = document.getElementById("progressBar");
  var current = null;

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("themeBtn");
  function paintTheme() {
    var dark = doc.getAttribute("data-theme") === "dark";
    themeBtn.querySelector(".lbl").textContent = dark ? "Light" : "Dark";
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  themeBtn.addEventListener("click", function () {
    var next = doc.getAttribute("data-theme") === "dark" ? "light" : "dark";
    doc.setAttribute("data-theme", next);
    try { localStorage.setItem("ielts-theme", next); } catch (e) {}
    paintTheme();
  });
  paintTheme();

  /* ---------- menu ---------- */
  var menuBtn = document.querySelector(".topbar [data-open-menu]");
  function openMenu() {
    document.body.classList.add("menu-open");
    menuBtn.setAttribute("aria-expanded", "true");
    var cur = document.querySelector(".menu-list a.current");
    if (cur) cur.scrollIntoView({ block: "center" });
  }
  function closeMenu() {
    document.body.classList.remove("menu-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  document.querySelectorAll("[data-open-menu]").forEach(function (b) { b.addEventListener("click", openMenu); });
  document.querySelectorAll("[data-close-menu]").forEach(function (b) { b.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  document.querySelector(".menu").addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });

  /* ---------- router ---------- */
  function pageKey(p) { return p.getAttribute("data-page-id") || p.id; }
  function show(hash) {
    var id = decodeURIComponent((hash || "").replace(/^#/, "")) || "cover";
    var target = document.getElementById(id);
    var page = target ? (target.classList.contains("page") ? target : target.closest(".page")) : null;
    if (!page) { page = pages[0]; target = page; }
    if (page !== current) {
      pages.forEach(function (p) { p.classList.toggle("active", p === page); });
      current = page;
      var key = pageKey(page);
      menuLinks.forEach(function (a) {
        var on = a.getAttribute("data-page") === key;
        a.classList.toggle("current", on);
        a.parentNode.classList.toggle("open", on);
      });
      var t = page.getAttribute("data-title") || "";
      crumb.textContent = page.id === "cover" ? "" : t;
      document.title = (page.id === "cover" ? "" : t + " · ") + "IELTS Unlocked";
    }
    var first = page.querySelector(".page-inner > :first-child, .part-opener");
    var toTop = target === page || target === first || target.classList.contains("part-opener") || target.matches("h2, h1.chapter-title, h3.subchapter");
    if (toTop) window.scrollTo(0, 0);
    else requestAnimationFrame(function () { target.scrollIntoView({ block: "start" }); });
    progress();
  }
  window.addEventListener("hashchange", function () { show(location.hash); });

  function progress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0) + "%";
  }
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);

  /* ---------- quizzes ---------- */
  function norm(s) {
    return (s || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[.,!?;:"“”]/g, "").replace(/\s+/g, " ").trim();
  }
  function itemValue(qi) {
    var t = qi.dataset.type;
    if (t === "tf" || t === "mc") { var r = qi.querySelector("input:checked"); return r ? r.value : ""; }
    if (t === "sel") return qi.querySelector("select").value;
    return qi.querySelector("input.gap").value;
  }
  function isRight(qi) {
    var t = qi.dataset.type, v = itemValue(qi);
    if (!v) return null;
    if (t === "gap") return JSON.parse(qi.dataset.answer).some(function (a) { return norm(a) === norm(v); });
    return v === qi.dataset.answer;
  }
  function clearItem(qi) {
    qi.classList.remove("ok", "bad", "shown");
    var f = qi.querySelector(".fix"); if (f) f.remove();
  }
  function grade(qi) {
    clearItem(qi);
    var r = isRight(qi);
    qi.classList.add(r ? "ok" : "bad");
    return r;
  }
  function score(quiz) {
    var items = quiz.querySelectorAll(".qi"), ok = 0;
    items.forEach(function (qi) { if (qi.classList.contains("ok")) ok++; });
    var s = quiz.querySelector(".qz-score");
    s.textContent = ok + " / " + items.length + (ok === items.length ? "  · Well done!" : "");
    s.classList.toggle("all", ok === items.length);
  }
  function showAnswer(qi) {
    clearItem(qi);
    var t = qi.dataset.type, a = qi.dataset.answer;
    if (t === "tf" || t === "mc") qi.querySelector('input[value="' + a + '"]').checked = true;
    else if (t === "sel") qi.querySelector("select").value = a;
    else qi.querySelector("input.gap").value = JSON.parse(a)[0];
    qi.classList.add("shown");
  }
  function reset(qi) {
    clearItem(qi);
    qi.querySelectorAll("input[type=radio]").forEach(function (r) { r.checked = false; });
    var s = qi.querySelector("select"); if (s) s.value = "";
    var g = qi.querySelector("input.gap"); if (g) g.value = "";
  }
  document.querySelectorAll(".quiz").forEach(function (quiz) {
    var items = quiz.querySelectorAll(".qi");
    quiz.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var act = b.dataset.act, s = quiz.querySelector(".qz-score");
      if (act === "check") { items.forEach(grade); score(quiz); quiz.dataset.checked = "1"; }
      if (act === "show") { items.forEach(showAnswer); s.textContent = "Answers shown"; s.classList.remove("all"); delete quiz.dataset.checked; }
      if (act === "clear") { items.forEach(reset); s.textContent = ""; s.classList.remove("all"); delete quiz.dataset.checked; }
    });
    /* immediate feedback once the exercise has been checked */
    quiz.addEventListener("change", function (e) {
      var qi = e.target.closest(".qi"); if (!qi) return;
      if (quiz.dataset.checked) { grade(qi); score(quiz); } else clearItem(qi);
    });
    quiz.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.matches("input.gap")) { e.preventDefault(); quiz.querySelector('[data-act="check"]').click(); }
    });
  });

  show(location.hash);
})();
