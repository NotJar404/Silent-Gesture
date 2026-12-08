import React from "react";
import { createRoot } from "react-dom/client";
import { Clip } from "./first-hello.jsx";
import { TopicPractice } from "./topic-practice.jsx";
import { hasReviewedRecording } from "../library/sign-library.mjs";
import { loadRecordingPreviews, recordingPreview } from "../library/recording-previews.mjs";
import { browseTopics, catalog as entries, entriesForBrowseTopic, meanings, topicLabel } from "../library/sign-examples.mjs";
const labels = { All: "All words", ...Object.fromEntries(entries.map((entry) => [entry.topic, topicLabel(entry.topic)])) };
const pageSize = 5;
// Each guide occupies one column of the shared four-frame sprite sheet.
const courtyardGuides = [
  { name: "Shoko", title: "Get attention", tip: "Wave gently where the other person can see you. Wait until they’re looking before you sign." },
  { name: "Tomohiro", title: "Check the language", badge: "FSL & ASL", tip: "Filipino Sign Language (FSL) and American Sign Language (ASL) are distinct languages. Check the language label on a demonstration before you practice it." },
  { name: "Yuzuru", title: "Watch for clues", badge: "Visual cues", tip: "Watch the signer’s face and body along with their hands. A familiar sign and the situation can help you follow the exchange." },
  { name: "Shoya", title: "Recall a sign", tip: "Pick one sign you’ve learned. Try it from memory, then compare it with the demonstration." },
];
export function mountLearningNotebook(original) {
  const vocabulary = entries.filter((entry) => entry.topic !== "Numbers");
  const topicGroups = browseTopics;
  const animalIcons = {
    cat: "🐱", dog: "🐶", bird: "🐦", fish: "🐟", rabbit: "🐰",
    chicken: "🐔", duck: "🦆", cow: "🐮", horse: "🐴", goat: "🐐"
  };
  if (!original || original.previousElementSibling?.id === "connected-learn") return;
  original.hidden = true;
  const main = document.createElement("main");
  main.className = "connected-learn";
  main.id = "connected-learn";
  original.before(main);
  original.inert = true;
  main.innerHTML = `
    <div class="cl-lead">
      <div class="cl-lead-inner">
        <div class="cl-lead-copy">
          <h1>Sign language for everyday conversations</h1>
          <div class="cl-lead-actions">
            <button type="button" class="cl-primary" data-open-learn="lessons">Open First Hello</button>
          </div>
        </div>
        <div class="cl-courtyard-guides" role="group" aria-label="Courtyard learning tips">
          ${courtyardGuides.map(({ name, title, badge = title }, index) => `<button type="button" class="cl-courtyard-guide"
            aria-label="${badge} with ${name}" aria-pressed="${index === 0}" aria-controls="cl-courtyard-note">
            <span class="cl-guide-figure" aria-hidden="true">
              <span class="cl-guide-portrait" style="--guide-column:${index * 100 / 3}%"></span>
              <span class="cl-guide-badge">${badge}</span>
            </span>
          </button>`).join("")}
        </div>
        <aside id="cl-courtyard-note" aria-label="Courtyard tip" aria-live="polite" aria-atomic="true">
          <strong>${courtyardGuides[0].name} · ${courtyardGuides[0].title}</strong>
          <p>${courtyardGuides[0].tip}</p>
        </aside>
      </div>
    </div>
    <div class="cl-tabs" role="tablist" aria-label="Learning notebook">
      <button role="tab" data-tab="lessons">Lessons</button>
      <button role="tab" data-tab="library">Sign library</button>
      <button role="tab" data-tab="saved">Saved words <span id="cl-count">0</span></button>
      <button role="tab" data-tab="reference">Reference</button>
    </div>
    <div id="cl-panel" role="tabpanel"></div>
    <p class="cl-page-note">Vocabulary demonstrations list the language used in each recording.</p>`;
  const $ = (s) => main.querySelector(s);
  let topic = "All", selected = entries[0], query = "", page = 0, tab = "library", savedPage = 0;
  let previews;
  let defaultSelection = true;
  const hasRecording = entry => hasReviewedRecording(entry) || Boolean(recordingPreview(previews, entry));
  const saved = /* @__PURE__ */ new Set();
  let mediaRoot = null;
  function clearMedia() {
    mediaRoot?.unmount();
    mediaRoot = null;
  }
  function mountMedia(content) {
    clearMedia();
    $("#cl-stage").replaceChildren();
    mediaRoot = createRoot($("#cl-stage"));
    mediaRoot.render(content);
  }
  const storageKey = "sg-review";
  const knownWords = new Map(entries.map((entry) => [entry.word, entry.id]));
  const knownIds = new Map(entries.map((entry) => [entry.id, entry.word]));
  let passthrough = [];
  function loadSaved() {
    try {
      const words = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (!Array.isArray(words)) return;
      saved.clear();
      passthrough = [];
      for (const word of words.filter((value) => typeof value === "string")) {
        const id = knownWords.get(word);
        if (id) saved.add(id);
        else passthrough.push(word);
      }
    } catch {
    }
  }
  function persistSaved() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved].map((id) => knownIds.get(id)).concat(passthrough)));
    } catch {
    }
  }
  loadSaved();
  addEventListener("storage", (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    loadSaved();
    updateCount();
    if (tab === "saved") savedView();
    if (tab === "library") updateSave();
  });
  function save() {
    defaultSelection = false;
    saved.has(selected.id) ? saved.delete(selected.id) : saved.add(selected.id);
    persistSaved();
    ;
    updateCount();
    updateSave();
  }
  function updateCount() {
    $("#cl-count").textContent = saved.size;
  }
  function updateSave() {
    const b = $("#cl-save");
    if (!b) return;
    const yes = saved.has(selected.id);
    b.textContent = yes ? "\u2713 Saved" : "Save word";
    b.setAttribute("aria-pressed", String(yes));
    $("#cl-feedback").textContent = yes ? selected.word + " is in your saved words." : "";
    main.querySelectorAll(".cl-word").forEach((b2) => {
      const icon = b2.querySelector(".cl-badge");
      if (icon) icon.remove();
      if (saved.has(b2.dataset.id)) {
        const mark = document.createElement("span");
        mark.className = "cl-badge";
        mark.setAttribute("aria-hidden", "true");
        b2.append(mark);
      }
    });
  }
  function selectSign(entry, focus = false) {
    defaultSelection = false;
    selected = entry;
    renderViewer();
    renderList();
    if (focus && innerWidth < 761) {
      $("#cl-viewer").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
      $("#cl-viewer-title").focus({ preventScroll: true });
    }
  }
  function renderViewer() {
    clearMedia();
    const viewer = $("#cl-viewer");
    viewer.classList.remove("swap");
    viewer.innerHTML = '<div class="cl-viewer-head"><div><span class="cl-kicker"></span><h2 id="cl-viewer-title" tabindex="-1"></h2></div><button id="cl-save" class="cl-small cl-save"></button></div><div id="cl-stage"></div><div class="cl-content"><p id="cl-viewer-description" hidden></p><div class="cl-actions"><a class="cl-word-details" id="cl-open-word"><span>Word details</span><span aria-hidden="true">→</span></a><button class="cl-small" id="cl-practice" hidden>Practice this topic</button><button class="cl-small" id="cl-next-sign">Next word</button></div><div id="cl-feedback" class="cl-feedback" role="status"></div></div>';
    viewer.querySelector(".cl-kicker").textContent = labels[selected.topic];
    $("#cl-viewer-title").textContent = selected.word;
    $("#cl-stage").innerHTML = '<div class="cl-screen"><strong>Recording coming soon</strong><p></p></div>';
    const description = selected.meaning ?? meanings[selected.id];
    if (description) {
      $("#cl-viewer-description").textContent = description;
      $("#cl-viewer-description").hidden = false;
    }
    const reviewed = hasReviewedRecording(selected);
    const preview = reviewed ? undefined : recordingPreview(previews, selected);
    const playable = reviewed || preview;
    if (playable) {
      mountMedia(<div className="cl-clip"><Clip key={selected.id} item={selected} preview={preview} /></div>);
    } else {
      $("#cl-stage p").textContent = Object.keys(previews?.words ?? {}).length
        ? "This word has no recording in the current batch."
        : "Your group’s sign video will appear here.";
    }
    if (!playable && animalIcons[selected.id]) {
      const picture = document.createElement("span");
      picture.className = "cl-animal-illustration";
      picture.setAttribute("aria-hidden", "true");
      picture.textContent = animalIcons[selected.id];
      $("#cl-stage .cl-screen").classList.add("cl-screen-animal");
      $("#cl-stage .cl-screen").prepend(picture);
    }
    $("#cl-save").onclick = save;
    const practice = $("#cl-practice");
    const recordings = wordsFor(topic === "All" ? selected.topic : topic).filter(hasReviewedRecording);
    practice.hidden = recordings.length === 0;
    practice.onclick = () => {
      mountMedia(<div className="cl-clip"><TopicPractice topic recordings={recordings} /></div>);
      requestAnimationFrame(() => $("#cl-stage button")?.focus());
    };
    const context = new URLSearchParams({ id: selected.id, topic, q: query });
    $("#cl-open-word").href = "/word?" + context;
    $("#cl-next-sign").onclick = () => {
      const list = matchingWords();
      if (list.length) selectSign(list[(list.findIndex((e) => e.id === selected.id) + 1) % list.length]);
    };
    updateSave();
    requestAnimationFrame(() => viewer.classList.add("swap"));
  }
  function wordsFor(filter) {
    if (filter === "All") return vocabulary;
    const group = topicGroups.find(item => item.id === filter);
    return group ? entriesForBrowseTopic(group) : vocabulary.filter(entry => entry.topic === filter);
  }
  function matchingWords() {
    const term = query.trim().toLowerCase();
    return wordsFor(topic).filter(entry => entry.word.toLowerCase().includes(term));
  }
  function renderList() {
    const list = $("#cl-list");
    if (!list) return;
    const found = matchingWords();
    const total = Math.max(1, Math.ceil(found.length / pageSize));
    page = Math.min(page, total - 1);
    list.replaceChildren(...found.slice(page * pageSize, (page + 1) * pageSize).map((e) => {
      const b = document.createElement("button");
      b.className = "cl-word";
      b.dataset.id = e.id;
      b.setAttribute("aria-pressed", String(e.id === selected.id));
      const title = document.createElement("span");
      title.className = "cl-word-title";
      if (animalIcons[e.id]) {
        const icon = document.createElement("span");
        icon.className = "cl-word-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = animalIcons[e.id];
        title.append(icon);
      }
      title.append(document.createTextNode(e.word));
      const state = document.createElement("small");
      state.textContent = hasRecording(e) ? labels[e.topic] + " · Video" : labels[e.topic];
      b.append(title, state);
      b.onclick = () => selectSign(e, true);
      return b;
    }));
    if (!found.length) {
      const empty = document.createElement("p");
      empty.className = "cl-empty";
      empty.textContent = "No words found. Try another search.";
      list.append(empty);
    }
    $("#cl-page").textContent = "Page " + (page + 1) + " of " + total;
    $("#cl-prev").disabled = page === 0;
    $("#cl-next").disabled = page === total - 1;
    updateSave();
  }
  function library() {
    clearMedia();
    const panel = $("#cl-panel");
    panel.innerHTML = '<div class="cl-topic-heading"><h2 class="cl-topic-title">Browse by topic</h2><div class="cl-filter-tools"><span class="cl-vocabulary-count"></span><button type="button" class="cl-back cl-clear-topic" hidden>Clear topic</button></div></div><div class="cl-topics cl-topic-groups" role="group" aria-label="Topic groups"></div><div class="cl-topic-filters" role="group" aria-label="Filter this group" hidden></div><div class="cl-workspace"><section class="cl-catalog" aria-labelledby="cl-catalog-title"><h2 id="cl-catalog-title"></h2><label class="cl-search">Find a word<input id="cl-search" type="search" placeholder="Search words\u2026"></label><div class="cl-list" id="cl-list"></div><div class="cl-pager"><button class="cl-small" id="cl-prev">Previous</button><span id="cl-page" aria-live="polite" tabindex="-1"></span><button class="cl-small" id="cl-next">Next</button></div></section><section class="cl-viewer" id="cl-viewer" aria-labelledby="cl-viewer-title"></section></div>';
    const activeGroup = topicGroups.find((group) => group.id === topic || group.topics.includes(topic));
    $(".cl-vocabulary-count").textContent = vocabulary.length + " words";
    const clearTopic = $(".cl-clear-topic");
    clearTopic.hidden = topic === "All";
    clearTopic.onclick = () => {
      setTopic("All");
      $("#cl-search").focus({ preventScroll: true });
    };
    for (const group of topicGroups) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.topic = group.id;
      button.setAttribute("aria-pressed", String(group === activeGroup));
      const icon = document.createElement("span");
      icon.className = "cl-topic-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = group.icon;
      const title = document.createElement("strong");
      title.textContent = group.label;
      const count = document.createElement("small");
      count.textContent = entriesForBrowseTopic(group).length + " words";
      button.append(icon, title, count);
      button.onclick = () => setTopic(group.id);
      $(".cl-topic-groups").append(button);
    }
    const filters = $(".cl-topic-filters");
    if (activeGroup?.topics.length > 1) {
      filters.hidden = false;
      for (const key of activeGroup.topics) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cl-small";
        button.dataset.filter = key;
        button.textContent = labels[key];
        button.setAttribute("aria-pressed", String(key === topic));
        button.onclick = () => setTopic(key, true);
        filters.append(button);
      }
    }
    function setTopic(key, fromFilter = false) {
      defaultSelection = false;
      topic = key;
      query = "";
      const words = matchingWords();
      selected = words.find(hasRecording) ?? words[0];
      page = Math.floor(words.indexOf(selected) / pageSize);
      library();
      const control = fromFilter ? "[data-filter]" : "[data-topic]";
      [...main.querySelectorAll(control)].find((button) => (fromFilter ? button.dataset.filter : button.dataset.topic) === key)?.focus({ preventScroll: true });
    }
    $("#cl-catalog-title").textContent = labels[topic] ?? activeGroup?.label;
    const examplesLink = document.createElement("a");
    examplesLink.className = "cl-back";
    examplesLink.href = topic === "All" ? "/sentences" : "/sentences?" + new URLSearchParams({ topic });
    examplesLink.textContent = "Browse sentence examples →";
    $("#cl-catalog-title").after(examplesLink);
    $("#cl-search").value = query;
    $("#cl-search").oninput = (e) => {
      defaultSelection = false;
      query = e.target.value;
      page = 0;
      const found = matchingWords();
      const firstPage = found.slice(0, pageSize);
      const next = firstPage.includes(selected) && hasRecording(selected)
        ? selected : firstPage.find(hasRecording) ?? firstPage[0];
      if (next && next !== selected) selectSign(next);
      else renderList();
    };
    function turnVocabularyPage(change) {
      page += change;
      const words = matchingWords().slice(page * pageSize, (page + 1) * pageSize);
      const firstOnPage = words.find(hasRecording) ?? words[0];
      if (firstOnPage) selectSign(firstOnPage);
      else renderList();
      if (document.activeElement?.disabled) $("#cl-page").focus();
    }
    $("#cl-prev").onclick = () => turnVocabularyPage(-1);
    $("#cl-next").onclick = () => turnVocabularyPage(1);
    renderViewer();
    renderList();
  }
  function savedView(removedWord = "") {
    const words = [...saved].reverse().map((id) => entries.find((entry) => entry.id === id)).filter(Boolean);
    const totalPages = Math.max(1, Math.ceil(words.length / pageSize));
    savedPage = Math.min(savedPage, totalPages - 1);
    $("#cl-panel").innerHTML = `
      <section aria-labelledby="cl-saved-title">
        <div class="cl-saved-heading">
          <div><h2 id="cl-saved-title" tabindex="-1">Saved words</h2><p id="cl-saved-total"></p></div>
          <span class="cl-saved-sticker" aria-hidden="true"></span>
        </div>
        <div class="cl-saved-grid"></div>
        <nav class="cl-pager cl-saved-pager" aria-label="Saved word pages">
          <button type="button" class="cl-small" id="cl-saved-prev">Previous</button>
          <span id="cl-saved-page"></span>
          <button type="button" class="cl-small" id="cl-saved-next">Next</button>
        </nav>
        <span class="cl-saved-announcement" role="status"></span>
      </section>`;
    $("#cl-saved-total").textContent = words.length + " " + (words.length === 1 ? "word" : "words") + " saved for review";
    const list = $(".cl-saved-grid");
    words.slice(savedPage * pageSize, (savedPage + 1) * pageSize).forEach((entry, index) => {
      const card = document.createElement("article");
      card.className = "cl-saved-card";
      card.dataset.topic = entry.topic;
      card.innerHTML = `
        <div class="cl-saved-card-tab"><small></small></div>
        <div class="cl-saved-card-body">
          <h3></h3>
          <p class="cl-saved-status"></p>
          <div class="cl-actions">
            <button type="button" class="cl-primary"><span>Open sign</span><span aria-hidden="true">→</span></button>
            <button type="button" class="cl-back">Remove</button>
          </div>
        </div>`;
      card.querySelector("small").textContent = labels[entry.topic];
      card.querySelector("h3").textContent = entry.word;
      const isNumber = entry.topic === "Numbers";
      const reviewed = hasReviewedRecording(entry);
      const preview = !reviewed && recordingPreview(previews, entry);
      card.querySelector(".cl-saved-status").textContent = isNumber ? "ASL handshape illustration"
        : reviewed ? entry.language + " recording"
        : preview ? "Group recording" : "Recording pending";
      card.toggleAttribute("data-recorded", Boolean(reviewed || preview));
      const open = card.querySelector(".cl-primary");
      if (isNumber) open.firstElementChild.textContent = "Open reference";
      open.setAttribute("aria-label", isNumber ? "Open ASL number " + entry.word + " in Reference" : "Open sign for " + entry.word);
      open.onclick = () => {
        if (isNumber) {
          setTab("reference");
          const numberButton = [...main.querySelectorAll("#numbers .letters button")].find((button) => button.textContent.trim() === entry.word);
          numberButton?.click();
          numberButton?.focus();
          return;
        }
        defaultSelection = false;
        topic = entry.topic;
        query = "";
        page = Math.floor(matchingWords().findIndex(word => word.id === entry.id) / pageSize);
        selected = entry;
        setTab("library");
        $("#cl-viewer-title").focus();
      };
      const remove = card.querySelector(".cl-back");
      remove.setAttribute("aria-label", "Remove " + entry.word + " from Saved Words");
      remove.onclick = () => {
        saved.delete(entry.id);
        persistSaved();
        updateCount();
        savedView(entry.word);
        const remaining = [...main.querySelectorAll(".cl-saved-card .cl-back")];
        (remaining[Math.min(index, remaining.length - 1)] || $("#cl-saved-browse")).focus();
      };
      list.append(card);
    });
    if (!words.length) {
      list.hidden = true;
      const empty = document.createElement("div");
      empty.className = "cl-saved-empty";
      empty.innerHTML = '<h3>No saved words yet</h3><p>Choose Save word in the Sign Library to keep it here for review.</p><button type="button" class="cl-primary" id="cl-saved-browse">Browse the Sign Library</button>';
      list.after(empty);
      $("#cl-saved-browse").onclick = () => {
        setTab("library");
        $("#cl-tab-library").focus();
      };
    }
    $(".cl-saved-pager").hidden = totalPages === 1;
    $("#cl-saved-page").textContent = "Page " + (savedPage + 1) + " of " + totalPages;
    $("#cl-saved-prev").disabled = savedPage === 0;
    $("#cl-saved-next").disabled = savedPage === totalPages - 1;
    function turnPage(change, button) {
      savedPage += change;
      savedView();
      const nextControl = $(button);
      (nextControl.disabled ? $("#cl-saved-title") : nextControl).focus();
    }
    $("#cl-saved-prev").onclick = () => turnPage(-1, "#cl-saved-prev");
    $("#cl-saved-next").onclick = () => turnPage(1, "#cl-saved-next");
    if (removedWord) $(".cl-saved-announcement").textContent = removedWord + " removed. " + $("#cl-saved-total").textContent + ".";
  }
  const lessonIds = ["first-hello", "mini-lesson", "situations", "sentences-intro", "practice-intro"];
  const referenceIds = ["alphabet", "numbers", "resources"];
  const mountedSections = [];
  function showStack(ids, className) {
    const stack = document.createElement("div");
    stack.className = className;
    for (const id of ids) {
      const section = original.querySelector(id === "first-hello" ? "#first-hello-mount" : "#" + id);
      if (!section) continue;
      mountedSections.push({ section, parent: section.parentNode, next: section.nextSibling });
      if (id === "sentences-intro" || id === "practice-intro") {
        const routeName = id.replace("-intro", "");
        section.querySelector(".sg-primary").setAttribute("href", "/" + routeName);
      }
      stack.append(section);
    }
    $("#cl-panel").replaceChildren(stack);
  }
  function returnSections() {
    for (const { section, parent, next } of mountedSections.splice(0).reverse()) {
      parent.insertBefore(section, next);
    }
  }
  function setTab(value) {
    clearMedia();
    returnSections();
    tab = value;
    main.querySelectorAll("[data-tab]").forEach((b) => {
      const yes = b.dataset.tab === tab;
      b.id = "cl-tab-" + b.dataset.tab;
      b.setAttribute("aria-controls", "cl-panel");
      b.setAttribute("aria-selected", String(yes));
      if (yes) $("#cl-panel").setAttribute("aria-labelledby", b.id);
      b.tabIndex = yes ? 0 : -1;
    });
    if (tab === "library") library();
    if (tab === "saved") savedView();
    if (tab === "reference") showStack(referenceIds, "cl-reference-stack");
    if (tab === "lessons") showStack(lessonIds, "cl-lesson-stack");
  }
  main.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    if (referenceIds.includes(id) || lessonIds.includes(id)) {
      event.preventDefault();
      const destination = referenceIds.includes(id) ? "reference" : "lessons";
      if (tab !== destination) setTab(destination);
      document.getElementById(id)?.scrollIntoView();
      return;
    }
    if (id === "signs" || id === "browse-signs" || id === "review") {
      event.preventDefault();
      if (link.closest("#scene-words")) {
        const word = entries.find((entry) => entry.word.toLowerCase() === link.textContent.trim().toLowerCase());
        if (word) {
          defaultSelection = false;
          topic = word.topic;
          selected = word;
          query = "";
          page = 0;
        }
      }
      setTab(id === "review" ? "saved" : "library");
      $("#cl-tab-" + tab).focus();
      return;
    }
  });
  const tabs = [...main.querySelectorAll("[data-tab]")];
  tabs.forEach((b, i) => {
    b.onclick = () => setTab(b.dataset.tab);
    b.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      setTab(tabs[next].dataset.tab);
      tabs[next].focus();
    };
  });
  updateCount();
  main.querySelectorAll("[data-open-learn]").forEach((button) => {
    button.onclick = () => {
      const destination = button.dataset.openLearn;
      setTab(destination);
      $("#cl-tab-" + destination).focus({ preventScroll: true });
      const target = destination === "lessons" ? $("#first-hello") : $(".cl-tabs");
      target?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };
  });
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const guideButtons = [...main.querySelectorAll(".cl-courtyard-guide")];
  const courtyardNote = $("#cl-courtyard-note");
  let selectedGuide = 0;
  let courtyardInteracted = false;
  const guideMotions = guideButtons.map((button, index) => {
    const figure = button.querySelector(".cl-guide-figure");
    const portrait = button.querySelector(".cl-guide-portrait");
    let poseAnimation, walkAnimation;
    let previewing = false;
    function playGuide(frames, duration) {
      poseAnimation?.cancel();
      const position = frame => `${frame * 100 / 3}%`;
      const lastPosition = position(frames.at(-1));
      portrait.style.backgroundPositionY = lastPosition;
      if (reducedMotion.matches) return Promise.resolve(true);
      const poses = frames.map((frame, step) => ({
        backgroundPositionY: position(frame), offset: step / frames.length, easing: "step-end",
      }));
      poses.push({ backgroundPositionY: lastPosition, offset: 1 });
      poseAnimation = portrait.animate(poses, { duration });
      return poseAnimation.finished.then(() => true, () => false);
    }
    function previewGuide() {
      if (previewing) return;
      courtyardInteracted = true;
      previewing = true;
      walkAnimation?.cancel();
      playGuide([0, 2, 3], 720);
    }
    function endPreview() {
      if (!previewing || selectedGuide === index || button.matches(":hover,:focus-visible")) return;
      turnAway();
    }
    function turnAway() {
      previewing = false;
      walkAnimation?.cancel();
      playGuide([3, 2, 0], 510);
    }
    button.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") previewGuide();
    });
    button.addEventListener("pointerleave", endPreview);
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) previewGuide();
    });
    button.addEventListener("blur", endPreview);
    button.addEventListener("click", () => {
      if (selectedGuide !== index) {
        const { name, title, tip } = courtyardGuides[index];
        guideButtons[selectedGuide].setAttribute("aria-pressed", "false");
        guideMotions[selectedGuide].turnAway();
        selectedGuide = index;
        button.setAttribute("aria-pressed", "true");
        courtyardNote.querySelector("strong").textContent = `${name} · ${title}`;
        courtyardNote.querySelector("p").textContent = tip;
      }
      previewGuide();
    });
    async function walkIn() {
      previewing = false;
      walkAnimation?.cancel();
      const walked = playGuide([0, 1, 0, 1, 0, 1, 0], 1390);
      if (!reducedMotion.matches) {
        walkAnimation = figure.animate([
          { transform: "translateY(19px) scale(1.06)" },
          { transform: "translateY(0) scale(1)" },
        ], { duration: 1320 + index * 55, easing: "ease-out" });
      }
      if (await walked && selectedGuide === index) previewGuide();
    }
    return { walkIn, turnAway, previewGuide };
  });
  const courtyardArtwork = new Image();
  courtyardArtwork.src = "/assets/learn-walk-guides.webp";
  courtyardArtwork.decode().then(() => {
    if (courtyardInteracted) return;
    if (location.hash) guideMotions[0].previewGuide();
    else guideMotions.forEach(guide => guide.walkIn());
  }).catch(() => {});
  const params = new URLSearchParams(location.search);
  const requestedTopic = params.get("topic");
  if (vocabulary.some((entry) => entry.topic === requestedTopic) || topicGroups.some(group => group.id === requestedTopic)) topic = requestedTopic;
  query = params.get("q") ?? "";
  const initialMatches = matchingWords();
  const selectedIndex = initialMatches.findIndex(entry => entry.id === params.get("selected"));
  defaultSelection = !params.has("selected") && !query;
  const firstRecorded = defaultSelection ? initialMatches.findIndex(hasRecording) : -1;
  const initialIndex = Math.max(0, selectedIndex, firstRecorded);
  selected = initialMatches[initialIndex] ?? entries[0];
  page = Math.floor(initialIndex / pageSize);
  const anchor = location.hash.slice(1);
  const opensLessons = location.pathname.replace(/\/$/, "") !== "/library"
    && !anchor && !["topic", "q", "selected"].some(key => params.has(key));
  if (lessonIds.includes(anchor) || anchor.startsWith("hello-")) {
    setTab("lessons");
    requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
  } else if (referenceIds.includes(anchor) || requestedTopic === "Numbers") {
    setTab("reference");
    requestAnimationFrame(() => document.getElementById(anchor || "numbers")?.scrollIntoView());
  } else if (opensLessons) {
    setTab("lessons");
  } else setTab(anchor === "review" ? "saved" : "library");
  void loadRecordingPreviews().then(result => {
    if (!result) return;
    previews = result;
    if (defaultSelection && !hasRecording(selected)) {
      const words = matchingWords();
      const index = words.findIndex(hasRecording);
      if (index >= 0) {
        selected = words[index];
        page = Math.floor(index / pageSize);
      }
    }
    if (tab === "library") {
      if (!hasReviewedRecording(selected)) renderViewer();
      renderList();
    }
    if (tab === "saved") savedView();
  });
}
