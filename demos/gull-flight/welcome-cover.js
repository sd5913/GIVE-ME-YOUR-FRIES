// Art coordinates are in the original 1538 × 1022 poster. Bend only the wings;
// the tips travel farther than the roots, and both edges meet the static artwork.
(() => {
  const poster = document.getElementById('coverPoster');
  const canvas = document.getElementById('coverWings');
  const context = canvas.getContext('2d');
  const stage = document.getElementById('stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, last = 0, pokedAt = -Infinity;
  function wing(start, end, top, hinge, bottom, tip, amplitude) {
    for (let x = start; x < end; x += 4) {
      const t = (x - start) / (end - start);
      const weight = Math.sin(Math.PI * t) ** 2;
      const shift = amplitude * weight * (tip === 'left' ? 1.5-t : .5+t);
      const split = hinge + shift;
      const edge = tip==='left' && x<200 ? 84 : top;
      context.drawImage(poster, x, edge, 4, hinge-edge, x, edge, 4, split-edge);
      context.drawImage(poster, x, hinge, 4, bottom-hinge, x, split, 4, bottom-split);
    }
  }
  function paint(time) {
    if (time-last >= 1000/30) {
      last = time;
      const pulse = Math.max(0, 1-(time-pokedAt)/600);
      const beat = Math.sin(time*.0038)*20 + (pulse ? pulse*Math.sin((time-pokedAt)*.021)*13 : 0);
      wing(128,608,0,151,246,'left',beat);
      wing(980,1352,109,237,326,'right',beat);
    }
    frame=requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    context.clearRect(0,0,canvas.width,canvas.height);
    if(poster.naturalWidth && !reduced.matches && !document.hidden && stage.dataset.phase==='welcome')
      frame=requestAnimationFrame(paint);
  }
  document.getElementById('pokeGull').addEventListener('click',()=>{pokedAt=performance.now();});
  const quip=document.getElementById('gullQuip');
  new MutationObserver(()=>quip.classList.toggle('changed',quip.textContent!=='看什么看？我只拿一根。')).observe(quip,{characterData:true,childList:true,subtree:true});
  poster.addEventListener('load',sync);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['data-phase']});
  sync();
})();
