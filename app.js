"use strict";

const byId = id => document.getElementById(id);
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(className, label, action) {
  const node = element("button",className,label);
  node.type = "button";node.addEventListener("click",action);
  return node;
}
function image(src,alt="") {
  const node=element("img");node.alt=alt;node.src=src;node.decoding="async";return node;
}
function exhibitionSrc(item) {
  const name = item.src.split("/").pop();
  return /^(objects-0[1-5]|haidian-0[1-8]|sfl-07)\.webp$/.test(name) ? "assets/cutouts/" + name : item.src;
}
function printDetail(entry,index) {
  const art = entry.images[index];
  const view = element("figure","selected-art");
  view.append(image(exhibitionSrc(art),art.title));
  const caption = element("figcaption","");
  caption.append(element("strong","",art.title));
  const full = element("a","evidence-link","查看原图");
  full.href = art.src;full.target="_blank";full.rel="noopener";
  caption.append(full);view.append(caption);
  return view;
}
const galleryEntries = [...window.galleryGroups,...window.extractedWorks];
const projects = window.projectEntries;
const entries = new Map([...galleryEntries,...projects].map(entry=>[entry.id,entry]));
const viewer=byId("viewer"),viewerBody=byId("viewer-body");

function makeLink(entry) {
  if (!entry.link) return null;
  const local = location.protocol==="file:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  if(entry.id==="reading"&&!local) return null;
  const link=element("a","action",entry.linkLabel);
  link.href=entry.link;link.target="_blank";link.rel="noopener noreferrer";
  return link;
}
function preview(entry,compact=true) {
  return makeH5Movie(entry,!compact);
}

function projectBody(entry) {
  if(entry.id==="video") return filmSection();
  const region=element("article","case-detail");
  const spread=element("div","case-spread"+(entry.id!=="herbs"?" is-wide":""));
  const visual=element("div","detail-visual "+entry.id);
  visual.append(preview(entry,false));
  const notes=element("div","case-notes");
  notes.append(element("p","lead",entry.summary));
  if(entry.role&&entry.id!=="video") notes.append(element("p","facts",[entry.role,entry.period].filter(Boolean).join(" · ")));
  const link=makeLink(entry);if(link) notes.append(link);
  spread.append(visual,notes);region.append(spread);
  if(entry.sections.length) {
    const details=element("details","notes");
    details.append(element("summary","","项目手记"));
    entry.sections.forEach(section=>details.append(element("h3","",section.title),element("p","",section.text)));
    region.append(details);
  }
  return region;
}
function drawFromDeck(origin, art) {
  if (!motionEnabled() || motionPreference.matches || !art.animate) return;
  const thumb = origin.querySelector("img");
  const from = thumb.getBoundingClientRect();
  const to = art.getBoundingClientRect();
  if (!to.width || !thumb.offsetWidth) return;
  const x = from.x + from.width/2 - (to.x + to.width/2);
  const y = from.y + from.height/2 - (to.y + to.height/2);
  const scale = thumb.offsetWidth / to.width;
  const angle = getComputedStyle(origin).getPropertyValue("--angle").trim() || "0deg";
  const flight = art.animate([
    {transform: `translate(${x}px,${y}px) rotate(${angle}) scale(${scale})`},
    {transform: `translate(${x*.93}px,${y*.92-34}px) rotate(${angle}) scale(${scale*1.1})`,offset:.28},
    {transform:"none"}
  ], {duration:470,easing:"cubic-bezier(.2,.7,.2,1)"});
  const settle = () => flight.cancel();
  window.addEventListener("portfolio-motionchange",settle);
  flight.finished.catch(()=>{}).finally(()=>window.removeEventListener("portfolio-motionchange",settle));
}
function openDetail(entry, startIndex=0, origin=null) {
  byId("viewer-title").textContent=entry.title;
  byId("dialog-motion").hidden = Boolean(entry.images);
  viewer.classList.toggle("deck-detail",Boolean(origin));
  if(entry.images) {
    const detail=element("article","gallery-detail");
    const work = printDetail(entry,startIndex);
    if (origin) {
      const thumb = origin.querySelector("img");
      const art = work.querySelector("img");
      art.width = thumb.naturalWidth || 640;
      art.height = thumb.naturalHeight || 900;
      art.style.setProperty("--poster-ratio", art.width / art.height);
      art.style.backgroundImage = "url(" + JSON.stringify(thumb.currentSrc || thumb.src) + ")";
    }
    detail.append(work);
    viewerBody.replaceChildren(detail);
  } else viewerBody.replaceChildren(projectBody(entry));
  viewer.showModal();viewer.scrollTop=0;byId("close").focus({preventScroll:true});refreshMedia();
  if (origin) drawFromDeck(origin,viewerBody.querySelector(".selected-art img"));
  window.dispatchEvent(new Event("portfolio-viewchange"));
}
byId("close").addEventListener("click",()=>viewer.close());
viewer.addEventListener("click",ev=>{if(ev.target===viewer) viewer.close()});
viewer.addEventListener("close",()=>{
  if (viewer.open) return;
  viewerBody.replaceChildren();refreshMedia();window.dispatchEvent(new Event("portfolio-viewchange"));
});

