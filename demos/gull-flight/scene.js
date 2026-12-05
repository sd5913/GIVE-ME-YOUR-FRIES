'use strict';

const canvas = document.getElementById('flight');
const paint = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const TAU = Math.PI * 2;
const ink = '#243e52';
const routeX = side => side * 124;
let TRAY_Z = 720, NEST_Z = 3500;
let APPROACH_LIMIT = TRAY_Z-293;
const limit = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = (value, target, dt, response = 8) => value + (target - value) * (1 - Math.exp(-response * dt));
const isLinedUp = game => Math.abs(routeX(game.target)-game.x)<=53;

function oval(x, y, rx, ry, color, stroke, width = 2) {
  paint.beginPath();
  paint.ellipse(x, y, rx, ry, 0, 0, TAU);
  paint.fillStyle = color;
  paint.fill();
  if (stroke) {
    paint.strokeStyle = stroke;
    paint.lineWidth = width;
    paint.stroke();
  }
}

function shape(points, color, stroke, width = 2) {
  paint.beginPath();
  points.forEach(([x,y], index) => index ? paint.lineTo(x,y) : paint.moveTo(x,y));
  paint.closePath();
  paint.fillStyle = color;
  paint.fill();
  if (stroke) {
    paint.strokeStyle = stroke;
    paint.lineWidth = width;
    paint.stroke();
  }
}

function line(points, color, width) {
  paint.beginPath();
  points.forEach(([x,y], index) => index ? paint.lineTo(x,y) : paint.moveTo(x,y));
  paint.strokeStyle = color;
  paint.lineWidth = width;
  paint.lineCap = 'round';
  paint.lineJoin = 'round';
  paint.stroke();
}

function textAt(text, x, y, size, color, align = 'center') {
  paint.font = '900 ' + size + 'px system-ui, sans-serif';
  paint.textAlign = align;
  paint.textBaseline = 'middle';
  paint.fillStyle = color;
  paint.fillText(text,x,y);
}

function rounded(x,y,w,h,r,color,stroke,width = 2) {
  paint.beginPath();
  paint.roundRect(x,y,w,h,r);
  paint.fillStyle = color;
  paint.fill();
  if (stroke) {
    paint.strokeStyle = stroke;
    paint.lineWidth = width;
    paint.stroke();
  }
}

function mixGradient(y1, y2, first, last) {
  const gradient = paint.createLinearGradient(0,y1,0,y2);
  gradient.addColorStop(0,first);
  gradient.addColorStop(1,last);
  return gradient;
}

function drawAuroraCove(horizon,cameraX,now){
  paint.fillStyle=mixGradient(0,horizon,'#121831','#394c71');
  paint.fillRect(0,0,W,horizon+1);
  for(let i=0;i<64;i++){
    const x=(i*137+19)%W-cameraX*.05,y=(i*i*17+9)%185;
    oval(x,y,i%5===0?1.8:1,1.3,'#faf1d3');
  }
  for(let band=0;band<2;band++){
    const top=[],bottom=[];
    for(let x=-60;x<=W+60;x+=40){
      const phase=x/195+now*.13+band;
      const y=88+band*38+Math.sin(phase)*20-x*.028;
      top.push([x,y]);bottom.push([x,y+12+9*Math.sin(phase*1.6)]);
    }
    shape(top.concat(bottom.reverse()),band?'#86b7ef61':'#67e6c789');
  }
  oval(957-cameraX*.12,79,28,28,'#fff2ca');
  const ridge=[[-40,horizon+3]];
  for(let x=-40;x<W+80;x+=48){
    const peak=28+Math.abs(Math.sin(x*.0085))*48+Math.sin(x*.067)*12;
    ridge.push([x-cameraX*.12,horizon-peak]);
  }
  ridge.push([W+80,horizon+3]);shape(ridge,'#243749');
  paint.fillStyle=mixGradient(horizon,H,'#305669','#122b42');
  paint.fillRect(0,horizon,W,H-horizon);
  for(let i=0;i<12;i++){
    const x=957-cameraX*.12+Math.sin(i*5+now*.48)*i*2,y=horizon+5+i*i;
    line([[x-i-4,y],[x+i+4,y]],'#fff1c152',2);
  }
}
function drawCoast(horizon, cameraX, now) {
  if(currentLevel===3)return drawAuroraCove(horizon,cameraX,now);
  const market=currentLevel===2;
  paint.fillStyle = market?mixGradient(0,horizon,'#615478','#ffbb8e'):mixGradient(0,horizon,'#73c7df','#daede5');
  paint.fillRect(0,0,W,H);
  const sunX = 960 - cameraX * .18;
  oval(sunX,106,74,74,'#ffefbf3e');
  oval(sunX,106,49,49,'#fff1b9');
  for (const [x,y,s] of [[162,105,1.16],[460,65,.64],[771,147,.72],[1160,123,.82]]) {
    const drift = cameraX * -.13;
    oval(x+drift,y,62*s,12*s,'#fff9e2ad');
    oval(x-15*s+drift,y-9*s,29*s,16*s,'#fff9e2d1');
    oval(x+21*s+drift,y-7*s,24*s,14*s,'#fff9e2a6');
  }
  const shift = cameraX * .20;
  shape([[-30,horizon-15],[180-shift,horizon-64],[248-shift,horizon-73],[443-shift,horizon-14],
    [735-shift,horizon-23],[1030-shift,horizon-78],[1280,horizon-32],[1310,horizon+8],[-30,horizon+8]],
    '#a5c9bd');
  shape([[-30,horizon+5],[119-shift,horizon-32],[221-shift,horizon-32],[388-shift,horizon+1],
    [797-shift,horizon+1],[982-shift,horizon-33],[1083-shift,horizon-24],[1310,horizon+3]],'#6d9b96');
  const lightHouseX = 1050 - shift;
  shape([[lightHouseX-9,horizon-24],[lightHouseX-6,horizon-78],[lightHouseX+5,horizon-78],
    [lightHouseX+9,horizon-24]],'#fff3d3',ink,1.5);
  shape([[lightHouseX-6,horizon-47],[lightHouseX-5,horizon-59],[lightHouseX+6,horizon-59],
    [lightHouseX+7,horizon-47]],'#e48166');
  shape([[lightHouseX-10,horizon-78],[lightHouseX,horizon-90],[lightHouseX+10,horizon-78]],'#c05b58',ink,1.5);
  if(market){
    // Cranes and warehouse roofs silhouette the working harbour.
    for(let i=0;i<7;i++){
      const x=48+i*192-shift*.6, y=horizon-6;
      shape([[x-55,y],[x-55,y-19],[x-18,y-34],[x+5,y-24],[x+50,y-24],[x+50,y]],'#67566c');
      line([[x+38,y],[x+38,y-63],[x+81,y-72],[x+38,y-50]],'#514b60',3);
      line([[x+78,y-71],[x+78,y-48]],'#514b60',1.5);
      for(let j=0;j<3;j++)rounded(x-41+j*14,y-15,7,5,1,'#ffce83');
    }
  }
  paint.fillStyle = market?mixGradient(horizon,H,'#a18591','#495778'):mixGradient(horizon,H,'#79c9c6','#3696a5');
  paint.fillRect(0,horizon,W,H-horizon);

}

