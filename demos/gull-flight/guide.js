
'use strict';

// Non-blocking tutorial overlay.
// Never changes gameplay, input or timing.

const learnedActions = new Set();
const seenObstacleTypes = new Set();

const guideCopy = {
  windFlap: ['↕','逆风拍翅','Flap into the wind'],
  flap: ['↕', '拍翅起飞', 'Flap to take off'],
  lean: ['↔', '侧倾对准游客', 'Lean toward the tourist'],
  lowCanopy: ['↓','浅蹲钻过低棚','Crouch under the awning'],
  glide: ['↓', '下蹲下降', 'Squat to descend'],
  grab: ['✋ → ✊', '张开手掌，再握拳抓取', 'Open your palm, then close your fist to grab'],
  escape: ['↑', '展翅逃跑', 'Spread your wings to escape'],
  crates: ['↑', '拍翅飞越木箱', 'Flap over the crates'],
  sign: ['↔', '侧倾绕过路牌', 'Lean around the sign'],
  highCrates: ['↑', '拍翅飞越高箱堆', 'Flap over tall crates'],
  umbrella: ['↔', '绕开遮阳伞', 'Dodge the umbrella'],
  bunting: ['↔', '避开彩旗绳', 'Dodge the bunting'],
  restaurant: ['↔', '绕过餐厅招牌', 'Dodge the restaurant sign'],
  cart: ['↔ / ↑', '换道绕开或拍翅升至高空', 'Change lanes or flap above the moving cart'],
  gull: ['↔', '避让其他海鸥', 'Dodge the rival gull'],
  home: ['⌂', '飞回巢穴', 'Fly back to your nest']
};

let guideKey = '';
let guideShown = new Set();
let previousObstacle = null;

function resetGuide() {
  guideKey = '';
  guideShown.clear();
  previousObstacle = null;

  if (currentLevel === 1) {
    learnedActions.clear();
    seenObstacleTypes.clear();
  }

  document.getElementById('bodyLesson').hidden = true;
}

function guideCandidate(g,obstacle=upcomingObstacle(g)) {
  if (g.phase === 'launch') return 'flap';

  if (g.phase === 'approach') {
    if(obstacle && obstacle.z<=APPROACH_LIMIT)return obstacle.kind;
    if(!standInReach(g))return 'spot';
    if(!isLinedUp(g))return 'lean';
    return mode==='keyboard'||g.grabReady?'grab':'glide';
  }

  if(g.phase==='dive')return 'grab';

  if (g.phase === 'grab') {
    return g.carry && !g.clawOpen ? 'escape' : 'grab';
  }

  if (g.phase === 'chase') {
    if(inWindRun(g))return g.windRun.strokes<g.windRun.goal?'windFlap':'';
    if(obstacle?.kind==='lowCanopy')return 'lowCanopy';
    if(nextPoseGate(g))return '';
    const gate=nextGate(g);
    if(gate && (!obstacle || gate.z<=obstacle.z)){
      if(Math.abs(routeX(gate.lane)-g.x)>48)return 'ticketTurn';
      return g.flightHeight<FLIGHT_HEIGHTS[gate.band]-25?'ticketUp':g.flightHeight>FLIGHT_HEIGHTS[gate.band]+25?'ticketDown':'ticketHold';
    }
    return obstacle ? obstacle.kind : landingApproach(g)?(Math.abs(nestX(g)-g.x)>NEST_HALF_WIDTH?'nestTurn':'land'):'home';
  }

  return '';
}

