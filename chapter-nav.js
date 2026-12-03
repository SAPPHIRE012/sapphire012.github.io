(() => {
  const nav = document.querySelector(".page-bookmark");
  const toggle = document.getElementById("bookmark-toggle");
  const panel = document.getElementById("bookmark-links");
  const primaryLinks = [...panel.querySelectorAll("a")];
  const scrollArea = element("div", "contents-scroll");
  const list = element("div", "contents-list");
  const marker = element("i", "contents-nib");
  marker.setAttribute("aria-hidden", "true");
  list.append(marker);
  scrollArea.append(list);
  panel.replaceChildren(scrollArea);
  const stops = [];
  function register(link, target) {
    stops.push({link, target});
  }
  // The same rendered series titles label both the work and its contents entry.
  for (const primary of primaryLinks) {
    const section = byId(primary.hash.slice(1));
    const group = element("div", "contents-group");
    group.append(primary);
    list.append(group);
    register(primary, section);
    const children = [];
    function add(target, title, id) {
      if (id) target.id = id;
      children.push([target, title]);
    }
    switch (section.id) {
      case "campus":
      case "interests":
        if (section.id === "interests") add(byId("interest-spread"), "方巾与生日应援周边");
        for (const target of section.querySelectorAll("#campus-feature,.print-group")) {
          add(target, target.querySelector("h3").textContent);
        }
        break;
      case "projects":
        for (const target of section.querySelectorAll(".case")) {
          const id = target.classList.contains("case-herbs") ? "herbs" : "banquet";
          add(target, target.querySelector("h4").textContent, "project-" + id);
        }
        add(byId("reading-project"), "书香打卡");
        break;
      case "video":
        section.querySelectorAll(".film-work").forEach((target, index) => {
          add(target, target.querySelector("h3").textContent, "film-" + filmWorks[index].id);
        });
        break;
      case "recognition":
        for (const target of section.querySelectorAll(".honor-story")) {
          add(target, target.querySelector("h3").textContent);
        }
        break;
    }
    for (const [target, title] of children) {
      const link = element("a", "contents-sub", title);
      link.href = "#" + target.id;
      group.append(link);
      register(link, target);
    }
  }

  const track = toggle.querySelector(".edge-track > path");
  const edgeNib = toggle.querySelector(".edge-nib");
  const trackLength = track.getTotalLength();
  let active;
  let pinned = false;
  let requested;
  let frame = 0;
  function alignMarker() {
    const y = active.link.offsetTop + active.link.offsetHeight / 2;
    marker.style.transform = "translateY(" + y + "px) rotate(-17deg)";
    if (y < scrollArea.scrollTop + 9 || y > scrollArea.scrollTop + scrollArea.clientHeight - 9) {
      scrollArea.scrollTop = y - scrollArea.clientHeight * .48;
    }
  }
  function update() {
    frame = 0;
    const readingLine = Math.min(innerHeight * .24, 155);
    const point = track.getPointAtLength(trackLength * Math.min(1, Math.max(0,
      scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))));
    edgeNib.setAttribute("transform", "translate(" + point.x + " " + point.y + ") rotate(-15)");
    let current = stops[0];
    let top = -Infinity;
    for (const stop of stops) {
      const y = stop.target.getBoundingClientRect().top;
      if (y <= readingLine && (y > top + 1 || (Math.abs(y - top) <= 1 && stop === requested))) {
        top = y;
        current = stop;
      }
    }
    if (active === current) return;
    active?.link.removeAttribute("aria-current");
    active = current;
    active.link.setAttribute("aria-current", "location");
    toggle.title = "目录 · " + active.link.textContent;
    if (!panel.hidden) alignMarker();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function show(open) {
    if (open === !panel.hidden) return;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      update();
      alignMarker();
    } else pinned = false;
  }
  nav.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") show(true); });
  nav.addEventListener("pointerleave", () => {
    if (!pinned && !panel.contains(document.activeElement)) show(false);
  });
  toggle.addEventListener("click", () => { pinned = !pinned; show(pinned); });
  panel.addEventListener("click", e => {
    const link = e.target.closest("a");
    if (!link) return;
    requested = stops.find(stop => stop.link === link);
    show(false);
    schedule();
  });
  document.addEventListener("pointerdown", e => { if (!nav.contains(e.target)) show(false); });
  nav.addEventListener("focusout", e => { if (!nav.contains(e.relatedTarget)) show(false); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !panel.hidden) {
      if (nav.contains(document.activeElement)) toggle.focus({preventScroll:true});
      show(false);
    }
  });
  window.addEventListener("scroll", schedule, {passive:true});
  window.addEventListener("resize", schedule);
  window.addEventListener("hashchange", () => {
    requested = stops.find(stop => stop.link.hash === location.hash);
    schedule();
  });
  requested = stops.find(stop => stop.link.hash === location.hash);
  new ResizeObserver(schedule).observe(document.querySelector("main"));
  update();
})();
