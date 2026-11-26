(function () {
  "use strict";
  const filter = document.querySelector(".project-filter");
  const cards = [...document.querySelectorAll("[data-project-kind]")];
  const status = document.getElementById("project-count");
  if (!filter || !cards.length || !status) return;

  const buttons = [...filter.querySelectorAll("button")];
  function applyFilter(active) {
    let visible = 0;
    for (const card of cards) {
      card.hidden = active !== "all" && card.dataset.projectKind !== active;
      if (!card.hidden) visible++;
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === active));
    }
    status.textContent = status.dataset.template.replace("{count}", String(visible));
  }

  for (const button of buttons) {
    button.addEventListener("click", () => applyFilter(button.dataset.filter));
  }
  window.addEventListener("hashchange", () => {
    if (cards.some((card) => card.hidden && card.id && "#" + card.id === location.hash)) {
      applyFilter("all");
      document.getElementById(location.hash.slice(1)).scrollIntoView();
    }
  });
  applyFilter("all");
  filter.hidden = false;
})();
