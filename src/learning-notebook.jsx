import React from "react";
import { createRoot } from "react-dom/client";
import { Clip } from "./first-hello.jsx";
import { TopicPractice } from "./topic-practice.jsx";
import { hasReviewedRecording } from "./sign-library.mjs";
import { catalog as entries, meanings, topicLabel } from "./sign-examples.mjs";
const labels = { All: "All words", ...Object.fromEntries(entries.map((entry) => [entry.topic, topicLabel(entry.topic)])) };
export function mountLearningNotebook(original) {
  const vocabulary = entries.filter((entry) => entry.topic !== "Numbers");
  const topicGroups = [
    { id: "conversation", label: "Conversation", icon: "\u{1F4AC}", topics: ["Greetings", "People", "Feelings", "Needs"] },
    { id: "daily-life", label: "Daily life", icon: "\u{1F3EB}", topics: ["School", "Food", "Baby & Care"] },
    { id: "time-routines", label: "Time & Routines", icon: "\u{1F552}", topics: ["Time", "Everyday"] },
    { id: "Animals", label: "Animals", icon: "\u{1F43E}", topics: ["Animals"] },
    { id: "Holidays", label: "Holidays", icon: "\u{1F389}", topics: ["Holidays"] }
  ];
  const animalIcons = { cat: "\u{1F431}", dog: "\u{1F436}", bird: "\u{1F426}", fish: "\u{1F41F}" };
  if (!original || original.previousElementSibling?.id === "connected-learn") return;
  original.hidden = true;
  const main = document.createElement("main");
  main.className = "connected-learn";
  main.id = "connected-learn";
  original.before(main);
  original.inert = true;
  main.innerHTML = '<div class="cl-lead"><div class="cl-lead-inner"><div class="cl-lead-copy"><span class="cl-kicker">Learn sign language</span><h1>Your learning notebook.</h1><p>Start with a first conversation, explore everyday signs, and save words to practice later.</p><div class="cl-lead-actions"><button type="button" class="cl-primary" data-open-learn="lessons">Open First Hello</button><button type="button" class="cl-small" data-open-learn="library">Browse vocabulary</button></div></div><div class="sg-tool-sticker" aria-hidden="true"><span class="sg-courtyard-sprite sg-courtyard-shoko"></span></div></div></div><div class="cl-tabs" role="tablist" aria-label="Learning notebook"><button role="tab" data-tab="lessons">Lessons</button><button role="tab" data-tab="library">Sign library</button><button role="tab" data-tab="saved">Saved words <span id="cl-count">0</span></button><button role="tab" data-tab="reference">Reference</button></div><div id="cl-panel" role="tabpanel"></div><p class="cl-page-note">Vocabulary demonstrations list the language used in each recording.</p>';
  const $ = (s) => main.querySelector(s);
  let topic = "All", selected = entries[0], query = "", page = 0, tab = "library", savedPage = 0;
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
    viewer.innerHTML = '<div class="cl-viewer-head"><div><span class="cl-kicker"></span><h2 id="cl-viewer-title" tabindex="-1"></h2></div><button id="cl-save" class="cl-small cl-save"></button></div><div id="cl-stage"></div><div class="cl-content"><p id="cl-viewer-description"></p><div class="cl-actions"><a class="cl-primary" id="cl-open-word">Word details</a><button class="cl-small" id="cl-practice" hidden>Practice this topic</button><button class="cl-small" id="cl-next-sign">Next word</button></div><div id="cl-feedback" class="cl-feedback" role="status"></div><p class="cl-viewer-note">Language label and credits will accompany the reviewed recording.</p></div>';
    viewer.querySelector(".cl-kicker").textContent = labels[selected.topic];
    $("#cl-viewer-title").textContent = selected.word;
    $("#cl-stage").innerHTML = '<div class="cl-screen"><strong>Recording coming soon</strong><p>Your group\u2019s sign video will appear here.</p></div>';
    $("#cl-viewer-description").textContent = "Keep this word in your notebook to revisit when its recording is ready.";
    const description = selected.meaning ?? meanings[selected.id];
    if (description) $("#cl-viewer-description").textContent = description;
    const playable = hasReviewedRecording(selected);
    if (playable) {
      mountMedia(<div className="cl-clip"><Clip key={selected.id} item={selected} /></div>);
      viewer.querySelector(".cl-viewer-note").textContent = "";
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
    const recordings = entries.filter((entry) => topicsFor(topic === "All" ? selected.topic : topic).includes(entry.topic) && hasReviewedRecording(entry));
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
  function topicsFor(filter) {
    return topicGroups.find((group) => group.id === filter)?.topics ?? [filter];
  }
  function matchingWords() {
    const term = query.trim().toLowerCase();
    const topics = topicsFor(topic);
    return vocabulary.filter((entry) => (topic === "All" || topics.includes(entry.topic)) && entry.word.toLowerCase().includes(term));
  }
  function renderList() {
    const list = $("#cl-list");
    if (!list) return;
    const found = matchingWords();
    const total = Math.max(1, Math.ceil(found.length / 6));
    page = Math.min(page, total - 1);
    list.replaceChildren(...found.slice(page * 6, page * 6 + 6).map((e) => {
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
      state.textContent = labels[e.topic];
      b.append(title, state);
      b.onclick = () => selectSign(e, true);
      return b;
    }));
    if (!found.length) list.innerHTML = '<p class="cl-empty">No words found. Try another search.</p>';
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
      count.textContent = vocabulary.filter((entry) => group.topics.includes(entry.topic)).length + " words";
      button.append(icon, title, count);
      button.onclick = () => setTopic(group.id);
      $(".cl-topic-groups").append(button);
    }
    const filters = $(".cl-topic-filters");
    if (activeGroup?.topics.length > 1) {
      filters.hidden = false;
      for (const key of [activeGroup.id, ...activeGroup.topics]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cl-small";
        button.dataset.filter = key;
        button.textContent = key === activeGroup.id ? "All in " + activeGroup.label.toLowerCase() : labels[key];
        button.setAttribute("aria-pressed", String(key === topic));
        button.onclick = () => setTopic(key, true);
        filters.append(button);
      }
    }
    function setTopic(key, fromFilter = false) {
      topic = key;
      query = "";
      page = 0;
      selected = matchingWords()[0];
      library();
      const control = fromFilter ? "[data-filter]" : "[data-topic]";
      [...main.querySelectorAll(control)].find((button) => (fromFilter ? button.dataset.filter : button.dataset.topic) === key)?.focus({ preventScroll: true });
    }
    $("#cl-catalog-title").textContent = labels[topic] ?? activeGroup?.label;
    $("#cl-search").value = query;
    $("#cl-search").oninput = (e) => {
      query = e.target.value;
      page = 0;
      renderList();
    };
    function turnVocabularyPage(change) {
      page += change;
      const firstOnPage = matchingWords()[page * 6];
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
    const totalPages = Math.max(1, Math.ceil(words.length / 6));
    savedPage = Math.min(savedPage, totalPages - 1);
    $("#cl-panel").innerHTML = '<section aria-labelledby="cl-saved-title"><div class="cl-saved-heading"><div><h2 id="cl-saved-title" tabindex="-1">Saved words</h2><p id="cl-saved-total"></p></div><span class="cl-saved-sticker" aria-hidden="true"></span></div><div class="cl-saved-grid"></div><div class="cl-pager cl-saved-pager"><button type="button" class="cl-small" id="cl-saved-prev">Previous</button><span id="cl-saved-page"></span><button type="button" class="cl-small" id="cl-saved-next">Next</button></div><span class="cl-saved-announcement" role="status"></span></section>';
    $("#cl-saved-total").textContent = words.length + " " + (words.length === 1 ? "word" : "words") + " saved for review";
    const list = $(".cl-saved-grid");
    words.slice(savedPage * 6, savedPage * 6 + 6).forEach((entry, index) => {
      const card = document.createElement("article");
      card.className = "cl-saved-card";
      card.dataset.topic = entry.topic;
      card.innerHTML = '<small></small><h3></h3><p class="cl-saved-status"></p><div class="cl-actions"><button type="button" class="cl-primary">Open sign</button><button type="button" class="cl-back">Remove</button></div>';
      card.querySelector("small").textContent = labels[entry.topic];
      card.querySelector("h3").textContent = entry.word;
      card.querySelector(".cl-saved-status").textContent = entry.topic === "Numbers" ? "ASL handshape illustration" : hasReviewedRecording(entry) ? entry.language + " recording" : "Recording pending";
      const open = card.querySelector(".cl-primary");
      const isNumber = entry.topic === "Numbers";
      if (isNumber) open.textContent = "Open reference";
      open.setAttribute("aria-label", isNumber ? "Open ASL number " + entry.word + " in Reference" : "Open sign for " + entry.word);
      open.onclick = () => {
        if (isNumber) {
          setTab("reference");
          const numberButton = [...main.querySelectorAll("#numbers .letters button")].find((button) => button.textContent.trim() === entry.word);
          numberButton?.click();
          numberButton?.focus();
          return;
        }
        topic = entry.topic;
        query = "";
        page = Math.floor(entries.filter((word) => word.topic === topic).findIndex((word) => word.id === entry.id) / 6);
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
    if (referenceIds.includes(id)) {
      event.preventDefault();
      setTab("reference");
      document.getElementById(id)?.scrollIntoView();
      return;
    }
    if (id === "signs" || id === "browse-signs" || id === "review") {
      event.preventDefault();
      if (link.closest("#scene-words")) {
        const word = entries.find((entry) => entry.word.toLowerCase() === link.textContent.trim().toLowerCase());
        if (word) {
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
  const params = new URLSearchParams(location.search);
  const requestedTopic = params.get("topic");
  if (vocabulary.some((entry) => entry.topic === requestedTopic) || topicGroups.some(group => group.id === requestedTopic)) topic = requestedTopic;
  query = params.get("q") ?? "";
  const initialMatches = matchingWords();
  const selectedIndex = initialMatches.findIndex(entry => entry.id === params.get("selected"));
  selected = initialMatches[Math.max(0, selectedIndex)] ?? entries[0];
  page = Math.floor(Math.max(0, selectedIndex) / 6);
  const anchor = location.hash.slice(1);
  if (lessonIds.includes(anchor) || anchor.startsWith("hello-")) {
    setTab("lessons");
    requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
  } else if (referenceIds.includes(anchor) || requestedTopic === "Numbers") {
    setTab("reference");
    requestAnimationFrame(() => document.getElementById(anchor || "numbers")?.scrollIntoView());
  } else setTab(anchor === "review" ? "saved" : "library");
}
