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

  // Move a print and its caption together. A short press still opens the artwork.
  let drag;
  let cancelClick = false;
  spread.addEventListener("dragstart", event => event.preventDefault());
  spread.addEventListener("pointerdown", event => {
    cancelClick = false;
    const pick = event.target.closest(".pick");
    if (!pick || event.button !== 0) return;
    const bounds = spread.getBoundingClientRect();
    const frame = pick.getBoundingClientRect();
    drag = { pick, id: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: Number(pick.dataset.x || 0), y: Number(pick.dataset.y || 0),
      left: bounds.left - frame.left, right: bounds.right - frame.right,
      top: bounds.top - frame.top, bottom: bounds.bottom - frame.bottom };
  });
  window.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved && event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
      drag = null;
      return;
    }
    if (!drag.moved) {
      drag.moved = true;
      drag.pick.setPointerCapture(drag.id);
      spread.querySelector(".on-top")?.classList.remove("on-top");
      drag.pick.classList.add("on-top", "dragging");
    }
    const x = drag.x + Math.max(drag.left, Math.min(drag.right, dx));
    const y = drag.y + Math.max(drag.top, Math.min(drag.bottom, dy));
    drag.pick.style.translate = x + "px " + y + "px";
    drag.pick.dataset.x = x;
    drag.pick.dataset.y = y;
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    cancelClick = Boolean(drag.moved);
    drag.pick.classList.remove("dragging");
    drag = null;
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  spread.addEventListener("click", event => {
    if (cancelClick && event.detail) {
      event.stopImmediatePropagation();
      cancelClick = false;
    }
  }, true);
  let layoutWidth = spread.clientWidth;
  new ResizeObserver(() => {
    if (spread.clientWidth === layoutWidth) return;
    layoutWidth = spread.clientWidth;
    for (const pick of spread.children) {
      pick.style.translate = "";
      delete pick.dataset.x;
      delete pick.dataset.y;
    }
  }).observe(spread);
})();
