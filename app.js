(function () {
  const skillsGrid = document.getElementById("skillsGrid");
  const promptsGrid = document.getElementById("promptsGrid");
  const skillSearch = document.getElementById("skillSearch");
  const filterBtns = document.querySelectorAll("[data-filter]");
  const aiTabs = document.querySelectorAll("[data-ai]");
  const aiGuidePanel = document.getElementById("aiGuidePanel");
  const copyAllCmdBtn = document.getElementById("copyAllCmdBtn");

  const modal = document.getElementById("skillModal");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalCode = document.getElementById("modalCode");
  const modalCopyBtn = document.getElementById("modalCopyBtn");
  const modalInstallBtn = document.getElementById("modalInstallBtn");
  const modalDownloadBtn = document.getElementById("modalDownloadBtn");
  const toastEl = document.getElementById("toast");

  const heroSkillsCount = document.getElementById("heroSkillsCount");
  const heroSubtitleCount = document.getElementById("heroSubtitleCount");
  const sectionSkillsCount = document.getElementById("sectionSkillsCount");
  const bookmarkCountEl = document.getElementById("bookmarkCount");
  const statusFilterEl = document.getElementById("statusFilter");
  const sortByEl = document.getElementById("sortBy");
  const quickTagChipsEl = document.getElementById("quickTagChips");
  const resultsCountBadge = document.getElementById("resultsCountBadge");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const skillsPagination = document.getElementById("skillsPagination");
  const paginationInfo = document.getElementById("paginationInfo");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  const showAllBtn = document.getElementById("showAllBtn");

  const PAGE_SIZE = 12;
  const BOOKMARKS_KEY = "ag_skill_bookmarks";

  let activeSkill = null;
  let currentFilter = "all";
  let currentStatus = "all";
  let currentSort = "default";
  let currentTag = "";
  let currentQuery = "";
  let currentAi = "antigravity";
  let visibleCount = PAGE_SIZE;
  let showAll = false;
  let toastTimer = null;

  function loadBookmarks() {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  const bookmarks = new Set(loadBookmarks());

  function saveBookmarks() {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify([...bookmarks]));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function updateCounts() {
    const data = Array.isArray(window.SKILLS_DATA) ? window.SKILLS_DATA : [];
    const total = data.length;
    if (heroSkillsCount) heroSkillsCount.textContent = String(total);
    if (heroSubtitleCount) heroSubtitleCount.textContent = String(total);
    if (sectionSkillsCount) sectionSkillsCount.textContent = String(total);
    if (bookmarkCountEl) bookmarkCountEl.textContent = String(bookmarks.size);

    const catCounts = {};
    data.forEach((s) => {
      catCounts[s.category] = (catCounts[s.category] || 0) + 1;
    });
    document.querySelectorAll("[data-cat-count]").forEach((el) => {
      const cat = el.getAttribute("data-cat-count");
      el.textContent = String(cat === "all" ? total : catCounts[cat] || 0);
    });
  }

  const QUICK_TAGS = [
    "React",
    "Python",
    "TypeScript",
    "PostgreSQL",
    "Next.js",
    "Three.js",
    "Remotion",
    "Flutter",
    "Docker",
    "Redis",
    "Security",
    "SEO",
    "Arabic",
    "Tailwind",
    "Playwright"
  ];

  function renderQuickTags() {
    if (!quickTagChipsEl) return;
    const label = '<span class="control-label" style="margin-inline-end: 4px;">تقنيات سريعة:</span>';
    const chips = QUICK_TAGS.map((tag) => {
      const isActive = currentTag.toLowerCase() === tag.toLowerCase();
      return `<button class="tag-chip ${isActive ? "active" : ""}" type="button" data-quick-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
    }).join("");
    quickTagChipsEl.innerHTML = label + chips;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSingleInstallCommand(skill, aiKey) {
    const slug = skill.slug;
    if (aiKey === "claude") {
      return `New-Item -ItemType Directory -Force -Path "$HOME\\.claude\\skills\\${slug}" | Out-Null; Copy-Item -Path ".\\skills\\${slug}\\*" -Destination "$HOME\\.claude\\skills\\${slug}\\" -Recurse -Force`;
    }
    if (aiKey === "cursor") {
      return `New-Item -ItemType Directory -Force -Path ".cursor\\skills\\${slug}" | Out-Null; Copy-Item -Path ".\\skills\\${slug}\\*" -Destination ".cursor\\skills\\${slug}\\" -Recurse -Force`;
    }
    if (aiKey === "windsurf") {
      return `New-Item -ItemType Directory -Force -Path ".windsurf\\rules" | Out-Null; Copy-Item ".\\skills\\${slug}\\SKILL.md" ".windsurf\\rules\\${slug}.md" -Force`;
    }
    if (aiKey === "codex") {
      return `New-Item -ItemType Directory -Force -Path ".agents\\skills\\${slug}" | Out-Null; Copy-Item -Path ".\\skills\\${slug}\\*" -Destination ".agents\\skills\\${slug}\\" -Recurse -Force`;
    }
    return `New-Item -ItemType Directory -Force -Path "$HOME\\.gemini\\config\\skills\\${slug}" | Out-Null; Copy-Item -Path ".\\skills\\${slug}\\*" -Destination "$HOME\\.gemini\\config\\skills\\${slug}\\" -Recurse -Force`;
  }

  const AI_GUIDES = {
    antigravity: {
      name: "Google Antigravity (AGY)",
      badge: "الأصل والمدعوم 100%",
      path: "C:\\Users\\YOUR_NAME\\.gemini\\config\\skills\\<skill-name>\\SKILL.md",
      projectPath: ".agents/skills/<skill-name>/SKILL.md (داخل مجلد المشروع)",
      cmd: 'Copy-Item -Path ".\\skills\\*" -Destination "$HOME\\.gemini\\config\\skills\\" -Recurse -Force',
      tip: "بمجرد وضع الملف في هذا المسار يقرأ Antigravity اسم السكيل ووصفها تلقائياً في كل المحادثات، ولا يحمّل محتواها الكامل إلا عند الحاجة."
    },
    claude: {
      name: "Claude Code (Anthropic)",
      badge: "متوافق تماماً مع SKILL.md",
      path: "~/.claude/skills/<skill-name>/SKILL.md  (أو في ويندوز: %USERPROFILE%\\.claude\\skills\\)",
      projectPath: ".claude/skills/<skill-name>/SKILL.md",
      cmd: 'Copy-Item -Path ".\\skills\\*" -Destination "$HOME\\.claude\\skills\\" -Recurse -Force',
      tip: "يدعم Claude Code نفس صيغة SKILL.md مباشرة؛ انسخ المجلدات وسيتم تفعيلها في كل جلساتك."
    },
    cursor: {
      name: "Cursor IDE",
      badge: "قواعد ومهارات المشروع",
      path: ".cursor/rules/<skill-name>.mdc  أو  .cursor/skills/<skill-name>/SKILL.md",
      projectPath: "داخل مجلد .cursor/ في جذر مشروعك",
      cmd: 'New-Item -ItemType Directory -Force -Path ".cursor\\skills" | Out-Null; Copy-Item -Path ".\\skills\\*" -Destination ".cursor\\skills\\" -Recurse -Force',
      tip: "في Cursor يمكنك أيضاً فتح Settings -> Rules ولصق محتوى أي SKILL.md كقاعدة (Rule) للمشروع."
    },
    windsurf: {
      name: "Windsurf (Codeium)",
      badge: "ملفات Workflows / Rules",
      path: ".windsurf/rules/<skill-name>.md",
      projectPath: "داخل مجلد .windsurf/rules/ في مشروعك",
      cmd: 'New-Item -ItemType Directory -Force -Path ".windsurf\\rules" | Out-Null; Get-ChildItem ".\\skills" -Directory | ForEach-Object { Copy-Item "$($_.FullName)\\SKILL.md" ".windsurf\\rules\\$($_.Name).md" -Force }',
      tip: "نسخ ملف SKILL.md باسم <skill-name>.md داخل .windsurf/rules/ يفعّل التعليمات فوراً داخل Cascade."
    },
    codex: {
      name: "OpenAI Codex / GitHub Copilot",
      badge: "AGENTS.md / Copilot Instructions",
      path: "AGENTS.md (في جذر المشروع) أو .github/copilot-instructions.md",
      projectPath: "يمكن دمج السكيلز التي تحتاجها داخل AGENTS.md",
      cmd: 'Copy-Item ".\\skills\\free-game-3d-assets\\SKILL.md" ".\\AGENTS.md" -Force',
      tip: "يدعم Codex CLI مجلد .agents/skills/ وملف AGENTS.md، بينما يقرأ GitHub Copilot ملف .github/copilot-instructions.md."
    }
  };

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast("تعذر النسخ التلقائي — يمكنك النسخ يدوياً من المعاينة.");
    }
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`تم تحميل ${filename}`);
  }

  function renderAIGuide(aiKey = "antigravity") {
    const guide = AI_GUIDES[aiKey] || AI_GUIDES.antigravity;
    aiGuidePanel.innerHTML = `
      <div class="ai-guide-head">
        <div>
          <span class="badge">${guide.badge}</span>
          <h3 style="margin-top: 8px;">${guide.name}</h3>
        </div>
        <button class="btn btn-primary btn-sm" type="button" id="copyAiCmdBtn">نسخ أمر التثبيت لـ ${guide.name}</button>
      </div>
      <p style="margin: 0; color: var(--text-muted);">${guide.tip}</p>
      <div class="code-box" dir="ltr">
        <div><strong>Global Path:</strong> <code>${guide.path}</code></div>
        <div style="margin-top: 4px;"><strong>Project Path:</strong> <code>${guide.projectPath}</code></div>
        <div style="margin-top: 8px; color: #ff8040;"><strong>PowerShell:</strong> <code>${guide.cmd}</code></div>
      </div>
    `;
    document.getElementById("copyAiCmdBtn").addEventListener("click", () => {
      copyText(guide.cmd, `تم نسخ أمر التثبيت لـ ${guide.name}!`);
    });
  }

  function buildDemoHTML(skill) {
    if (skill.demoType === "motion") {
      return `
        <div class="demo-box">
          <div class="demo-label"><span>معاينة حية: هوك TextMatchCut</span><span>60 FPS</span></div>
          <div class="matchcut-stage"><span class="matchcut-word" data-matchcut-word>ماجد الزعابي</span></div>
        </div>`;
    }
    if (skill.demoType === "web") {
      return `
        <div class="demo-box">
          <div class="demo-label"><span>جرّبها بنفسك: زر 3D + كاروسيل</span><span>تفاعلي</span></div>
          <div class="ui-demo-row">
            <button class="demo-3d-btn" type="button" data-demo-click>اضغطني 3D</button>
            <div class="demo-carousel-pill">
              <button type="button" data-carousel-prev aria-label="السابق">‹</button>
              <span data-carousel-label>Aceternity 3D</span>
              <button type="button" data-carousel-next aria-label="التالي">›</button>
            </div>
          </div>
        </div>`;
    }
    if (skill.demoType === "sfx") {
      return `
        <div class="demo-box">
          <div class="demo-label"><span>جرّب الصوت الحي (بدون MP3):</span><span>Web Audio</span></div>
          <div class="ui-demo-row">
            <button class="demo-3d-btn" type="button" data-sfx-type="click">🔊 نقرة زر</button>
            <button class="btn btn-secondary btn-sm" type="button" data-sfx-type="success">✨ صوت نجاح</button>
          </div>
        </div>`;
    }
    if (skill.demoType === "clone") {
      return `
        <div class="demo-box">
          <div class="demo-label"><span>اختر طريقة الإدخال:</span><span>1:1 Clone</span></div>
          <div class="clone-demo-tabs">
            <button class="clone-tab-btn active" type="button" data-clone-mode="url">🔗 رابط موقع</button>
            <button class="clone-tab-btn" type="button" data-clone-mode="shot">📸 سكرين شوت</button>
          </div>
          <div class="clone-preview-text" data-clone-output>يفحص الرابط بـ Playwright ويستخرج أجمل الأزرار والحركات لموقعك.</div>
        </div>`;
    }
    return "";
  }

  function getFilteredAndSortedSkills() {
    const terms = currentQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const tagQ = currentTag.trim().toLowerCase();

    const filtered = window.SKILLS_DATA.filter((s) => {
      if (currentFilter === "bookmarks") {
        if (!bookmarks.has(s.id)) return false;
      } else if (currentFilter !== "all" && s.category !== currentFilter) {
        return false;
      }

      if (currentStatus === "installed" && !s.installed) return false;
      if (currentStatus === "new" && !s.isNew) return false;
      if (currentStatus === "downloadable" && s.installed) return false;

      if (tagQ) {
        const tagHaystack = `${s.tags.join(" ")} ${s.title} ${s.slug} ${s.badge}`.toLowerCase();
        if (!tagHaystack.includes(tagQ)) return false;
      }

      if (terms.length) {
        const haystack = `${s.title} ${s.slug} ${s.desc} ${s.badge} ${s.category} ${s.tags.join(" ")} ${s.skillMarkdown || ""}`.toLowerCase();
        for (const term of terms) {
          if (!haystack.includes(term)) return false;
        }
      }
      return true;
    });

    if (currentSort === "newest") {
      filtered.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    } else if (currentSort === "installed") {
      filtered.sort((a, b) => Number(Boolean(b.installed)) - Number(Boolean(a.installed)));
    } else if (currentSort === "alpha-asc") {
      filtered.sort((a, b) => a.title.localeCompare(b.title, "en"));
    } else if (currentSort === "alpha-desc") {
      filtered.sort((a, b) => b.title.localeCompare(a.title, "en"));
    } else if (currentSort === "tags-desc") {
      filtered.sort((a, b) => (b.tags ? b.tags.length : 0) - (a.tags ? a.tags.length : 0));
    }

    return filtered;
  }

  function updateFilterUIState(totalMatched) {
    const hasActiveFilters =
      currentFilter !== "all" ||
      currentStatus !== "all" ||
      currentSort !== "default" ||
      currentTag !== "" ||
      currentQuery.trim() !== "";

    if (resultsCountBadge) {
      resultsCountBadge.textContent = `عرض ${totalMatched} سكيل`;
    }
    if (resetFiltersBtn) {
      resetFiltersBtn.hidden = !hasActiveFilters;
    }
  }

  function renderSkills() {
    const q = currentQuery.trim();
    const list = getFilteredAndSortedSkills();
    updateFilterUIState(list.length);

    if (!list.length) {
      if (skillsPagination) skillsPagination.hidden = true;
      const emptyMsg =
        currentFilter === "bookmarks" && !q && !currentTag
          ? "لا توجد سكيلز في المفضلة بعد — اضغط على ★ في أي بطاقة لإضافتها هنا."
          : `لا توجد سكيل مطابقة للفلاتر الحالية — جرّب تعديل البحث أو الضغط على <strong>إعادة ضبط الفلاتر</strong>.`;
      skillsGrid.innerHTML = `<div class="step-card" style="grid-column: 1 / -1; text-align: center;">${emptyMsg}</div>`;
      return;
    }

    const shouldShowAll = showAll || q.length > 0;
    const displayed = shouldShowAll ? list : list.slice(0, visibleCount);

    skillsGrid.innerHTML = displayed
      .map((skill) => {
        const isBookmarked = bookmarks.has(skill.id);
        const statusClass = skill.installed ? "is-installed" : skill.isNew ? "is-new" : "";
        const statusLabel = skill.installed
          ? "مثبّتة على جهازك"
          : skill.isNew
          ? "جديدة ✨"
          : "جاهزة للتحميل";
        return `
      <article class="skill-card" data-skill-id="${skill.id}">
        <div class="skill-top">
          <span class="badge">${skill.badge}</span>
          <div class="skill-top-meta">
            <span class="status-pill ${statusClass}">
              ${statusLabel}
            </span>
            <button
              class="bookmark-btn ${isBookmarked ? "is-bookmarked" : ""}"
              type="button"
              data-action="bookmark"
              data-id="${skill.id}"
              aria-pressed="${isBookmarked}"
              aria-label="${isBookmarked ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}"
              title="${isBookmarked ? "إزالة من المفضلة" : "حفظ في المفضلة"}"
            >${isBookmarked ? "★" : "☆"}</button>
          </div>
        </div>
        <h3 class="skill-title">${skill.title}</h3>
        <p class="skill-desc">${skill.desc}</p>
        <div class="tags-list">
          ${skill.tags.map((t) => `<span class="tag">${t}</span>`).join("")}
        </div>
        ${buildDemoHTML(skill)}
        <div class="card-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="view" data-id="${skill.id}">عرض SKILL.md</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="copy" data-id="${skill.id}">نسخ السكيل</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="download" data-id="${skill.id}">تحميل الملف</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="prompt" data-id="${skill.id}">نسخ البرومبت</button>
        </div>
      </article>
    `;
      })
      .join("");

    if (skillsPagination) {
      if (displayed.length < list.length) {
        const remaining = list.length - displayed.length;
        const nextStep = Math.min(PAGE_SIZE, remaining);
        skillsPagination.hidden = false;
        if (paginationInfo) {
          paginationInfo.textContent = `عرض ${displayed.length} من أصل ${list.length} سكيل`;
        }
        if (loadMoreBtn) {
          loadMoreBtn.textContent = `عرض المزيد (+${nextStep})`;
        }
      } else {
        skillsPagination.hidden = true;
      }
    }

    initCardDemos();
  }

  function renderPrompts() {
    const featuredIds = ["free-game-3d-assets", "motion-graphics-pro", "web-motion-ui-arsenal", "url-and-screenshot-cloner", "smart-idea-asset-hunter", "bug-hunter-pro"];
    const featured = window.SKILLS_DATA.filter((s) => featuredIds.includes(s.id));
    promptsGrid.innerHTML = featured
      .map(
        (skill) => `
      <article class="prompt-card">
        <div>
          <span class="badge">${skill.badge}</span>
          <p class="prompt-quote" style="margin-top: 10px;">"${skill.promptExample}"</p>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" data-copy-prompt="${skill.id}">
          نسخ الجملة الجاهزة
        </button>
      </article>
    `
      )
      .join("");
  }

  function initCardDemos() {
    const matchWord = document.querySelector("[data-matchcut-word]");
    if (matchWord) {
      const words = ["ماجد الزعابي", "TextMatchCut", "Remotion 60FPS", "كابشن فيروسي"];
      let idx = 0;
      if (window._matchcutTimer) clearInterval(window._matchcutTimer);
      window._matchcutTimer = setInterval(() => {
        idx = (idx + 1) % words.length;
        matchWord.textContent = words[idx];
      }, 950);
    }

    const demoBtn = document.querySelector("[data-demo-click]");
    if (demoBtn) {
      let clicks = 0;
      demoBtn.addEventListener("click", () => {
        clicks += 1;
        demoBtn.textContent = `تم النقر (${clicks})`;
      });
    }

    const carouselLabel = document.querySelector("[data-carousel-label]");
    const prevBtn = document.querySelector("[data-carousel-prev]");
    const nextBtn = document.querySelector("[data-carousel-next]");
    if (carouselLabel && prevBtn && nextBtn) {
      const slides = ["Aceternity 3D", "Magic UI Marquee", "Uiverse Neon", "React Bits"];
      let sIdx = 0;
      prevBtn.addEventListener("click", () => {
        sIdx = (sIdx - 1 + slides.length) % slides.length;
        carouselLabel.textContent = slides[sIdx];
      });
      nextBtn.addEventListener("click", () => {
        sIdx = (sIdx + 1) % slides.length;
        carouselLabel.textContent = slides[sIdx];
      });
    }

    const cloneBtns = document.querySelectorAll("[data-clone-mode]");
    const cloneOut = document.querySelector("[data-clone-output]");
    if (cloneBtns.length && cloneOut) {
      cloneBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          cloneBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const mode = btn.getAttribute("data-clone-mode");
          cloneOut.textContent =
            mode === "url"
              ? "يفحص الرابط بـ Playwright ويستخرج أجمل الأزرار والحركات لموقعك."
              : "يحلّل السكرين شوت بدقة بكسلية ويبني التصميم طبق الأصل 1:1.";
        });
      });
    }

    const sfxBtns = document.querySelectorAll("[data-sfx-type]");
    if (sfxBtns.length) {
      sfxBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const type = btn.getAttribute("data-sfx-type");
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          const ctx = window._demoAudioCtx || (window._demoAudioCtx = new AudioCtx());
          if (ctx.state === "suspended") ctx.resume();
          const now = ctx.currentTime;
          if (type === "click") {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(600, now);
            osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.connect(gain).connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.05);
          } else {
            [523.25, 659.25, 783.99].forEach((freq, i) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(freq, now + i * 0.07);
              gain.gain.setValueAtTime(0.12, now + i * 0.07);
              gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.14);
              osc.connect(gain).connect(ctx.destination);
              osc.start(now + i * 0.07);
              osc.stop(now + i * 0.07 + 0.14);
            });
          }
        });
      });
    }
  }

  function openModal(skill) {
    activeSkill = skill;
    modalBadge.textContent = skill.slug + "/SKILL.md";
    modalTitle.textContent = skill.title;
    modalCode.textContent = skill.skillMarkdown;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  skillsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.getAttribute("data-id");
    const action = btn.getAttribute("data-action");
    const skill = window.SKILLS_DATA.find((s) => s.id === id);
    if (!skill) return;

    if (action === "bookmark") {
      if (bookmarks.has(id)) {
        bookmarks.delete(id);
        showToast(`تمت إزالة ${skill.title} من المفضلة`);
      } else {
        bookmarks.add(id);
        showToast(`تم حفظ ${skill.title} في المفضلة ★`);
      }
      saveBookmarks();
      updateCounts();
      if (currentFilter === "bookmarks") {
        renderSkills();
      } else {
        const isBookmarked = bookmarks.has(id);
        btn.classList.toggle("is-bookmarked", isBookmarked);
        btn.setAttribute("aria-pressed", String(isBookmarked));
        btn.setAttribute("aria-label", isBookmarked ? "إزالة من المفضلة" : "إضافة إلى المفضلة");
        btn.setAttribute("title", isBookmarked ? "إزالة من المفضلة" : "حفظ في المفضلة");
        btn.textContent = isBookmarked ? "★" : "☆";
      }
      return;
    }

    if (action === "view") openModal(skill);
    if (action === "copy") copyText(skill.skillMarkdown, `تم نسخ ${skill.title}`);
    if (action === "download") downloadFile(`${skill.slug}-SKILL.md`, skill.skillMarkdown);
    if (action === "prompt") copyText(skill.promptExample, "تم نسخ البرومبت الجاهز!");
  });

  promptsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-copy-prompt]");
    if (!btn) return;
    const id = btn.getAttribute("data-copy-prompt");
    const skill = window.SKILLS_DATA.find((s) => s.id === id);
    if (skill) copyText(skill.promptExample, "تم نسخ الجملة — ألصقها في أي AI!");
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.getAttribute("data-filter");
      visibleCount = PAGE_SIZE;
      showAll = false;
      renderSkills();
    });
  });

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {
      visibleCount += PAGE_SIZE;
      renderSkills();
    });
  }

  if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
      showAll = true;
      renderSkills();
    });
  }

  skillSearch.addEventListener("input", (e) => {
    currentQuery = e.target.value;
    visibleCount = PAGE_SIZE;
    showAll = false;
    renderSkills();
  });

  if (statusFilterEl) {
    statusFilterEl.addEventListener("change", (e) => {
      currentStatus = e.target.value;
      visibleCount = PAGE_SIZE;
      showAll = false;
      renderSkills();
    });
  }

  if (sortByEl) {
    sortByEl.addEventListener("change", (e) => {
      currentSort = e.target.value;
      visibleCount = PAGE_SIZE;
      showAll = false;
      renderSkills();
    });
  }

  if (quickTagChipsEl) {
    quickTagChipsEl.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-tag]");
      if (!chip) return;
      const tag = chip.getAttribute("data-quick-tag");
      currentTag = currentTag === tag ? "" : tag;
      visibleCount = PAGE_SIZE;
      showAll = false;
      renderQuickTags();
      renderSkills();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      currentFilter = "all";
      currentStatus = "all";
      currentSort = "default";
      currentTag = "";
      currentQuery = "";
      visibleCount = PAGE_SIZE;
      showAll = false;
      if (skillSearch) skillSearch.value = "";
      if (statusFilterEl) statusFilterEl.value = "all";
      if (sortByEl) sortByEl.value = "default";
      filterBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-filter") === "all"));
      renderQuickTags();
      renderSkills();
    });
  }

  aiTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      aiTabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentAi = btn.getAttribute("data-ai") || "antigravity";
      renderAIGuide(currentAi);
    });
  });

  copyAllCmdBtn.addEventListener("click", () => {
    copyText(AI_GUIDES.antigravity.cmd, "تم نسخ أمر التثبيت السريع لـ PowerShell!");
  });

  modalBackdrop.addEventListener("click", closeModal);
  modalCloseBtn.addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closeModal();
  });
  modalCopyBtn.addEventListener("click", () => {
    if (activeSkill) copyText(activeSkill.skillMarkdown, `تم نسخ ${activeSkill.title}`);
  });
  if (modalInstallBtn) {
    modalInstallBtn.addEventListener("click", () => {
      if (!activeSkill) return;
      const cmd = getSingleInstallCommand(activeSkill, currentAi);
      const aiName = (AI_GUIDES[currentAi] && AI_GUIDES[currentAi].name) || "Antigravity";
      copyText(cmd, `تم نسخ أمر تثبيت ${activeSkill.slug} لـ ${aiName}!`);
    });
  }
  modalDownloadBtn.addEventListener("click", () => {
    if (activeSkill) downloadFile(`${activeSkill.slug}-SKILL.md`, activeSkill.skillMarkdown);
  });

  updateCounts();
  renderQuickTags();
  renderSkills();
  renderPrompts();
  renderAIGuide(currentAi);
})();
