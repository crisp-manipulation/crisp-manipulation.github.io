(() => {
  "use strict";

  const release = window.CRISP_RELEASE || {};
  const verifiedLink = (value) => {
    if (!value) return null;
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url : null;
    } catch {
      return null;
    }
  };
  const arxivId = String(release.arxivId || "").trim();
  const paper = document.getElementById("paper-link");
  if (/^\d{4}\.\d{4,5}(v\d+)?$/.test(arxivId)) {
    paper.href = "https://arxiv.org/abs/" + arxivId;
  }
  const code = verifiedLink(release.codeUrl);
  if (code) {
    const a = document.createElement("a");
    a.href = code.href;
    a.className = "button";
    a.textContent = "Code";
    paper.after(a);
  }

  const bib = document.getElementById("bibtex");
  if (typeof release.bibtex === "string" && release.bibtex.trim()) {
    bib.textContent = release.bibtex.trim();
  }
  const copy = document.getElementById("copy-citation");
  const status = document.getElementById("copy-status");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(bib.textContent);
      copy.textContent = "Copied";
      status.textContent = "Citation copied to clipboard.";
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(bib);
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "Selected";
      status.textContent = "Citation selected. Use your device’s copy command.";
    }
  });

  const switcher = document.querySelector(".scene-switch");
  const tabs = Array.from(switcher.querySelectorAll("a"));
  const panels = tabs.map(tab => document.querySelector(tab.hash));
  switcher.setAttribute("role", "tablist");
  tabs.forEach((tab, i) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", tab.id);
    panels[i].tabIndex = 0;
  });
  function selectScene(active) {
    tabs.forEach((tab, i) => {
      const selected = i === active;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
      if (!selected) panels[i].querySelectorAll("video").forEach(video => video.pause());
    });
  }
  function followSceneHash() {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    if (index >= 0) selectScene(index);
  }
  selectScene(0);
  followSceneHash();
  window.addEventListener("hashchange", followSceneHash);
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectScene(i);
      if (tabs.some(other => other.hash === location.hash) && location.hash !== tab.hash) {
        location.replace(tab.hash);
      }
    });
    tab.addEventListener("keydown", event => {
      const choices = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!(event.key in choices)) return;
      event.preventDefault();
      tabs[choices[event.key]].click();
      tabs[choices[event.key]].focus();
    });
  });

  const gallery = document.querySelector(".sim-layout");
  const choices = [...gallery.querySelectorAll(".sim-list a")];
  const picker = gallery.querySelector("select");
  const compact = window.matchMedia("(max-width: 43rem)");
  const cases = choices.map(link => document.getElementById(link.hash.slice(1)));

  function fitComparison(video) {
    const source = compact.matches ? video.dataset.mobile : video.dataset.wide;
    if (video.getAttribute("src") === source) return;
    const time = video.currentTime;
    const resume = !video.paused;
    video.poster = source.replace(/\.mp4$/, ".webp");
    video.src = source;
    if (time || resume) {
      video.addEventListener("loadedmetadata", () => {
        if (video.getAttribute("src") !== source || video.closest("article").hidden) return;
        video.currentTime = Math.min(time, video.duration);
        if (resume) video.play().catch(() => {});
      }, {once: true});
      video.load();
    }
  }

  const position = document.getElementById("sim-position");
  const toolbar = gallery.querySelector(".sim-toolbar");
  toolbar.hidden = false;
  function showCase(index, updateUrl) {
    position.textContent = `Example ${index + 1} of ${cases.length}`;
    choices.forEach((link, i) => {
      const panel = cases[i];
      const video = panel.querySelector("video");
      panel.hidden = i !== index;
      if (panel.hidden) {
        video.pause();
        link.removeAttribute("aria-current");
      } else {
        fitComparison(video);
        link.setAttribute("aria-current", "true");
        picker.value = panel.id;
      }
    });
    if (updateUrl) history.replaceState(null, "", choices[index].hash);
  }

  function caseFromHash() {
    return choices.findIndex(link => link.hash === location.hash);
  }

  gallery.dataset.interactive = "";
  showCase(Math.max(0, caseFromHash()), false);
  choices.forEach((link, index) => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showCase(index, true);
  }));
  function stepCase(offset) {
    const current = cases.findIndex(panel => panel.id === picker.value);
    showCase((current + offset + cases.length) % cases.length, true);
  }
  document.getElementById("previous-case").addEventListener("click", () => stepCase(-1));
  document.getElementById("next-case").addEventListener("click", () => stepCase(1));
  picker.addEventListener("change", () => {
    showCase(cases.findIndex(panel => panel.id === picker.value), true);
  });
  compact.addEventListener("change", () => {
    fitComparison(cases.find(panel => !panel.hidden).querySelector("video"));
  });
  window.addEventListener("hashchange", () => {
    const index = caseFromHash();
    if (index >= 0) showCase(index, false);
  });

  document.addEventListener("play", event => {
    if (!(event.target instanceof HTMLVideoElement)) return;
    document.querySelectorAll("video").forEach(video => {
      if (video !== event.target && !video.paused) video.pause();
    });
  }, true);
})();
