(function () {
  const LANG_STORAGE_KEY = "arg_game_lang_v1";
  const SUPPORTED_LANGS = ["ja", "zh"];
  const listeners = [];

  function getSavedLang() {
    try {
      const val = localStorage.getItem(LANG_STORAGE_KEY);
      if (SUPPORTED_LANGS.includes(val)) {
        return val;
      }
    } catch (e) {
      // 隐私模式等情况下忽略存储异常
    }
    return "ja";
  }

  let currentLang = getSavedLang();

  function setSavedLang(lang) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (e) {
      // 忽略存储异常
    }
  }

  function applyDomTranslations(lang) {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "ja";

    // 1. 切换带 data-lang="ja" / data-lang="zh" 的元素
    document.querySelectorAll("[data-lang]").forEach((el) => {
      const targetLang = el.getAttribute("data-lang");
      if (targetLang === lang) {
        if (el.dataset.prevDisplay !== undefined) {
          el.style.display = el.dataset.prevDisplay;
        } else {
          el.style.removeProperty("display");
        }
      } else {
        if (el.dataset.prevDisplay === undefined) {
          const computed = window.getComputedStyle(el).display;
          el.dataset.prevDisplay = computed === "none" ? "" : computed;
        }
        el.style.display = "none";
      }
    });

    // 2. 切换带 data-ja / data-zh 的文本节点或元素
    document.querySelectorAll("[data-ja][data-zh]").forEach((el) => {
      const nextText = lang === "zh" ? el.getAttribute("data-zh") : el.getAttribute("data-ja");
      if (el.getAttribute("data-html") === "true") {
        el.innerHTML = nextText;
      } else {
        el.textContent = nextText;
      }
    });

    // 3. 切换 placeholder / title
    document.querySelectorAll("[data-placeholder-ja][data-placeholder-zh]").forEach((el) => {
      el.setAttribute(
        "placeholder",
        lang === "zh" ? el.getAttribute("data-placeholder-zh") : el.getAttribute("data-placeholder-ja")
      );
    });

    document.querySelectorAll("[data-title-ja][data-title-zh]").forEach((el) => {
      el.setAttribute(
        "title",
        lang === "zh" ? el.getAttribute("data-title-zh") : el.getAttribute("data-title-ja")
      );
    });

    // 4. 更新右上角切换按钮状态
    const btnJa = document.getElementById("arg-lang-btn-ja");
    const btnZh = document.getElementById("arg-lang-btn-zh");
    if (btnJa && btnZh) {
      btnJa.classList.toggle("active", lang === "ja");
      btnZh.classList.toggle("active", lang === "zh");
    }
  }

  function injectSwitcherBar() {
    if (document.getElementById("arg-lang-switcher")) return;

    const style = document.createElement("style");
    style.id = "arg-lang-switcher-style";
    style.textContent = `
      #arg-lang-switcher {
        position: fixed;
        top: 10px;
        right: 12px;
        z-index: 9999;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: rgba(15, 23, 42, 0.9);
        color: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.55);
        border-radius: 6px;
        padding: 4px 6px;
        font-family: "Meiryo", "Hiragino Kaku Gothic ProN", "Microsoft YaHei", sans-serif;
        font-size: 11px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      }
      #arg-lang-switcher .arg-lang-label {
        color: #cbd5e1;
        padding: 0 4px 0 2px;
        user-select: none;
      }
      #arg-lang-switcher button {
        border: 1px solid transparent;
        background: transparent;
        color: #cbd5e1;
        padding: 2px 7px;
        border-radius: 4px;
        font-size: 11px;
        font-family: inherit;
        cursor: pointer;
        line-height: 1.4;
      }
      #arg-lang-switcher button:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #ffffff;
      }
      #arg-lang-switcher button.active {
        background: #2563eb;
        color: #ffffff;
        border-color: #60a5fa;
        font-weight: bold;
      }
      @media print {
        #arg-lang-switcher { display: none !important; }
      }
    `;
    document.head.appendChild(style);

    const bar = document.createElement("div");
    bar.id = "arg-lang-switcher";
    bar.setAttribute("aria-label", "Language Switcher");
    bar.innerHTML = `
      <span class="arg-lang-label">LANG</span>
      <button type="button" id="arg-lang-btn-ja">日本語</button>
      <button type="button" id="arg-lang-btn-zh">简体中文</button>
    `;

    document.body.appendChild(bar);

    document.getElementById("arg-lang-btn-ja").addEventListener("click", () => {
      setLang("ja");
    });
    document.getElementById("arg-lang-btn-zh").addEventListener("click", () => {
      setLang("zh");
    });
  }

  function setLang(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    currentLang = lang;
    setSavedLang(lang);
    applyDomTranslations(lang);
    listeners.forEach((fn) => {
      try {
        fn(lang);
      } catch (e) {
        // 忽略单个监听器的异常
      }
    });
  }

  function getLang() {
    return currentLang;
  }

  function onLangChange(fn) {
    if (typeof fn === "function") {
      listeners.push(fn);
    }
  }

  // 监听其他标签页中的语言变化
  window.addEventListener("storage", (event) => {
    if (event.key === LANG_STORAGE_KEY && SUPPORTED_LANGS.includes(event.newValue)) {
      currentLang = event.newValue;
      applyDomTranslations(currentLang);
      listeners.forEach((fn) => {
        try {
          fn(currentLang);
        } catch (e) {
          // 忽略异常
        }
      });
    }
  });

  function init() {
    injectSwitcherBar();
    applyDomTranslations(currentLang);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.ArgI18n = {
    getLang,
    setLang,
    onLangChange,
    applyDomTranslations
  };
})();
