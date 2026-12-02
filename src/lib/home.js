import {panes,project,chapterAngles} from './glass-shell.js';

const story=document.querySelector('[data-expedition]');
const frame=story.querySelector('.cinema');
const opening=story.querySelector('.title-screen');
const notes=[...story.querySelectorAll('[data-feature]')];
const quiet=matchMedia('(prefers-reduced-motion: reduce), (max-height: 450px)');
const stops={destinations:.37,amazon:.37,sahara:.62,canyon:.90};
const shell=frame.querySelector('.shell-panes');
const mesh=panes.map((pane,i)=>{
  const group=shell.querySelector('[data-panel="'+i+'"]');
  return {pane,group,color:group.querySelector('.glass-color'),seam:group.querySelector('.glass-seam'),rim:group.querySelector('.glass-rim'),photo:group.querySelector('image'),clip:frame.querySelector('[data-clip="'+i+'"]')};
});
let lastAngle,order='';
function turnShell(angle){
  if(lastAngle===angle)return;
  lastAngle=angle;
  const layers=mesh.map((node,i)=>{
    const view=project(node.pane,angle);
    for(const poly of [node.color,node.seam,node.rim,node.clip])if(poly)poly.setAttribute('points',view.points);
    node.group.setAttribute('opacity',view.front?'1':'.42');
    node.color.setAttribute('fill-opacity',view.front?'.70':'.32');
    node.seam.setAttribute('stroke-width',view.front?'3.4':'2.4');
    if(node.photo){
      node.photo.setAttribute('opacity',view.front?'.37':'0');
      const box=node.color.getBBox();
      node.photo.setAttribute('x',box.x);node.photo.setAttribute('y',box.y);
      node.photo.setAttribute('width',Math.max(1,box.width));node.photo.setAttribute('height',Math.max(1,box.height));
    }
    return {i,depth:view.depth};
  }).sort((a,b)=>a.depth-b.depth);
  const next=layers.map(l=>l.i).join(',');
  if(next!==order){layers.forEach(l=>shell.append(mesh[l.i].group));order=next;}
}
function ease(begin,end,progress){
  const t=Math.max(0,Math.min(1,(progress-begin)/(end-begin)));
  return t*t*(3-2*t);
}
let scheduled=0,active=-2,quietScene=0;
function caption(index){
  if(active===index)return;
  active=index;notes.forEach((note,i)=>note.hidden=i!==index);
}
function render(){
  scheduled=0;
  if(quiet.matches){
    caption(quietScene);opening.inert=false;turnShell(chapterAngles[quietScene]);
    frame.style.setProperty('--sand',quietScene===1?1:0);
    frame.style.setProperty('--canyon',quietScene===2?1:0);
    return;
  }
  const p=Math.max(0,Math.min(1,-story.getBoundingClientRect().top/Math.max(1,story.offsetHeight-frame.offsetHeight)));
  const intro=1-ease(.015,.16,p),rise=ease(.21,.36,p);
  const sand=ease(.455,.57,p),canyon=ease(.735,.85,p);
  const style=frame.style;
  style.setProperty('--intro',intro);
  style.setProperty('--shift',(-45*(1-intro))+'px');
  style.setProperty('--forest',.38+.62*ease(0,.19,p));
  style.setProperty('--forest-y',(50-4*ease(0,.22,p))+'%');
  style.setProperty('--sand',sand);style.setProperty('--canyon',canyon);
  style.setProperty('--lift',((1-rise)*110)+'vh');
  style.setProperty('--object',ease(.22,.29,p)*(1-ease(.94,1,p)));
  if(rise>0)turnShell(chapterAngles[1]*ease(.40,.62,p)+(chapterAngles[2]-chapterAngles[1])*ease(.64,.90,p));
  style.setProperty('--exit',ease(.94,1,p));
  style.setProperty('--note',ease(.31,.37,p)*(1-Math.sin(Math.PI*sand))*(1-Math.sin(Math.PI*canyon))*(1-ease(.93,1,p)));
  caption(p<.31?-1:p<.5125?0:p<.7925?1:2);
  opening.inert=intro<.12;
}
function schedule(){if(!scheduled)scheduled=requestAnimationFrame(render);}
function jump(hash){
  const fraction=stops[hash.slice(1)];
  if(fraction===undefined||quiet.matches)return;
  const top=scrollY+story.getBoundingClientRect().top+(story.offsetHeight-frame.offsetHeight)*fraction;
  window.scrollTo({top,behavior:'instant'});render();
}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule);
window.addEventListener('hashchange',()=>jump(location.hash));
document.querySelectorAll('a[href]').forEach(link=>{
  const url=new URL(link.href);
  if(url.pathname===location.pathname && stops[url.hash.slice(1)]!==undefined){
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||quiet.matches)return;
      event.preventDefault();history.pushState(null,'',url.hash);jump(url.hash);
    });
  }
});
quiet.addEventListener('change',render);

