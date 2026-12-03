(function () {
  const TOTAL_QUESTIONS = 10;
  const MIN_OPTIONS = 2;
  const MAX_OPTIONS = 4;
  const OPTION_LETTERS = ["A", "B", "C", "D"];

  const mainEl = document.getElementById("app-main");
  const navCreateBtn = document.getElementById("nav-create-btn");
  const navMyQuizzesBtn = document.getElementById("nav-my-quizzes-btn");
  const myQuizzesCountEl = document.getElementById("my-quizzes-count");
  const storagePillEl = document.getElementById("storage-mode-pill");
  const storageTextEl = document.getElementById("storage-mode-text");
  const footerNoteEl = document.getElementById("footer-storage-note");
  const brandHomeLink = document.getElementById("brand-home-link");
  const toastRegionEl = document.getElementById("toast-region");

  function createEmptyQuestion() {
    return {
      text: "",
      options: ["", ""],
      correctIndex: null
    };
  }

  function createEmptyDraft() {
    const questions = [];
    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      questions.push(createEmptyQuestion());
    }
    return {
      creatorName: "",
      questions: questions
    };
  }

  function createStarterDraft() {
    const samples = window.SAMPLE_QUESTIONS || [];
    if (samples.length < TOTAL_QUESTIONS) {
      return createEmptyDraft();
    }
    return {
      creatorName: "",
      questions: samples.slice(0, TOTAL_QUESTIONS).map(function (s) {
        return {
          text: s.text,
          options: s.options.slice(0, MAX_OPTIONS),
          correctIndex: null
        };
      })
    };
  }

  function normalizeDraft(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.questions)) {
      return createStarterDraft();
    }
    const questions = [];
    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      const q = raw.questions[i];
      if (!q || typeof q !== "object") {
        questions.push(createEmptyQuestion());
        continue;
      }
      let opts = Array.isArray(q.options) ? q.options.map(function (o) { return String(o || ""); }) : ["", ""];
      if (opts.length < MIN_OPTIONS) {
        while (opts.length < MIN_OPTIONS) opts.push("");
      }
      if (opts.length > MAX_OPTIONS) {
        opts = opts.slice(0, MAX_OPTIONS);
      }
      let correctIndex = typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < opts.length
        ? q.correctIndex
        : null;
      questions.push({
        text: String(q.text || ""),
        options: opts,
        correctIndex: correctIndex
      });
    }
    return {
      creatorName: String(raw.creatorName || ""),
      questions: questions
    };
  }

  const state = {
    view: "builder", // builder | preview | share | play | results | my-quizzes
    draft: normalizeDraft(window.StorageService.loadDraft()),
    validationErrors: null,
    previewShowAnswers: true,
    publishedQuiz: null,
    activeQuiz: null,
    playState: {
      stage: "welcome", // welcome | questions | result
      friendName: "",
      currentIndex: 0,
      answers: new Array(TOTAL_QUESTIONS).fill(null),
      result: null,
      error: ""
    },
    resultsState: {
      quiz: null,
      responses: [],
      sortBy: "score", // score | recent
      expandedId: null,
      loading: false,
      error: ""
    }
  };

  function getOptionArt(text) {
    if (window.OptionArt && typeof window.OptionArt.getOptionSvg === "function") {
      return window.OptionArt.getOptionSvg(text);
    }
    return "";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    toastRegionEl.appendChild(toast);
    setTimeout(function () {
      toast.remove();
    }, 2600);
  }

  function updateChrome() {
    const cfg = window.StorageService.getConfig();
    if (cfg.isCloud) {
      storagePillEl.classList.add("is-cloud");
      storageTextEl.textContent = "Cloud Sync";
      storagePillEl.title = "Connected to Supabase backend — quizzes and responses sync across devices.";
      footerNoteEl.textContent = "Cloud Sync active via Supabase. Links and friend scores work across devices!";
    } else {
      storagePillEl.classList.remove("is-cloud");
      storageTextEl.textContent = "Local Save";
      storagePillEl.title = "Saving in this browser's localStorage. See README.md to enable Supabase cloud sync.";
      footerNoteEl.innerHTML = "Saved automatically in your browser. Want cross-device response sync? Configure Supabase in <code>config.js</code> (see <code>README.md</code>).";
    }

    const myQuizzes = window.StorageService.getMyQuizzes();
    if (myQuizzes.length > 0) {
      myQuizzesCountEl.hidden = false;
      myQuizzesCountEl.textContent = String(myQuizzes.length);
    } else {
      myQuizzesCountEl.hidden = true;
    }

    navCreateBtn.classList.toggle("is-active", state.view === "builder" || state.view === "preview" || state.view === "share");
    navMyQuizzesBtn.classList.toggle("is-active", state.view === "my-quizzes");
  }

  function setUrlQuietly(searchAndHash) {
    try {
      const base = window.location.href.split("?")[0].split("#")[0];
      window.history.pushState({}, "", base + searchAndHash);
    } catch (_) {
      // Ignore on restricted origins
    }
  }

  function persistDraft() {
    window.StorageService.saveDraft(state.draft);
  }

  function isQuestionReady(q) {
    if (!q.text.trim()) return false;
    if (q.options.length < MIN_OPTIONS || q.options.length > MAX_OPTIONS) return false;
    if (q.options.some(function (opt) { return !opt.trim(); })) return false;
    if (q.correctIndex === null || q.correctIndex < 0 || q.correctIndex >= q.options.length) return false;
    return true;
  }

  function validateDraft(draft) {
    const errors = {
      creatorName: "",
      questions: []
    };
    let hasError = false;

    if (!draft.creatorName.trim()) {
      errors.creatorName = "Please enter your name so your friends know whose quiz they're taking.";
      hasError = true;
    }

    for (let i = 0; i < TOTAL_QUESTIONS; i++) {
      const q = draft.questions[i];
      const qErrs = [];
      if (!q.text.trim()) {
        qErrs.push("Write a question prompt.");
      }
      if (q.options.length < MIN_OPTIONS || q.options.length > MAX_OPTIONS) {
        qErrs.push("Include between 2 and 4 answer options.");
      }
      q.options.forEach(function (opt, optIdx) {
        if (!opt.trim()) {
          qErrs.push("Option " + (optIdx + 1) + " cannot be empty.");
        }
      });
      if (q.correctIndex === null || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        qErrs.push("Select your own answer (used to calculate friends' match scores).");
      }
      if (qErrs.length > 0) {
        hasError = true;
      }
      errors.questions.push(qErrs);
    }

    return hasError ? errors : null;
  }

  function getScoreTier(percentage) {
    if (percentage >= 90) {
      return {
        emoji: "🏆",
        title: "Certified Bestie Telepathy!",
        message: "Whoa — are you two secretly sharing one brain cell? Pure chaotic best-friend energy!"
      };
    }
    if (percentage >= 70) {
      return {
        emoji: "🌟",
        title: "Dynamic Duo Vibes!",
        message: "You clearly speak the same snack-and-meme language. Top-tier hangout energy right here!"
      };
    }
    if (percentage >= 50) {
      return {
        emoji: "🎈",
        title: "Solid Hangout Buddy!",
        message: "Plenty of shared picks plus just enough plot twists to keep the group chat entertaining!"
      };
    }
    if (percentage >= 30) {
      return {
        emoji: "🎭",
        title: "Opposites Attract Energy!",
        message: "Different tastes, maximum variety — you're the friend who always brings unexpected recommendations!"
      };
    }
    return {
      emoji: "🚀",
      title: "Plot Twist Adventure Pair!",
      message: "Total surprise picks! Good thing real friendship isn't actually graded by a quiz — go grab snacks together!"
    };
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg || "Link copied!");
        return true;
      }
    } catch (_) {
      // Fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    ta.remove();
    if (ok) {
      showToast(successMsg || "Link copied!");
    } else {
      showToast("Select the link box to copy manually.");
    }
    return ok;
  }

  function launchConfetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#ff5c7c", "#ffb703", "#06b68a", "#6c5ce7", "#38bdf8"];
    const pieces = [];
    for (let i = 0; i < 90; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.4,
        w: 7 + Math.random() * 6,
        h: 9 + Math.random() * 7,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        alpha: 1
      });
    }

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      pieces.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.rot += p.vRot;
        if (frame > 95) {
          p.alpha = Math.max(0, p.alpha - 0.025);
        }
        if (p.alpha > 0 && p.y < canvas.height + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      });
      if (alive > 0 && frame < 180) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // ==================== BUILDER VIEW ====================

  function updateBuilderToolbarLive() {
    const readyCount = state.draft.questions.filter(isQuestionReady).length;
    const countEl = document.getElementById("builder-ready-count");
    const fillEl = document.getElementById("builder-progress-fill");
    if (countEl) {
      countEl.textContent = readyCount + " of " + TOTAL_QUESTIONS + " questions ready";
    }
    if (fillEl) {
      fillEl.style.width = Math.round((readyCount / TOTAL_QUESTIONS) * 100) + "%";
    }
    state.draft.questions.forEach(function (q, idx) {
      const card = document.querySelector('[data-q-card="' + idx + '"]');
      const pill = document.querySelector('[data-q-status="' + idx + '"]');
      const ready = isQuestionReady(q);
      if (card) card.classList.toggle("is-complete", ready);
      if (pill) {
        pill.classList.toggle("is-ready", ready);
        pill.textContent = ready ? "Ready ✓" : "Incomplete";
      }
    });
  }

  function renderBuilder() {
    updateChrome();
    const readyCount = state.draft.questions.filter(isQuestionReady).length;
    const errs = state.validationErrors;

    let validationHtml = "";
    if (errs) {
      const items = [];
      if (errs.creatorName) {
        items.push('<li><button type="button" class="validation-jump-link" data-jump-target="creator-name-input">Your Name: ' + escapeHtml(errs.creatorName) + "</button></li>");
      }
      errs.questions.forEach(function (qErrs, idx) {
        if (qErrs.length > 0) {
          items.push(
            '<li><button type="button" class="validation-jump-link" data-jump-target="question-card-' + idx + '">Question ' +
            (idx + 1) + ": " + escapeHtml(qErrs[0]) + "</button></li>"
          );
        }
      });
      validationHtml =
        '<div class="card validation-summary view-enter" role="alert" id="validation-summary">' +
          "<h3>Almost there! Please fix these before previewing:</h3>" +
          "<ul>" + items.join("") + "</ul>" +
        "</div>";
    }

    const questionsHtml = state.draft.questions.map(function (q, qIdx) {
      const ready = isQuestionReady(q);
      const qErrs = errs && errs.questions[qIdx] ? errs.questions[qIdx] : [];
      const hasErr = qErrs.length > 0;

      const optionsHtml = q.options.map(function (opt, optIdx) {
        const isPicked = q.correctIndex === optIdx;
        return (
          '<div class="option-row ' + (isPicked ? "is-creator-pick" : "") + '" data-opt-row="' + qIdx + "-" + optIdx + '">' +
            '<span class="option-thumb" data-opt-thumb="' + qIdx + "-" + optIdx + '" aria-hidden="true">' + getOptionArt(opt) + "</span>" +
            '<button type="button" class="pick-radio-btn" data-action="pick-answer" data-q="' + qIdx + '" data-opt="' + optIdx + '" aria-pressed="' + (isPicked ? "true" : "false") + '">' +
              (isPicked ? "✓ My Answer" : "My Answer") +
            "</button>" +
            '<input type="text" class="option-input" data-action="edit-option" data-q="' + qIdx + '" data-opt="' + optIdx + '" maxlength="120" value="' + escapeHtml(opt) + '" placeholder="Option ' + (optIdx + 1) + ' (e.g. Cat, Pizza)" aria-label="Question ' + (qIdx + 1) + " Option " + (optIdx + 1) + '" />' +
            '<button type="button" class="remove-opt-btn" data-action="remove-option" data-q="' + qIdx + '" data-opt="' + optIdx + '" ' +
              (q.options.length <= MIN_OPTIONS ? 'disabled title="At least 2 options are required"' : 'title="Remove option"') +
              ' aria-label="Remove option ' + (optIdx + 1) + '">×</button>' +
          "</div>"
        );
      }).join("");

      const errHtml = hasErr
        ? '<div class="error-text" role="alert">' + qErrs.map(escapeHtml).join(" • ") + "</div>"
        : "";

      return (
        '<section class="card question-card ' + (ready ? "is-complete" : "") + (hasErr ? " has-error" : "") + '" id="question-card-' + qIdx + '" data-q-card="' + qIdx + '">' +
          '<div class="question-head">' +
            '<span class="q-pill">Question ' + (qIdx + 1) + " of " + TOTAL_QUESTIONS + "</span>" +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-ghost btn-sm" data-action="suggest-question" data-q="' + qIdx + '">💡 Sample Idea</button>' +
              '<span class="q-status ' + (ready ? "is-ready" : "") + '" data-q-status="' + qIdx + '">' + (ready ? "Ready ✓" : "Incomplete") + "</span>" +
            "</div>" +
          "</div>" +

          '<div class="field-group">' +
            '<label class="field-label" for="q-text-' + qIdx + '">Question text</label>' +
            '<input id="q-text-' + qIdx + '" type="text" class="input ' + (hasErr && !q.text.trim() ? "is-invalid" : "") + '" data-action="edit-question" data-q="' + qIdx + '" maxlength="180" value="' + escapeHtml(q.text) + '" placeholder="Write question #' + (qIdx + 1) + ' for your friends..." />' +
          "</div>" +

          '<div class="options-builder">' +
            '<div class="options-header">' +
              "<span>Answer options (" + q.options.length + "/4 — pick 2 to 4)</span>" +
              "<span>Tap <strong>My Answer</strong> on your true pick</span>" +
            "</div>" +
            optionsHtml +
            (q.options.length < MAX_OPTIONS
              ? '<div><button type="button" class="btn btn-ghost btn-sm" data-action="add-option" data-q="' + qIdx + '">+ Add Option (' + q.options.length + "/4)</button></div>"
              : "") +
          "</div>" +
          errHtml +
        "</section>"
      );
    }).join("");

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card hero-card">' +
          '<span class="hero-eyebrow">✨ 10-Question Friendship Challenge</span>' +
          '<h1 class="hero-title">Build Your Custom Quiz &amp; See Who Knows You Best!</h1>' +
          '<p class="hero-subtitle">Write 10 fun multiple-choice questions, pick your own answers, and share the link with friends for laughs and playful match scores.</p>' +

          '<div class="callout-banner">' +
            '<span class="callout-icon" aria-hidden="true">🎯</span>' +
            "<div>How scoring works: Choose <strong>your own answer</strong> on all 10 questions below. We compare each friend's picks against yours to calculate their match percentage! (Purely for fun, never a serious test of friendship.)</div>" +
          "</div>" +

          '<div class="field-group" style="margin-top: 18px;">' +
            '<label class="field-label" for="creator-name-input">' +
              "<span>Your Name</span>" +
              '<span class="field-hint">Shown to friends taking your quiz</span>' +
            "</label>" +
            '<input id="creator-name-input" type="text" class="input ' + (errs && errs.creatorName ? "is-invalid" : "") + '" maxlength="40" value="' + escapeHtml(state.draft.creatorName) + '" placeholder="e.g. Maya, Alex, Sam..." />' +
            (errs && errs.creatorName ? '<div class="error-text">' + escapeHtml(errs.creatorName) + "</div>" : "") +
          "</div>" +

          '<div class="btn-row" style="margin-top: 16px;">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="fill-samples-btn">✨ Fill with Fun Sample Questions</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="reset-draft-btn">Clear &amp; Start Blank</button>' +
          "</div>" +
        "</section>" +

        validationHtml +

        '<div class="builder-toolbar">' +
          '<div class="progress-block">' +
            '<div class="progress-meta">' +
              '<span id="builder-ready-count">' + readyCount + " of " + TOTAL_QUESTIONS + " questions ready</span>" +
              "<span>2–4 options each</span>" +
            "</div>" +
            '<div class="progress-track"><div class="progress-fill" id="builder-progress-fill" style="width: ' + Math.round((readyCount / TOTAL_QUESTIONS) * 100) + '%"></div></div>' +
          "</div>" +
          '<button type="button" class="btn btn-primary" id="preview-quiz-top-btn">Preview &amp; Share →</button>' +
        "</div>" +

        questionsHtml +

        '<section class="card" style="margin-top: 18px;">' +
          '<div class="btn-row is-between">' +
            "<div>" +
              '<h3 style="margin-bottom: 4px;">Ready to double-check your quiz?</h3>' +
              '<span class="field-hint">You can preview every question and edit before generating your share link.</span>' +
            "</div>" +
            '<button type="button" class="btn btn-primary" id="preview-quiz-bottom-btn">Preview Quiz →</button>' +
          "</div>" +
        "</section>" +
      "</div>";

    wireBuilderEvents();
  }

  function wireBuilderEvents() {
    const creatorInput = document.getElementById("creator-name-input");
    if (creatorInput) {
      creatorInput.addEventListener("input", function (e) {
        state.draft.creatorName = e.target.value;
        e.target.classList.remove("is-invalid");
        persistDraft();
      });
    }

    const fillBtn = document.getElementById("fill-samples-btn");
    if (fillBtn) {
      fillBtn.addEventListener("click", function () {
        const samples = (window.SAMPLE_QUESTIONS || []).slice();
        for (let i = 0; i < TOTAL_QUESTIONS; i++) {
          const sample = samples[i % samples.length];
          state.draft.questions[i] = {
            text: sample.text,
            options: sample.options.slice(0, MAX_OPTIONS),
            correctIndex: null
          };
        }
        state.validationErrors = null;
        persistDraft();
        renderBuilder();
        showToast("Sample questions loaded! Now pick your own answer for each.");
      });
    }

    const resetBtn = document.getElementById("reset-draft-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state.draft = createEmptyDraft();
        state.validationErrors = null;
        persistDraft();
        renderBuilder();
        showToast("Started a fresh blank quiz.");
      });
    }

    function handlePreviewClick() {
      const errs = validateDraft(state.draft);
      if (errs) {
        state.validationErrors = errs;
        renderBuilder();
        const summary = document.getElementById("validation-summary");
        if (summary) summary.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      state.validationErrors = null;
      state.view = "preview";
      renderPreview();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const topPreviewBtn = document.getElementById("preview-quiz-top-btn");
    const bottomPreviewBtn = document.getElementById("preview-quiz-bottom-btn");
    if (topPreviewBtn) topPreviewBtn.addEventListener("click", handlePreviewClick);
    if (bottomPreviewBtn) bottomPreviewBtn.addEventListener("click", handlePreviewClick);

    mainEl.querySelectorAll("[data-jump-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = document.getElementById(btn.dataset.jumpTarget);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          if (target.tagName === "INPUT") target.focus();
        }
      });
    });

    mainEl.querySelectorAll('[data-action="edit-question"]').forEach(function (input) {
      input.addEventListener("input", function (e) {
        const qIdx = Number(e.target.dataset.q);
        state.draft.questions[qIdx].text = e.target.value;
        e.target.classList.remove("is-invalid");
        persistDraft();
        updateBuilderToolbarLive();
      });
    });

    mainEl.querySelectorAll('[data-action="edit-option"]').forEach(function (input) {
      input.addEventListener("input", function (e) {
        const qIdx = Number(e.target.dataset.q);
        const optIdx = Number(e.target.dataset.opt);
        state.draft.questions[qIdx].options[optIdx] = e.target.value;
        const thumb = document.querySelector('[data-opt-thumb="' + qIdx + "-" + optIdx + '"]');
        if (thumb) {
          thumb.innerHTML = getOptionArt(e.target.value);
        }
        persistDraft();
        updateBuilderToolbarLive();
      });
    });

    mainEl.querySelectorAll('[data-action="pick-answer"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        const qIdx = Number(btn.dataset.q);
        const optIdx = Number(btn.dataset.opt);
        state.draft.questions[qIdx].correctIndex = optIdx;
        persistDraft();
        // Update UI in place without losing scroll or focus
        const card = document.querySelector('[data-q-card="' + qIdx + '"]');
        if (card) {
          card.querySelectorAll('[data-action="pick-answer"]').forEach(function (b) {
            const picked = Number(b.dataset.opt) === optIdx;
            b.setAttribute("aria-pressed", picked ? "true" : "false");
            b.textContent = picked ? "✓ My Answer" : "My Answer";
            const row = b.closest(".option-row");
            if (row) row.classList.toggle("is-creator-pick", picked);
          });
        }
        updateBuilderToolbarLive();
      });
    });

    mainEl.querySelectorAll('[data-action="add-option"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        const qIdx = Number(btn.dataset.q);
        const q = state.draft.questions[qIdx];
        if (q.options.length < MAX_OPTIONS) {
          q.options.push("");
          persistDraft();
          renderBuilder();
          const newInput = mainEl.querySelector('[data-action="edit-option"][data-q="' + qIdx + '"][data-opt="' + (q.options.length - 1) + '"]');
          if (newInput) newInput.focus();
        }
      });
    });

    mainEl.querySelectorAll('[data-action="remove-option"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        const qIdx = Number(btn.dataset.q);
        const optIdx = Number(btn.dataset.opt);
        const q = state.draft.questions[qIdx];
        if (q.options.length <= MIN_OPTIONS) return;
        q.options.splice(optIdx, 1);
        if (q.correctIndex === optIdx) {
          q.correctIndex = null;
        } else if (q.correctIndex !== null && q.correctIndex > optIdx) {
          q.correctIndex -= 1;
        }
        persistDraft();
        renderBuilder();
      });
    });

    mainEl.querySelectorAll('[data-action="suggest-question"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
        const qIdx = Number(btn.dataset.q);
        const samples = window.SAMPLE_QUESTIONS || [];
        if (samples.length === 0) return;
        const pick = samples[(qIdx + Math.floor(Math.random() * samples.length)) % samples.length];
        state.draft.questions[qIdx] = {
          text: pick.text,
          options: pick.options.slice(0, MAX_OPTIONS),
          correctIndex: null
        };
        persistDraft();
        renderBuilder();
        const card = document.getElementById("question-card-" + qIdx);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  // ==================== PREVIEW VIEW ====================

  function renderPreview() {
    updateChrome();
    const d = state.draft;
    const showAns = state.previewShowAnswers;

    const previewItems = d.questions.map(function (q, idx) {
      const opts = q.options.map(function (opt, optIdx) {
        const isPick = showAns && q.correctIndex === optIdx;
        return (
          '<div class="preview-opt ' + (isPick ? "is-secret-pick" : "") + '">' +
            '<span class="preview-opt-content">' +
              '<span class="preview-opt-thumb" aria-hidden="true">' + getOptionArt(opt) + "</span>" +
              "<span><strong>" + OPTION_LETTERS[optIdx] + ".</strong> " + escapeHtml(opt) + "</span>" +
            "</span>" +
            (isPick ? "<span>✓ Yours</span>" : "") +
          "</div>"
        );
      }).join("");
      return (
        '<div class="preview-item">' +
          '<h3 class="preview-item-q">' + (idx + 1) + ". " + escapeHtml(q.text) + "</h3>" +
          '<div class="preview-options">' + opts + "</div>" +
        "</div>"
      );
    }).join("");

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card">' +
          '<div class="btn-row is-between">' +
            "<div>" +
              '<span class="hero-eyebrow">👀 Preview Mode</span>' +
              '<h1 style="margin-bottom: 6px;">' + escapeHtml(d.creatorName) + "'s 10-Question Quiz</h1>" +
              '<p class="hero-subtitle" style="margin-bottom: 0;">Check every question and your selected answer key before generating your shareable link.</p>' +
            "</div>" +
            '<button type="button" class="btn btn-secondary btn-sm" id="toggle-preview-ans-btn">' +
              (showAns ? "🙈 Hide My Answers" : "👁️ Show My Answers") +
            "</button>" +
          "</div>" +

          '<div class="preview-list">' + previewItems + "</div>" +

          '<div class="btn-row is-between">' +
            '<button type="button" class="btn btn-secondary" id="back-to-edit-btn">← Edit Quiz</button>' +
            '<button type="button" class="btn btn-primary" id="publish-quiz-btn">Create Shareable Link 🚀</button>' +
          "</div>" +
        "</section>" +
      "</div>";

    document.getElementById("toggle-preview-ans-btn").addEventListener("click", function () {
      state.previewShowAnswers = !state.previewShowAnswers;
      renderPreview();
    });

    document.getElementById("back-to-edit-btn").addEventListener("click", function () {
      state.view = "builder";
      renderBuilder();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const publishBtn = document.getElementById("publish-quiz-btn");
    publishBtn.addEventListener("click", async function () {
      publishBtn.disabled = true;
      publishBtn.textContent = "Creating Link...";
      const res = await window.StorageService.createQuiz(state.draft);
      state.publishedQuiz = res.quiz;
      window.StorageService.clearDraft();
      state.draft = createStarterDraft();
      state.view = "share";
      if (res.cloudError) {
        showToast("Saved locally (Cloud sync failed: check config.js).");
      } else if (res.syncedCloud) {
        showToast("Quiz published & synced to cloud!");
      } else {
        showToast("Quiz saved! Ready to share.");
      }
      renderShare();
      launchConfetti();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // ==================== SHARE HUB VIEW ====================

  function renderShare() {
    updateChrome();
    const quiz = state.publishedQuiz;
    if (!quiz) {
      state.view = "builder";
      renderBuilder();
      return;
    }

    const shareUrl = window.StorageService.buildShareUrl(quiz);
    const resultsUrl = window.StorageService.buildResultsUrl(quiz);
    const cfg = window.StorageService.getConfig();

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card hero-card">' +
          '<span class="hero-eyebrow">🎉 Ready to Share!</span>' +
          '<h1 class="hero-title">' + escapeHtml(quiz.creatorName) + "'s Quiz Is Ready!</h1>" +
          '<p class="hero-subtitle">Send this link to your friends. They will enter their name, answer all 10 questions, and instantly see how many match yours!</p>' +

          '<div class="field-group">' +
            '<label class="field-label" for="share-quiz-url">Friend Quiz Link</label>' +
            '<div class="share-box">' +
              '<input id="share-quiz-url" type="text" class="input" readonly value="' + escapeHtml(shareUrl) + '" />' +
              '<button type="button" class="btn btn-primary" id="copy-share-btn">📋 Copy Link</button>' +
              '<button type="button" class="btn btn-violet" id="native-share-btn">📤 Share</button>' +
            "</div>" +
          "</div>" +

          (!cfg.isCloud
            ? '<div class="callout-banner is-warn" style="margin-top: 12px;">' +
                '<span class="callout-icon" aria-hidden="true">💡</span>' +
                "<div><strong>Local Save Mode:</strong> Links work right after page refresh in this browser, and friends on other devices can still play via the portable link. To collect friends' scores from <em>other</em> phones onto your Results page automatically, configure free Supabase cloud sync in <code>config.js</code> (instructions in <code>README.md</code>).</div>" +
              "</div>"
            : '<div class="callout-banner is-teal" style="margin-top: 12px;">' +
                '<span class="callout-icon" aria-hidden="true">☁️</span>' +
                "<div><strong>Cloud Sync Active:</strong> Anyone who opens this link on any phone or computer can take your quiz, and their score will appear on your Results page!</div>" +
              "</div>") +

          '<div class="sub-panel">' +
            '<h3 style="margin-bottom: 6px;">📊 Creator Results Page</h3>' +
            '<p class="field-hint" style="margin-top: 0; margin-bottom: 10px;">Bookmark or copy this link to check friends\' names, match percentages, and answer breakdowns anytime.</p>' +
            '<div class="share-box" style="margin-bottom: 12px;">' +
              '<input id="results-quiz-url" type="text" class="input" readonly value="' + escapeHtml(resultsUrl) + '" />' +
              '<button type="button" class="btn btn-secondary" id="copy-results-btn">Copy Results Link</button>' +
            "</div>" +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-teal" id="open-results-btn">Open Results Page →</button>' +
              '<button type="button" class="btn btn-secondary" id="test-as-friend-btn">Try Quiz as Friend</button>' +
              '<button type="button" class="btn btn-ghost" id="create-another-btn">+ Create Another Quiz</button>' +
            "</div>" +
          "</div>" +
        "</section>" +
      "</div>";

    const shareInput = document.getElementById("share-quiz-url");
    shareInput.addEventListener("focus", function () { shareInput.select(); });

    document.getElementById("copy-share-btn").addEventListener("click", function () {
      copyText(shareUrl, "Quiz link copied! Send it to your friends.");
    });

    document.getElementById("copy-results-btn").addEventListener("click", function () {
      copyText(resultsUrl, "Creator results link copied!");
    });

    document.getElementById("native-share-btn").addEventListener("click", async function () {
      const text = "Think you know " + quiz.creatorName + "? Take my 10-question Find My Best Friend quiz and see our match score!";
      if (navigator.share) {
        try {
          await navigator.share({
            title: "Find My Best Friend — " + quiz.creatorName + "'s Quiz",
            text: text,
            url: shareUrl
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      copyText(text + " " + shareUrl, "Invite message & link copied!");
    });

    document.getElementById("open-results-btn").addEventListener("click", function () {
      openResultsRoute(quiz.id);
    });

    document.getElementById("test-as-friend-btn").addEventListener("click", function () {
      startPlayingQuiz(quiz, true);
    });

    document.getElementById("create-another-btn").addEventListener("click", function () {
      state.view = "builder";
      setUrlQuietly("");
      renderBuilder();
    });
  }

  // ==================== FRIEND QUIZ PLAYER ====================

  function startPlayingQuiz(quiz, pushUrl) {
    state.activeQuiz = quiz;
    state.view = "play";
    state.playState = {
      stage: "welcome",
      friendName: "",
      currentIndex: 0,
      answers: new Array(TOTAL_QUESTIONS).fill(null),
      result: null,
      error: ""
    };
    if (pushUrl) {
      const url = window.StorageService.buildShareUrl(quiz);
      const suffix = url.includes("?") ? url.slice(url.indexOf("?")) : "";
      setUrlQuietly(suffix);
    }
    renderPlay();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderPlayNotFound(quizId) {
    updateChrome();
    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card">' +
          '<span class="hero-eyebrow">🔍 Quiz Not Found</span>' +
          "<h1>Oops! We couldn't find that quiz link.</h1>" +
          '<p class="hero-subtitle">The quiz ID <code>' + escapeHtml(quizId || "unknown") + "</code> wasn't found in storage. If this quiz was created on another device without cloud sync, ask your friend to re-copy the full share link.</p>" +
          '<button type="button" class="btn btn-primary" id="not-found-create-btn">Create Your Own Quiz ✨</button>' +
        "</section>" +
      "</div>";
    document.getElementById("not-found-create-btn").addEventListener("click", function () {
      state.view = "builder";
      setUrlQuietly("");
      renderBuilder();
    });
  }

  function renderPlay() {
    updateChrome();
    const quiz = state.activeQuiz;
    if (!quiz) {
      renderPlayNotFound("");
      return;
    }

    const ps = state.playState;

    if (ps.stage === "welcome") {
      mainEl.innerHTML =
        '<div class="view-enter">' +
          '<section class="card hero-card">' +
            '<span class="hero-eyebrow">💌 Friend Challenge</span>' +
            '<h1 class="hero-title">' + escapeHtml(quiz.creatorName) + " invited you to Find My Best Friend!</h1>" +
            '<p class="hero-subtitle">Answer 10 quick multiple-choice questions to see how many of your picks match ' + escapeHtml(quiz.creatorName) + "'s answers.</p>" +

            '<div class="callout-banner">' +
              '<span class="callout-icon" aria-hidden="true">😄</span>' +
              "<div>Just for fun! Whether you score 100% or 20%, it's all about laughs — never a serious test of your friendship.</div>" +
            "</div>" +

            '<form id="friend-welcome-form" style="margin-top: 20px;">' +
              '<div class="field-group">' +
                '<label class="field-label" for="friend-name-input">Your Name</label>' +
                '<input id="friend-name-input" type="text" class="input ' + (ps.error ? "is-invalid" : "") + '" maxlength="40" value="' + escapeHtml(ps.friendName) + '" placeholder="Enter your name to start..." autofocus />' +
                (ps.error ? '<div class="error-text" role="alert">' + escapeHtml(ps.error) + "</div>" : "") +
              "</div>" +
              '<div class="btn-row" style="margin-top: 18px;">' +
                '<button type="submit" class="btn btn-primary">Start 10-Question Quiz →</button>' +
              "</div>" +
            "</form>" +
          "</section>" +
        "</div>";

      const form = document.getElementById("friend-welcome-form");
      const input = document.getElementById("friend-name-input");
      input.addEventListener("input", function (e) {
        ps.friendName = e.target.value;
        ps.error = "";
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!ps.friendName.trim()) {
          ps.error = "Please enter your name before starting!";
          renderPlay();
          return;
        }
        ps.error = "";
        ps.stage = "questions";
        ps.currentIndex = 0;
        renderPlay();
      });
      return;
    }

    if (ps.stage === "questions") {
      const idx = ps.currentIndex;
      const q = quiz.questions[idx];
      const answeredCount = ps.answers.filter(function (a) { return a !== null; }).length;
      const progressPct = Math.round(((idx + 1) / TOTAL_QUESTIONS) * 100);
      const selectedOpt = ps.answers[idx];

      const dotsHtml = quiz.questions.map(function (_, dIdx) {
        let cls = "step-dot";
        if (dIdx === idx) cls += " is-current";
        else if (ps.answers[dIdx] !== null) cls += " is-done";
        return '<span class="' + cls + '"></span>';
      }).join("");

      const choicesHtml = q.options.map(function (opt, optIdx) {
        const isSelected = selectedOpt === optIdx;
        return (
          '<button type="button" class="choice-btn ' + (isSelected ? "is-selected" : "") + '" data-choice-opt="' + optIdx + '" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
            '<span class="choice-letter">' + OPTION_LETTERS[optIdx] + "</span>" +
            '<span class="choice-thumb" aria-hidden="true">' + getOptionArt(opt) + "</span>" +
            "<span>" + escapeHtml(opt) + "</span>" +
          "</button>"
        );
      }).join("");

      mainEl.innerHTML =
        '<div class="view-enter">' +
          '<section class="card">' +
            '<div class="play-progress-header">' +
              '<div class="progress-meta">' +
                "<span>Question " + (idx + 1) + " of " + TOTAL_QUESTIONS + "</span>" +
                "<span>" + answeredCount + "/" + TOTAL_QUESTIONS + " answered (" + progressPct + "%)</span>" +
              "</div>" +
              '<div class="progress-track"><div class="progress-fill" style="width: ' + progressPct + '%"></div></div>' +
              '<div class="step-dots" aria-hidden="true">' + dotsHtml + "</div>" +
            "</div>" +

            '<h2 class="play-question-title">' + escapeHtml(q.text) + "</h2>" +
            '<div class="choice-grid">' + choicesHtml + "</div>" +

            (ps.error ? '<div class="error-text" role="alert" style="margin-top: 12px;">' + escapeHtml(ps.error) + "</div>" : "") +

            '<div class="btn-row is-between" style="margin-top: 22px;">' +
              '<button type="button" class="btn btn-secondary" id="play-prev-btn" ' + (idx === 0 ? "disabled" : "") + ">← Back</button>" +
              '<button type="button" class="btn btn-primary" id="play-next-btn">' +
                (idx === TOTAL_QUESTIONS - 1 ? "See My Match Score! 🎉" : "Next Question →") +
              "</button>" +
            "</div>" +
          "</section>" +
        "</div>";

      mainEl.querySelectorAll("[data-choice-opt]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const optIdx = Number(btn.dataset.choiceOpt);
          ps.answers[idx] = optIdx;
          ps.error = "";
          renderPlay();
        });
      });

      document.getElementById("play-prev-btn").addEventListener("click", function () {
        if (ps.currentIndex > 0) {
          ps.currentIndex -= 1;
          ps.error = "";
          renderPlay();
        }
      });

      const nextBtn = document.getElementById("play-next-btn");
      nextBtn.addEventListener("click", async function () {
        if (ps.answers[idx] === null) {
          ps.error = "Pick one of the options above to continue!";
          renderPlay();
          return;
        }
        if (idx < TOTAL_QUESTIONS - 1) {
          ps.currentIndex += 1;
          ps.error = "";
          renderPlay();
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          // Verify all 10 answered
          const missing = ps.answers.findIndex(function (a) { return a === null; });
          if (missing !== -1) {
            ps.currentIndex = missing;
            ps.error = "Please answer this question before finishing!";
            renderPlay();
            return;
          }
          nextBtn.disabled = true;
          nextBtn.textContent = "Calculating Score...";
          const submitted = await window.StorageService.submitResponse(quiz, ps.friendName, ps.answers);
          ps.result = submitted.response;
          ps.stage = "result";
          renderPlay();
          launchConfetti();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      return;
    }

    // stage === "result"
    const res = ps.result;
    const tier = getScoreTier(res.percentage);
    const radius = 68;
    const circumference = 2 * Math.PI * radius;
    const targetOffset = circumference - (res.percentage / 100) * circumference;

    const reviewHtml = quiz.questions.map(function (q, idx) {
      const friendPick = res.answers[idx];
      const creatorPick = q.correctIndex;
      const isMatch = friendPick === creatorPick;
      return (
        '<div class="review-card ' + (isMatch ? "is-match" : "is-miss") + '">' +
          '<div class="review-top">' +
            "<strong>" + (idx + 1) + ". " + escapeHtml(q.text) + "</strong>" +
            '<span class="review-pill ' + (isMatch ? "is-match" : "is-miss") + '">' +
              (isMatch ? "✓ Matched!" : "✨ Different") +
            "</span>" +
          "</div>" +
          '<div class="review-answers">' +
            '<div class="review-ans-box"><small>' + escapeHtml(res.friendName) + '\'s Pick</small><span class="review-ans-content"><span class="review-thumb" aria-hidden="true">' + getOptionArt(q.options[friendPick] || "") + "</span><strong>" + escapeHtml(q.options[friendPick] || "—") + "</strong></span></div>" +
            '<div class="review-ans-box"><small>' + escapeHtml(quiz.creatorName) + '\'s Pick</small><span class="review-ans-content"><span class="review-thumb" aria-hidden="true">' + getOptionArt(q.options[creatorPick] || "") + "</span><strong>" + escapeHtml(q.options[creatorPick] || "—") + "</strong></span></div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card score-hero">' +
          '<div class="score-ring-wrap">' +
            '<svg class="score-ring" viewBox="0 0 170 170" aria-hidden="true">' +
              "<defs>" +
                '<linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">' +
                  '<stop offset="0%" stop-color="#ff5c7c" />' +
                  '<stop offset="50%" stop-color="#ffb703" />' +
                  '<stop offset="100%" stop-color="#06b68a" />' +
                "</linearGradient>" +
              "</defs>" +
              '<circle class="score-ring-bg" cx="85" cy="85" r="' + radius + '" />' +
              '<circle class="score-ring-fg" id="score-ring-circle" cx="85" cy="85" r="' + radius + '" stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + circumference.toFixed(2) + '" />' +
            "</svg>" +
            '<div class="score-ring-label">' +
              '<span class="score-percent" id="score-percent-counter">0%</span>' +
              '<span class="score-fraction">' + res.score + " / " + TOTAL_QUESTIONS + " matched</span>" +
            "</div>" +
          "</div>" +

          '<div class="tier-badge">' + tier.emoji + " " + escapeHtml(tier.title) + "</div>" +
          "<h1>" + escapeHtml(res.friendName) + " &amp; " + escapeHtml(quiz.creatorName) + "</h1>" +
          '<p class="hero-subtitle" style="margin: 8px auto 16px;">' + escapeHtml(tier.message) + "</p>" +
          '<p class="field-hint" style="margin: 0 0 18px;">Reminder: This score is just for playful fun — real friendships aren\'t measured in percentages!</p>' +

          '<div class="btn-row" style="justify-content: center;">' +
            '<button type="button" class="btn btn-primary" id="make-own-quiz-btn">Create Your Own Quiz ✨</button>' +
            '<button type="button" class="btn btn-secondary" id="play-again-btn">Play Again</button>' +
            (!quiz.fromPortableLink ? '<button type="button" class="btn btn-violet" id="view-quiz-leaderboard-btn">View Leaderboard 📊</button>' : "") +
          "</div>" +
        "</section>" +

        '<section class="card">' +
          '<div class="btn-row is-between">' +
            '<h2 style="margin-bottom: 0;">Answer Match Review</h2>' +
            '<span class="q-status is-ready">' + res.score + " Matched • " + (TOTAL_QUESTIONS - res.score) + " Different</span>" +
          "</div>" +
          '<div class="review-list">' + reviewHtml + "</div>" +
        "</section>" +
      "</div>";

    // Animate score ring and percentage counter
    requestAnimationFrame(function () {
      const circle = document.getElementById("score-ring-circle");
      if (circle) circle.style.strokeDashoffset = targetOffset.toFixed(2);
    });
    const counterEl = document.getElementById("score-percent-counter");
    if (counterEl) {
      let current = 0;
      const target = res.percentage;
      const step = Math.max(1, Math.ceil(target / 28));
      const timer = setInterval(function () {
        current = Math.min(target, current + step);
        counterEl.textContent = current + "%";
        if (current >= target) clearInterval(timer);
      }, 24);
    }

    document.getElementById("make-own-quiz-btn").addEventListener("click", function () {
      state.view = "builder";
      setUrlQuietly("");
      renderBuilder();
    });

    document.getElementById("play-again-btn").addEventListener("click", function () {
      startPlayingQuiz(quiz, false);
    });

    const lbBtn = document.getElementById("view-quiz-leaderboard-btn");
    if (lbBtn) {
      lbBtn.addEventListener("click", function () {
        openResultsRoute(quiz.id);
      });
    }
  }

  // ==================== CREATOR RESULTS DASHBOARD ====================

  async function openResultsRoute(quizId) {
    state.view = "results";
    state.resultsState.loading = true;
    state.resultsState.error = "";
    state.resultsState.expandedId = null;
    setUrlQuietly("?results=" + encodeURIComponent(quizId));
    renderResults();

    const quiz = await window.StorageService.getQuiz(quizId);
    if (!quiz) {
      state.resultsState.loading = false;
      state.resultsState.quiz = null;
      renderResults();
      return;
    }
    const responses = await window.StorageService.getResponses(quizId);
    state.resultsState.loading = false;
    state.resultsState.quiz = quiz;
    state.resultsState.responses = responses;
    renderResults();
  }

  function renderResults() {
    updateChrome();
    const rs = state.resultsState;

    if (rs.loading) {
      mainEl.innerHTML =
        '<div class="view-enter">' +
          '<section class="card" style="text-align: center; padding: 40px;">' +
            "<h2>Loading Friends' Scores...</h2>" +
            '<p class="field-hint">Fetching quiz responses.</p>' +
          "</section>" +
        "</div>";
      return;
    }

    if (!rs.quiz) {
      mainEl.innerHTML =
        '<div class="view-enter">' +
          '<section class="card">' +
            '<span class="hero-eyebrow">📊 Results Not Found</span>' +
            "<h1>We couldn't find results for this quiz.</h1>" +
            '<p class="hero-subtitle">Make sure you opened the results link on the browser where you created it, or configure Supabase cloud sync to access results from anywhere.</p>' +
            '<button type="button" class="btn btn-primary" id="results-home-btn">Create a New Quiz</button>' +
          "</section>" +
        "</div>";
      document.getElementById("results-home-btn").addEventListener("click", function () {
        state.view = "builder";
        setUrlQuietly("");
        renderBuilder();
      });
      return;
    }

    const quiz = rs.quiz;
    const responses = rs.responses.slice();
    if (rs.sortBy === "score") {
      responses.sort(function (a, b) {
        return b.percentage - a.percentage || new Date(b.createdAt) - new Date(a.createdAt);
      });
    } else {
      responses.sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    }

    const total = responses.length;
    const avg = total > 0
      ? Math.round(responses.reduce(function (sum, r) { return sum + r.percentage; }, 0) / total)
      : 0;
    const best = total > 0
      ? Math.max.apply(null, responses.map(function (r) { return r.percentage; }))
      : null;

    const shareUrl = window.StorageService.buildShareUrl(quiz);

    const rowsHtml = total === 0
      ? '<div class="sub-panel" style="text-align: center;">' +
          "<h3>No friends have played yet!</h3>" +
          '<p class="field-hint">Copy your quiz link and drop it in your group chat to start collecting playful match scores.</p>' +
          '<div class="btn-row" style="justify-content: center; margin-top: 12px;">' +
            '<button type="button" class="btn btn-primary btn-sm" id="empty-copy-share-btn">📋 Copy Friend Quiz Link</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="empty-test-play-btn">Try Quiz Yourself</button>' +
          "</div>" +
        "</div>"
      : responses.map(function (r, idx) {
          const tier = getScoreTier(r.percentage);
          const isExpanded = rs.expandedId === r.id;
          const dateLabel = r.createdAt ? new Date(r.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

          let breakdownHtml = "";
          if (isExpanded) {
            const qItems = quiz.questions.map(function (q, qIdx) {
              const fIdx = r.answers[qIdx];
              const match = fIdx === q.correctIndex;
              return (
                '<div class="review-card ' + (match ? "is-match" : "is-miss") + '">' +
                  '<div class="review-top">' +
                    "<span><strong>" + (qIdx + 1) + ".</strong> " + escapeHtml(q.text) + "</span>" +
                    '<span class="review-pill ' + (match ? "is-match" : "is-miss") + '">' + (match ? "✓ Match" : "Different") + "</span>" +
                  "</div>" +
                  '<div class="review-answers">' +
                    '<div class="review-ans-box"><small>' + escapeHtml(r.friendName) + '</small><span class="review-ans-content"><span class="review-thumb" aria-hidden="true">' + getOptionArt(q.options[fIdx] || "") + "</span><strong>" + escapeHtml(q.options[fIdx] || "—") + "</strong></span></div>" +
                    '<div class="review-ans-box"><small>' + escapeHtml(quiz.creatorName) + '</small><span class="review-ans-content"><span class="review-thumb" aria-hidden="true">' + getOptionArt(q.options[q.correctIndex] || "") + "</span><strong>" + escapeHtml(q.options[q.correctIndex] || "—") + "</strong></span></div>" +
                  "</div>" +
                "</div>"
              );
            }).join("");
            breakdownHtml = '<div class="review-list" style="margin-top: 14px;">' + qItems + "</div>";
          }

          return (
            '<div class="response-row">' +
              '<div class="response-head">' +
                "<div>" +
                  '<strong style="font-size: 1.08rem;">' + (rs.sortBy === "score" ? "#" + (idx + 1) + " " : "") + escapeHtml(r.friendName) + "</strong>" +
                  '<div class="field-hint">' + tier.emoji + " " + escapeHtml(tier.title) + (dateLabel ? " • " + escapeHtml(dateLabel) : "") + "</div>" +
                "</div>" +
                '<div class="btn-row">' +
                  '<span class="response-score-pill">' + r.percentage + "% (" + r.score + "/10)</span>" +
                  '<button type="button" class="btn btn-secondary btn-sm" data-toggle-response="' + escapeHtml(r.id) + '">' +
                    (isExpanded ? "Hide Answers" : "View Answers") +
                  "</button>" +
                "</div>" +
              "</div>" +
              breakdownHtml +
            "</div>"
          );
        }).join("");

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card">' +
          '<div class="btn-row is-between">' +
            "<div>" +
              '<span class="hero-eyebrow">📊 Creator Results Dashboard</span>' +
              '<h1 style="margin-bottom: 4px;">' + escapeHtml(quiz.creatorName) + "'s Quiz Scores</h1>" +
              '<p class="field-hint" style="margin: 0;">Lighthearted compatibility scores from friends who took your 10-question quiz.</p>' +
            "</div>" +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="results-refresh-btn">🔄 Refresh</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="results-copy-link-btn">📋 Copy Quiz Link</button>' +
            "</div>" +
          "</div>" +

          '<div class="stats-grid">' +
            '<div class="stat-tile"><div class="stat-value">' + total + '</div><div class="stat-label">Friends Played</div></div>' +
            '<div class="stat-tile"><div class="stat-value">' + (total > 0 ? avg + "%" : "—") + '</div><div class="stat-label">Average Match</div></div>' +
            '<div class="stat-tile"><div class="stat-value">' + (best !== null ? best + "%" : "—") + '</div><div class="stat-label">Top Score</div></div>' +
          "</div>" +

          (total > 1
            ? '<div class="btn-row" style="margin-bottom: 14px;">' +
                '<span class="field-hint">Sort by:</span>' +
                '<button type="button" class="nav-pill ' + (rs.sortBy === "score" ? "is-active" : "") + '" id="sort-score-btn">Highest Score</button>' +
                '<button type="button" class="nav-pill ' + (rs.sortBy === "recent" ? "is-active" : "") + '" id="sort-recent-btn">Most Recent</button>' +
              "</div>"
            : "") +

          rowsHtml +
        "</section>" +
      "</div>";

    document.getElementById("results-refresh-btn").addEventListener("click", function () {
      openResultsRoute(quiz.id);
      showToast("Scores refreshed!");
    });

    document.getElementById("results-copy-link-btn").addEventListener("click", function () {
      copyText(shareUrl, "Quiz link copied!");
    });

    const emptyCopy = document.getElementById("empty-copy-share-btn");
    if (emptyCopy) {
      emptyCopy.addEventListener("click", function () {
        copyText(shareUrl, "Quiz link copied!");
      });
    }

    const emptyPlay = document.getElementById("empty-test-play-btn");
    if (emptyPlay) {
      emptyPlay.addEventListener("click", function () {
        startPlayingQuiz(quiz, true);
      });
    }

    const sortScoreBtn = document.getElementById("sort-score-btn");
    if (sortScoreBtn) {
      sortScoreBtn.addEventListener("click", function () {
        rs.sortBy = "score";
        renderResults();
      });
    }

    const sortRecentBtn = document.getElementById("sort-recent-btn");
    if (sortRecentBtn) {
      sortRecentBtn.addEventListener("click", function () {
        rs.sortBy = "recent";
        renderResults();
      });
    }

    mainEl.querySelectorAll("[data-toggle-response]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.dataset.toggleResponse;
        rs.expandedId = rs.expandedId === id ? null : id;
        renderResults();
      });
    });
  }

  // ==================== MY QUIZZES VIEW ====================

  function renderMyQuizzes() {
    updateChrome();
    const list = window.StorageService.getMyQuizzes();

    const itemsHtml = list.length === 0
      ? '<div class="sub-panel" style="text-align: center;">' +
          "<h3>No quizzes created in this browser yet!</h3>" +
          '<p class="field-hint">Build your first 10-question quiz to get a shareable link and track friends\' scores.</p>' +
          '<button type="button" class="btn btn-primary" id="my-quizzes-create-btn">Create a Quiz ✨</button>' +
        "</div>"
      : list.map(function (entry) {
          const q = entry.quiz;
          const dateLabel = q.createdAt ? new Date(q.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
          return (
            '<div class="quiz-list-item">' +
              "<div>" +
                '<strong style="font-size: 1.08rem;">' + escapeHtml(q.creatorName) + "'s 10-Question Quiz</strong>" +
                '<div class="field-hint">ID: <code>' + escapeHtml(q.id) + "</code>" + (dateLabel ? " • Created " + escapeHtml(dateLabel) : "") + (entry.localResponseCount > 0 ? " • " + entry.localResponseCount + " saved response" + (entry.localResponseCount === 1 ? "" : "s") : "") + "</div>" +
              "</div>" +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-teal btn-sm" data-my-results="' + escapeHtml(q.id) + '">📊 Results</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-my-copy="' + escapeHtml(q.id) + '">📋 Copy Link</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-my-play="' + escapeHtml(q.id) + '">Open Quiz</button>' +
              "</div>" +
            "</div>"
          );
        }).join("");

    mainEl.innerHTML =
      '<div class="view-enter">' +
        '<section class="card">' +
          '<span class="hero-eyebrow">🗂️ Saved Quizzes</span>' +
          "<h1>My Created Quizzes</h1>" +
          '<p class="hero-subtitle">Quickly open your results dashboard or re-copy your quiz link anytime — even after refreshing the page.</p>' +
          itemsHtml +
        "</section>" +
      "</div>";

    const createBtn = document.getElementById("my-quizzes-create-btn");
    if (createBtn) {
      createBtn.addEventListener("click", function () {
        state.view = "builder";
        setUrlQuietly("");
        renderBuilder();
      });
    }

    mainEl.querySelectorAll("[data-my-results]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openResultsRoute(btn.dataset.myResults);
      });
    });

    mainEl.querySelectorAll("[data-my-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const match = list.find(function (e) { return e.quiz.id === btn.dataset.myCopy; });
        if (match) {
          copyText(window.StorageService.buildShareUrl(match.quiz), "Quiz link copied!");
        }
      });
    });

    mainEl.querySelectorAll("[data-my-play]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const match = list.find(function (e) { return e.quiz.id === btn.dataset.myPlay; });
        if (match) {
          startPlayingQuiz(match.quiz, true);
        }
      });
    });
  }

  // ==================== INITIAL ROUTING ====================

  async function routeFromLocation() {
    updateChrome();
    const params = new URLSearchParams(window.location.search);
    const quizId = params.get("quiz");
    const resultsId = params.get("results");

    if (resultsId) {
      await openResultsRoute(resultsId);
      return;
    }

    if (quizId || (window.location.hash && window.location.hash.includes("p="))) {
      mainEl.innerHTML =
        '<div class="view-enter"><section class="card" style="text-align:center;padding:40px;"><h2>Loading Quiz...</h2></section></div>';
      const quiz = await window.StorageService.getQuiz(quizId, window.location.hash);
      if (quiz) {
        startPlayingQuiz(quiz, false);
      } else {
        renderPlayNotFound(quizId);
      }
      return;
    }

    state.view = "builder";
    renderBuilder();
  }

  navCreateBtn.addEventListener("click", function () {
    state.view = "builder";
    setUrlQuietly("");
    renderBuilder();
  });

  navMyQuizzesBtn.addEventListener("click", function () {
    state.view = "my-quizzes";
    setUrlQuietly("");
    renderMyQuizzes();
  });

  brandHomeLink.addEventListener("click", function (e) {
    e.preventDefault();
    state.view = "builder";
    setUrlQuietly("");
    renderBuilder();
  });

  window.addEventListener("popstate", function () {
    routeFromLocation();
  });

  routeFromLocation();
})();
