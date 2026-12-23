/* ViSHALUNIVERSE Immersive Focus Reader & 3-Mode Shell (v121)
   - Minimal Focus Top Bar: Back (left) | Search icon + What's New (center) | Home (right)
   - Auto-fades gently once reading begins (scrolling down), pops back on scroll up.
   - 3-mode reading: 30s Glance | Key Beats | Full Read (100% original <article> untouched)
   - Ambient lighting (Cosmic / Paper / Zen), A-/A+ text scaling, live reading timer */
(function () {
  "use strict";

  function init() {
    var article = document.querySelector("article");
    if (!article || document.getElementById("vu-rm-bar")) return;

    var htmlEl = document.documentElement;
    var wrap = document.querySelector(".wrap") || document.body;
    var subtitleEl = document.querySelector(".subtitle");
    var dataNode = document.getElementById("vu-rm-data");
    var customData = null;
    if (dataNode) {
      try { customData = JSON.parse(dataNode.textContent || "{}"); } catch (e) {}
    }

    // 0. Minimal Focus Top Bar: Back (left) | Search + What's New (center) | Home (right)
    var focusNav = document.getElementById("vu-rm-focus-nav");
    if (!focusNav) {
      focusNav = document.createElement("nav");
      focusNav.id = "vu-rm-focus-nav";
      focusNav.setAttribute("aria-label", "Reading Navigation");
      focusNav.innerHTML =
        '<button type="button" class="vu-rm-nav-btn" id="vu-rm-back-btn">← Back</button>' +
        '<div class="vu-rm-nav-center">' +
          '<a class="vu-rm-nav-btn vu-rm-nav-ico" href="https://vishaluniverse.site/#search" aria-label="Search stories, articles, and apps" title="Search">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>' +
          '</a>' +
          '<a class="vu-rm-nav-btn vu-rm-nav-wn" href="https://vishaluniverse.site/whats-new/">✦ What\'s New</a>' +
        '</div>' +
        '<a class="vu-rm-nav-btn" href="https://vishaluniverse.site/">Home</a>';
      wrap.insertBefore(focusNav, wrap.firstChild);

      var backBtn = document.getElementById("vu-rm-back-btn");
      if (backBtn) {
        backBtn.addEventListener("click", function () {
          if (window.history.length > 1 && document.referrer && document.referrer.indexOf(location.host) !== -1) {
            window.history.back();
          } else {
            window.location.href = "../";
          }
        });
      }
    }

    // 1. Word count & estimated read time
    var rawText = (article.innerText || article.textContent || "").replace(/\s+/g, " ").trim();
    var totalWords = rawText ? rawText.split(" ").length : 0;
    var totalMins = Math.max(1, Math.round(totalWords / 200));

    // 2. Gather section beats straight from existing <article> headings (zero text edits)
    var headings = Array.prototype.slice.call(article.querySelectorAll("h2"));
    var beats = [];
    headings.forEach(function (h, idx) {
      var title = (h.textContent || "").trim();
      if (!title || /^frequently asked questions/i.test(title)) return;
      if (!h.id) h.id = "vu-sec-" + (idx + 1);
      var excerpt = "";
      var cur = h.nextElementSibling;
      while (cur && cur.tagName !== "H2") {
        if (cur.tagName === "P") {
          var t = (cur.textContent || "").replace(/\s+/g, " ").trim();
          if (t.length > 28) {
            var firstSent = t.match(/^[^.!?।]+[.!?।]/);
            excerpt = firstSent ? firstSent[0] : (t.slice(0, 150) + (t.length > 150 ? "..." : ""));
            break;
          }
        }
        cur = cur.nextElementSibling;
      }
      beats.push({ id: h.id, title: title, excerpt: excerpt });
    });

    // If a pure story has no <h2> headings, extract 3 gentle scene anchors without touching prose
    var hasBeats = beats.length > 0;
    if (!hasBeats) {
      var paras = Array.prototype.slice.call(article.querySelectorAll("p")).filter(function (p) {
        return (p.textContent || "").trim().length > 45;
      });
      if (paras.length >= 3) {
        var picks = [0, Math.floor(paras.length / 2), paras.length - 1];
        picks.forEach(function (pi, idx) {
          var p = paras[pi];
          if (!p.id) p.id = "vu-moment-" + (idx + 1);
          var txt = (p.textContent || "").replace(/\s+/g, " ").trim();
          var firstSent = txt.match(/^[^.!?।]+[.!?।]/);
          var label = idx === 0 ? "Opening" : (idx === 1 ? "Turning Point" : "Closing");
          beats.push({
            id: p.id,
            title: label,
            excerpt: firstSent ? firstSent[0] : (txt.slice(0, 150) + (txt.length > 150 ? "..." : ""))
          });
        });
        hasBeats = true;
      }
    }

    // 3. Build 30-Sec Glance summary
    var summaryText = (customData && customData.summary) ||
      (subtitleEl ? subtitleEl.textContent.trim() : "") ||
      (beats[0] ? beats[0].excerpt : rawText.slice(0, 220) + "...");

    var glancePoints = (customData && Array.isArray(customData.points) && customData.points.length)
      ? customData.points
      : beats.slice(0, 4).map(function (b) { return b.title; });

    // 4. Inject top progress bar
    var prog = document.createElement("div");
    prog.id = "vu-rm-progress";
    prog.setAttribute("aria-hidden", "true");
    document.body.insertBefore(prog, document.body.firstChild);

    // 5. Build sticky 3-mode control bar
    var bar = document.createElement("div");
    bar.id = "vu-rm-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Immersive Reading Controls");
    bar.innerHTML =
      '<div class="vu-rm-tabs" role="tablist" aria-label="Reading mode">' +
        '<button type="button" class="vu-rm-tab" role="tab" data-mode="glance" aria-selected="false">⚡ 30s Glance</button>' +
        (hasBeats ? '<button type="button" class="vu-rm-tab" role="tab" data-mode="beats" aria-selected="false">◈ Key Beats</button>' : '') +
        '<button type="button" class="vu-rm-tab" role="tab" data-mode="full" aria-selected="true">📖 Full Read</button>' +
      '</div>' +
      '<div class="vu-rm-tools">' +
        '<span class="vu-rm-time" id="vu-rm-time">' + totalMins + ' min read</span>' +
        '<button type="button" class="vu-rm-pill-btn" data-theme="cosmic" title="Cosmic mode">Cosmic</button>' +
        '<button type="button" class="vu-rm-pill-btn" data-theme="paper" title="Paper mode">Paper</button>' +
        '<button type="button" class="vu-rm-pill-btn" data-theme="zen" title="Zen mode">Zen</button>' +
        '<button type="button" class="vu-rm-pill-btn" id="vu-rm-dec" aria-label="Decrease text size">A-</button>' +
        '<button type="button" class="vu-rm-pill-btn" id="vu-rm-inc" aria-label="Increase text size">A+</button>' +
      '</div>';

    // 6. Build 30-Sec Glance panel
    var glance = document.createElement("section");
    glance.id = "vu-rm-glance";
    glance.className = "vu-rm-hidden";
    glance.setAttribute("aria-label", "30-Second Summary");
    var bulletsHtml = glancePoints.map(function (pt) {
      return "<li>" + escapeHtml(pt) + "</li>";
    }).join("");
    glance.innerHTML =
      '<div class="vu-rm-glance-card">' +
        '<span class="vu-rm-kicker">30-Second Glance · Zero Fluff</span>' +
        '<p>' + escapeHtml(summaryText) + '</p>' +
        (bulletsHtml ? '<ul class="vu-rm-glance-list">' + bulletsHtml + '</ul>' : '') +
        '<div class="vu-rm-cta-row">' +
          (hasBeats ? '<button type="button" class="vu-rm-pill-btn active" data-switch="beats">Scan Key Beats ◈</button>' : '') +
          '<button type="button" class="vu-rm-pill-btn" data-switch="full">Read Full Piece (' + totalMins + ' min) →</button>' +
        '</div>' +
      '</div>';

    // 7. Build Key Beats panel
    var beatsEl = document.createElement("section");
    beatsEl.id = "vu-rm-beats";
    beatsEl.className = "vu-rm-hidden";
    beatsEl.setAttribute("aria-label", "Key Beats");
    var cardsHtml = beats.map(function (b, i) {
      var num = (i + 1 < 10 ? "0" : "") + (i + 1);
      return (
        '<div class="vu-rm-beat-card">' +
          '<div>' +
            '<div class="vu-rm-beat-num">BEAT ' + num + '</div>' +
            '<h3>' + escapeHtml(b.title) + '</h3>' +
            (b.excerpt ? '<p>' + escapeHtml(b.excerpt) + '</p>' : '') +
          '</div>' +
          '<button type="button" class="vu-rm-jump-btn" data-jump="' + escapeHtml(b.id) + '">Jump to moment →</button>' +
        '</div>'
      );
    }).join("");
    beatsEl.innerHTML =
      '<div class="vu-rm-beats-grid">' + cardsHtml + '</div>' +
      '<div class="vu-rm-cta-row">' +
        '<button type="button" class="vu-rm-pill-btn active" data-switch="full">Switch to Full Immersive Read →</button>' +
      '</div>';

    article.parentNode.insertBefore(bar, article);
    article.parentNode.insertBefore(glance, article);
    article.parentNode.insertBefore(beatsEl, article);

    // 8. Mode switching
    var tabBtns = Array.prototype.slice.call(bar.querySelectorAll(".vu-rm-tab"));
    function setMode(mode) {
      tabBtns.forEach(function (btn) {
        btn.setAttribute("aria-selected", btn.getAttribute("data-mode") === mode ? "true" : "false");
      });
      glance.classList.toggle("vu-rm-hidden", mode !== "glance");
      beatsEl.classList.toggle("vu-rm-hidden", mode !== "beats");
      article.classList.toggle("vu-rm-hidden", mode !== "full");
      focusNav.classList.remove("vu-rm-quiet");
      bar.classList.remove("vu-rm-quiet");
    }
    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-mode"));
        bar.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
    document.addEventListener("click", function (e) {
      var sw = e.target.closest("[data-switch]");
      if (sw) {
        setMode(sw.getAttribute("data-switch"));
        bar.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      var jp = e.target.closest("[data-jump]");
      if (jp) {
        var id = jp.getAttribute("data-jump");
        setMode("full");
        setTimeout(function () {
          var target = document.getElementById(id);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
      }
    });

    // 9. Ambient Theme switching
    var themeBtns = Array.prototype.slice.call(bar.querySelectorAll("[data-theme]"));
    function setTheme(t) {
      if (t !== "cosmic" && t !== "paper" && t !== "zen") t = "cosmic";
      htmlEl.setAttribute("data-vu-rm-theme", t);
      themeBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-theme") === t);
      });
      try { localStorage.setItem("vu_rm_theme", t); } catch (e) {}
    }
    themeBtns.forEach(function (b) {
      b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme")); });
    });
    var savedTheme = "cosmic";
    try { savedTheme = localStorage.getItem("vu_rm_theme") || "cosmic"; } catch (e) {}
    setTheme(savedTheme);

    // 10. Font scaling
    var fs = 1.04;
    try {
      var savedFs = parseFloat(localStorage.getItem("vu_rm_fs"));
      if (savedFs >= 0.92 && savedFs <= 1.32) fs = savedFs;
    } catch (e) {}
    function applyFs(v) {
      fs = Math.max(0.92, Math.min(1.32, Math.round(v * 100) / 100));
      htmlEl.style.setProperty("--vu-rm-fs", fs + "rem");
      try { localStorage.setItem("vu_rm_fs", String(fs)); } catch (e) {}
    }
    applyFs(fs);
    var decBtn = document.getElementById("vu-rm-dec");
    var incBtn = document.getElementById("vu-rm-inc");
    if (decBtn) decBtn.addEventListener("click", function () { applyFs(fs - 0.07); });
    if (incBtn) incBtn.addEventListener("click", function () { applyFs(fs + 0.07); });

    // 11. Smooth scroll progress + auto-fade top chrome once reading begins
    var timeEl = document.getElementById("vu-rm-time");
    var lastY = window.scrollY || 0;
    var ticking = false;
    function updateScroll() {
      var y = window.scrollY || 0;
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.max(0, Math.min(100, (y / docH) * 100)) : 0;
      prog.style.width = pct.toFixed(1) + "%";
      if (timeEl) {
        var left = Math.max(1, Math.ceil(totalMins * (1 - pct / 100)));
        timeEl.textContent = pct > 96 ? "Done ✓" : (left + " min left");
      }
      // Fade out smoothly on downward reading scroll past 120px, return immediately on scroll up
      if (y > 120 && y > lastY + 4) {
        focusNav.classList.add("vu-rm-quiet");
        if (y > 260) bar.classList.add("vu-rm-quiet");
      } else if (y < lastY - 4 || y <= 100) {
        focusNav.classList.remove("vu-rm-quiet");
        bar.classList.remove("vu-rm-quiet");
      }
      lastY = y;
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(updateScroll);
        ticking = true;
      }
    }, { passive: true });
    updateScroll();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
