/* Shared by the homepage and /professionals/: header menu, Quran words, and the step player. */
const CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Draw an ayah. Every word is one outline, so it wraps like text on any screen. */
function drawAyah(host,key){
  const ws=QURAN[key];
  host.setAttribute('role','img');
  host.innerHTML=ws.map(o=>`<span class="w" style="--w:${o.w/1000}"><svg viewBox="0 -1160 ${o.w} 1620" aria-hidden="true"><path d="${o.d}"/></svg></span>`).join('');
  return [...host.children];
}

/* A story in steps. root holds .steps buttons; show(i) draws step i. It plays by itself
   only while on screen, stops for good once someone presses Pause, and never starts by
   itself for visitors who asked for less motion. ms is one time for every step, or a list. */
function story(root,show,ms=5200){
  const btns=[...root.querySelectorAll('.steps button')],pause=root.querySelector('.pause');
  let i=0,seen=false,stopped=CALM,t=0;
  btns.forEach(b=>{if(!b.querySelector('i'))b.append(document.createElement('i'))});
  function go(n){i=(n+btns.length)%btns.length;const d=ms[i]||ms;root.style.setProperty('--t',d+'ms');
    btns.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    clearTimeout(t);show(i);
    root.classList.toggle('playing',seen&&!stopped);
    if(seen&&!stopped)t=setTimeout(()=>go(i+1),d);}
  btns.forEach((b,k)=>b.addEventListener('click',()=>go(k)));
  function label(){if(pause)pause.textContent=stopped?'Play the steps':'Pause'}
  if(pause)pause.addEventListener('click',()=>{stopped=!stopped;label();go(i)});
  label();go(0);
  new IntersectionObserver(es=>{const now=es.at(-1).isIntersecting;if(now===seen)return;seen=now;
    if(seen)go(i);else{clearTimeout(t);root.classList.remove('playing')}},{threshold:.3}).observe(root.querySelector('.stagebox')||root);
}

/* Screens in a device frame. A step: {img, z: zoom, x, y: what to look at (0 to 1), tap:[x,y]} */
function screens(box,steps){
  const cam=document.createElement('div'),tap=document.createElement('div');cam.className='cam';tap.className='tap';
  cam.innerHTML=steps.map((s,k)=>`<img src="/site/img/${s.img}.webp" alt="${s.alt}" ${k?'loading="lazy"':''} decoding="async">`).join('');
  cam.append(tap);box.append(cam);
  const im=[...cam.querySelectorAll('img')];
  return n=>{const s=steps[n],z=s.z||1,c=(v)=>Math.min(0,Math.max(1-z,.5-v*z))*100;
    im.forEach((e,k)=>{e.classList.toggle('on',k===n);e.setAttribute('aria-hidden',k!==n)});
    cam.style.transform=`translate(${c(s.x??.5)}%,${c(s.y??.5)}%) scale(${z})`;cam.style.transformOrigin='0 0';
    tap.classList.remove('go');if(s.tap){tap.style.left=s.tap[0]*100+'%';tap.style.top=s.tap[1]*100+'%';void tap.offsetWidth;tap.classList.add('go')}};
}

{const top=document.querySelector('.top'),b=document.querySelector('.menu'),si=document.querySelector('.signin');
 const set=o=>{top.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu'};
 b.addEventListener('click',()=>{si.open=false;set(!top.classList.contains('open'))});
 si.addEventListener('toggle',()=>{if(si.open)set(false)});
 top.addEventListener('click',e=>{if(e.target.closest('nav a'))set(false)});
 document.addEventListener('click',e=>{if(!e.target.closest('.signin'))si.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){set(false);si.open=false}});}
