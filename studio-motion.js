"use strict";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const mediaStates = new Map();
let manualMotion;
try {
  const saved = sessionStorage.getItem("sapphire-motion");
  if (saved === "paused" || saved === "playing") manualMotion = saved;
} catch { /* Direct-file browsing may have storage disabled. */ }

function motionEnabled() {
  return document.documentElement.dataset.motion === "playing";
}
function applyMotion() {
  const mode = manualMotion || (motionPreference.matches ? "paused" : "playing");
  document.documentElement.dataset.motion = mode;
  const label = mode === "playing" ? "暂停动态" : "播放动态";
  const toggle = document.getElementById("motion-toggle");
  document.getElementById("motion-text").textContent = label;
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
  document.getElementById("dialog-motion").textContent = label;
  document.getElementById("dialog-motion").setAttribute("aria-label",label);
  window.dispatchEvent(new Event("portfolio-motionchange"));
  refreshMedia();
}
function refreshMedia() {
  const modal = document.querySelector("dialog[open]");
  for (const [video,state] of mediaStates) {
    if (!video.isConnected) {
      video.pause(); mediaObserver.unobserve(video); mediaStates.delete(video);continue;
    }
    const active = motionEnabled() && !document.hidden && !state.paused && state.visible && (!modal || modal.contains(video));
    if (active) video.play().catch(()=>{});
    else video.pause();
    if (state.control) {
      const paused = state.paused || !motionEnabled();
      state.control.textContent = paused ? "播放预览" : "暂停预览";
      state.control.setAttribute("aria-label",state.control.textContent);
    }
  }
}
const mediaObserver = new IntersectionObserver(changes=>{
  for (const change of changes) {
    const state = mediaStates.get(change.target);
    if (state) state.visible = change.isIntersecting;
  }
  refreshMedia();
},{threshold:0.03});
function makeH5Movie(entry, controls=false) {
  const frame = document.createElement("div");
  frame.className = (controls ? "h5-stage " : "h5-board ") + entry.id;
  frame.style.setProperty("--poster",'url("'+entry.cover+'")');
  const video = document.createElement("video");
  video.className="h5-media";
  video.muted = true; video.defaultMuted = true; video.playsInline = true; video.loop = true;
  video.preload = controls ? "auto" : "metadata";
  video.poster = entry.cover;
  video.src = "assets/motion/"+entry.id+".mp4";
  video.setAttribute("aria-label",entry.id==="reading"?"书香打卡实际操作，搜索书店、查看门店与活动日历":entry.title+(entry.id==="banquet"?"原作长卷导览":"原作界面动效"));
  if (!controls && entry.id==="herbs") {
    const mark = document.createElement("span"); mark.className="h5-mark"; mark.textContent=entry.title;mark.setAttribute("aria-hidden","true");frame.append(mark);
  }
  frame.append(video);
  const state = {visible:false,paused:false,control:null};
  if(controls) {
    const control = document.createElement("button");
    control.className="preview-control";control.type="button";control.textContent="暂停预览";
    control.addEventListener("click",()=>{
      if(!motionEnabled()) {manualMotion="playing";state.paused=false;applyMotion()}
      else {state.paused=!state.paused;refreshMedia()}
    });
    frame.append(control);state.control=control;
  }
  mediaStates.set(video,state);mediaObserver.observe(video);
  return frame;
}
function toggleMotion(){
  manualMotion = motionEnabled() ? "paused" : "playing";
  try {sessionStorage.setItem("sapphire-motion",manualMotion)} catch {}
  applyMotion();
}
for (const id of ["motion-toggle","dialog-motion"]) document.getElementById(id).addEventListener("click",toggleMotion);
motionPreference.addEventListener("change",()=>{manualMotion=undefined;applyMotion()});
document.addEventListener("visibilitychange",refreshMedia);
applyMotion();

const signature = document.getElementById("studio-title");
if (signature && "IntersectionObserver" in window) {
  const signatureObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    signatureObserver.disconnect();
    if (!motionEnabled() || motionPreference.matches) return;
    signature.classList.add("is-writing");
    const finishWriting = () => {
      signature.classList.remove("is-writing");
      window.removeEventListener("portfolio-motionchange",finishWriting);
    };
    const penStrokes = signature.querySelectorAll(".signature-trace");
    penStrokes[penStrokes.length-1].addEventListener("animationend",finishWriting,{once:true});
    window.addEventListener("portfolio-motionchange",finishWriting,{once:true});
  }, {threshold:.35});
  signatureObserver.observe(signature);
}
