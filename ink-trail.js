(() => {
  'use strict';

  const main = document.querySelector('main');
  const desk = main?.querySelector('.desk');
  if (!desk || document.querySelector('.ink-trail')) return;

  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, name) => {
    const node = document.createElementNS(ns, tag);
    node.setAttribute('class', name);
    return node;
  };
  const canvas = make('svg', 'ink-trail');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('focusable', 'false');
  const path = make('path', 'ink-trail-path');
  const pen = make('path', 'ink-trail-pen');
  pen.setAttribute('d', 'M-4.4-1.4 Q-4.8-2.6-2.6-2.7 L3.1-2.25 Q4.6-2.1 4.4-.5 L4 1.5 Q3.7 2.65 2 2.5 L-3.2 1.95 Q-4.6 1.8-4.4.65Z');
  canvas.append(path, pen);
  document.body.append(canvas);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  let samples = [];
  let total = 0;
  let drawn = 0;
  let target = 0;
  let paintFrame = 0;
  let measureFrame = 0;
  let lastTime = 0;
  let firstPaint = true;
  let signature = "";

  // Record the curve as it is composed, so scroll position maps to the local
  // part of the drawing even where a flourish takes a long route across a gap.
  function drawLayout() {
    measureFrame = 0;
    const page = document.body.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    const h = Math.ceil(page.height);
    if (!w || !h) return;
    const mobile = w <= 700;
    function rect(selector) {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return { left:r.left-page.left, right:r.right-page.left, top:r.top-page.top,
        bottom:r.bottom-page.top, width:r.width, height:r.height };
    }
    const drawing = rect('.desk img') || rect('.desk');
    const campus = rect('#campus');
    if (!drawing || !campus) return;
    const gutter = Math.max(11, Math.min(campus.left, w-campus.right));
    const inset = clamp(gutter*.46, 5, mobile ? 29 : 116);
    let side = -1;
    const rail = (s) => s < 0 ? inset : w-inset;
    // Continue the existing pencil stroke at the right-hand tip of the sketch.
    let x = drawing.left + drawing.width*.982;
    let y = drawing.top + drawing.height*.757;
    let length = 0;
    let d = 'M '+x.toFixed(2)+' '+y.toFixed(2);
    const table = [{ y, length:0 }];
    function curve(x1, y1, x2, y2, x3, y3) {
      // Keep control points within the paper too, so nothing protrudes
      // from a narrow gutter and creates horizontal scrolling.
      x1=clamp(x1,3,w-3); x2=clamp(x2,3,w-3); x3=clamp(x3,3,w-3);
      const coords=[x1,y1,x2,y2,x3,y3];
      d+=' C '+coords.map(n=>n.toFixed(2)).join(' ');
      const rough = Math.hypot(x1-x,y1-y)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2);
      const steps = clamp(Math.ceil(rough/18), 8, 110);
      let px=x,py=y;
      for(let i=1;i<=steps;i++) {
        const t=i/steps, u=1-t;
        const nx=u*u*u*x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3;
        const ny=u*u*u*y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3;
        length+=Math.hypot(nx-px,ny-py);
        table.push({y:Math.max(table[table.length-1].y+.002,ny),length});
        px=nx;py=ny;
      }
      x=x3;y=y3;
    }

    const railWobble = Math.min(inset*.51, mobile?9:32);
    const towardPage = () => -side;
    // Travel in the margin while text and artwork occupy the spread.
    function marginTo(end) {
      if (end<=y) return;
      const from=y, dy=end-y, center=rail(side), s=towardPage();
      curve(x+s*railWobble,from+dy*.28,center-s*railWobble,from+dy*.64,center,end);
    }
    // Cross only a measured empty strip. In tight gaps the line makes a
    // shorter marginal loop instead of traversing a label or an image.
    function passGap(lower, upper, cross, accent) {
      if (!Number.isFinite(lower)||!Number.isFinite(upper)||upper<=y) return;
      const start=Math.max(lower+3,y), room=upper-start-3;
      if(room<10) {marginTo(upper);return}
      const s=towardPage(), left=rail(side), right=rail(-side);
      const mid=start+room*(accent ? .55 : .45);
      marginTo(start);
      if (cross && room>=(mobile?22:26)) {
        const delta=right-left;
        curve(left,mid, left+delta*.13,mid+room*.12, left+delta*.30,mid);
        curve(left+delta*.53,mid-room*.29, right-delta*.22,mid+room*.32,right-delta*.08,mid+room*.10);
        curve(right-delta*.015,mid+room*.01, right,mid+room*.04,right,upper);
        side=-side;
      } else {
        const reach = room>22 ? Math.min(w*(mobile ? .19 : .24), room*2.55) : railWobble;
        curve(left,start+room*.60, left+s*reach*.38,start+room*.80,left+s*reach*.76,start+room*.60);
        curve(left+s*reach*1.12,start+room*.36,left+s*reach*.98,start+room*.12,left+s*reach*.65,start+room*.35);
        curve(left+s*reach*.26,start+room*.67,left,start+room*.80,left,upper);
      }
    }
    const introCopy=rect('.cover-copy');
    const belowImage = introCopy && introCopy.top >= drawing.bottom-1;
    const under = belowImage
      ? drawing.bottom + Math.max(1,(introCopy.top-drawing.bottom)*.4)
      : drawing.bottom + clamp(drawing.height*.12,15,46);
    const tipRoom = belowImage ? w-4 : (introCopy?.left || w)-8;
    const turn = clamp(drawing.right+drawing.width*.08, drawing.right, Math.max(drawing.right,tipRoom));
    const sweep = drawing.left + drawing.width*.61;
    curve(x+drawing.width*.06,y+drawing.height*.042,turn+drawing.width*.014,under-8,sweep,under);
    curve(drawing.left+drawing.width*.38,under+2,drawing.left+drawing.width*.17,under-2,drawing.left,under);
    curve(drawing.left-inset*.37,under+1,rail(side),under+2,rail(side),under+Math.min(inset*.4,22));
    const homeBottom=Math.max(drawing.bottom,introCopy?.bottom||0);
    const firstHeading=rect('#selected-title')||rect('#works-title')||campus;
    passGap(homeBottom+4,firstHeading.top-8,true,false);

    const interests=rect('#interests');
    const interestsTitle=rect('#interest-title')||interests;
    if(interestsTitle) passGap(campus.bottom,interestsTitle.top-8,true,true);
    const extra=rect('#extra-work')||interests;
    const projects=rect('#projects-title')||rect('#projects');
    if(extra && projects) passGap(extra.bottom,projects.top-8,false,true);

    const stories=rect('#cases');
    const reading=rect('#reading-project');
    const readingTitle=rect('.digital-intro')||rect('#reading-project .reading-open')||reading;
    if (stories && readingTitle) passGap(stories.bottom,readingTitle.top-6,true,false);
    const research=rect('#research')||reading;
    const video=rect('#video-title')||rect('#video');
    if(research&&video) passGap(research.bottom,Math.min(video.top,rect('#video-stage')?.top||video.top)-6,false,true);

    const recognition = rect('#recognition');
    const filmEnd = rect('#video-stage') || video;
    if (filmEnd && recognition) passGap(filmEnd.bottom,rect('#honors-title').top-8,true,false);
    const lastWork = recognition || filmEnd;
    const footer = rect('footer .footer-name') || rect('footer');
    if(lastWork && footer) {
      const low=lastWork.bottom+6, high=footer.top-6;
      if(high>low+10) {
        // A small curled signature in the last scrap of paper.
        marginTo(low);
        const room=high-low, s=towardPage(), run=Math.min(w*.32,room*2.9);
        const origin=rail(side);
        curve(origin,low+room*.72,origin+s*run*.38,high,origin+s*run*.62,low+room*.62);
        curve(origin+s*run*.86,low+room*.20,origin+s*run*.85,low+room*.24,origin+s*run*.73,low+room*.52);
        curve(origin+s*run*.61,low+room*.86,origin+s*run*.94,low+room*.86,origin+s*run,low+room*.71);
      } else marginTo(Math.max(y,high));
    }

    const layoutKey = w+' '+h+' '+d;
    if (signature === layoutKey) return;
    signature = layoutKey;
    canvas.setAttribute('viewBox','0 0 '+w+' '+h);
    canvas.style.height=h+'px';
    path.setAttribute('d',d);
    total=path.getTotalLength();
    const correction=total/Math.max(length,1);
    samples=table.map(point=>({y:point.y,length:point.length*correction}));
    path.style.strokeDasharray=total+' '+(total+1);
    updateTarget();
    const intro = firstPaint && window.scrollY<8 && !still();
    firstPaint=false;
    drawn=intro ? Math.min(4,target) : target;
    paint();
    requestPaint();
  }

  function still() {
    return reduced.matches || document.documentElement.dataset.motion==='paused';
  }
  function updateTarget() {
    if (!total || !samples.length) return;
    const end=document.documentElement.scrollHeight-window.innerHeight;
    if(still() || (end>0 && window.scrollY>=end-2)) {target=total;return}
    const witness=window.scrollY+window.innerHeight*.70;
    let low=0, high=samples.length-1;
    while(low<high) {
      const middle=(low+high)>>1;
      if(samples[middle].y<witness) low=middle+1;
      else high=middle;
    }
    const before=samples[Math.max(0,low-1)], after=samples[low];
    const fraction=clamp((witness-before.y)/Math.max(.01,after.y-before.y),0,1);
    target=before.length+(after.length-before.length)*fraction;
  }
  function paint() {
    if(!total) return;
    const at=clamp(drawn,0,total);
    path.style.strokeDashoffset=String(total-at);
    canvas.classList.toggle('ink-still',still());
    if(still()) return;
    const tip=path.getPointAtLength(at);
    const prev=path.getPointAtLength(Math.max(0,at-2));
    const angle=Math.atan2(tip.y-prev.y,tip.x-prev.x)*180/Math.PI;
    pen.setAttribute('transform','translate('+tip.x+' '+tip.y+') rotate('+(angle-12)+')');
  }
  function step(time) {
    paintFrame=0;
    updateTarget();
    const dt=lastTime?Math.min(64,time-lastTime):16;
    lastTime=time;
    if(still()||Math.abs(target-drawn)<.55) {drawn=target;lastTime=0}
    else drawn+=(target-drawn)*(1-Math.exp(-dt/95));
    paint();
    if(drawn!==target) requestPaint();
  }
  function requestPaint() {
    if(!paintFrame&&!document.hidden) paintFrame=requestAnimationFrame(step);
  }
  function measure() {
    if(!measureFrame) measureFrame=requestAnimationFrame(drawLayout);
  }
  const observer=new ResizeObserver(measure);
  for(const el of [main,...document.querySelectorAll('.studio-inner,.folio, #campus,#interests,#projects,#extra-work,#video,footer')]) observer.observe(el);
  document.fonts?.ready.then(measure);
  document.addEventListener('visibilitychange',requestPaint);
  window.addEventListener('resize',measure);
  window.addEventListener('scroll',requestPaint,{passive:true});
  window.addEventListener('portfolio-motionchange',requestPaint);
  reduced.addEventListener('change',requestPaint);
  measure();
})();
