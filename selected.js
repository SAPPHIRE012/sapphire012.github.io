(() => {
  const spread = byId("selected-spread");

  function work(kind, title) {
    const figure = element("figure", "pick pick-" + kind);
    const plate = element("div", "pick-plate");
    figure.append(plate, element("figcaption", "", title));
    spread.append(figure);
    return plate;
  }

  function print(plate, group, file, width, height) {
    const entry = entries.get(group);
    const index = entry.images.findIndex(item => item.src.endsWith("/" + file + ".webp"));
    const item = entry.images[index];
    const trigger = button("pick-print", "", () => openDetail(entry, index));
    trigger.setAttribute("aria-label", "放大" + item.title);
    const source = exhibitionSrc(item);
    const art = image(source === item.src ? "assets/gallery-motion/" + file + ".webp" : source);
    art.width = width;
    art.height = height;
    art.loading = "lazy";
    trigger.append(art);
    plate.append(trigger);
  }

  print(work("graduation", "前程似锦 · 2026 届毕业典礼"), "sfl", "sfl-08", 820, 490);
  const folder = work("folder", "外国语学院文件袋");
  print(folder, "sfl", "sfl-09", 578, 820);
  print(folder, "sfl", "sfl-10", 582, 820);
  print(work("lecture", "文学随笔的形式特点"), "ihss", "ihss-05", 475, 680);
  print(work("scarf", "Super Junior 方巾"), "objects", "objects-01", 1502, 1502);
  print(work("fair", "外国语学院秋季双选会"), "sfl", "sfl-01", 640, 390);

  for (const [id, width, height] of [["reading", 520, 342], ["herbs", 224, 398]]) {
    const entry = entries.get(id);
    const plate = work(id, entry.title);
    const trigger = button("pick-print", "", () => openDetail(entry));
    trigger.setAttribute("aria-label", "查看" + entry.title);
    const preview = element("img");
    preview.alt = entry.title + "操作片段";
    preview.width = width;
    preview.height = height;
    preview.loading = "lazy";
    const updatePreview = () => {
      preview.src = "assets/motion/" + id + "-selected." + (motionEnabled() ? "gif" : "webp");
    };
    updatePreview();
    window.addEventListener("portfolio-motionchange", updatePreview);
    trigger.append(preview);
    plate.append(trigger);
  }

  const toggle = byId("bookmark-toggle");
  const nav = toggle.closest("nav");
  const links = byId("bookmark-links");
  let pinned = false;
  function show(open) {
    links.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (!open) pinned = false;
  }
  nav.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") show(true);
  });
  nav.addEventListener("pointerleave", () => {
    if (!pinned && !links.contains(document.activeElement)) show(false);
  });
  toggle.addEventListener("click", () => {
    pinned = !pinned;
    show(pinned);
  });
  links.addEventListener("click", event => {
    if (event.target.closest("a")) show(false);
  });
  document.addEventListener("pointerdown", event => {
    if (!nav.contains(event.target)) show(false);
  });
  nav.addEventListener("focusout", event => {
    if (!nav.contains(event.relatedTarget)) show(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !links.hidden) {
      if (nav.contains(document.activeElement)) toggle.focus({preventScroll:true});
      show(false);
    }
  });
})();
