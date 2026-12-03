(() => {
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("exhibit-seen");
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.08}) : null;

  for (const sheet of document.querySelectorAll("#works .design-sheet[data-series]")) {
    sheet.classList.add("series-exhibit");
    for (const tile of sheet.querySelectorAll(".design-tile")) {
      const art = tile.querySelector("img");
      const paper = document.createElement("span");
      paper.className = "exhibit-paper";
      paper.setAttribute("aria-hidden", "true");
      art.before(paper);
      paper.append(art);
      observer?.observe(tile);
    }
  }
})();