function gallerySection(entry) {
  const group = element("section","print-group");
  group.id = "series-" + entry.id;
  group.append(element("h3","",entry.title));
  if (entry.id === "editorial-covers") {
    for (const [title,publication] of [["外院人 · 栏目头图","外院人"],["保研主题推文",undefined]]) {
      const edition = element("div","cover-edition");
      const sheet = contactSheet(entry,null,item=>item.publication === publication);
      if (publication) sheet.dataset.series = "sfl-covers";
      edition.append(element("h4","",title),sheet);
      group.append(edition);
    }
  } else {
    if (entry.id === "lawplus") group.append(element("p","deck-hint","点一张海报，抽出来看全幅。"));
    group.append(contactSheet(entry));
  }
  return group;
}

function contactSheet(entry, labels, include=()=>true) {
  const grid = element("div","design-sheet");
  grid.dataset.series = entry.id;
  entry.images.forEach((item,index) => {
    if (!include(item)) return;
    const card = button("design-tile","",()=>openDetail(entry,index,entry.id === "lawplus" ? card : null));
    if (entry.id === "lawplus") card.dataset.poster = item.src.split("/").pop();
    const display = exhibitionSrc(item);
    const thumb = display === item.src && !item.publication ? "assets/gallery-motion/" + item.src.split("/").pop() : display;
    const art = image(thumb,"");
    art.loading = "lazy";
    card.append(art,element("span","",labels?.[index] || item.title));
    card.style.setProperty("--tile-index",index);
    grid.append(card);
  });
  return grid;
}
byId("campus-feature").append(element("h3","","外国语学院活动视觉"), contactSheet(entries.get("sfl"),[
  "毕业生双选会","双选会与校友活动","暑期实践服","文化节主视觉","新年晚会","毕业典礼主视觉","迎新跑拱门"
]));
for(const id of ["ihss","lawplus","lawnight"]) byId("campus-list").append(gallerySection(entries.get(id)));

const interests=entries.get("objects");
function objectCard(item,index) {
  const card=button("object-card"+(index===0?" scarf":""),"",()=>openDetail(interests,index));
  card.setAttribute("aria-label","查看"+item.title);
  const mat=element("div","object-mat");
  card.dataset.item = item.src.split("/").pop().replace(".webp","");
  const preview=image(exhibitionSrc(item),item.title);preview.loading="lazy";
  mat.append(preview);
  const caption=element("div","object-caption");caption.append(element("h4","",index === 0 ? "Super Junior 方巾" : item.title));
  if(index===0) caption.append(element("p","scarf-note","方巾中央是团名和角色图案，四边排着蓝色花纹与英文字样。"));
  card.append(mat,caption);
  return card;
}
const shelf=element("div","object-shelf");
const scarfCard=objectCard(interests.images[0],0);
for(const [i,item] of interests.images.entries()) if(i>0) shelf.append(objectCard(item,i));
const side=element("div","object-side");
side.append(shelf);
byId("interest-spread").append(scarfCard,side);

for (const entry of window.extractedWorks) {
  if (entry.id !== "illustration") byId(entry.section + "-prints").append(gallerySection(entry));
}
byId("haidian-designs").append(contactSheet(entries.get("haidian")));

const illustrations = entries.get("illustration");
const figureLine = element("div","figure-line");
const characterNames = ["粉衣盘发","缟素帷帽","青衣高髻","褐衣凤冠"];
characterNames.forEach((name,index) => {
  const figure = button("character-print","",()=>openDetail(illustrations,0));
  figure.setAttribute("aria-label","殷温娇 · " + name + "，查看四幅人物原稿");
  const art = image("assets/recognition/yin-" + (index+1) + ".webp",name);
  art.loading = "lazy";
  figure.append(art);
  figureLine.append(figure);
});
const applications = button("character-objects","",()=>openDetail(illustrations,1));
applications.setAttribute("aria-label","放大水杯和夜灯设计");
const objectsImage = image(illustrations.images[1].src,"殷温娇的杯身图案与发光夜灯");
objectsImage.loading = "lazy";
applications.append(objectsImage);
byId("character-originals").append(figureLine,applications);

