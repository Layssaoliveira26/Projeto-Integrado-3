(() => {
  const STAGE_WIDTH = 1920;
  const STAGE_HEIGHT = 1080;
  const STORAGE_SLIDE_KEY = "metria_stage_slide_v1";
  const STORAGE_DEMO_KEY = "metria_stage_demo_done_v1";
  const STORAGE_VIEW_PREFIX = "metria_stage_view_v1_";

  const FULL_CROP = { x0: 0, y0: 0, x1: 1, y1: 1 };

  const stageEl = document.getElementById("stage");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const chapterButtons = Array.from(document.querySelectorAll("[data-start]"));
  const counterEl = document.getElementById("slide-counter");
  const progressFillEl = document.getElementById("progress-fill");
  const btnFullscreen = document.getElementById("btn-fullscreen");

  const demoItems = Array.from(document.querySelectorAll("#demo-checklist .demo-item"));
  const demoProgressEl = document.getElementById("demo-progress-label");

  let currentSlide = 0;
  let currentMode = "focus";
  let demoDoneCount = 0;
  let stageScale = 1;

  const cropCanvas = document.createElement("canvas");
  const cropCtx = cropCanvas.getContext("2d", { willReadFrequently: true });

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : raw;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      // Ignora erro de armazenamento em contextos restritos
    }
  }

  function loadPanelView(key) {
    const raw = readStorage(STORAGE_VIEW_PREFIX + key, null);
    const defaults = { zoom: 1, panX: 0, panY: 0, fill: false, crop: { ...FULL_CROP } };
    if (!raw) return defaults;
    try {
      const parsed = JSON.parse(raw);
      return {
        zoom: typeof parsed.zoom === "number" && parsed.zoom >= 1 && parsed.zoom <= 5 ? parsed.zoom : 1,
        panX: typeof parsed.panX === "number" && Number.isFinite(parsed.panX) ? parsed.panX : 0,
        panY: typeof parsed.panY === "number" && Number.isFinite(parsed.panY) ? parsed.panY : 0,
        fill: Boolean(parsed.fill),
        crop: { ...FULL_CROP },
      };
    } catch {
      return defaults;
    }
  }

  function savePanelView(key) {
    const { zoom, panX, panY, fill } = panels[key].view;
    writeStorage(
      STORAGE_VIEW_PREFIX + key,
      JSON.stringify({ zoom, panX, panY, fill })
    );
  }

  const panels = {
    app: {
      stage: document.getElementById("app-capture-stage"),
      video: document.getElementById("app-video"),
      connectBtn: document.getElementById("btn-connect-app"),
      titleEl: document.getElementById("app-placeholder-title"),
      subEl: document.getElementById("app-placeholder-sub"),
      fillBtn: document.querySelector('#app-capture-stage [data-action="fill"]'),
      defaultTitle: "Espelhar janela do App",
      defaultSub: "Selecione a janela do scrcpy ou do emulador Android.",
      fallbackTitle: "Prévia estática do App",
      fallbackSub: "Captura indisponível ou cancelada.",
      stream: null,
      autoCropTimer: null,
      view: loadPanelView("app"),
    },
    terminal: {
      stage: document.getElementById("terminal-capture-stage"),
      video: document.getElementById("terminal-video"),
      connectBtn: document.getElementById("btn-connect-terminal"),
      titleEl: document.getElementById("terminal-placeholder-title"),
      subEl: document.getElementById("terminal-placeholder-sub"),
      fillBtn: document.querySelector('#terminal-capture-stage [data-action="fill"]'),
      defaultTitle: "Conectar janela do Terminal",
      defaultSub: "Mostre os logs HTTP em tempo real durante a demonstração.",
      fallbackTitle: "Terminal desconectado",
      fallbackSub: "Captura cancelada ou indisponível no momento.",
      stream: null,
      autoCropTimer: null,
      view: loadPanelView("terminal"),
    },
  };

  function syncFillButton(key) {
    const p = panels[key];
    if (p.fillBtn) {
      p.fillBtn.textContent = p.view.fill ? "Ajustar" : "Preencher";
    }
  }

  function fitStage() {
    const scaleX = window.innerWidth / STAGE_WIDTH;
    const scaleY = window.innerHeight / STAGE_HEIGHT;
    stageScale = Math.min(scaleX, scaleY) || 1;
    stageEl.style.transform = `scale(${stageScale})`;
  }

  function setMode(mode) {
    if (!["focus", "split", "demo"].includes(mode)) return;
    currentMode = mode;
    stageEl.setAttribute("data-mode", mode);
  }

  function goToSlide(index, { syncMode = true } = {}) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    currentSlide = clamped;

    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === clamped);
    });

    const chapter = chapterButtons.filter(button => Number(button.dataset.start) <= clamped).pop();
    chapterButtons.forEach(button => {
      button.classList.toggle("is-active", button === chapter);
      if (button === chapter) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });

    const total = slides.length;
    const numStr = String(clamped + 1).padStart(2, "0");
    const totalStr = String(total).padStart(2, "0");
    counterEl.textContent = `${numStr} / ${totalStr}`;
    progressFillEl.style.width = `${((clamped + 1) / total) * 100}%`;

    if (syncMode) {
      const preferredMode = slides[clamped].dataset.mode || "split";
      setMode(preferredMode);
    }

    writeStorage(STORAGE_SLIDE_KEY, clamped);
  }

  function renderChecklist() {
    const total = demoItems.length;
    demoDoneCount = Math.max(0, Math.min(total, demoDoneCount));

    demoItems.forEach((item, idx) => {
      const isDone = idx < demoDoneCount;
      const isCurrent = idx === demoDoneCount && demoDoneCount < total;
      item.classList.toggle("is-done", isDone);
      item.classList.toggle("is-current", isCurrent);
    });

    if (demoProgressEl) {
      demoProgressEl.textContent = `${demoDoneCount} / ${total}`;
    }

    writeStorage(STORAGE_DEMO_KEY, demoDoneCount);
  }

  function advanceChecklist(delta) {
    demoDoneCount = Math.max(0, Math.min(demoItems.length, demoDoneCount + delta));
    renderChecklist();
  }

  function layoutVideo(key) {
    const p = panels[key];
    const v = p.video;
    if (!p.stream || !v.videoWidth || !v.videoHeight) return;

    const cw = p.stage.clientWidth;
    const ch = p.stage.clientHeight;
    if (!cw || !ch) return;

    const vw = v.videoWidth;
    const vh = v.videoHeight;
    const { x0, y0, x1, y1 } = p.view.crop;
    const bw = Math.max(1, (x1 - x0) * vw);
    const bh = Math.max(1, (y1 - y0) * vh);
    const base = p.view.fill ? Math.max(cw / bw, ch / bh) : Math.min(cw / bw, ch / bh);
    const s = base * p.view.zoom;
    const cx = ((x0 + x1) / 2) * vw;
    const cy = ((y0 + y1) / 2) * vh;
    const tx = cw / 2 - cx * s + p.view.panX;
    const ty = ch / 2 - cy * s + p.view.panY;

    v.style.width = `${vw}px`;
    v.style.height = `${vh}px`;
    v.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  }

  function detectContentBox(video) {
    try {
      if (!cropCtx || !video.videoWidth || !video.videoHeight) {
        return { ...FULL_CROP };
      }

      const W = 240;
      const H = Math.max(1, Math.round((W * video.videoHeight) / video.videoWidth));
      cropCanvas.width = W;
      cropCanvas.height = H;
      cropCtx.drawImage(video, 0, 0, W, H);
      const data = cropCtx.getImageData(0, 0, W, H).data;

      const rowCounts = new Uint16Array(H);
      const colCounts = new Uint16Array(W);

      for (let y = 0; y < H; y++) {
        const rowOffset = y * W;
        for (let x = 0; x < W; x++) {
          const i = (rowOffset + x) * 4;
          const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          if (lum > 28) {
            rowCounts[y]++;
            colCounts[x]++;
          }
        }
      }

      const minRowPixels = W * 0.02;
      const minColPixels = H * 0.02;

      let y0 = -1;
      let y1 = -1;
      for (let y = 0; y < H; y++) {
        if (rowCounts[y] > minRowPixels) {
          if (y0 === -1) y0 = y;
          y1 = y + 1;
        }
      }

      let x0 = -1;
      let x1 = -1;
      for (let x = 0; x < W; x++) {
        if (colCounts[x] > minColPixels) {
          if (x0 === -1) x0 = x;
          x1 = x + 1;
        }
      }

      if (x0 === -1 || y0 === -1 || x1 <= x0 || y1 <= y0) {
        return { ...FULL_CROP };
      }

      const areaRatio = ((x1 - x0) * (y1 - y0)) / (W * H);
      if (areaRatio < 0.15) {
        return { ...FULL_CROP };
      }

      const padX = 1 / W;
      const padY = 1 / H;
      const nx0 = Math.min(0.95, x0 / W + padX);
      const ny0 = Math.min(0.95, y0 / H + padY);
      const nx1 = Math.max(nx0 + 0.05, x1 / W - padX);
      const ny1 = Math.max(ny0 + 0.05, y1 / H - padY);

      return { x0: nx0, y0: ny0, x1: nx1, y1: ny1 };
    } catch {
      return { ...FULL_CROP };
    }
  }

  function autoCrop(key) {
    const p = panels[key];
    if (!p.stream || !p.video.videoWidth) return;
    p.view.crop = detectContentBox(p.video);
    p.view.panX = 0;
    p.view.panY = 0;
    p.view.zoom = 1;
    savePanelView(key);
    layoutVideo(key);
  }

  function clearVideoTransform(video) {
    video.style.width = "";
    video.style.height = "";
    video.style.transform = "";
  }

  function stopStream(panel) {
    if (panel.autoCropTimer) {
      clearTimeout(panel.autoCropTimer);
      panel.autoCropTimer = null;
    }
    if (panel.stream) {
      panel.stream.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      panel.stream = null;
    }
    panel.video.onloadedmetadata = null;
    panel.video.srcObject = null;
    clearVideoTransform(panel.video);
  }

  function setPanelFallback(key, reasonText) {
    const panel = panels[key];
    stopStream(panel);
    panel.stage.classList.remove("has-stream", "is-dragging");
    panel.stage.classList.add("is-fallback");
    panel.titleEl.textContent = panel.fallbackTitle;
    panel.subEl.textContent = reasonText || panel.fallbackSub;
  }

  function resetPanel(key) {
    const panel = panels[key];
    stopStream(panel);
    panel.stage.classList.remove("has-stream", "is-fallback", "is-dragging");
    panel.titleEl.textContent = panel.defaultTitle;
    panel.subEl.textContent = panel.defaultSub;
  }

  async function connectWindow(key) {
    const panel = panels[key];
    const mediaDevices = navigator.mediaDevices;

    if (!mediaDevices || typeof mediaDevices.getDisplayMedia !== "function") {
      setPanelFallback(
        key,
        "Captura de tela indisponível neste contexto. Abra com npx serve em Chrome/Brave."
      );
      return;
    }

    try {
      const stream = await mediaDevices.getDisplayMedia({
        video: { displaySurface: "window" },
        audio: false,
      });

      stopStream(panel);
      panel.stream = stream;
      panel.view.crop = { ...FULL_CROP };
      panel.stage.classList.remove("is-fallback");
      panel.stage.classList.add("has-stream");

      const handleMetadata = () => {
        layoutVideo(key);
        if (panel.autoCropTimer) clearTimeout(panel.autoCropTimer);
        panel.autoCropTimer = setTimeout(() => {
          panel.autoCropTimer = null;
          if (!panel.stream) return;
          if (key === "app") {
            autoCrop(key);
          } else {
            layoutVideo(key);
          }
        }, 700);
      };

      panel.video.onloadedmetadata = handleMetadata;
      panel.video.srcObject = stream;
      panel.video.play?.().catch(() => {});

      if (panel.video.readyState >= 1 && panel.video.videoWidth > 0) {
        handleMetadata();
      }

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          resetPanel(key);
        };
      }
    } catch {
      setPanelFallback(key, panel.fallbackSub);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function bindPanelInteractions(key) {
    const p = panels[key];
    const stage = p.stage;

    p.connectBtn?.addEventListener("click", () => connectWindow(key));

    p.video.addEventListener("resize", () => layoutVideo(key));

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => layoutVideo(key));
      ro.observe(stage);
    }

    // Delegação para barra de ferramentas do painel
    stage.addEventListener("click", (event) => {
      const btn = event.target?.closest?.(".capture-toolbar button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === "autocrop") {
        autoCrop(key);
      } else if (action === "fill") {
        p.view.fill = !p.view.fill;
        syncFillButton(key);
        savePanelView(key);
        layoutVideo(key);
      } else if (action === "reset") {
        p.view.zoom = 1;
        p.view.panX = 0;
        p.view.panY = 0;
        p.view.crop = { ...FULL_CROP };
        savePanelView(key);
        layoutVideo(key);
      } else if (action === "reconnect") {
        connectWindow(key);
      }
    });

    // Zoom com a roda do mouse ancorado no ponteiro
    stage.addEventListener(
      "wheel",
      (event) => {
        if (!p.stream) return;
        event.preventDefault();

        const rect = stage.getBoundingClientRect();
        const cw = stage.clientWidth;
        const ch = stage.clientHeight;
        if (!cw || !ch) return;

        const oldZoom = p.view.zoom;
        const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
        const newZoom = Math.max(1, Math.min(5, oldZoom * factor));
        if (newZoom === oldZoom) return;

        const mx = (event.clientX - rect.left) / stageScale - cw / 2;
        const my = (event.clientY - rect.top) / stageScale - ch / 2;
        const ratio = newZoom / oldZoom;

        p.view.panX = mx - (mx - p.view.panX) * ratio;
        p.view.panY = my - (my - p.view.panY) * ratio;
        p.view.zoom = newZoom;

        savePanelView(key);
        layoutVideo(key);
      },
      { passive: false }
    );

    // Arrastar para mover
    let dragPointerId = null;

    stage.addEventListener("pointerdown", (event) => {
      if (!p.stream) return;
      if (event.button !== 0) return;
      if (event.target?.closest?.(".capture-toolbar")) return;

      dragPointerId = event.pointerId;
      stage.setPointerCapture?.(event.pointerId);
      stage.classList.add("is-dragging");
    });

    stage.addEventListener("pointermove", (event) => {
      if (dragPointerId !== event.pointerId) return;
      p.view.panX += event.movementX / stageScale;
      p.view.panY += event.movementY / stageScale;
      layoutVideo(key);
    });

    const endDrag = (event) => {
      if (dragPointerId !== event.pointerId) return;
      dragPointerId = null;
      stage.classList.remove("is-dragging");
      if (stage.hasPointerCapture?.(event.pointerId)) {
        stage.releasePointerCapture(event.pointerId);
      }
      savePanelView(key);
    };

    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    // Duplo clique reseta zoom e pan mantendo o crop
    stage.addEventListener("dblclick", (event) => {
      if (!p.stream) return;
      if (event.target?.closest?.(".capture-toolbar")) return;
      p.view.zoom = 1;
      p.view.panX = 0;
      p.view.panY = 0;
      savePanelView(key);
      layoutVideo(key);
    });
  }

  // Bind UI buttons
  chapterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      goToSlide(Number(btn.dataset.start));
    });
  });

  btnFullscreen?.addEventListener("click", toggleFullscreen);

  bindPanelInteractions("app");
  bindPanelInteractions("terminal");

  demoItems.forEach((item, idx) => {
    item.addEventListener("click", () => {
      demoDoneCount = idx + 1 === demoDoneCount ? idx : idx + 1;
      renderChecklist();
    });
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const key = event.key;
    const lower = key.toLowerCase();

    if (key === "ArrowRight" || key === "PageDown" || key === " ") {
      event.preventDefault();
      goToSlide(currentSlide + 1);
      return;
    }

    if (key === "ArrowLeft" || key === "PageUp") {
      event.preventDefault();
      goToSlide(currentSlide - 1);
      return;
    }

    if (/^[1-5]$/.test(key)) {
      event.preventDefault();
      chapterButtons[Number(key) - 1].click();
      return;
    }

    if (lower === "f") {
      event.preventDefault();
      toggleFullscreen();
      return;
    }

    if (lower === "a") {
      event.preventDefault();
      if (currentMode === "focus") setMode("split");
      connectWindow("app");
      return;
    }

    if (lower === "t") {
      event.preventDefault();
      if (currentMode === "focus") setMode("split");
      connectWindow("terminal");
      return;
    }

    if (lower === "c") {
      event.preventDefault();
      Object.keys(panels).forEach((panelKey) => {
        if (panels[panelKey].stream) autoCrop(panelKey);
      });
      return;
    }

    if (lower === "d") {
      event.preventDefault();
      advanceChecklist(event.shiftKey ? -1 : 1);
    }
  });

  window.addEventListener("resize", fitStage);

  // Inicialização
  fitStage();
  syncFillButton("app");
  syncFillButton("terminal");

  const savedSlide = parseInt(readStorage(STORAGE_SLIDE_KEY, "0"), 10);
  const savedDemo = parseInt(readStorage(STORAGE_DEMO_KEY, "0"), 10);
  demoDoneCount = Number.isNaN(savedDemo) ? 0 : savedDemo;
  renderChecklist();
  goToSlide(Number.isNaN(savedSlide) ? 0 : savedSlide);
})();
