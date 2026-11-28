// 共用頁首、上下頁和頁尾。新增頁面只要加進 PAGES。
const PAGES = [
  ["index.html", "🏠", "首頁", "home"],
  ["parts.html", "🧩", "零件區", "parts"],
  ["types.html", "⚔️", "陀螺類型", "types"],
  ["assemble.html", "🔧", "組裝區", "assemble"],
  ["launch.html", "🎬", "發射與轉法", "launch"],
  ["battle.html", "🏆", "戰鬥規則區", "battle"],
  ["worksheet.html", "📝", "實驗學習單", "worksheet"],
  ["shop.html", "🛒", "購物清單", "shop"],
];

(function () {
  const page = document.body.dataset.page;
  const top = document.getElementById("top");
  if (top) {
    top.innerHTML = `<div class="wrap">
      <a class="logo" href="index.html">🌀 陀螺實驗室</a>
      <nav class="nav">${PAGES.slice(1)
        .map(([href, emoji, name, key]) => `<a href="${href}" class="${key === page ? "on" : ""}">${emoji} ${name}</a>`)
        .join("")}</nav>
    </div>`;
  }

  const i = PAGES.findIndex((p) => p[3] === page);
  const pager = document.getElementById("pager");
  if (pager && i >= 0) {
    const prev = PAGES[i - 1];
    const next = PAGES[i + 1];
    pager.innerHTML =
      (prev ? `<a href="${prev[0]}">← ${prev[1]} ${prev[2]}</a>` : "<span></span>") +
      (next ? `<a href="${next[0]}">${next[1]} ${next[2]} →</a>` : "<span></span>");
  }

  const footer = document.querySelector("footer");
  if (footer && !footer.innerHTML.trim()) {
    footer.innerHTML = `🌀 陀螺實驗室・給孩子和大人一起動手做<br>
      資料參考：<a href="https://www.takaratomyasia.com/documents/beybladex/1705650582_Beyblade%20X_Start%20Dash%20Guide.pdf" target="_blank" rel="noopener">Takara Tomy《Beyblade X Start Dash Guide》</a>・動畫和插圖為本站自製的示意圖・照片和影片來自 Wikimedia Commons（作者與授權見各圖說明和<a href="index.html">首頁</a>）<br>
      BEYBLADE® 是 Takara Tomy 的商標，本站為個人製作的教學網站，與 Takara Tomy 無關。`;
  }
})();