function projection(view, horizontalScale) {
  const horizon = 267 + view.pitch;
  return (x, y, z) => {
    const scale = 680 / Math.max(44,z - view.z);
    return [W/2 + (x-view.x)*scale*horizontalScale, horizon + (view.height-y)*scale, scale];
  };
}

function drawPier(view, project, queue, now) {
  const start = Math.max(0,view.z + 45);
  const end = NEST_Z + 135;
  const deck = (left,right,near,far,y=0) => [
    project(left,y,near),project(left,y,far),project(right,y,far),project(right,y,near)
  ];
  if (start >= end) return;
  shape(deck(-252,252,start,end,-12),'#275d70a8');
  shape(deck(-248,248,start,end),(currentLevel===3?mixGradient(265,H,'#817b95','#4d536e'):currentLevel===2?mixGradient(265,H,'#caa58d','#936d69'):mixGradient(265,H,'#f6cc99','#d99965')),ink,4);
  // Keep every joint and grain mark attached to its plank as the camera moves.
  const washes = ['#fff0c326','#b8795019','#ffd7a12e','#a5654210'];
  for (let row=0,z=end; z>start; row++,z-=52) {
    const near=Math.max(start,z-52);
    const scale=project(0,0,z)[2];
    shape(deck(-246,246,near,z),washes[row%4]);
    line([project(-246,0,z),project(246,0,z)],'#92664f99',limit(scale*1.3,.5,3));
    if (scale<.52 || near>=z-16) continue;
    line([project(-245,0,z-3),project(245,0,z-3)],'#ffe4b694',limit(scale,.5,2.6));
    const joint=[-63,105,-135,45][row%4];
    line([project(joint,0,near),project(joint,0,z)],'#94684e80',limit(scale,.6,2.3));
    const grainX=(row*83)%290-145;
    if (near<z-33) {
      line([project(grainX-34,0,z-27),project(grainX-9,0,z-30),project(grainX+6,0,z-27),project(grainX+27,0,z-28)],'#ab785344',limit(scale,.65,2));
    }
    for (const x of [-211,211]) {
      const [sx,sy]=project(x,0,z-12);
      oval(sx,sy,limit(scale*1.8,.55,4),limit(scale,.4,2),'#805d48aa');
    }
  }
  for (const side of [-1,1]) {
    shape(deck(side*231,side*246,start,end),'#ac774f65');
    line([project(side*231,0,start),project(side*231,0,end)],'#eec79a',2);
  }
  for (let z=end-35; z>start; z-=155) {
    for (const x of [-241,241]) {
      queue.push([z,()=>{
      const [sx,base,s]=project(x,0,z);
      if (z+155<=end && s<7) {
        const far=project(x,29,z+155), near=project(x,29,z);
        const sag=project(x,16,z+77);
        paint.beginPath();
        paint.moveTo(far[0],far[1]);
        paint.quadraticCurveTo(sag[0],sag[1],near[0],near[1]);
        paint.lineWidth=limit(s*2.8,.7,6);
        paint.strokeStyle='#79634e';
        paint.stroke();
        paint.lineWidth=limit(s*1.4,.4,3);
        paint.strokeStyle='#e9c893';
        paint.stroke();
      }
      if (s>7) return;
      rounded(sx-6*s,base-42*s,12*s,45*s,3*s,'#916d54',ink,limit(s*1.6,.6,4));
      line([[sx-3*s,base-23*s],[sx-3*s,base-5*s]],'#c99a6b',limit(s,.5,3));
      oval(sx,base-40*s,7*s,3.1*s,'#ebc591',ink,limit(s*1.25,.5,3));
      for (const band of [28,31]) line([[sx-5*s,base-band*s],[sx+5*s,base-(band-1)*s]],'#efd4a0',limit(s*1.8,.6,4));
      const index=Math.round((end-35-z)/155);
      if(index%7===(x<0?2:5))hangingRing(sx,base-39*s,s,now+index);
      }]);
    }
  }
}

const reducedGrabMotion = matchMedia('(prefers-reduced-motion: reduce)');

const cartonFront = new Path2D('M-28 -16 Q-27 -18 -25 -17 C-10 -6 10 -6 25 -17 Q28 -19 28 -15 L20 23 Q19 26 16 26 L-16 26 Q-19 26 -20 23 Z');
const cartonHem = new Path2D('M-20 18 Q0 22 20 18 L19 23 Q18 26 16 26 L-16 26 Q-19 26 -20 23 Z');
const frySlots = [
  [-20,-39,-.18],[-13,-46,-.1],[-5,-40,-.04],[3,-47,.05],
  [11,-40,.12],[19,-45,.19],[-17,-34,-.13],[-9,-42,-.07],
  [-1,-35,0],[7,-43,.08],[15,-34,.15],[22,-39,.21]
];

function paintFries(x,y,s,count = 5, highlighted = false) {
  paint.save();
  paint.translate(x,y);
  paint.scale(s,s);
  paint.lineJoin='round';
  oval(0,27,24,4,'#43322933');
  shape([[-28,-16],[-23,-23],[21,-23],[28,-16],[20,5],[-20,5]],'#ae5140',ink,1.8);
  for (let j=0;j<count;j++) {
    const [fx,top,angle]=frySlots[j % frySlots.length];
    paint.save();
    paint.translate(fx,top);
    paint.rotate(angle);
    rounded(-3.7,0,7.4,40,1.6,'#f6bb53','#ad7038',1.25);
    rounded(-2.7,1,4.5,38,1,'#ffe28a');
    line([[-1.7,2],[1.5,2]],'#fff0b2',1.2);
    paint.restore();
  }
  paint.fillStyle='#d85c48';
  paint.fill(cartonFront);
  paint.save();
  paint.clip(cartonFront);
  shape([[-28,-18],[-20,-10],[-14,26],[-21,26]],'#eb805c');
  shape([[27,-18],[17,-10],[13,26],[22,26]],'#b3483d');
  paint.fillStyle='#ffe1a4';
  paint.fill(cartonHem);
  for(let stripe=-26;stripe<23;stripe+=8) {
    shape([[stripe,18],[stripe+4,18],[stripe+1,27],[stripe-3,27]],'#eb9872');
  }
  paint.restore();
  if (highlighted) {
    paint.strokeStyle='#fffaed';
    paint.lineWidth=5;
    paint.stroke(cartonFront);
  }
  paint.strokeStyle=ink;
  paint.lineWidth=2.3;
  paint.stroke(cartonFront);
  // A small gull above the original wordmark ties the print to the pier signage.
  shape([[-7,-4],[-3,-4],[0,-2],[4,-4],[7,-4],[3,-2],[0,.3],[-3,-2]],'#ffdea2');
  textAt('FRIES',0,8,11,'#fff1ce');
  paint.restore();
}

