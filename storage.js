(function () {
  const QUIZZES_KEY = "fmbf_quizzes_v1";
  const RESPONSES_KEY = "fmbf_responses_v1";
  const MY_QUIZZES_KEY = "fmbf_my_quizzes_v1";
  const DRAFT_KEY = "fmbf_builder_draft_v2";

  function getConfig() {
    const cfg = window.APP_CONFIG || {};
    const url = (cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const key = (cfg.SUPABASE_ANON_KEY || "").trim();
    return {
      url,
      key,
      isCloud: Boolean(url && key)
    };
  }

  function safeReadJSON(storageKey, fallback) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteJSON(storageKey, value) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function generateId(length) {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let out = "";
    const bytes = new Uint8Array(length);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
      for (let i = 0; i < length; i++) {
        out += chars[bytes[i] % chars.length];
      }
    } else {
      for (let i = 0; i < length; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
      }
    }
    return out;
  }

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromBase64Url(b64) {
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function encodeQuizPayload(quiz) {
    const compact = {
      i: quiz.id,
      c: quiz.creatorName,
      q: quiz.questions.map(function (q) {
        return [q.text, q.options, q.correctIndex];
      })
    };
    return toBase64Url(JSON.stringify(compact));
  }

  function decodeQuizPayload(hashStr) {
    try {
      if (!hashStr || !hashStr.includes("p=")) return null;
      const params = new URLSearchParams(hashStr.replace(/^#/, ""));
      const encoded = params.get("p");
      if (!encoded) return null;
      const parsed = JSON.parse(fromBase64Url(encoded));
      if (!parsed || !parsed.i || !parsed.c || !Array.isArray(parsed.q) || parsed.q.length !== 10) {
        return null;
      }
      const questions = parsed.q.map(function (item) {
        if (!Array.isArray(item) || item.length !== 3) return null;
        return {
          text: String(item[0] || ""),
          options: Array.isArray(item[1]) ? item[1].map(String) : [],
          correctIndex: Number(item[2])
        };
      });
      if (questions.some(function (q) { return !q || !q.text || q.options.length < 2 || q.options.length > 4; })) {
        return null;
      }
      return {
        id: String(parsed.i),
        creatorName: String(parsed.c),
        questions: questions,
        createdAt: new Date().toISOString(),
        fromPortableLink: true
      };
    } catch (_) {
      return null;
    }
  }

  function getBaseUrl() {
    return window.location.href.split("?")[0].split("#")[0];
  }

  function buildShareUrl(quiz) {
    const base = getBaseUrl();
    const cfg = getConfig();
    if (cfg.isCloud) {
      return base + "?quiz=" + encodeURIComponent(quiz.id);
    }
    return base + "?quiz=" + encodeURIComponent(quiz.id) + "#p=" + encodeQuizPayload(quiz);
  }

  function buildResultsUrl(quiz) {
    const base = getBaseUrl();
    return base + "?results=" + encodeURIComponent(quiz.id);
  }

  async function supabaseFetch(path, options) {
    const cfg = getConfig();
    const headers = Object.assign(
      {
        apikey: cfg.key,
        Authorization: "Bearer " + cfg.key,
        "Content-Type": "application/json"
      },
      (options && options.headers) || {}
    );
    const res = await fetch(cfg.url + "/rest/v1/" + path, Object.assign({}, options, { headers: headers }));
    if (!res.ok) {
      const text = await res.text();
      throw new Error("Backend error (" + res.status + "): " + text);
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return res.json();
    }
    return null;
  }

  function saveQuizLocally(quiz) {
    const quizzes = safeReadJSON(QUIZZES_KEY, {});
    quizzes[quiz.id] = quiz;
    safeWriteJSON(QUIZZES_KEY, quizzes);

    const mine = safeReadJSON(MY_QUIZZES_KEY, []);
    if (!mine.includes(quiz.id)) {
      mine.unshift(quiz.id);
      safeWriteJSON(MY_QUIZZES_KEY, mine);
    }
  }

  async function createQuiz(quizInput) {
    const quiz = {
      id: quizInput.id || generateId(8),
      creatorName: quizInput.creatorName.trim(),
      creatorKey: quizInput.creatorKey || generateId(12),
      questions: quizInput.questions.map(function (q) {
        return {
          text: q.text.trim(),
          options: q.options.map(function (opt) { return opt.trim(); }),
          correctIndex: q.correctIndex
        };
      }),
      createdAt: new Date().toISOString()
    };

    saveQuizLocally(quiz);

    const cfg = getConfig();
    let syncedCloud = false;
    let cloudError = null;
    if (cfg.isCloud) {
      try {
        await supabaseFetch("quizzes", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            id: quiz.id,
            creator_name: quiz.creatorName,
            creator_key: quiz.creatorKey,
            questions: quiz.questions,
            created_at: quiz.createdAt
          })
        });
        syncedCloud = true;
      } catch (err) {
        cloudError = err.message;
      }
    }

    return {
      quiz: quiz,
      syncedCloud: syncedCloud,
      cloudError: cloudError
    };
  }

  async function getQuiz(quizId, hashStr) {
    const cfg = getConfig();
    if (cfg.isCloud && quizId) {
      try {
        const rows = await supabaseFetch(
          "quizzes?id=eq." + encodeURIComponent(quizId) + "&select=id,creator_name,creator_key,questions,created_at"
        );
        if (Array.isArray(rows) && rows.length > 0) {
          const row = rows[0];
          const quiz = {
            id: row.id,
            creatorName: row.creator_name,
            creatorKey: row.creator_key,
            questions: row.questions,
            createdAt: row.created_at
          };
          // Cache locally for faster reload
          const quizzes = safeReadJSON(QUIZZES_KEY, {});
          quizzes[quiz.id] = quiz;
          safeWriteJSON(QUIZZES_KEY, quizzes);
          return quiz;
        }
      } catch (_) {
        // Fallback to local cache below
      }
    }

    const quizzes = safeReadJSON(QUIZZES_KEY, {});
    if (quizId && quizzes[quizId]) {
      return quizzes[quizId];
    }

    const fromHash = decodeQuizPayload(hashStr || window.location.hash);
    if (fromHash && (!quizId || fromHash.id === quizId)) {
      return fromHash;
    }

    return null;
  }

  async function submitResponse(quiz, friendName, answers) {
    let score = 0;
    quiz.questions.forEach(function (q, idx) {
      if (answers[idx] === q.correctIndex) {
        score += 1;
      }
    });
    const percentage = Math.round((score / quiz.questions.length) * 100);

    const responseObj = {
      id: generateId(10),
      quizId: quiz.id,
      friendName: friendName.trim(),
      answers: answers.slice(),
      score: score,
      percentage: percentage,
      createdAt: new Date().toISOString()
    };

    const allResponses = safeReadJSON(RESPONSES_KEY, {});
    const list = Array.isArray(allResponses[quiz.id]) ? allResponses[quiz.id] : [];
    list.unshift(responseObj);
    allResponses[quiz.id] = list;
    safeWriteJSON(RESPONSES_KEY, allResponses);

    const cfg = getConfig();
    let syncedCloud = false;
    let cloudError = null;
    if (cfg.isCloud && !quiz.fromPortableLink) {
      try {
        await supabaseFetch("responses", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            quiz_id: quiz.id,
            friend_name: responseObj.friendName,
            answers: responseObj.answers,
            score: responseObj.score,
            percentage: responseObj.percentage,
            created_at: responseObj.createdAt
          })
        });
        syncedCloud = true;
      } catch (err) {
        cloudError = err.message;
      }
    }

    return {
      response: responseObj,
      syncedCloud: syncedCloud,
      cloudError: cloudError
    };
  }

  async function getResponses(quizId) {
    const allLocal = safeReadJSON(RESPONSES_KEY, {});
    const localList = Array.isArray(allLocal[quizId]) ? allLocal[quizId] : [];
    const cfg = getConfig();

    if (cfg.isCloud) {
      try {
        const rows = await supabaseFetch(
          "responses?quiz_id=eq." + encodeURIComponent(quizId) + "&select=id,quiz_id,friend_name,answers,score,percentage,created_at&order=created_at.desc"
        );
        if (Array.isArray(rows)) {
          return rows.map(function (r) {
            return {
              id: r.id,
              quizId: r.quiz_id,
              friendName: r.friend_name,
              answers: r.answers,
              score: r.score,
              percentage: r.percentage,
              createdAt: r.created_at
            };
          });
        }
      } catch (_) {
        // Fallback to local responses
      }
    }

    return localList;
  }

  function getMyQuizzes() {
    const quizzes = safeReadJSON(QUIZZES_KEY, {});
    const mineIds = safeReadJSON(MY_QUIZZES_KEY, []);
    const allResponses = safeReadJSON(RESPONSES_KEY, {});
    return mineIds
      .map(function (id) {
        const q = quizzes[id];
        if (!q) return null;
        const resp = Array.isArray(allResponses[id]) ? allResponses[id] : [];
        return {
          quiz: q,
          localResponseCount: resp.length
        };
      })
      .filter(Boolean);
  }

  function saveDraft(draft) {
    safeWriteJSON(DRAFT_KEY, draft);
  }

  function loadDraft() {
    return safeReadJSON(DRAFT_KEY, null);
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch (_) {
      // ignore
    }
  }

  window.StorageService = {
    getConfig: getConfig,
    createQuiz: createQuiz,
    getQuiz: getQuiz,
    submitResponse: submitResponse,
    getResponses: getResponses,
    getMyQuizzes: getMyQuizzes,
    buildShareUrl: buildShareUrl,
    buildResultsUrl: buildResultsUrl,
    saveDraft: saveDraft,
    loadDraft: loadDraft,
    clearDraft: clearDraft
  };
})();