// ===== 朗讀：段落旁的 🔊 念整段，右下角「點讀」打開後點哪句念哪句 =====
// 有些頁面的內容是後面的程式才畫出來，所以等整頁載入完再加按鈕。
document.addEventListener("DOMContentLoaded", function () {
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    // LINE、Facebook 等 App 內建的瀏覽器常常不能朗讀：告訴大人怎麼改用一般瀏覽器
    const tip = document.createElement("div");
    tip.className = "tts-bar";
    tip.innerHTML = `<button type="button" class="tts-point">🔇 為什麼不能朗讀？</button>`;
    tip.querySelector("button").onclick = () =>
      alert("這個瀏覽器不支援朗讀。\n\n如果是在 LINE 或 Facebook 裡打開的，請按右上角的選單，選「用預設瀏覽器開啟」或「在 Safari／Chrome 中開啟」，就可以用朗讀功能了。");
    document.body.appendChild(tip);
    return;
  }

  const RATES = [
    [0.75, "🐢 慢慢念"],
    [0.95, "🐇 正常"],
  ];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 不能存也沒關係 */ } },
  };
  let rateIdx = store.get("tts-rate") === "1" ? 1 : 0;
  let pointMode = false;
  let queue = [];
  let reading = null;
  let voice = null;

  function pickVoice() {
    const vs = synth.getVoices();
    const by = (re) => vs.find((v) => re.test(v.lang.replace("_", "-")));
    voice = by(/^zh-TW/i) || by(/^cmn.*TW/i) || by(/^zh-Hant/i) || by(/^zh-CN/i) || by(/^cmn/i) || by(/^zh(?!-HK)/i) || null;
  }
  pickVoice();
  if (synth.addEventListener) synth.addEventListener("voiceschanged", pickVoice);

  // 把畫面上的文字整理成好念的句子。
  // 不用 \p{...} 和 (?<=) 這類新寫法，舊版 iPhone Safari 會讀不懂整個檔案。
  function clean(text) {
    return text
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[←-⇿⌀-⏿☀-➿⬀-⯿️‍⃣]/g, " ")
      .replace(/([A-Z]{1,3})-(\d)/g, "$1 $2")
      .replace(/(\d)-(\d)/g, "$1 $2")
      .replace(/[｜|]/g, "，")
      .replace(/\s+/g, " ")
      .trim();
  }

  function readableText(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll("button, select, input, svg, canvas, video, script, style, nav, .controls, .screen, .tts-btn, .print-bar, .pager, h2 > .n, .art p").forEach((x) => x.remove());
    c.querySelectorAll("td, th").forEach((x) => x.append("，"));
    // 圖說只念粗體的說明，不念作者和授權
    c.querySelectorAll("figcaption").forEach((f) => {
      const b = f.querySelector("b");
      f.textContent = b ? b.textContent : "";
    });
    c.querySelectorAll("li, p, h1, h2, h3, tr, figcaption, .step, .card").forEach((x) => x.append("。"));
    const holder = document.createElement("div");
    holder.style.cssText = "position:absolute;left:-9999px;top:0;width:600px";
    holder.appendChild(c);
    document.body.appendChild(holder);
    const t = c.innerText;
    holder.remove();
    return clean(t).replace(/([。！？])[\s。]+/g, "$1").replace(/^[\s。，]+/, "");
  }

  function chunks(text) {
    const out = [];
    text.replace(/([。！？!?；][」』）]?)/g, "$1\n").split("\n").forEach((s) => {
      s = s.trim();
      while (s.length > 80) {
        const cut = s.lastIndexOf("，", 80);
        const at = cut > 20 ? cut + 1 : 80;
        out.push(s.slice(0, at));
        s = s.slice(at);
      }
      if (s && /[0-9A-Za-z㐀-鿿]/.test(s)) out.push(s);
    });
    return out;
  }

  function mark(el) {
    if (reading) reading.classList.remove("tts-reading");
    reading = el;
    if (el) el.classList.add("tts-reading");
    stopBtn.hidden = !el;
  }

  function stop() {
    queue = [];
    synth.cancel();
    mark(null);
  }

  function next() {
    const s = queue.shift();
    if (!s) {
      mark(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(s);
    u.lang = voice ? voice.lang : "zh-TW";
    if (voice) u.voice = voice;
    u.rate = RATES[rateIdx][0];
    u.onend = next;
    u.onerror = (e) => {
      if (e.error !== "interrupted" && e.error !== "canceled") next();
    };
    synth.speak(u);
  }

  function speak(text, el) {
    stop();
    queue = chunks(text);
    if (!queue.length) return;
    mark(el);
    // 有些瀏覽器 cancel 之後馬上 speak 會沒聲音，稍等一下
    setTimeout(next, 60);
  }

  // 右下角的朗讀工具列
  const bar = document.createElement("div");
  bar.className = "tts-bar";
  bar.innerHTML = `
    <button type="button" class="tts-point" aria-pressed="false">👆 點讀：關</button>
    <button type="button" class="tts-rate"></button>
    <button type="button" class="tts-stop" hidden>⏹ 停</button>`;
  document.body.appendChild(bar);
  const pointBtn = bar.querySelector(".tts-point");
  const rateBtn = bar.querySelector(".tts-rate");
  const stopBtn = bar.querySelector(".tts-stop");
  rateBtn.textContent = RATES[rateIdx][1];

  pointBtn.onclick = () => {
    pointMode = !pointMode;
    document.body.classList.toggle("tts-point-on", pointMode);
    pointBtn.setAttribute("aria-pressed", String(pointMode));
    pointBtn.textContent = pointMode ? "👆 點讀：開" : "👆 點讀：關";
    if (pointMode) speak("點讀打開了。點一下文字，我就念給你聽。", null);
    else stop();
  };
  rateBtn.onclick = () => {
    rateIdx = (rateIdx + 1) % RATES.length;
    rateBtn.textContent = RATES[rateIdx][1];
    store.set("tts-rate", String(rateIdx));
  };
  stopBtn.onclick = stop;

  // 段落標題旁的 🔊：念整段
  function addBtn(heading, getText, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tts-btn";
    b.textContent = "🔊";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.onclick = (e) => {
      e.stopPropagation();
      if (reading && b.closest(".tts-reading") === reading) stop();
      else {
        const [text, el] = getText();
        speak(text, el);
      }
    };
    heading.appendChild(b);
  }

  document.querySelectorAll(".lesson-top h1, .hero h1").forEach((h) => {
    const box = h.closest(".lesson-top, .hero");
    addBtn(h, () => [readableText(box), box], "念這頁的介紹");
  });
  document.querySelectorAll("main h2").forEach((h) => {
    // 有的 .section 只包住標題，內容在外層的 .type-sec
    let box = h.closest(".section");
    if (!box || box.children.length === 1) box = h.closest(".type-sec") || box;
    if (!box) return;
    addBtn(h, () => [readableText(box), box], "念這一段");
  });

  // 點讀模式：點哪句念哪句
  const BLOCK = "li, p, td, th, h1, h2, h3, figcaption, .question, .step, .toc-card, .ex, .finish, .part, .note";
  document.addEventListener(
    "click",
    (e) => {
      if (!pointMode) return;
      const t = e.target;
      if (t.closest(".tts-bar, .top, .pager, button, input, select, textarea, label, summary, canvas, video, .screen, .controls")) return;
      const el = t.closest(BLOCK);
      if (!el || !el.closest("main")) return;
      e.preventDefault();
      speak(readableText(el), el);
    },
    true
  );

  window.addEventListener("pagehide", stop);
});