const projectDescriptions={
  banquet:"我们把青铜礼器画回古代宴席。沿长卷入席，点开一件器物，就能读到它在宴饮中的用法。",
  herbs:"玩家在杏林膳坊接待来客、查阅典籍，再把选好的食材拖进厨房，配成一道药膳。"
};
for(const id of ["banquet","herbs"]){
  const entry=entries.get(id);
  const card=element("article","case case-"+id);
  const open=button("case-open","",()=>openDetail(entry));open.setAttribute("aria-label","查看"+entry.title);
  const media=element("div","case-media "+id);media.append(preview(entry));
  const meta=element("div","card-meta");meta.append(element("h4","",entry.title),element("small","",id==="banquet"?"互动长卷":"角色扮演"));
  open.append(meta,element("p","case-desc",projectDescriptions[id]),media);
  if (id === "banquet") open.append(element("p","project-award","第十三届全国大学生新媒体创意大赛一等奖"));
  card.append(open);byId("cases").append(card);
}
const reading=entries.get("reading");
const readingOpen=button("reading-open","",()=>openDetail(reading));
readingOpen.setAttribute("aria-label","查看书香打卡");
const readingArt=element("div","reading-art");readingArt.append(preview(reading));
const readingCopy=element("div","reading-copy");
readingCopy.append(element("h4","","书香打卡"),element("p","reading-subtitle","北京阅读空间地图与活动日历"),element("p","case-desc","想参加一场读书活动，先要找到门店，还得查清开放时间。我独立做了「书香打卡」，把北京的阅读空间标在地图上，再把各处举办的活动排进日历。"));
const facts=element("div","reading-facts");
for(const [number,label] of [["576","处阅读空间"],["200+","条活动记录"]]){
  const fact=element("span","");fact.append(element("b","",number),document.createTextNode(label));facts.append(fact);
}
readingCopy.append(facts,element("span","case-invite","看看地图怎样使用"));
readingOpen.append(readingArt,readingCopy);byId("reading-project").append(readingOpen);

const video=entries.get("video");
const filmWorks = [
  { id: "ditan", title: "地坛书市散记", intro: "跟着镜头逛地坛书市，看摊主补书、读者翻书，听书摊间的交谈。" },
  { id: "fengyan", title: "在“风烟里”相遇", intro: "一次与徐泓教授的读书小聚，也是我们送给老师的一份影像礼物。" }
];
function filmSection() {
  const films = element("div", "film-works");
  for (const film of filmWorks) {
    const item = element("article", "film-work");
    const movie = element("video", "film-excerpt");
    movie.src = "assets/motion/" + film.id + ".mp4";
    movie.poster = "assets/motion/" + film.id + "-cover.webp";
    movie.muted = movie.defaultMuted = true;
    movie.playsInline = movie.loop = movie.controls = true;
    movie.preload = "metadata";
    movie.setAttribute("aria-label",film.title + "，13 秒片段");
    const state = { visible: false, paused: false };
    mediaStates.set(movie,state);
    mediaObserver.observe(movie);
    movie.addEventListener("pause", () => {
      if (movie.paused && state.visible && motionEnabled() && !document.hidden &&
          !document.querySelector("dialog[open]:not(:has(.film-excerpt))")) state.paused = true;
    });
    movie.addEventListener("play", () => { state.paused = false; });
    const caption = element("header", "film-caption");
    const full = element("a","case-invite","观看完整版 ↗");
    full.href = "assets/motion/" + film.id + "-full.mp4";
    full.target = "_blank"; full.rel = "noopener";
    caption.append(element("h3","",film.title),element("p","",film.intro));
    item.append(caption,movie,full);
    if (film.id === "fengyan") {
      const note = element("blockquote","film-quote");
      note.append(element("p","","“这是她们的作业，送我的礼物。”"),
        element("cite","","徐泓教授转发此片时写道 · 2026 年 11 月 25 日"));
      const proof = element("a","repost-print");
      proof.href = "assets/recognition/xu-hong-repost.png";proof.target="_blank";proof.rel="noopener";
      const post = image(proof.href,"徐泓教授转发《在“风烟里”相遇》的原图，点击放大");
      post.loading="lazy";proof.append(post);
      const response = element("div","film-response");
      response.append(note,proof);item.append(response);
    }
    films.append(item);
  }
  const channel=makeLink(video);channel.textContent="前往微信视频号 ↗";
  films.append(channel);
  return films;
}
byId("video-stage").append(filmSection());

// A link to one work opens its screening immediately; closing returns to its section.
const requestedId = new URLSearchParams(location.search).get("work");
const isShirt = requestedId === "campus-shirt";
const requestedWork = entries.get(isShirt ? "campus-apparel" : requestedId);
if (requestedWork) {
  const sectionId = requestedWork.id === "illustration" ? "journey-characters" : requestedWork.section || (requestedWork.id === "haidian" ? "haidian-award" :
    requestedWork.id === "objects" ? "interests" : requestedWork.images ? "campus" :
    requestedWork.id === "video" ? "video" : "projects");
  (byId("series-" + requestedWork.id) || byId(sectionId)).scrollIntoView({behavior:"instant"});
  const shirtIndex = isShirt ? requestedWork.images.findIndex(item=>item.src.endsWith("/objects-02.webp")) : 0;
  openDetail(requestedWork,shirtIndex);
}