// Unlisted classroom controls: title → pavilion → landscape tour → locations.
let slide=0,tourFrame=0;
function cancelTour(){cancelAnimationFrame(tourFrame);tourFrame=0;}
function scrollStory(fraction){
  const top=scrollY+story.getBoundingClientRect().top+(story.offsetHeight-frame.offsetHeight)*fraction;
  window.scrollTo({top,behavior:'instant'});render();
}
function startTour(){
  let elapsed=0,previous;
  if(quiet.matches){
    quietScene=0;render();
    frame.querySelector('.pavilion-lift').scrollIntoView({behavior:'instant',block:'start'});
  }else scrollStory(.21);
  function tick(now){
    // Pause elapsed time while the tab is hidden instead of skipping landscapes.
    if(previous!==undefined && !document.hidden)elapsed+=Math.min(now-previous,100);
    previous=now;
    if(quiet.matches){
      quietScene=elapsed<11000?0:elapsed<22000?1:2;render();
    }else{
      const progress=elapsed<3500 ? .21+.16*ease(0,3500,elapsed)
        : elapsed<7000 ? .37
        : elapsed<15000 ? .37+.25*ease(7000,15000,elapsed)
        : elapsed<18000 ? .62
        : .62+.28*ease(18000,26000,elapsed);
      scrollStory(progress);
    }
    if(elapsed<26000)tourFrame=requestAnimationFrame(tick);
    else tourFrame=0;
  }
  tourFrame=requestAnimationFrame(tick);
}
function present(index){
  cancelTour();slide=(index+4)%4;
  if(slide===0){quietScene=0;window.scrollTo({top:0,behavior:'instant'});render();}
  else if(slide===1)document.getElementById('experience').scrollIntoView({behavior:'instant',block:'start'});
  else if(slide===2)startTour();
  else document.getElementById('locations').scrollIntoView({behavior:'instant',block:'start'});
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){cancelTour();return;}
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  if(event.defaultPrevented||event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  if(event.target instanceof Element && event.target.closest('input,textarea,select,button,[contenteditable]:not([contenteditable="false"]),[role="slider"],[role="textbox"]'))return;
  if(document.querySelector('dialog[open],header details[open]'))return;
  event.preventDefault();present(slide+(event.key==='ArrowRight'?1:-1));
});
for(const name of ['wheel','touchstart','pointerdown','pagehide'])window.addEventListener(name,cancelTour,{passive:true});
document.addEventListener('keydown',event=>{
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))cancelTour();
});
window.addEventListener('hashchange',cancelTour);
function startAtTitle(){
  cancelTour();slide=0;quietScene=0;
  history.scrollRestoration='manual';
  if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
  window.scrollTo({top:0,left:0,behavior:'instant'});render();
}
window.addEventListener('pageshow',startAtTitle);
startAtTitle();