function standInReach(game){return TRAY_Z-game.z<=FOLD_DIVE_RANGE;}
function sightingText(game){return tr(game.target<0?'左侧游客拿着薯条':'右侧游客拿着薯条');}

function drawTarget(game, project, now, index=game.npcIndex, active=true) {
  if (!['setup','launch','approach','dive','grab','hit','chase'].includes(game.phase)) return;
  const npc=game.npcs?.[index];
  const lane=npc?.lane??game.target;
  const [x,y,s] = project(routeX(lane),22,npc?.z??TRAY_Z);
  const ready = active && ((game.phase==='approach' && standInReach(game)) ||
    game.phase==='dive'||game.phase==='grab');
  const progress = 1-limit((game.clawSnap || 0)/.28,0,1);
  const bounce = ready && !reducedGrabMotion.matches ? .22*Math.sin(progress*Math.PI*2)*(1-progress) : 0;
  const side = -lane;
  const size = s*.82;
  const since=game.routeTime-game.cartonLitAt;
  if(ready && game.cartonLitAt!=null && since>=0 && since<.65 && !reducedGrabMotion.matches){
    paint.save();
    paint.translate(x,y);paint.scale(size,size);
    paint.globalAlpha*=1-since/.65;
    for(const angle of [-2.7,-2.1,-1.1,-.55]){
      const dx=Math.cos(angle),dy=Math.sin(angle),r=38+since*14;
      line([[dx*r,-12+dy*r],[dx*(r+9),-12+dy*(r+9)]],'#fff1aa',3);
    }
    paint.restore();
  }
  paintFries(x-side*25*size*bounce,y+5*size*bounce,size*(1+bounce),(npc?.stock ?? 3),ready);
  if (ready && game.phase === 'approach' && !isLinedUp(game)) {
    paintArrow(x,y-Math.max(57,69*s),Math.sign(routeX(game.target)-game.x),1,'#ffe193');
  }
}

const visitorShirt = new Path2D('M-8 -44 Q-19 -44 -24 -35 L-16 -29 L-13 -32 Q-18 -20 -16 -13 Q0 -8 18 -14 Q20 -23 14 -33 L19 -30 L24 -36 Q18 -44 9 -44 Z');
// One silhouette from sleeve to fingertips avoids a joint across the wrist.
// Forearm crosses the chest; fingertips curl around the near face of the carton.
const visitorNearArm = new Path2D('M17 -35 Q22 -36 24 -31 L24 -23 Q24 -18 18 -18 L2 -21 Q-1 -20 -5 -22 L-9 -24 Q-11 -26 -9 -28 Q-11 -30 -8 -31 L-4 -30 Q-5 -33 -3 -33 Q0 -33 2 -28 L17 -26 Z');
const visitorHat = new Path2D('M-17 -75 L-15 -86 C-12 -90 9 -90 13 -86 L17 -75 Q0 -70 -17 -75 Z');
const hatBrim = new Path2D('M-25 -75 Q-16 -78 2 -77 Q18 -77 24 -74 Q27 -72 21 -71 Q3 -68 -20 -71 Q-29 -72 -25 -75 Z');
const deckShoe = new Path2D('M-3 -3 Q0 -1 4 -4 L6 -1 L6 3 Q2 5 -9 4 Q-12 3 -11 1 Q-10 -1 -6 -1 Z');
const visitorMoustache = new Path2D('M-3 -56 Q-7 -60 -12 -55 Q-16 -51 -18 -54 Q-16 -45 -5 -51 L-2 -53 Q5 -46 12 -51 Q15 -53 14 -56 Q11 -53 7 -56 Q1 -60 -3 -56 Z');

