(() => {
  const mount = document.getElementById("haidian-designs");
  const entry = entries.get("haidian");
  if (!mount || !entry) return;

  const stage = element("div", "brand-orbit");
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "海淀就业与三个子品牌的横式、竖式标识");

  const svgNS = "http://www.w3.org/2000/svg";
  function makeSvgElement(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function addLinks(layout, curves) {
    const diagram = makeSvgElement("svg", {
      viewBox: "0 0 1000 500", preserveAspectRatio: "none", "aria-hidden": "true",
      class: "brand-orbit-links brand-orbit-links-" + layout
    });
    for (const [i, d] of curves.entries()) {
      const base = makeSvgElement("path", {d, class: "brand-ink-line"});
      const pulse = makeSvgElement("path", {d, pathLength: 100, class: "brand-ink-pulse"});
      pulse.style.setProperty("--ink-delay", (-i * 2.1) + "s");
      diagram.append(base, pulse);
    }
    stage.append(diagram);
  }

  addLinks("wide", [
    "M 391,211 C 349,189 337,135 294,137 S 246,160 237,181",
    "M 588,208 C 634,196 637,112 687,109",
    "M 586,295 C 648,306 632,383 690,396"
  ]);
  addLinks("narrow", [
    "M 486,174 C 483,157 539,140 508,108",
    "M 348,277 C 301,302 192,311 213,349",
    "M 664,276 C 730,287 812,315 787,349"
  ]);

  const brands = [
    ["海淀就业", "main"], ["创芯海淀", "chip"],
    ["灵动海淀", "flex"], ["菁才海淀", "talent"]
  ];
  for (const [name, position] of brands) {
    const node = element("div", "brand-node brand-node-" + position);
    node.setAttribute("role", "group");
    node.setAttribute("aria-label", name);
    if (position === "main") {
      node.append(element("span", "brand-node-role", "主品牌"));
    }
    const pair = element("div", "brand-pair");
    entry.images.forEach((art, index) => {
      const [brand, variant] = art.title.split(/\s*·\s*/);
      if (brand !== name) return;
      const control = button("brand-variant", "", () => openDetail(entry, index));
      control.setAttribute("aria-label", "查看" + brand + variant + "标识");
      const img = image(exhibitionSrc(art), "");
      img.loading = "lazy";
      control.append(img, element("span", "brand-variant-label", variant));
      pair.append(control);
    });
    node.append(pair);
    stage.append(node);
  }
  mount.replaceChildren(stage);
  const observer = new IntersectionObserver(([change]) => {
    stage.classList.toggle("is-visible", change.isIntersecting);
  });
  observer.observe(stage);
})();
