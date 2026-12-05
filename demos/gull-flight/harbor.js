'use strict';

const harborRoot='assets/harbor/';
const harborSprites={};
function loadHarborImage(src){
  const image=new Image();
  image.src=src;
  return image.decode().then(()=>image);
}
// Decode individual cloth pieces once with the original paths, clip paths and gradients.
async function loadFlagParts(file,banner){
  const res=await fetch(harborRoot+file+'.svg');
  if(!res.ok)throw Error(file);
  const doc=new DOMParser().parseFromString(await res.text(),'image/svg+xml');
  const groups=Array.from(doc.documentElement.children).filter(n=>n.tagName==='g');
  return Promise.all(groups.map(async group=>{
    const root=doc.documentElement.cloneNode(false);
    const defs=doc.querySelector('defs');
    if(defs)root.appendChild(defs.cloneNode(true));
    const part=group.cloneNode(true);
    if(!banner){part.removeAttribute('transform');root.setAttribute('viewBox','-52 -35 104 125');root.setAttribute('width',208);root.setAttribute('height',250);}
    root.appendChild(part);
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'}));
    try {
      const image=await loadHarborImage(url);
      if(banner)return {id:group.id,image};
      const [cx]=group.getAttribute('transform').match(/[\d.]+/g).map(Number);
      const [left,ly,, ,right,ry]=group.querySelector('path').getAttribute('d').match(/-?\d+(?:\.\d+)?/g).map(Number);
      return {image,left,right,ly,ry,cx};
    }finally{URL.revokeObjectURL(url);}
  }));
}
const boatNames=['boat_sail_coral','boat_motor_yellow','boat_cabin_blue','boat_sail_striped'];
const propNames=['lifebuoy_hanging','lifebuoy_flat','plant_white_pot','plant_on_crate','planter_yellow_flowers','crate_fish_wood','crate_plain_wood'];
const harborReady=Promise.all([
  ...[...boatNames,...propNames,'cart-body','parasol','cart-wheel','deck-gull','leaf-nest','landing-fries','landing-empty','fry-ticket','lamp_post_refined'].map(async name=>{
    harborSprites[name]=await loadHarborImage(harborRoot+name+((['cart-wheel','deck-gull','lamp_post_refined'].includes(name))?'.svg':'.png'));
  }),
  loadFlagParts('lamp_banner_refined',true).then(parts=>harborSprites.banner=Object.fromEntries(parts.map(p=>[p.id,p.image]))),
  loadFlagParts('bunting_flags_refined',false).then(parts=>harborSprites.flags=parts)
]);
const lampDepths=[410,1130,1980,2820,3770,4630,5520,6450,7380];
const lampX=-234, lampUnit=.213;
const renderLimit=3600;
function visibleHarborPoint(view,z){return z>view.z+45 && z<view.z+renderLimit;}
// Project a footprint on the same plank as its owner; the near edge grows with camera height.
function deckShadow(project,x,z,rx,rz,strength){
  const [cx,cy]=project(x,0,z);
  const [right]=project(x+rx,0,z);
  const [,near]=project(x,0,z-rz);
  const [,far]=project(x,0,z+rz);
  const ry=Math.max(.25,(near-far)/2);
  paint.save();paint.translate(cx,cy);paint.scale(Math.max(.25,right-cx),ry);
  const fade=paint.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,'rgba(55,38,46,'+strength+')');
  fade.addColorStop(.62,'rgba(55,38,46,'+strength*.72+')');
  fade.addColorStop(1,'rgba(55,38,46,0)');
  oval(0,0,1,1,fade);paint.restore();
}
function groundedProp(project,x,z,width,name){
  const img=harborSprites[name];if(!img)return;
  const [sx,sy,s]=project(x,0,z);
  const w=width*s,h=w*img.naturalHeight/img.naturalWidth;
  if(sx+w<0||sx-w>W||sy-h>H||sy<0)return;
  deckShadow(project,x+width*.07,z+width*.07,width*.55,width*.23,.23);
  deckShadow(project,x,z,width*.44,width*.11,.38);
  paint.drawImage(img,sx-w/2,sy-h*.977,w,h);
}
function drawHarborLamp(project,z,time,index){
  const img=harborSprites.lamp_post_refined;if(!img)return;
  const [x,y,s]=project(lampX,0,z),u=s*lampUnit;
  if(x+400*u<0||x-90*u>W||y-1000*u>H)return;
  oval(x-18*u,y,52*u,11*u,'#67577330');
  paint.save();paint.translate(x,y);paint.scale(u,u);paint.translate(-86,-1000);
  paint.drawImage(img,0,0,480,1020);
  const banner=harborSprites.banner;
  if(banner){
    paint.translate(109-22,294-24);
    paint.save();
    // A shear about the sloping top seam leaves both attachment points fixed.
    const wind=.034*Math.sin(time*1.9+index);
    const slope=58/143;
    paint.transform(1-wind*slope,0,wind,1,wind*(22*slope-24),0);
    paint.drawImage(banner['banner-cloth'],0,0);paint.restore();
    paint.drawImage(banner['banner-rod'],0,0);
  }
  paint.restore();
}
function queueBunting(queue,project,view,a,b,time){
  const flags=harborSprites.flags;
  if(!flags || b<view.z+45 || a>view.z+renderLimit)return;
  const height=(1000-294+24-82)*lampUnit;
  // The fixed rod tip is offset in billboard space, exactly as the lamp is drawn.
  function point(t){
    const z=a+t*(b-a),[x,y,s]=project(lampX,height-38*4*t*(1-t),z);
    return [x+(109-22+165-86)*lampUnit*s,y,s];
  }
  const clip=(view.z+45-a)/(b-a);
  for(let i=0;i<20;i++){
    const t=Math.max(i/20,clip),end=(i+1)/20;
    if(t>=end)continue;
    const p=point(t),q=point(end);
    queue.push([a+(t+end)*.5*(b-a),()=>{
      line([p,q],'#283c4e',1.65*p[2]);line([p,q],'#536d7eb3',.4*p[2]);
    }]);
  }
  flags.forEach((f,i)=>{
    const t=(f.cx-12)/616,left=t+f.left/616,right=t+f.right/616;
    if(left<=clip)return;
    const p=point(left),q=point(right),s=point(t)[2];
    // Match both hem endpoints. Only the free length below that seam flutters.
    const wind=Math.sin(time*2.2+i*1.37+a)*.047, sy=s*.26,shear=wind*sy;
    const dx=f.right-f.left,dy=f.ry-f.ly;
    const xx=(q[0]-p[0]-shear*dy)/dx,yx=(q[1]-p[1]-sy*dy)/dx;
    queue.push([a+t*(b-a),()=>{
      paint.save();paint.transform(xx,yx,shear,sy,p[0]-xx*f.left-shear*f.ly,p[1]-yx*f.left-sy*f.ly);
      paint.drawImage(f.image,-52,-35,104,125);paint.restore();
    }]);
  });
}
// Bulky pots, boxes and flowers now live in the authored obstacle lanes.
const planters=[[1750,211,36,'lifebuoy_flat']];
const marketGulls=[[770,184],[3240,-188],[6890,188]];
function queueHarbor(queue,project,view,time){
  if(currentLevel===2 && harborSprites['deck-gull']){
    for(const [z,x] of marketGulls){
      if(!visibleHarborPoint(view,z))continue;
      queue.push([z,()=>{
        const [sx,sy,s]=project(x,0,z);
        deckShadow(project,x+3,z-2,17,8,.33);
        deckShadow(project,x,z,9,3,.52);
        paint.save();paint.translate(sx,sy);paint.scale(Math.sign(x)*s*.29,s*.29);
        paint.drawImage(harborSprites['deck-gull'],-73,-205,164,218);
        paint.restore();
      }]);
    }
  }
  let previous=null;
  lampDepths.forEach((z,i)=>{
    if(z>NEST_Z-120)return;
    if(previous!==null)queueBunting(queue,project,view,previous,z,time);
    previous=z;
    if(visibleHarborPoint(view,z))queue.push([z,()=>drawHarborLamp(project,z,time,i)]);
  });
  for(let offset=0;offset<NEST_Z;offset+=3400)for(const [depth,x,width,name] of planters){
    const z=depth+offset;
    if(z<NEST_Z-180 && visibleHarborPoint(view,z))queue.push([z,()=>groundedProp(project,x,z,width,name)]);
  }
}
function hangingRing(x,y,s,time){
  const img=harborSprites.lifebuoy_hanging;if(!img)return;
  paint.save();paint.translate(x,y);paint.rotate(.045*Math.sin(time*1.6+x*.001));
  const height=36*s,width=height*img.width/img.height;
  paint.drawImage(img,-width*.50,-height*.009,width,height);paint.restore();
}
const seaHeight=-33;
function drawWaterSurface(project,view,time){
  const first=Math.floor((view.z+45)/110);
  for(let row=first;row<first+34;row++){
    for(let band=0;band<8;band++){
      const seed=row*53+band*97;
      const z=row*110+38*Math.sin(seed);
      if(!visibleHarborPoint(view,z))continue;
      const side=band%2?1:-1;
      const wx=side*(280+Math.floor(band/2)*360+110*Math.sin(seed*.7));
      const [x,y,s]=project(wx+6*Math.sin(time*.6+seed),seaHeight,z);
      if(x< -50*s||x>W+50*s||y>H+4)continue;
      const span=(18+7*Math.sin(seed))*s;
      line([[x-span,y],[x-span*.22,y-s],[x+span*.6,y]],band%3?'#e4fffa66':'#ffe4ae80',Math.max(.65,1.8*s));
    }
  }
}
function drawHarborBoats(project,view,time){
  for(let i=13;i>=0;i--){
    const z=1060+i*675+42*Math.sin(time*(.08+i%3*.012)+i);
    if(!visibleHarborPoint(view,z))continue;
    const img=harborSprites[boatNames[i%4]];if(!img)continue;
    const wx=(i%2?1:-1)*(520+i%3*165)+Math.sin(time*.12+i)*28;
    const [x,y,s]=project(wx,seaHeight,z),w=(98+i%4*11)*s,h=w*img.height/img.width;
    if(x+w<0||x-w>W||y-h>H)continue;
    const phase=time*(1.05+i%4*.18)+i*2.1;
    const wake=1+.08*Math.sin(phase);
    oval(x,y+1.4*s,w*.53*wake,3.4*s,'#30475838');
    line([[x-w*.54,y],[x-w*.29,y+2*s],[x+w*.42,y+s]],'#e6fff5aa',1.8*s);
    paint.save();paint.translate(x,y+Math.sin(phase)*(1.4+i%3*.35)*s);
    paint.rotate(.025*Math.sin(phase+.7));paint.drawImage(img,-w/2,-h*.97,w,h);paint.restore();
  }
}

// Browsers may block music until the first gesture. Retry on interaction and
// follow the existing menu and mute controls without changing their handlers.
const openingMusic=new Audio(harborRoot+'menu-from-17.m4a');
openingMusic.preload='auto';openingMusic.loop=true;openingMusic.volume=.30;
function syncOpeningMusic(){
  if(!muted && !document.hidden && ['welcome','setup','levelSelect'].includes(stage.dataset.phase)){
    if(openingMusic.paused)openingMusic.play().catch(()=>{});
  }else openingMusic.pause();
}
new MutationObserver(syncOpeningMusic).observe(stage,{attributes:true,attributeFilter:['data-phase']});
document.addEventListener('click',syncOpeningMusic);
document.addEventListener('keydown',syncOpeningMusic);
document.addEventListener('visibilitychange',syncOpeningMusic);
window.addEventListener('pagehide',()=>openingMusic.pause());
syncOpeningMusic();