function drawVisitor(x,y,s,anger,side,surprised,recoil,look=0,holding=false) {
  paint.save();
  paint.translate(x,y);
  paint.scale(side*s,s);
  paint.lineJoin='round';
  oval(0,2,28,5,'#56524a45');
  for (const foot of [-8,10]) {
    paint.save();
    paint.translate(foot,foot<0 ? 0 : -1);
    rounded(-3,-12,7,13,2,'#efb68d',ink,1.4);
    paint.fillStyle='#477477';
    paint.fill(deckShoe);
    paint.strokeStyle=ink;
    paint.lineWidth=1.5;
    paint.stroke(deckShoe);
    line([[-9,2],[0,2.6],[4.5,2]],'#f9dfaa',1.4);
    line([[-5,-.8],[-3,.2]],'#f9dfaa',1);
    paint.restore();
  }
  // Arms sit under the sleeves; only the carton-side forearm is drawn later.
  for(const arm of [-1,1]){
    if(holding && arm===1)continue;
    paint.save();paint.scale(arm,1);
    shape([[17,-38],[22,-36],[25,-28],[24,-20],[21,-17],[18,-19],[19,-27],[15,-33]],'#ffd1a3',ink,1.5);
    paint.restore();
  }
  rounded(-16,-20,34,13,5,'#35566a',ink,2);
  paint.lineWidth=2;
  paint.strokeStyle=ink;
  paint.fillStyle='#fff1cd';
  paint.fill(visitorShirt);
  paint.save();
  paint.clip(visitorShirt);
  paint.fillStyle=['#277b7d','#b76766','#5d6478'][look];
  for(let stripe=-40;stripe<-9;stripe+=8) paint.fillRect(-25,stripe,50,3.5);
  paint.restore();
  paint.strokeStyle=ink;
  paint.lineWidth=2;
  paint.stroke(visitorShirt);
  // A folded neckerchief with an off-centre knot and two distinct tails.
  shape([[-12,-46],[9,-46],[13,-43],[5,-38],[-3,-36],[-11,-41]],'#cb5543',ink,1.4);
  line([[-9,-43],[-3,-40],[3,-41]],'#ffbd85',1.4);
  shape([[4,-40],[8,-40],[14,-35],[10,-35],[9,-32]],'#e87652',ink,1.2);
  shape([[4,-40],[8,-39],[6,-31],[2,-29],[2,-35]],'#e87652',ink,1.2);
  rounded(2,-42,6,5,2,'#ffa067',ink,1.2);

  // Tilt the head towards the stolen fries as the warning builds.
  paint.save();
  paint.translate(0,-48);
  paint.rotate(-.045-anger*.10+recoil*.23);
  paint.translate(0,44);
  const skin='rgb(255,'+Math.round(209-65*anger)+','+Math.round(163-50*anger)+')';
  oval(0,-61,20,20,skin,ink,2.3);
  paint.beginPath();
  paint.moveTo(17,-64);
  paint.bezierCurveTo(23,-68,24,-60,19,-58);
  paint.quadraticCurveTo(17,-57,17,-60);
  paint.fillStyle=skin;
  paint.fill();
  paint.strokeStyle=ink;
  paint.lineWidth=1.4;
  paint.stroke();
  line([[18.6,-61],[20,-62]],'#bc8067',1);
  oval(-13,-57,4,2.3,'#eb9580');
  oval(10,-57,4,2.3,'#eb9580');
  if (surprised || anger>0) {
    for(const ex of [-9,5]) {
      oval(ex,-63,3.8,surprised?4.9:3.4,'#fff8e7',ink,1);
      oval(ex-1,-63,1.6,2,ink);
    }
    const innerY=surprised?-70:-65;
    line([[-14,-70],[-6,innerY]],ink,2.2);
    line([[1,innerY],[10,-70]],ink,2.2);
    oval(-3,-49,surprised?2.8:5,surprised?4:3.2,'#853e35',ink,1);
  } else {
    oval(-9,-63,1.8,2.5,ink);
    oval(5,-63,1.8,2.5,ink);
    line([[-13,-68],[-7,-69]],ink,1.6);
    line([[2,-69],[9,-68]],ink,1.6);
  }
  oval(-3,-59,4,3,'#e39a70');
  if(look===1){
    oval(-9,-63,6,5,'#fff0d02a',ink,1.2);oval(5,-63,6,5,'#fff0d02a',ink,1.2);
    line([[-3,-64],[0,-64]],ink,1.3);
    oval(14,-77,7,7,'#674541',ink,1.5);
    oval(-1,-76,18,6,'#703e48',ink,2);
    line([[-13,-75],[9,-74]],'#f29981',2);
    if(!anger&&!surprised)line([[-7,-53],[-3,-52],[1,-54]],ink,1.4);
  }else if(look===2){
    rounded(-17,-85,33,11,3,'#fff2cd',ink,1.6);
    for(const [cx,cy,r] of [[-12,-86,8],[0,-91,10],[12,-86,8]])oval(cx,cy,r,r,'#fff6e0',ink,1.5);
    rounded(-17,-81,33,6,2,'#f2d9af',ink,1.2);
    line([[-12,-53],[-7,-55],[-3,-53],[1,-55],[6,-54]],'#744637',2.4);
  }else{
    paint.fillStyle='#694538';
    paint.fill(visitorMoustache);
    paint.fillStyle='#f2ca76';
    paint.fill(visitorHat);
    paint.strokeStyle=ink;
    paint.lineWidth=2.2;
    paint.stroke(visitorHat);
    line([[-13,-85],[-4,-86],[7,-86]],'#ffe1a1',1.4);
    shape([[-16,-80],[0,-78],[15,-80],[16,-75],[0,-73],[-17,-75]],'#a74e3c');
    paint.fillStyle='#e8bb73';
    paint.fill(hatBrim);
    paint.strokeStyle=ink;
    paint.lineWidth=1.8;
    paint.stroke(hatBrim);
    line([[-20,-74],[-9,-74],[4,-73.5]],'#ffe4af',1.1);
  }
  paint.restore();
  paint.restore();
}

function drawUmbrella(x,y,s,hit) {
  paint.save();
  paint.translate(x,y);
  paint.rotate(hit ? .41 : -.15);
  line([[0,2*s],[0,57*s],[12*s,60*s]],ink,4*s);
  paint.beginPath();
  paint.moveTo(-54*s,0);
  paint.quadraticCurveTo(-45*s,-34*s,0,-39*s);
  paint.quadraticCurveTo(45*s,-34*s,54*s,0);
  paint.quadraticCurveTo(36*s,-8*s,19*s,0);
  paint.quadraticCurveTo(0,-9*s,-19*s,0);
  paint.quadraticCurveTo(-37*s,-7*s,-54*s,0);
  paint.fillStyle = '#f37869';
  paint.fill();
  paint.lineWidth = 3*s;
  paint.strokeStyle = ink;
  paint.stroke();
  line([[-52*s,0],[-29*s,-24*s],[0,-39*s],[25*s,-27*s],[53*s,0]],'#ffd6a0',1.6*s);
  line([[0,-39*s],[0,-3*s]],'#b73c47',2*s);
  paint.restore();
}

function paintArrow(x,y,side,s,color) {
  paint.save();
  paint.translate(x,y);
  paint.scale(side*s,s);
  shape([[-25,-8],[3,-8],[3,-21],[30,0],[3,21],[3,8],[-25,8]],color,ink,3);
  paint.restore();
}

function drawOwner(game,project,now,index=game.npcIndex,alpha=1) {
  if (!['setup','launch','approach','dive','grab','hit','chase'].includes(game.phase)) return;
  const npc=game.npcs?.[index];
  const active=index===game.npcIndex;
  const leaving=active && game.phase==='chase' && !npc?.skipped;
  if(leaving && game.elapsed>.8)return;
  const lane=npc?.lane??game.target;
  const [fx,fy,scale] = project(routeX(lane),22,npc?.z??TRAY_Z);
  const side = -lane;
  const s = scale*1.03;
  const x = fx+side*18*s;
  const y = fy+26*s;
  const charge = game.attack ? limit(game.attack.elapsed/(game.attack.duration ?? ATTACK_NOTICE+ATTACK_CHARGE),0,1) : 0;
  const anger = !active?0:game.attack ? Math.max(.12,charge,(game.wanted||0)*.1) : game.phase==='hit' ? 1 : 0;
  paint.save();
  paint.globalAlpha *= alpha*(leaving?Math.max(0,1-game.elapsed/.8):1);
  const recoil = active && !reducedGrabMotion.matches && game.carry ? Math.sin(Math.PI*limit(game.clawSnap/.28,0,1)) : 0;
  paint.translate(side*recoil*s*.9,-recoil*s*.6);
  paint.save();
  drawVisitor(x,y,s,anger,side,npc?.stolen===1,recoil,index||0,true);
  paint.restore();
  drawTarget(game,project,now,index,active);
  paint.translate(x,y);
  paint.scale(side*s,s);
  paint.fillStyle='#ffd1a3';
  paint.fill(visitorNearArm);
  paint.strokeStyle=ink;
  paint.lineWidth=1.7;
  paint.stroke(visitorNearArm);
  line([[-8,-27],[-4,-26]],'#ba8264',1);
  paint.restore();
}