function updateGuide(g, now) {
  const panel = document.getElementById('bodyLesson');
  const obstacle=['approach','chase'].includes(g.phase)?upcomingObstacle(g):null;
  const key = guideCandidate(g,obstacle);

  if (g.flaps >= 2) learnedActions.add('flap');
  if (g.phase === 'dive') {
    learnedActions.add('lean');
    learnedActions.add('glide');
  }
  if (g.npcs?.some(n => n.stolen > 0)) {
    learnedActions.add('grab');
  }
  if (g.phase === 'chase') {
    learnedActions.add('escape');
  }



  if (previousObstacle?.passed) {
    seenObstacleTypes.add(previousObstacle.kind);
    previousObstacle = null;
  }

  if (!key) {
    panel.hidden = true;
    guideKey = '';
    return;
  }

  if (key !== guideKey || obstacle !== previousObstacle) {
    guideKey = key;
    previousObstacle = obstacle;

    const animate = currentLevel === 1
      ? !guideShown.has(key)
      : Boolean(obstacle && !seenObstacleTypes.has(key));

    guideShown.add(key);

    panel.dataset.animate = String(animate);

  }

  const detail = document.getElementById('lessonDetail');
  const confirmed = mode==='body' && !trackingPaused && latestPose?.span != null &&
    now<motion.armLabelUntil ? tr(motion.armLabel) : '';
  panel.dataset.confirmed=String(Boolean(confirmed));
  panel.hidden=mode!=='body'||g.phase==='home'||trackingPaused;

  const hands=key==='grab';

  const motionType=key==='spot'?'spot':hands?'hand':
    ['flap','windFlap','windCrates','crates','highCrates','ticketUp'].includes(key)?'flap':
    key==='escape'?'spread':(key==='glide'||key==='lowCanopy'||key==='land'||key==='ticketDown'||key==='gull')?'glide':key==='ticketHold'?'spread':key==='home'?'home':'lean';
  let direction=0, holdLane=false;
  if(motionType==='lean'){
    if(key==='ticketTurn')direction=Math.sign(routeX(nextGate(g).lane)-g.x);
    else if(key==='nestTurn')direction=Math.sign(nestX(g)-g.x);
    else if(key==='lean')direction=Math.sign(routeX(g.target)-g.x);
    else {
      const hazard=obstacleX(obstacle,g.routeTime,obstacle.z);
      const clearance=OBSTACLE_TYPES[key].width/2+20;
      direction=hazard>0?-1:hazard<0?1:(g.laneTarget||1);
      holdLane=g.laneTarget===direction && Math.abs(g.x-hazard)>=clearance;
    }
  }
  // The route is frozen on tracking loss, so its turn instruction remains valid.
  if(direction && mode==='body')panel.hidden=false;
  panel.dataset.direction=direction<0?'left':direction>0?'right':'';
  const art=key==='ticketHold'?'hold':key==='land'?'home':hands?'grab':motionType==='lean'?(direction<0?'left':'right'):motionType;
  const title=key==='spot'?sightingText(g):key==='gull'?tr('滑翔到低空避开海鸥'):key.startsWith('ticket')?gateHint(g,nextGate(g)):key==='land'?tr('已对准 · 保持航线自动落巢'):hands ? tr('快抢薯条！') :
    holdLane ? tr(direction<0?'保持左线':'保持右线') : direction ? tr(direction<0?'向左侧倾':'向右侧倾') : guideCopy[key]?.[document.documentElement.lang==='en'?2:1] ?? tr('注意避让');
  const heading=document.getElementById('lessonTitle');
  if(heading.textContent!==title)heading.textContent=title;
  const hint=key==='lean'&&standInReach(g)?tr('对准抢取 · 在另一侧拍翅飞过'):hands?tr('双手反复张开、握拳，抢夺薯条。'):confirmed?'✓ '+confirmed:'';
  if(detail.textContent!==hint)detail.textContent=hint;
  if(panel.dataset.art!==art){
    panel.dataset.art=art;
    panel.dataset.motion=motionType;
    document.getElementById('lessonDemo').innerHTML=gestureIllustration(art);
  }
}

function gestureIllustration(action){
  if(action==='home')return '<svg viewBox="0 0 180 145"><path class="guide-arrow" d="M57 78q33 29 66 0zM69 65l10 13m9-15 4 15m13-14-5 14"/></svg>';
  if(action==='spot')return '';
  if(action==='hold')return '<img class="gull-gesture" src="assets/tutorial/flap.png" alt="">';
  const move=action==='spread'?'flap':action;
  const base='assets/tutorial/'+move;
  return '<picture class="gull-gesture"><source media="(prefers-reduced-motion: reduce)" srcset="'+base+'.png"><img src="'+base+'.gif" alt=""></picture>';
}
