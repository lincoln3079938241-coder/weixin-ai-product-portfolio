(function () {
  "use strict";
  const main = document.querySelector("main.case-main");
  const header = document.querySelector(".site-header");
  if (!main) return;

  const sections = [...main.querySelectorAll(":scope > .case-section:not(.case-hero)")]
    .map((section) => [section, section.querySelector("h2")])
    .filter(([, heading]) => heading);
  if (sections.length < 2) return;

  const english = document.documentElement.lang === "en";
  const navigation = document.createElement("nav");
  navigation.className = "case-outline";
  navigation.setAttribute("aria-label", english ? "On this page" : "本页目录");
  const label = document.createElement("span");
  label.textContent = english ? "On this page" : "本页目录";
  label.setAttribute("aria-hidden", "true");
  const list = document.createElement("ul");

  for (const [index, [section, heading]] of sections.entries()) {
    if (!section.id) {
      let newId = "case-section-" + (index + 1);
      while (document.getElementById(newId)) newId += "-section";
      section.id = newId;
    }
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + section.id;
    link.textContent = heading.textContent.trim();
    item.append(link);
    list.append(item);
  }
  navigation.append(label, list);
  sections[0][0].before(navigation);

  function setOffsets() {
    if (header) main.style.setProperty("--case-header-offset", header.offsetHeight + "px");
    main.style.setProperty("--case-outline-offset", navigation.offsetHeight + "px");
  }
  setOffsets();
  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(setOffsets);
    if (header) observer.observe(header);
    observer.observe(navigation);
  }
})();