function queueRunnerObstacles(queue,game,project,view){
  const route=game.obstacles || [];
  const next=upcomingObstacle(game),gate=nextGate(game);
  const focus=next && (!gate || next.z<gate.z) ? next : null;
  for(let i=0;i<route.length;i++){
    const obstacle=route[i],distance=obstacle.z-view.z;
    if(distance<=44)continue;
    if(distance>RUNNER.renderDistance)break;
    const alpha=limit((RUNNER.renderDistance-distance)/RUNNER.fadeDistance,0,1);
    if(alpha<=0)continue;
    queue.push([obstacle.z,()=>{
      paint.save();paint.globalAlpha*=alpha;
      drawRunnerObstacle(game,project,obstacle,obstacle===focus);
      paint.restore();
    }]);
  }
}
function drawRunnerObstacle(game,project,obstacle,focused){
    const prop=OBSTACLE_TYPES[obstacle.kind];
    if(prop.sprite){
      groundedProp(project,routeX(obstacle.lane),obstacle.z,prop.width,prop.sprite);
      return;
    }
    if (['crates','highCrates','windCrates'].includes(obstacle.kind)) {
      const [lx,y,s] = project(-215,0,obstacle.z);
      const windStack=obstacle.kind==='windCrates';
      const [rx] = project(windStack?40:215,0,obstacle.z);
      paint.save();
      paint.translate(lx,y);
      paint.scale((rx-lx)/3,s*(obstacle.kind==='highCrates'||windStack?1.25:1));
      for (let i=0;i<3;i++) {
        paint.save();
        paint.translate(i,0);
        paint.scale(1/140,1);
        rounded(1,-136,138,136,4,i===1?'#b77750':'#c38757',ink,3);
        for (const seam of [-101,-68,-35]) {
          line([[7,seam],[133,seam]],'#996644',2);
          line([[7,seam+2],[133,seam+2]],'#d79c68',1.2);
        }
        shape([[7,-16],[122,-129],[134,-122],[18,-8]],'#ecc18a','#875e45',2);
        for (const rail of [-135,-14]) {
          rounded(3,rail,134,12,2,'#dba571','#835d48',2);
          for (const bolt of [10,130]) oval(bolt,rail+6,2.2,2.2,ink);
        }
        paint.restore();
      }
      paint.restore();
      if (focused && !windStack) {
        textAt(tr('↑ 拍翅飞越'), (lx+rx)/2,y-155*s,limit(23*s,20,45),'#fff1b9');
      }
    } else {
      const wx=obstacleX(obstacle,game.routeTime||0,game.z);
      const [x,y,s] = project(wx,0,obstacle.z);
      if(obstacle.kind==='cart'){
        deckShadow(project,wx+7,obstacle.z-5,59,20,.34);
        for(const dx of [-26,26])deckShadow(project,wx+dx,obstacle.z,10,5,.58);
      }else if(obstacle.kind==='umbrella'){
        deckShadow(project,wx+14,obstacle.z-8,63,24,.30);
        deckShadow(project,wx,obstacle.z,17,6,.55);
      }
      paint.save();paint.translate(x,y);paint.scale(s,s);
      if(obstacle.kind==='lowCanopy'){
        for(const post of [-228,222])rounded(post,-220,6,220,2,'#916f5a',ink,2);
        for(let panel=0;panel<8;panel++){
          const left=-230+panel*57.5;
          shape([[left,-220],[left+57.5,-220],[left+57.5,-122],[left+29,-114],[left,-122]],
            panel%2?'#ffc680':'#478386',ink,2);
        }
      }else if(obstacle.kind==='sign'){
        if(currentLevel===2){
          rounded(-6,-200,12,200,3,'#7e5c51',ink,3);
          oval(0,-200,48,48,'#df735a',ink,5);oval(0,-200,39,39,'#fff0bb',ink,2);
          paint.scale(-obstacle.lane||1,1);
          shape([[-29,-203],[4,-203],[4,-216],[27,-198],[4,-180],[4,-191],[-29,-191]],'#ad5048',ink,2);
        }else if(signArt.complete && signArt.naturalWidth)paint.drawImage(signArt,-62,262*-1,124,262);
        else {rounded(-6,-160,12,160,2,'#986138',ink);oval(0,-200,52,52,'#f7d264','#c84032',9);line([[-37,-237],[37,-163]],'#c84032',10);}
      }else if(obstacle.kind==='umbrella'){
        const canopy=harborSprites.parasol;
        if(canopy)paint.drawImage(canopy,-768*.19,-936*.19,1536*.19,1024*.19);
      }else if(obstacle.kind==='bunting'){
        line([[-90,0],[-90,-210],[90,-210],[90,0]],'#936744',5);
        for(let i=-80;i<80;i+=32)shape([[i,-210],[i+26,-210],[i+13,-165]],i%3?'#f7c65c':'#e96650',ink,2);
      }else if(obstacle.kind==='cart'){
        const body=harborSprites['cart-body'],wheel=harborSprites['cart-wheel'];
        if(body&&wheel){
          // Assembly coordinates from the 640 × 650 reference, with tire contact at y=620.
          paint.scale(.2,.2);
          paint.drawImage(body,-320,-620,640,650);
          const rotation=(wx-routeX(obstacle.lane))/11;
          for(const axle of [-130,130]){
            paint.save();paint.translate(axle,-55);paint.rotate(rotation);
            paint.drawImage(wheel,-56,-56,112,112);paint.restore();
          }
        }
      }else if(obstacle.kind==='gull'){
        const time=game.routeTime||0, wing=14*Math.sin(time*10);
        paint.translate(0,-135);paint.scale(Math.cos(time*1.7)>=0?1:-1,1);
        shape([[-10,-4],[-53,-24+wing],[-47,-8+wing],[-33,3+wing],[-16,9]],'#a6c2c3',ink,2.5);
        oval(0,0,26,16,'#ffefd2',ink,3);
        shape([[-20,0],[-43,-8],[-38,5],[-22,9]],'#e5ddd0',ink,2);
        oval(16,-14,15,14,'#fff1d6',ink,2.5);
        shape([[24,-11],[45,-7],[25,-4]],'#ffbf54',ink,2);
        rounded(11,-21,17,8,3,'#27394d',ink,1.5);
        line([[14,-20],[17,-16]],'#a9dae0',1.5);
        shape([[-6,0],[-31,-27+wing],[-27,-12+wing],[-15,4]],'#fff5e0',ink,2.5);
        rounded(31,-6,4,15,1,'#ffce63',ink,1);
      }else{
        rounded(-5,-225,10,225,2,'#89624a',ink,3);
        rounded(-60,-234,120,86,10,'#ad5351',ink,4);
        rounded(-54,-228,108,74,7,'#31575f','#f7c46d',2);
        for(const bx of [-46,46])for(const by of [-219,-163])oval(bx,by,2.5,2.5,'#ffe299');
        textAt('FRITES',0,-186,21,'#fff0cb');line([[-22,-175],[22,-175]],'#eda969',2);
      }
      paint.restore();
      if (focused && obstacle.kind!=='gull' && obstacle.kind!=='lowCanopy')
        paintArrow(x,y-265*s,obstacle.kind==='cart'?-cartDirection(obstacle):-obstacle.lane,limit(s,1,1.8),'#ffe193');
    }
}

const LANDING_RUN=600, NEST_HALF_WIDTH=60;
function nestX(g){return routeX(-g.blocked);}
function landingApproach(g){return g.phase==='chase' && g.z>=NEST_Z-LANDING_RUN;}
// Trace the inside front edge in the supplied 1536 × 1024 artwork.
const frontWeave = new Path2D('M350 608 Q370 655 436 682 Q540 654 618 732 Q670 725 727 741 Q726 708 789 697 C875 688 906 689 960 662 Q1005 638 1041 661 L1145 770 L1145 1024 H300 Z');
function paintNestPortrait(ctx,outcome,elapsed){
  const nest=harborSprites['leaf-nest'];
  if(!nest)return;
  ctx.drawImage(nest,0,0);
  const sheet=outcome&&harborSprites[outcome];
  if(!sheet)return;
  const frame=reducedGrabMotion.matches?8:Math.min(11,Math.floor(elapsed/.12));
  const cellW=sheet.width/4,cellH=sheet.height/3;
  const width=1070,height=width*cellH/cellW;
  const descent=reducedGrabMotion.matches?0:(1-limit(elapsed/.78,0,1))**2;
  const footLine=709, footFraction=outcome==='landing-fries'?.762:.937;
  ctx.save();ctx.translate(696,footLine);ctx.scale(185+70*descent,32+12*descent);
  const contact=ctx.createRadialGradient(0,0,0,0,0,1);
  contact.addColorStop(0,'rgba(41,19,27,'+(.56-.34*descent)+')');
  contact.addColorStop(1,'rgba(41,19,27,0)');
  ctx.fillStyle=contact;ctx.fillRect(-1,-1,2,2);ctx.restore();
  ctx.drawImage(sheet,(frame%4)*cellW,Math.floor(frame/4)*cellH,cellW,cellH,
    685-width/2-80*descent,footLine-height*footFraction-275*descent,width,height);
  ctx.save();ctx.clip(frontWeave);ctx.drawImage(nest,0,0);ctx.restore();
}
function drawNest(game,project,now) {
  if(game.z>NEST_Z+20)return;
  const wx=nestX(game),[x,y,s]=project(wx,0,NEST_Z);
  const unit=150/1140*s;
  if(game.phase==='chase'){
    const pulse=1+.06*Math.sin(now*6);
    const [right]=project(wx+66*pulse,0,NEST_Z);
    const [,near]=project(wx,0,NEST_Z-23*pulse);
    paint.save();paint.globalAlpha*=limit((NEST_Z-game.z)/320,0,1);
    oval(x,y,right-x,Math.max(1,near-y),'#fbe08a20','#ffe7a1',1.5);paint.restore();
  }
  deckShadow(project,wx+10,NEST_Z-9,74,30,.44);
  deckShadow(project,wx,NEST_Z-3,55,12,.64);
  const arriving=game.phase==='home'||(game.phase==='result'&&game.landed);
  const outcome=arriving?((game.landed?game.deposited:game.carry)>0?'landing-fries':'landing-empty'):null;
  paint.save();paint.translate(x-730*unit,y-982*unit);paint.scale(unit,unit);
  paintNestPortrait(paint,outcome,game.phase==='result'?1.44:game.elapsed);
  paint.restore();
  if(game.phase==='chase'){
    rounded(x-30,y-Math.max(35,86*s+26),60,25,7,'#18394a','#fbe08a',2);
    textAt(tr('巢穴'),x,y-Math.max(22,86*s+13),15,'#fff2bb');
  }
}

const gullWing = new Path2D('M-165 205 C-118 31 -22 -38 78 -44 Q119 -48 164 -72 Q194 -87 222 -88 Q209 -68 153 -23 Q180 -39 197 -42 Q190 -24 134 13 Q157 3 169 1 Q163 20 110 48 Q131 42 142 40 Q135 58 89 80 Q103 78 112 76 Q98 97 48 119 L-96 216 Z');
const wingMantle = new Path2D('M-168 130 Q-113 14 13 -35 Q71 -54 122 -60 L165 -56 Q104 0 57 16 Q72 5 74 -2 Q43 17 8 25 Q21 16 23 10 Q-40 34 -91 87 Z');
const wingTips = new Path2D('M74 -43 Q147 -62 172 -94 L231 -99 L232 -14 L150 44 L96 65 Q128 40 139 20 Q121 31 102 36 Q139 7 150 -12 Q124 6 98 15 Q148 -26 161 -46 Q125 -25 94 -18 Q112 -31 117 -38 Z');
const wingCoverts = new Path2D('M-72 86 Q-25 51 19 43 Q13 52 -2 62 M-17 81 Q30 56 69 44 Q60 56 43 65 M19 91 Q53 73 81 62');
const wingMirrors = [[204,-77,8,3],[179,-31,6,2.5],[152,12,5,2.3]];

function drawWing(side, spread, lift, inset) {
  paint.save();
  const width=W-2*inset;
  const open=limit(spread,0,1);
  paint.translate(W/2+side*width*(.27+.07*open),H+30+28*(1-open));
  paint.scale(side*(.68+.42*open)*width/W,1-.16*lift);
  paint.rotate(-.19-.28*lift+.48*(1-open));
  paint.fillStyle='#fffefa';
  paint.fill(gullWing);
  paint.save();
  paint.clip(gullWing);
  // A silver mantle tapers into the dark primaries and their white mirrors.
  paint.fillStyle='#edf2ee';
  paint.fill(wingMantle);
  paint.fillStyle='#718b93';
  paint.save();
  paint.translate(45,-17);
  paint.fill(wingTips);
  paint.restore();
  for (const [x,y,rx,ry] of wingMirrors) {
    paint.save();
    paint.translate(x,y);
    paint.rotate(-.47);
    oval(0,0,rx,ry,'#fff5dc');
    paint.restore();
  }
  paint.strokeStyle='#80989e';
  paint.lineWidth=2;
  paint.stroke(wingCoverts);
  paint.restore();
  paint.strokeStyle=ink;
  paint.lineWidth=4.5;
  paint.stroke(gullWing);
  paint.restore();
}

function drawTail(reach, lift) {
  paint.save();
  paint.translate(W/2,H+28-9*reach+3*lift);
  for(const tilt of [-.33,0,.33]) {
    paint.save();
    paint.rotate(tilt);
    oval(0,-18,11,28,'#f6f6ec',ink,2);
    paint.restore();
  }
  oval(0,12,55,37,'#fffdf2',ink,2.5);
  paint.restore();
}

function drawTalons(game, now, reach) {
  const x=W*.55, y=H+42-228*reach+Math.sin(now*6)*1.5*reach;
  const leg=[[W*.52,H+26],[x-24,(H+y)/2+14],[x,y]];
  line(leg,ink,18);
  line(leg,'#e9a46b',12);
  for(const toe of [-1,0,1]) {
    const bend=game.clawOpen ? toe*28 : toe*15;
    paint.beginPath();
    paint.moveTo(x,y);
    paint.quadraticCurveTo(x+bend*.6,y-22,x+bend,y-24);
    paint.quadraticCurveTo(x+bend+3,y-23,x+bend*.86,y-(game.clawOpen?27:13));
    paint.strokeStyle=ink;paint.lineWidth=9;paint.stroke();
    paint.strokeStyle='#ffcc87';paint.lineWidth=5;paint.stroke();
  }
  const falling = game.phase==='hit';
  const count = falling ? game.dropped : game.carry;
  if (count) {
    for (let j=0;j<count;j++) {
      const offset = j-(count-1)/2;
      paint.save();
      paint.translate(x+offset*(falling ? 26+game.elapsed*90 : 24),
        y-22+(falling ? game.elapsed**2*435 : 0));
      paint.rotate(offset*.46-.28+(falling ? game.elapsed*(1+j)*2 : 0));
      rounded(-7,-8,13,62,4,'#ffe078','#a76a3f',2.5);
      paint.restore();
    }
  }
}

// Place each stall's legs inside the pier rails (x = ±241).
const marketSites=[1420,3830,6540];
function drawMarketStalls(project,view,game,site){
  const sites=marketSites;
  for(let i=0;i<sites.length;i++){
    const z=sites[i],distance=z-view.z;
    if(z!==site)continue;
    if(distance<180||distance>850)continue;
    if(['approach','dive','grab','launch'].includes(game.phase))continue;
    if(game.obstacles?.some(o=>!o.passed && Math.abs(o.z-z)<420 && o.z-view.z<850))continue;
    const side=i%2?1:-1;
    const [x,y,scale]=project(side*191,0,z);
    paint.save();paint.translate(x,y);paint.scale(scale,scale);
    const cloth=i%2?'#b85558':'#398786';
    for(const post of [-34,34])rounded(post-2,-94,4,94,1,'#866353',ink,1.5);
    drawVisitor(3,-1,.83,0,-side,false,0,i);
    rounded(-37,-43,74,39,3,cloth,ink,2);
    line([[-30,-14],[30,-14]],'#ffcd8d',1.5);
    for(let j=0;j<6;j++){
      const left=-44+j*14;
      shape([[left+5,-100],[left+19,-100],[left+14,-86],[left+7,-82],[left,-86]],j%2?cloth:'#ffe2ae',ink,1);
    }
    for(const lx of [-26,24]){
      line([[lx,-83],[lx,-78]],ink,1.4);
      oval(lx,-71,6,8,'#f5ab63',ink,1.2);
      line([[lx,-64],[lx,-60]],'#bb5754',1.5);
    }
    textAt(i%2?'FRITES':'FISH',0,-26,10,'#fff0ca');
    paint.restore();
  }
}

function queueWindFlags(queue,wind,view,project,now){
  for(let i=0;i<wind.goal;i++){
    const z=wind.start+(wind.crest-wind.start)*(i+1)/(wind.goal+1);
    if(z-view.z<45 || z-view.z>RUNNER.renderDistance)continue;
    queue.push([z,()=>{
      const [x,y,s]=project(-215,0,z);
      paint.save();paint.translate(x,y);paint.scale(s,s);
      line([[0,0],[0,-240]],ink,5);
      const wave=6*Math.sin(now*4+i);
      shape([[0,-235],[96,-235+wave],[76,-205+wave],[96,-181+wave],[0,-181]],
        i<wind.strokes?'#7ae4bc':'#ffcb68',ink,3);
      // A gull on each pennant demonstrates a complete downstroke at a relaxed pace.
      const tip=-206-19*Math.cos(now*4);
      line([[12,tip],[29,-209],[43,-198],[57,-209],[73,tip]],ink,7);
      oval(44,-199,9,6,'#fff4da',ink,2);
      paint.restore();
    }]);
  }
}

function drawPoseGate(gate,project){
  const [x,y,s]=project(0,0,gate.z);
  paint.save();paint.translate(x,y);paint.scale(s,s);
  const color=gate.matched?'#b9edac':'#ffce57';
  // One pier-wide panel with the pose spanning the face, visible on approach.
  rounded(-219,-251,438,252,12,'#17345144',color,6);
  rounded(-210,-242,420,234,8,gate.matched?'#40927866':'#ffe39a77',ink,2);
  paint.translate(0,-128);
  const tilt=gate.move==='left'?-.40:gate.move==='right'?.40:0;
  const squat=gate.move==='squat';
  paint.rotate(tilt);
  paint.lineCap='round';paint.lineJoin='round';
  const hip=squat?54:15, shoulder=squat?2:-48;
  const headY=shoulder-31;
  oval(0,headY,20,20,ink);
  line([[0,shoulder],[0,hip]],ink,30);
  for(const side of [-1,1]){
    const wingTip=gate.move==='wings'?-87:squat?-4:-31;
    line([[0,shoulder],[side*65,shoulder+9],[side*134,wingTip]],ink,16);
    line([[0,hip],[side*(squat?59:28),squat?56:60],[side*(squat?65:46),99]],ink,20);
  }
  paint.restore();
}

function drawFlight(game, view, now) {
  const visibleWidth = Math.min(W,H*canvas.clientWidth/(canvas.clientHeight || H));
  const inset = (W-visibleWidth)/2;
  const project = projection(view,limit(visibleWidth/W*1.14,.42,1));
  drawCoast(267+view.pitch,view.x,now);
  paint.save();
  if (game.phase==='hit') {
    const hitShake = Math.max(0,1-game.elapsed/.54);
    paint.translate(Math.sin(game.elapsed*72)*25*hitShake,Math.cos(game.elapsed*58)*13*hitShake);
  }
  paint.translate(W/2,H/2);
  paint.rotate(view.bank);
  paint.translate(-W/2,-H/2);
  const queue=[];
  drawWaterSurface(project,view,now);
  if(currentLevel!==3)drawHarborBoats(project,view,now);
  drawPier(view,project,queue,now);
  queueHarbor(queue,project,view,now);
  queue.push([NEST_Z,()=>drawNest(game,project,now)]);
  if(currentLevel===2)for(const z of marketSites)queue.push([z,()=>drawMarketStalls(project,view,game,z)]);
  queueRunnerObstacles(queue,game,project,view);
  if(game.windRun)queueWindFlags(queue,game.windRun,view,project,now);
  for(const wall of game.poseGates||[]){
    const distance=wall.z-view.z;
    if(wall.passed || distance<=45 || distance>=RUNNER.renderDistance)continue;
    queue.push([wall.z,()=>{
      paint.save();
      paint.globalAlpha*=limit((RUNNER.renderDistance-distance)/RUNNER.fadeDistance,0,1);
      drawPoseGate(wall,project);
      paint.restore();
    }]);
  }
  const gate=nextGate(game);
  if(gate)queue.push([gate.z,()=>{
    const [x,y,scale]=project(routeX(gate.lane),FLIGHT_HEIGHTS[gate.band],gate.z);
    paint.save();paint.translate(x,y);paint.scale(scale,scale);
    oval(0,0,36,29,'#fff5cc24','#254452',4);
    oval(0,0,36,29,'#fff5cc12','#ffd377',2);
    const ticket=harborSprites['fry-ticket'];
    paint.rotate(Math.sin(now*2)*.05);
    if(ticket)paint.drawImage(ticket,-28,-19,56,38);
    paint.restore();
  }]);
  if(TRAY_Z-view.z>44)queue.push([TRAY_Z,()=>drawOwner(game,project,now)]);
  for(let i=(game.npcIndex??0)+1;i<(game.npcs?.length??0);i++){
    const z=game.npcs[i].z, distance=z-view.z;
    if(distance>1800)break;
    if(distance>44)queue.push([z,()=>drawOwner(game,project,now,i,limit((1800-distance)/300,0,1))]);
  }
  queue.sort((a,b)=>b[0]-a[0]);
  for(const [,draw] of queue)draw();
  paint.restore();

  if (view.speed > .26) {
    const alpha = limit(view.speed*.5,0,.38);
    paint.globalAlpha = alpha;
    for (let j=0;j<14;j++) {
      const p = (now*1.8 + j*.271) % 1;
      const side = j%2 ? 1 : -1;
      const x = W/2 + side*(285+p*320);
      const y = 300 + p*(j%3-1)*230;
      line([[x,y],[x+side*(15+p*48),y+(j%3-1)*p*28]],'#fff4ca',2);
    }
    paint.globalAlpha = 1;
  }
  if(game.phase==='home'||game.phase==='result')return;
  if(game.impactTime>0){
    const t=1-game.impactTime/.8;
    for(let j=0;j<5;j++){
      const x=W/2+(j-2)*(45+110*t),y=H*.57-145*Math.sin(t*Math.PI)+t*t*90;
      paint.save();paint.translate(x,y);paint.rotate((j-2)*.55+t*2);
      oval(0,0,5,16,'#fff3cf',ink,2);line([[0,-10],[0,17]],'#978f76',1.4);paint.restore();
    }
  }
  drawWing(-1,view.wings,view.lift,inset);
  drawWing(1,view.wings,view.lift,inset);
  if (view.reach>.01) drawTalons(game,now,view.reach);
  drawTail(view.reach || 0,view.lift);
  if (game.flash > 0) {
    paint.fillStyle = game.flashColor;
    paint.globalAlpha = limit(game.flash,0,1)*.44;
    paint.fillRect(0,0,W,H);
    paint.globalAlpha = 1;
  }
}

function drawMirror(video, context, width, height, landmarks, valid, hat = false) {
  if (video.readyState < 2 || !video.videoWidth) return;
  const scale = Math.max(width/video.videoWidth,height/video.videoHeight);
  const w = scale*video.videoWidth, h = scale*video.videoHeight;
  const left = (width-w)/2, top = (height-h)/2;
  context.save();
  context.translate(width,0);
  context.scale(-1,1);
  context.drawImage(video,left,top,w,h);
  context.restore();
  if (!landmarks?.length) return;
  const point = index => [(1-landmarks[index].x)*w+left, landmarks[index].y*h+top];
  if (hat && (landmarks[0].visibility ?? 1) > .46) {
    const [x,y] = point(0);
    const shoulder = Math.abs(point(11)[0]-point(12)[0]);
    const s = limit(shoulder*.38,18,75);
    oval(x,y-s*.82,s*.83,s*.14,'#ffdd75',ink,3);
    rounded(x-s*.55,y-s*1.48,s*1.1,s*.65,s*.17,'#f7b852',ink,3);
    rounded(x-s*.83,y-s*.94,s*1.66,s*.24,s*.11,'#ffe189',ink,2.5);
    if (Math.min(landmarks[9]?.visibility ?? 0,landmarks[10]?.visibility ?? 0)>.46) {
      const a=point(9),b=point(10);
      const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
      const size=limit(Math.hypot(a[0]-b[0],a[1]-b[1])*1.8,12,s*.85);
      context.save();
      context.translate(mx,my);
      context.rotate(Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0])));
      context.beginPath();
      context.moveTo(-size,-size*.32);
      context.quadraticCurveTo(size*.25,-size*.55,size*1.35,size*.12);
      context.lineTo(size*.15,size*.52);
      context.quadraticCurveTo(-size,size*.45,-size,-size*.32);
      context.fillStyle='#ffd578';context.strokeStyle=ink;context.lineWidth=3;
      context.fill();context.stroke();
      context.beginPath();context.moveTo(-size,size*.05);context.lineTo(size*1.35,size*.12);context.stroke();
      context.restore();
    }
    return;
  }
  if (hat) return;
  const joints = [[2,5],[2,0],[5,0],[0,11],[0,12],[11,12],[11,13],[12,14]];
  context.beginPath();
  for (const [a,b] of joints) {
    if (!landmarks[a] || !landmarks[b]) continue;
    if (Math.min(landmarks[a].visibility ?? 1,landmarks[b].visibility ?? 1)<.45) continue;
    context.moveTo(...point(a));
    context.lineTo(...point(b));
  }
  context.lineWidth = Math.max(2,width/190);
  context.strokeStyle = '#8af0d0';
  context.globalAlpha = valid ? 1 : .55;
  context.lineCap = 'round';
  context.stroke();
  for(const index of [2,5,0,11,12,13,14]){
    if(!landmarks[index]||(landmarks[index].visibility??1)<.45)continue;
    const [x,y]=point(index);
    context.beginPath();
    context.arc(x,y,Math.max(3,width/145),0,Math.PI*2);
    context.fillStyle='#ffe06f';
    context.fill();
  }
  context.globalAlpha=1;
}
