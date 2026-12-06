'use strict';

const $ = id => document.getElementById(id);
const stage = $('stage');
const preview = $('previewCanvas');
const previewContext = preview.getContext('2d');
const device = $('device');
const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
const poseFrame = document.createElement('canvas');
const poseContext = poseFrame.getContext('2d');
const handFrame = document.createElement('canvas');
const handContext = handFrame.getContext('2d');
const ESCAPE_SECONDS = 20;
const LEAN_CONTROL=Object.freeze({
  shoulderWeight:.6,headWeight:.4,sameDirectionBoost:1.12,conflictShoulderWeight:.8,
  triggerDegrees:10,neutralDegrees:4,confirmMs:120,flightNeutral:6,flightTrigger:12,flightConfirmMs:160
});
const ATTACK_NOTICE = .5;
const ATTACK_CHARGE = 2.3;
let MAX_FRIES = 3;
const TRACKING_GRACE = 320;
const CALIBRATION_MS = 2000;
const STAND_ESCAPE={outTravel:.14,spanTravel:.24,flapTravel:.16,holdMs:100,maxGapMs:240};
const BODY_INPUT = Object.freeze({escapeSpan:1.5,escapeOut:.60,escapeMs:100,grabGuardMs:80,
  squatEnter:.20,squatRelease:.10,menuSpan:1.15,menuTravel:.13,menuNeutralDegrees:7,
  handGraceMs:900,handConfirmMs:33,flapSpan:1.25,flapTravel:.16,flapCooldownMs:120});
const BODY_INPUT_PERF=Object.freeze({poseIntervalMs:50,handIntervalMs:60,poseWidth:480});
const VISION_ROOTS = [
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21',
  'https://unpkg.com/@mediapipe/tasks-vision@0.10.21'
];
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

let game = {phase:'welcome',round:1,score:0,target:-1,blocked:-1,x:0,z:50};
const view = {x:0,z:50,height:155,reach:0,pitch:0,bank:0,lift:0,wings:1,speed:0};
let mode = 'keyboard', inputLift = 0, inputSpread = 1, keyboardFlap = 0;
const heldKeys = new Set();
let audio, muted = false, heyBuffer;
let session = 0, cameraRequest = 0, opening = false, stream = null, tracker = null, handTracker = null, modelTask = null;
let landmarks = null, latestPose = null, neutral = null, calibration = null, motion = makeMotion();
let lastVideoTime = -1, lastPoseAt = -Infinity, lastValidAt = -Infinity;
let trackingPaused = false, lastTick = performance.now();
let currentLevel=1;
let selectedLevel=1,selectionCountdown=0;
let resultChoice='again', resultGuardUntil=0, resultNeutral=false, resultConfirmAt=null;
let practiceSelected=false;

function menuPhase(){return game.phase==='result'||game.phase==='levelSelect';}
function resultOptions(){return $('nextLevel').hidden?['again','resultRoutes']:['nextLevel','again','resultRoutes'];}
function highlightResult(id){
  resultChoice=id;
  for(const option of resultOptions())$(option).classList.toggle('menu-selected',option===id);
}
function moveMenu(direction){
  if(resultConfirmAt!==null || selectionCountdown)return;
  if(game.phase==='result'){
    const options=resultOptions();
    highlightResult(options[limit(options.indexOf(resultChoice)+direction,0,options.length-1)]);
  }else{
    const slot=limit((practiceSelected?4:selectedLevel)+direction,1,mode==='body'?4:3);
    if(slot===4){practiceSelected=true;updateSelectedCard();}
    else chooseLevel(slot);
  }
}
function confirmMenu(now){
  if(selectionCountdown||resultConfirmAt!==null)return;
  if(game.phase==='result'){
    resultConfirmAt=now+150;
    $(resultChoice).classList.add('menu-confirm');
    tone([[700,0,.09]]);
  }else if(practiceSelected)startHandPractice();
  else confirmLevelSelection();
}
function updateResultMenu(now){
  if(resultConfirmAt===null||now<resultConfirmAt)return;
  resultConfirmAt=null;
  const id=resultChoice,level=currentLevel;
  $(id).classList.remove('menu-confirm');
  startLevelSelection(mode);
  if(id==='resultRoutes')return;
  selectedLevel=id==='nextLevel'?level+1:level;
  updateSelectedCard();
  confirmLevelSelection(true);
}
let poseSamples=0,poseFps=0,lastPoseFpsAt=performance.now();
let gameFrames=0,gameFps=0,lastGameFpsAt=performance.now();
let inputDebug=null,lastFlapLatencyMs=null;
let poseInferenceScheduled=false;
function showBodyLesson() { $('bodyLesson').hidden=true; }
function lessonStep() {}
function startBodyLesson(){beginRound('body',true);}
let bodyLesson=null;

function makeMotion() {
  return {lean:0, leanAt:null, raised:false, open:false,
    escapeAt:null, escapeBase:null, escapeLow:null, escapePeak:null, hand:null, gripTracks:new Map(), handStatus:'', candidate:null, candidateAt:0,
    handSeenAt:-Infinity, handSampleAt:-Infinity, handCrop:null,
    lastGrabAt:-Infinity,poseAt:null,
    steerDirection:0,leanCandidate:0,leanCandidateAt:0,selectionArmed:true,
    flapPeak:null,flapLow:null,flapStartedAt:null,lastFlapAt:-Infinity,currentAction:'等待动作'};
}

function createInputDebug(){
  if(!document.body?.appendChild)return;
  const toggle=document.createElement('button');
  toggle.type='button';toggle.textContent='INPUT DEBUG';toggle.hidden=true;
  toggle.style.cssText='position:fixed;right:10px;bottom:10px;z-index:20;padding:7px 10px;border:1px solid #8af0d0;border-radius:8px;background:#102b42;color:#fff;font:700 11px system-ui;cursor:pointer';
  const panel=document.createElement('aside');
  panel.hidden=true;
  panel.style.cssText='position:fixed;right:10px;bottom:48px;z-index:20;width:min(300px,calc(100vw - 20px));padding:12px;border:1px solid #8af0d0;border-radius:10px;background:#102b42ee;color:#fff;font:12px/1.5 system-ui;white-space:pre-line;pointer-events:auto';
  const heading=document.createElement('div');
  heading.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;color:#8af0d0;font-weight:800';
  const title=document.createElement('span');title.textContent='BODY INPUT DEBUG';
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Close debug panel');
  close.style.cssText='border:0;background:transparent;color:#fff;font-size:20px;cursor:pointer';
  const data=document.createElement('div');
  heading.append(title,close);panel.append(heading,data);document.body.append(toggle,panel);
  toggle.onclick=()=>{panel.hidden=!panel.hidden;};
  close.onclick=()=>{panel.hidden=true;};
  inputDebug={toggle,panel,data,opened:new URLSearchParams(window.location.search).get('debug')==='1',
    lastRenderAt:0};
  panel.hidden=!inputDebug.opened;
}

function updateInputDebug(now){
  if(!inputDebug)return;
  inputDebug.toggle.hidden=mode!=='body'||!stream;
  if(inputDebug.panel.hidden || now-inputDebug.lastRenderAt<100)return;
  inputDebug.lastRenderAt=now;
  const actualX=Number.isFinite(game.x)?Math.round(game.x):0;
  const actualHeight=Math.round(game.flightHeight||0);
  const lane=game.laneTarget<0?'LEFT':'RIGHT';
  const level=['LOW','MID','HIGH'][game.heightLevel??1]||'MID';
  const ahead=(game.obstacles||[]).filter(o=>!o.passed && o.z+OBSTACLE_DEPTH>=game.z);
  const next=ahead[0],speed=worldSpeed(game);
  const distance=o=>o?Math.round(o.z-game.z):'—';
  const safe=[];
  if(next)for(const side of [-1,1])for(const [i,h] of FLIGHT_HEIGHTS.entries()){
    // For moving hazards, report states safe throughout the collision window.
    const robust=next.kind==='gull'?i!==1:!obstacleCollision(next,{z:next.z,x:routeX(side),flightHeight:h},game.routeTime||0);
    if(robust)safe.push((side<0?'L':'R')+['/low','/mid','/high'][i]);
  }
  inputDebug.data.textContent=[
    `Speed ${Math.round(speed)} · Ahead ${ahead.length}`,
    `Next ${distance(next)} · Following ${distance(ahead[1])}`,
    `Contact ${next&&speed?Math.max(0,(next.z-game.z-OBSTACLE_DEPTH)/speed).toFixed(1)+'s':'—'} · Safe ${safe.join(' ')||'—'}`,
    `Game FPS: ${gameFps}`,
    `Pose FPS: ${poseFps}`,
    `Action: ${motion.currentAction||'—'}`,
    `Position: x ${actualX}, h ${actualHeight} → ${lane}/${level}`,
    `Flap trigger delay: ${lastFlapLatencyMs===null?'—':Math.round(lastFlapLatencyMs)+' ms'}`
  ].join('\\n');
}

function cue(title,detail = '') {
  if ($('cueText').textContent !== title) $('cueText').textContent = title;
  if ($('cueDetail').textContent !== detail) $('cueDetail').textContent = detail;
}

function setPhase(phase) {
  if (phase !== 'grab' && phase !== 'chase') $('grabImpact').hidden = true;
  resetStandEscape();
  motion.raised=false; motion.candidate=null;
  if(phase!=='handPractice')practice=null;
  $('handSchool').hidden=phase!=='handPractice';
  $('repeatPractice').hidden=phase!=='levelSelect'||mode!=='body';
  if(phase==='approach' || phase==='chase')motion.gripTracks.clear();
  game.phase = phase;
  if(phase==='grab')noticeAtStand();
  game.elapsed = 0;
  stage.dataset.phase = phase;
  if(phase==='setup') stage.dataset.method='choose';
  $('welcome').hidden = phase !== 'welcome';
  $('setup').hidden = phase !== 'setup';
  $('calibrationScreen').hidden=phase!=='calibrating';
  $('levelSelect').hidden=phase!=='levelSelect';
  $('levelCountdown').hidden=true;
  $('hud').hidden = ['welcome','setup','calibrating','handPractice','levelSelect','result'].includes(phase);
  $('result').hidden = phase !== 'result';
  $('settings').hidden = !['launch','approach','dive','grab','chase','hit','home','result'].includes(phase);
  $('motionStatus').hidden = true;
}

function updateSelectedCard(){
  $('repeatPractice').classList.toggle('menu-selected',practiceSelected);
  $('levelSelect').dataset.selected=String(selectedLevel);
  for(const level of [1,2,3]){
    const card=$('levelCard'+level);
    card.classList.toggle('selected',!practiceSelected&&level===selectedLevel);
    card.setAttribute('aria-pressed',String(!practiceSelected&&level===selectedLevel));
  }
}

function captureLevelArtwork(){
  const source=$('flight');
  const previous=currentLevel;
  try{
    for(const level of [1,2,3]){
      currentLevel=level;
      const previewView={...view,x:0,z:400,height:120,pitch:0,bank:0,speed:0};
      drawFlight({phase:'levelSelect',z:400,x:0,blocked:-1},previewView,0);
      const card=$('levelArt'+level);
      card.getContext('2d').drawImage(source,0,0,source.width,source.height,0,0,card.width,card.height);
    }
  }finally{currentLevel=previous;}

}

function startLevelSelection(newMode){
  mode=newMode;
  selectedLevel=currentLevel=1;
  practiceSelected=false;
  selectionCountdown=0;
  motion=makeMotion();
  $('selectFlap').innerHTML=newMode==='body'?gestureIllustration('flap'):'';
  $('selectFlap').hidden=newMode!=='body';
  captureLevelArtwork();
  updateSelectedCard();
  $('levelCountdown').hidden=true;
  $('levelSelectHint').hidden=false;
  setPhase('levelSelect');
  refreshCue();
}

function chooseLevel(level,confirm=false){
  if(game.phase!=='levelSelect'||selectionCountdown>0||trackingPaused)return;
  selectedLevel=LEVELS[level]?level:1;
  practiceSelected=false;
  updateSelectedCard();
  if(confirm)confirmLevelSelection();
}

function confirmLevelSelection(queueWhileTrackingLost=false){
  if(game.phase!=='levelSelect'||selectionCountdown>0||(trackingPaused&&!queueWhileTrackingLost))return;
  selectionCountdown=3;
  $('levelSelectHint').hidden=true;
  $('levelCountdown').hidden=false;
  $('levelCountdown').classList.remove('paused');
  $('countdownPaused').hidden=true;
  countdownBeat(3);
}

function countdownBeat(digit){
  const number=$('countdownDigit');
  number.textContent=digit;
  number.classList.remove('countdown-beat');
  void number.offsetWidth;
  number.classList.add('countdown-beat');
  tone([[digit===1?880:digit===2?660:520,0,.17,'sine']]);
}

function updateLevelSelection(dt){
  if(!selectionCountdown)return;
  $('levelCountdown').classList.toggle('paused',trackingPaused);
  $('countdownPaused').hidden=!trackingPaused;
  if(trackingPaused)return;
  const previous=Math.ceil(selectionCountdown);
  selectionCountdown=Math.max(0,selectionCountdown-dt);
  const digit=Math.ceil(selectionCountdown);
  if(!digit){
    currentLevel=selectedLevel;
    beginRound(mode,true);
  }else if(digit!==previous)countdownBeat(digit);
}

function tone(notes) {
  if (muted || !audio || audio.state !== 'running') return;
  for (const [frequency,offset,duration,type] of notes) {
    const start = audio.currentTime+offset;
    const osc = audio.createOscillator();
    const volume = audio.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = frequency;
    volume.gain.setValueAtTime(.001,start);
    volume.gain.exponentialRampToValueAtTime(.07,start+.022);
    volume.gain.exponentialRampToValueAtTime(.001,start+duration);
    osc.connect(volume).connect(audio.destination);
    osc.start(start);
    osc.stop(start+duration+.01);
  }
}

function startAudio() {
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
  } catch {
    muted = true;
  }
}

function playWind(intensity = 1) {
  if (muted || audio?.state !== 'running') return;
  const length = .71;
  const buffer = audio.createBuffer(1,Math.round(audio.sampleRate*length),audio.sampleRate);
  const samples = buffer.getChannelData(0);
  let air = 0;
  for (let i=0;i<samples.length;i++) {
    air = air*.81+(Math.random()*2-1)*.19;
    samples[i] = air*.65*Math.sin(Math.PI*i/samples.length);
  }
  const source = audio.createBufferSource();
  const volume=audio.createGain();
  source.buffer = buffer;
  volume.gain.value=limit(intensity,.08,1);
  source.connect(volume).connect(audio.destination);
  source.start();
}

function playHey() {
  if (muted || audio?.state !== 'running') return;
  if (!heyBuffer) {
    const length = .39;
    const step = 1/audio.sampleRate;
    heyBuffer = audio.createBuffer(1,Math.round(length/step),audio.sampleRate);
    const samples = heyBuffer.getChannelData(0);
    let pitch = 0;
    for (let i=0;i<samples.length;i++) {
      const time = i*step;
      const vowel = limit((time-.055)/.28,0,1);
      const fundamental = 210-57*vowel;
      pitch += TAU*fundamental*step;
      const envelope = limit((time-.045)/.046,0,1)*limit((length-time)/.078,0,1);
      let voiced = 0;
      for (let harmonic=1;harmonic<=17;harmonic++) {
        const hz = fundamental*harmonic;
        const formants = Math.exp(-((hz-(525-220*vowel))**2)/25000) +
          .76*Math.exp(-((hz-(1710+550*vowel))**2)/90000) +
          .34*Math.exp(-((hz-2780)**2)/115000);
        voiced += Math.sin(pitch*harmonic)*formants/Math.sqrt(harmonic);
      }
      const breath = time<.09 ? (Math.random()*2-1)*Math.sin(Math.PI*time/.09)*.14 : 0;
      samples[i] = Math.tanh(.87*voiced)*envelope*.72+breath;
    }
  }
  const source = audio.createBufferSource();
  const pan = audio.createStereoPanner();
  pan.pan.value = .9;
  source.buffer = heyBuffer;
  source.connect(pan).connect(audio.destination);
  source.start();
}

function updateHUD() {
  $('altimeter').hidden=!['approach','chase','dive'].includes(game.phase);
  const height=game.flightHeight??FLIGHT_HEIGHTS[1];
  const band=height<(FLIGHT_HEIGHTS[0]+FLIGHT_HEIGHTS[1])/2?0:height<(FLIGHT_HEIGHTS[1]+FLIGHT_HEIGHTS[2])/2?1:2;
  const falling=height>game.heightTarget+1;
  $('altimeter').dataset.band=String(band);
  $('altitudeText').textContent=(falling?'↓ ':'')+tr(['低空','中空','高空'][band])+(falling?' · '+tr('滑降中'):'');
  const gate=nextGate(game);
  $('ticketRoute').hidden=game.phase!=='chase';
  $('ticketRoute').textContent=tr('薯条券')+' '+(game.ticketCount||0)+'/3'+(gate?'　'+gateHint(game,gate):'');
  $('featherMeter').textContent=tr('飞羽')+'　'+('◆'.repeat(game.feathers??3))+('◇'.repeat(3-(game.feathers??3)));
  $('levelLabel').textContent=tr('关卡')+' 0'+currentLevel;
  $('capacity').textContent=' / '+MAX_FRIES;
  $('routeProgress').value=limit(game.z/NEST_Z*100,0,100);
  const zone=currentLevel===3?'极光海湾':currentLevel===2 && game.z>=8000 && game.z<21000?'夜市长廊':currentLevel===1?'飞行学校':game.z<800?'起飞区':game.z<2100?'游客区':game.z<3800?'野餐区':game.z<5600?'美食街':'回巢航线';
  $('zoneLabel').textContent=tr(zone)+'  ·  '+tr('航速')+' '+Math.round(worldSpeed(game));
  const wanted=currentLevel===2?Math.min(5,Math.ceil(game.carry/2.4)):0;
  if(wanted>(game.wanted||0))tone([[220+wanted*90,0,.1],[300+wanted*90,.12,.1]]);
  game.wanted=wanted;
  $('wantedLabel').textContent=currentLevel===2?tr('警戒')+' '+ '★'.repeat(wanted)+'☆'.repeat(5-wanted):'';
  const npc=game.npcs?.[game.npcIndex];
  $('npcLabel').textContent=npc && ['approach','grab'].includes(game.phase)?tr(npc.name.split(' / ')[1])+' · '+npc.stock+tr(' 根薯条'):'';
  $('round').textContent = game.round;
  $('score').textContent = game.score;
  $('load').hidden = false;
  const count = String(game.carry);
  if ($('carry').textContent !== count) {
    $('carry').textContent = count;
    $('load').dataset.count = count;
  }
  const notice = $('reaction');
  const call = game.feedback || (game.attack && !game.attack.resolved ? 'HEY!!!' : '');
  if (notice.textContent !== call) notice.textContent = call;
  notice.hidden = !call;
  notice.classList.toggle('success',call === 'TOO SLOW!');
  const warning = game.attack && !game.attack.resolved && ['approach','dive','grab','chase'].includes(game.phase);
  $('attackClock').hidden = !warning;
  $('dangerGlow').hidden = !warning;
  if (warning) {
    const duration = (game.attack?.duration ?? ATTACK_NOTICE + ATTACK_CHARGE);
    const progress = limit(game.attack.elapsed / duration, 0, 1);
    const pulse = (1 + Math.cos(2*Math.PI*(2*progress + 2*progress*progress))) / 2;
    $('dangerGlow').style.opacity = .36 + .20*progress + .40*pulse;
    $('attackSeconds').textContent = (Math.ceil((1-progress)*duration*10)/10).toFixed(1)+' s';
    $('attackFill').style.transform = 'scaleX('+(1-progress)+')';
  }
  $('timePanel').hidden = game.phase !== 'chase' || Boolean(warning);
  if (game.phase === 'chase') {
    $('timeText').textContent = Math.max(0,game.remaining).toFixed(1);
    $('timePanel').classList.toggle('urgent',game.remaining<2);
  }
}

function beginRound(newMode, restart = false) {
  bodyLesson=null;showBodyLesson();
  selectionCountdown=0;
  mode = newMode;
  const level=LEVELS[currentLevel];
  TRAY_Z=level.targets[0].z;NEST_Z=level.end;APPROACH_LIMIT=TRAY_Z-293;MAX_FRIES=level.capacity;
  if (mode === 'keyboard') closeCamera();
  startAudio();
  const round = restart ? 1 : game.round+1;
  const target = round%2 ? -1 : 1;
  game = {round,score:restart ? 0 : game.score,target,blocked:target,x:routeX(target),laneTarget:target,laneFrom:routeX(target),laneElapsed:LANE_TRANSITION_SECONDS,z:50,lean:0,
    elapsed:0,flaps:0,ready:false,carry:0,remaining:ESCAPE_SECONDS,momentum:0,momentumHold:0,clawOpen:false,
    clawSnap:0,flightHeight:FLIGHT_HEIGHTS[1],heightLevel:1,heightFrom:FLIGHT_HEIGHTS[1],
    heightTarget:FLIGHT_HEIGHTS[1],heightElapsed:HEIGHT_TRANSITION_SECONDS,heightDuration:HEIGHT_TRANSITION_SECONDS,heightFlapTimer:0,
    heightDescending:false,lateralVelocity:0,descendInput:false,
    grabPending:0,palmReady:false,grabReady:false,pendingGrab:false,slow:0,flash:0,
    npcIndex:0,npcs:level.targets.map(n=>({...n,stock:n.stock,stolen:0,attack:null,escaped:false,skipped:false})),
    feathers:3,impactTime:0,ticketCount:0,gates:level.gates.map(([z,lane,band])=>({z,lane,band,collected:false})),
    poseGates:(level.poses||[]).map(g=>({...g,hold:0,matched:false,passed:false})),
    routePrepared:0,obstacles:[]};
  if(level.windRun)game.windRun={...level.windRun,strokes:0};
  prepareRouteObstacles(game);
  game.target=game.npcs[0].lane;game.blocked=game.target;
  Object.assign(view,{x:game.x,z:50,height:game.flightHeight,reach:0,pitch:0,bank:0,lift:0,wings:1,speed:0});
  motion = makeMotion();
  inputLift = keyboardFlap = 0;
  heldKeys.clear();
  inputSpread = 1;
  trackingPaused = false;
  resetGuide();
  setPhase('launch');
  refreshCue();
  updateHUD();
  $('settings').blur();
}

function returnToSetup() {
  bodyLesson=null;showBodyLesson();
  game = {round:1,score:0,x:0,target:-1,blocked:-1,z:50,elapsed:0,carry:0,flash:0};
  Object.assign(view,{x:0,z:50,height:FLIGHT_HEIGHTS[1],reach:0,pitch:0,bank:0,lift:0,wings:1,speed:0});
  calibration = null;
  trackingPaused = false;
  setPhase('setup');
  updateCameraButtons();
}

function inWindRun(g){
  return g.windRun && g.phase==='chase' && g.z>=g.windRun.start && g.z<=g.windRun.crest+OBSTACLE_DEPTH;
}

function refreshCue() {
  const wind=game.windRun;
  const demonstrate=inWindRun(game) && wind.strokes<wind.goal && game.z<wind.crest-OBSTACLE_DEPTH;
  $('cue').classList.toggle('wind-center',Boolean(demonstrate));
  const key = mode === 'keyboard';
  const direction = side => side < 0 ? tr('左') : tr('右');
  const sideKey = side => side < 0 ? 'A / ←' : 'D / →';
  const hazard=upcomingObstacle(game);
  const gate=nextGate(game);
  if(inWindRun(game)){
    cue(tr(wind.strokes===wind.goal?'顺风越箱！':'逆风护薯条')+' · '+wind.strokes+'/'+wind.goal,
      tr(key?'轻点 W 或空格 · 也可从右侧绕行':'抬肘再下拍 · 也可从右侧绕行'));
    return;
  }
  if(['approach','chase'].includes(game.phase) && hazard && (!gate || hazard.z<gate.z) &&
      !(game.attack && !game.attack.resolved && game.phase==='chase')){
    const kind=hazard.kind;
    if(kind==='lowCanopy')cue(tr('钻过低棚'),tr(key?'按 S 或 ↓ 下降':'浅蹲，飞到棚下'));
    else if(kind==='gull')cue(tr(key?'停拍滑降':'下蹲下降'),tr('滑翔到低空避开海鸥'));
    else if(OBSTACLE_TYPES[kind].action==='flap')cue(tr('拍翅！飞过货箱'),key?tr('空格 / W · 向上飞'):tr('拍动双臂，飞越货箱'));
    else {
      const safe=kind==='cart'?hazard.lane:-hazard.lane;
      const holding=game.laneTarget===safe && Math.abs(game.x-routeX(safe))<25;
      cue(tr(holding?(safe<0?'保持左线':'保持右线'):(safe<0?'向左侧倾':'向右侧倾')),key?sideKey(safe):'');
    }
    return;
  }
  if (game.phase === 'launch') {
    cue(tr('拍两下翅膀'), key ? tr('按 W 或空格 · ')+game.flaps+'/2' : tr('张开双臂，上下扑动 · ')+game.flaps+'/2');
  } else if (game.phase === 'approach') {
    const turn = Math.sign(routeX(game.target)-game.x);
    if(!standInReach(game)){
      cue(sightingText(game),tr('留意游客手里的薯条盒'));
    } else if (!isLinedUp(game)) {
      cue(tr('向')+direction(turn)+tr('倾斜'),key ? sideKey(turn)+' · '+tr('另一侧按空格飞过') : tr('对准抢取 · 在另一侧拍翅飞过'));
    } else if (!game.ready) {
      cue(tr('看准薯条'), tr(key?'对准薯条盒即可自动接近':'下蹲下降'));
    } else if(!key){
      cue(game.grabReady?tr('张开手掌'):tr('下蹲下降'),
        game.grabReady?tr('张开手掌'):tr('滑翔至低空并对准薯条盒'));
    } else {
      cue(tr('自动接近游客'),tr('对准薯条盒即可自动接近'));
    }
  } else if (game.phase === 'dive') {
    cue(key?tr('自动接近游客'):tr('张开手掌'),key?tr('自动接近薯条盒'):tr('接近期间握拳也会被记住'));
  } else if (game.phase === 'grab') {
    const escape = key ? tr('空格 / W · 向上飞走，躲开游客') : tr('展开双臂，或拍一下翅膀逃跑');
    if (game.carry >= MAX_FRIES || !game.npcs[game.npcIndex].stock) cue(tr('展翅逃跑'),escape);
    else if (game.clawOpen) cue(key ? tr('鸟爪抓取中') : tr('握拳抓取'),key ? tr('每按一次 E 抓一根') : motion.handStatus || tr('握紧刚才伸出的那只手'));
    else cue(key ? (game.carry ? tr('再抢一根，还是逃？') : tr('抢薯条！')) : tr('张开手掌'),key
      ? tr('E 抓一根 · ')+escape
      : game.carry ? tr('张手再抓，展臂或拍翅逃跑')
        : motion.handStatus || tr('双手反复张开、握拳，抢夺薯条。'));
  } else if (game.phase === 'chase') {
    const poseGate=nextPoseGate(game);
    if(poseGate){
      const [action,keys]=poseMoves[poseGate.move];
      cue(tr(poseGate.matched?'动作吻合！':action),key?keys:tr(poseGate.armed?'模仿剪影，保持片刻':poseGate.move==='wings'?'先收回双臂':poseGate.move==='squat'?'先站直，再下蹲':'先回正，再侧倾'));
      return;
    }
    if(gate && (!hazard || gate.z<=hazard.z)){
      cue(tr('穿过薯条券航门'),gateHint(game,gate));
      return;
    }
    if(landingApproach(game) && !hazard){
      const dx=nestX(game)-game.x;
      cue(tr('落进鸟巢！'),Math.abs(dx)>NEST_HALF_WIDTH?tr(dx<0?'向左侧倾':'向右侧倾'):tr('已对准 · 保持航线自动落巢'));
      return;
    }
    if (game.attack && !game.attack.resolved) {
      cue(tr('向上逃跑！'),key ? tr('空格 / W · 拍翅升空') : tr('展开双臂，拍翅升空'));
    } else {
      cue(tr('沿栈道飞回巢穴'),key ? tr('空格 / W 拍翅 · A / D 侧倾 · S / ↓ 下降') : tr('拍翅飞翔，侧倾绕开障碍，下蹲下降'));
    }
  } else if (game.phase === 'hit') {
    cue(tr('薯条掉了！'));
  } else if (game.phase === 'home') {
    cue(tr('落巢！'),game.landed?'+'+game.deposited+tr(' 根薯条'):'');
  }
}

function canAct() {
  return mode === 'keyboard' || !trackingPaused;
}

function keyboardHorizontal() {
  return Number(heldKeys.has('KeyD')||heldKeys.has('ArrowRight'))-
    Number(heldKeys.has('KeyA')||heldKeys.has('ArrowLeft'));
}

function updateHorizontal(dt,speed) {
  const direction=mode==='keyboard'?keyboardHorizontal():motion.steerDirection;
  if(Math.abs(direction)>.18){
    const lane=Math.sign(direction);
    if(lane!==game.laneTarget){
      game.laneTarget=lane;
      game.laneFrom=game.x;
      game.laneElapsed=0;
    }
  }
  const previousX=game.x;
  game.laneElapsed=Math.min(LANE_TRANSITION_SECONDS,(game.laneElapsed||0)+dt);
  const progress=game.laneElapsed/LANE_TRANSITION_SECONDS;
  const eased=progress*progress*(3-2*progress);
  game.x=game.laneFrom+(routeX(game.laneTarget)-game.laneFrom)*eased;
  game.lateralVelocity=dt>0?(game.x-previousX)/dt:0;
}

function flap(triggeredAt=performance.now()) {
  if (!canAct()) return;
  if(game.phase==='levelSelect'){
    confirmLevelSelection();
    return;
  }
  if (mode === 'keyboard') keyboardFlap = .31;
  const boost=()=>{
    const tune=FLIGHT_TUNING[currentLevel];
    game.momentum=Math.min(tune.max-tune.base,(game.momentum||0)+tune.flap);
    game.momentumHold=tune.hold;
    applyFlapLift(game);
    confirmArmAction('已识别拍翅');
    if(mode==='body'&&Number.isFinite(motion.flapStartedAt)){
      lastFlapLatencyMs=triggeredAt-motion.flapStartedAt;
      motion.flapStartedAt=null;
      motion.currentAction='拍翅已触发';
    }
    playWind(.18+.42*game.momentum/(tune.max-tune.base));
  };
  if (game.phase === 'launch') {
    boost();
    game.flaps++;
    tone([[game.flaps === 1 ? 540 : 740,0,.14]]);
    if (game.flaps >= 2) {
      motion.lean = 0;
      setPhase('approach');
    }
    refreshCue();
  } else if (game.phase === 'chase') {
    boost();
    if(inWindRun(game) && game.z<game.windRun.crest-OBSTACLE_DEPTH){
      game.windRun.strokes=Math.min(game.windRun.goal,game.windRun.strokes+1);
      refreshCue();
    }
    tone([[490,0,.12],[570,.075,.14]]);
  } else if (game.phase === 'approach') {
    if(standInReach(game) && game.laneTarget===-game.target && Math.abs(game.x-routeX(-game.target))<=53){
      game.npcs[game.npcIndex].skipped=true;
      game.remaining=LEVELS[currentLevel].escape;
      setPhase('chase');
      refreshCue();
    }
    boost();
    if(game.attack && game.phase==='approach'){beginChase(true);return;}
  } else if (game.phase === 'grab') {
    boost();
    beginChase();
  }
}

function beginDive(folded=false) {
  if (!canAct() || game.phase !== 'approach' || !(folded ? TRAY_Z-game.z<=FOLD_DIVE_RANGE : game.ready) || !isLinedUp(game)) return;
  setPhase('dive');
  game.diveFrom = game.z;
  game.diveDuration=folded?FOLD_DIVE_SECONDS:DIVE_SECONDS;
  game.diveEntrySpeed = Math.min(game.approachVelocity||0,2*(TRAY_Z-105-game.z)/game.diveDuration);
  playWind();
  refreshCue();
}

function beginGrab() {
  game.x = routeX(game.target);
  resetStandEscape();
  motion.handStatus = '';
  motion.handCrop = null;
  setPhase('grab');
  game.grabReady=false;
  game.pendingGrab=false;
  lessonStep(3);
  for(const grip of motion.gripTracks.values()){
    if(grip.pending){grip.pending=false;collectFry();}
  }
  syncClawPreview();
  refreshCue();
}

function openClaw(hand) {
  if (!canAct() || game.phase !== 'grab' || game.clawOpen || game.carry>=MAX_FRIES || !game.npcs[game.npcIndex].stock) return;
  game.clawOpen = true;
  motion.hand = hand;
  confirmArmAction('已识别张手');
  tone([[560,0,.075]]);
  refreshCue();
}

function closeClaw(hand) {
  if (!canAct() || game.phase !== 'grab' || !game.clawOpen || hand !== motion.hand) return;
  game.clawOpen = false;
  collectFry();
}

function noticeAtStand(){
  const npc=game.npcs[game.npcIndex];
  if(npc.attack)return;
  game.attack=npc.attack={elapsed:0,resolved:false,duration:npc.warning};
  playHey();
}

function collectFry(){
  if(!canAct() || game.phase!=='grab' || game.carry>=MAX_FRIES || game.npcs[game.npcIndex].stock<=0)return;
  confirmArmAction('已握拳抓取');
  game.clawSnap = .28;
  game.carry++;
  const npc=game.npcs[game.npcIndex];npc.stock--;npc.stolen++;
  if(bodyLesson)lessonStep(4);
  motion.lastGrabAt=performance.now();
  resetStandEscape();
  if(Number.isFinite(latestPose?.bothOut) && Number.isFinite(latestPose.span) && motion.lastGrabAt-lastValidAt<=STAND_ESCAPE.maxGapMs)motion.escapeBase=latestPose;
  tone([[740,0,.085],[1050,.06,.11]]);
  refreshCue();
  updateHUD();
  playGrabImpact();
}

function playGrabImpact() {
  const impact = $('grabImpact');
  const counter = $('load');
  counter.classList.remove('carry-hit');
  impact.hidden = true;
  // Flush once per successful grab so consecutive pickups replay the impact.
  void counter.offsetWidth;
  impact.hidden = false;
  counter.classList.add('carry-hit');
}

$('grabImpact').addEventListener('animationend', event => {
  if (event.target === event.currentTarget) event.currentTarget.hidden = true;
});

function keyboardGrab() {
  if (game.phase!=='grab' || game.grabPending || game.carry>=MAX_FRIES) return;
  openClaw('keyboard');
  game.grabPending = .18;
}

function beginChase(confirmedSpread=false) {
  if (game.phase !== 'grab' && !(game.phase==='approach' && game.attack)) return;
  if (mode==='body' && !confirmedSpread && (game.clawOpen || motion.candidate)) return;
  if(confirmedSpread)confirmArmAction('已识别展翅');
  const from={z:game.z,x:game.x,flightHeight:game.flightHeight};
  const routeTime=game.routeTime||0;
  motion.candidate=null;
  game.npcs[game.npcIndex].escaped=true;
  game.z = TRAY_Z+RUNNER.exitOffset;
  game.clawOpen = false;
  game.grabReady=false;
  game.palmReady=false;
  game.pendingGrab=false;
  motion.gripTracks.clear();
  motion.hand=null;
  game.grabPending = 0;
  game.remaining = LEVELS[currentLevel].escape;
  game.flash = .48;
  game.flashColor = '#ffda79';
  setPhase('chase');
  resolveObstacleCrossings(from,{z:game.z,x:game.x,flightHeight:game.flightHeight},routeTime,routeTime);
  lessonStep(5);
  tone([[540,0,.13],[780,.08,.15]]);
  refreshCue();
}

function updateAttack(dt) {
  if (!game.attack || game.attack.resolved) return;
  game.attack.elapsed += dt;
  const escaped = game.phase === 'chase';
  if (game.attack.elapsed < (game.attack.duration ?? ATTACK_NOTICE+ATTACK_CHARGE) && !escaped) return;
  game.attack.resolved = true;
  if (escaped) {
    game.feedback = 'TOO SLOW!';
    game.feedbackTime = 1.45;
    tone([[520,0,.14],[775,.08,.17]]);
    refreshCue();
  } else {
    game.dropped = game.carry;
    game.carry = 0;
    game.clawOpen = false;
    game.feedback = 'BONK!!!';
    game.flash = .78;
    game.flashColor = '#f5655c';
    tone([[150,0,.22,'sawtooth'],[105,.08,.25]]);
    setPhase('hit');
    refreshCue();
  }
}

function resolveObstacleCrossings(from,to,timeFrom,timeTo) {
  for (const obstacle of game.obstacles) {
    if (obstacle.passed) continue;
    if (from.z > obstacle.z+OBSTACLE_DEPTH) {
      obstacle.state='cleared';
      obstacle.passed=true;
      continue;
    }
    if (obstacle.z-game.z <= worldSpeed(game)*OBSTACLE_REACTION_SECONDS) {
      obstacle.state='active';
    }
    if (to.z < obstacle.z-OBSTACLE_DEPTH || from.z > obstacle.z+OBSTACLE_DEPTH) continue;
    if (sweptObstacleCollision(obstacle,game,from,to,timeFrom,timeTo)) {
      obstacle.state='hit';
      obstacle.passed=true;
      const lostFry=game.carry>0;
      game.feathers=Math.max(0,game.feathers-1);
      game.impactTime=.8;
      game.carry=Math.max(0,game.carry-1);
      game.flash=.55;
      game.flashColor='#f5655c';
      game.slow=.65;
      game.feedback=tr(lostFry?'撞掉一羽、一根薯条！':'撞掉一根飞羽！');
      game.feedbackTime=1.25;
      tone([[140,0,.18,'sawtooth']]);
      if(game.feathers===0){showResult(false,tr('羽毛放假，迫降收摊！'));return;}
    } else if (to.z > obstacle.z+OBSTACLE_DEPTH) {
      obstacle.state='cleared';
      obstacle.passed=true;
    }
  }
}

function arrive() {
  game.landed=false;
  game.flash = .49;
  game.flashColor = '#ffe098';
  setPhase('home');
  tone([[560,0,.14],[710,.11,.15],[920,.22,.28]]);
  refreshCue();
}

let ticketWallet={balance:0,shades:false};
try{
  const saved=JSON.parse(localStorage.getItem('gull-snack-tickets'));
  if(saved && Number.isSafeInteger(saved.balance) && saved.balance>=0)
    ticketWallet={balance:saved.balance,shades:saved.shades===true};
}catch{}
function saveTickets(){
  try{localStorage.setItem('gull-snack-tickets',JSON.stringify(ticketWallet));}catch{}
}
function showTicketShop(){
  stage.dataset.shades=String(ticketWallet.shades);
  $('wallet').textContent=tr('薯条券')+' × '+ticketWallet.balance;
  $('redeem').disabled=ticketWallet.shades||ticketWallet.balance<3;
  $('redeem').textContent=tr(ticketWallet.shades?'墨镜已戴好':'3 张券换海鸥墨镜');
}
$('redeem').onclick=()=>{
  if(ticketWallet.shades||ticketWallet.balance<3)return;
  ticketWallet.balance-=3;ticketWallet.shades=true;
  saveTickets();showTicketShop();
};
stage.dataset.shades=String(ticketWallet.shades);
function nextGate(g){
  return g.phase==='chase' && g.gates?.find(gate=>!gate.missed && !gate.collected && gate.z>=g.z && gate.z-g.z<460);
}
const poseMoves={
  left:['向左侧倾','A / ←'],right:['向右侧倾','D / →'],
  squat:['下蹲下降','S / ↓'],wings:['展开双臂','W / Space']
};
function nextPoseGate(g){
  return g.poseGates?.find(gate=>!gate.passed && gate.z-g.z<=740);
}
// Only distinct observations can establish rest and then a deliberate pose.
const WALL_INPUT={restMs:80,holdMs:200,maxGapMs:240};
function wallSignal(move){
  if(mode==='keyboard'){
    const keys={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],squat:['KeyS','ArrowDown'],wings:['KeyW','Space']};
    return keys[move].some(key=>heldKeys.has(key))?'active':'rest';
  }
  const p=latestPose;
  if(!neutral || !p || p.span==null)return 'lost';
  if(move==='squat'){
    const drop=(p.shoulderY-neutral.shoulderY)/neutral.torso;
    return drop>BODY_INPUT.squatEnter?'active':drop<=BODY_INPUT.squatRelease?'rest':'between';
  }
  if(move==='wings'){
    if(p.bothOut>BODY_INPUT.escapeOut && p.span>BODY_INPUT.escapeSpan)return 'active';
    return p.span<BODY_INPUT.escapeSpan-.18?'rest':'between';
  }
  if(Math.abs(p.shoulderAngle-neutral.shoulderAngle)<=LEAN_CONTROL.flightNeutral)return 'rest';
  return motion.steerDirection===(move==='left'?-1:1)?'active':'between';
}
function updatePoseGate(dt){
  const gate=nextPoseGate(game);
  if(!gate)return;
  if(!gate.matched && game.z<=gate.z){
    const key=mode==='keyboard';
    const t=key?(gate.keyClock=(gate.keyClock??0)+dt*1000):lastValidAt;
    const signal=wallSignal(gate.move);
    if(signal==='lost' || (!key && performance.now()-t>WALL_INPUT.maxGapMs) ||
       t-gate.sampleAt>WALL_INPUT.maxGapMs){
      gate.armed=false;gate.restAt=gate.activeAt=null;
    }
    if(signal!=='lost' && (key || performance.now()-t<=WALL_INPUT.maxGapMs) && t!==gate.sampleAt){
      gate.sampleAt=t;
      if(signal==='rest'){
        gate.restAt??=t;
        if(t-gate.restAt>=WALL_INPUT.restMs)gate.armed=true;
      }else gate.restAt=null;
      if(signal==='active' && gate.armed){
        gate.activeAt??=t;
        if(t-gate.activeAt>=WALL_INPUT.holdMs){
          gate.matched=true;tone([[740,0,.1],[960,.1,.13]]);
          const stand=LEVELS[currentLevel].bonusStand;
          if(stand && !game.bonusStandOpen){
            game.bonusStandOpen=true;
            game.npcs.push({...stand,stolen:0,attack:null,escaped:false,skipped:false});
            game.feedback=tr('守灯人的薯条摊开了！');game.feedbackTime=2;
          }
        }
      }else gate.activeAt=null;
    }
  }
  if(game.z>=gate.z){
    gate.passed=true;
    if(game.feedbackTime>0 && gate.matched)return;
    game.feedback=tr(gate.matched?'动作吻合！':'下一扇门再试！');
    game.feedbackTime=1.1;
  }
}
function gateHint(g,gate){
  const side=tr(gate.lane<0?'左':'右'), band=tr(['低空','中空','高空'][gate.band]);
  const delta=FLIGHT_HEIGHTS[gate.band]-g.flightHeight;
  const verb=Math.abs(delta)<=25?tr('保持高度'):tr(delta>0?'拍翅升高':(mode==='body'?'下蹲下降':'停拍滑降'));
  return side+' · '+band+'  /  '+verb;
}
function passTicketGate(from){
  const gate=game.gates?.find(gate=>!gate.missed && !gate.collected && gate.z>=from.z);
  if(!gate || game.z<gate.z-85)return;
  if(Math.abs(game.x-routeX(gate.lane))>48 || Math.abs(game.flightHeight-FLIGHT_HEIGHTS[gate.band])>25){
    if(game.z>=gate.z){
      gate.missed=true;
      game.feedback=tr('漏券了！继续飞');game.feedbackTime=.85;
    }
    return;
  }
  gate.collected=true;game.ticketCount++;ticketWallet.balance++;saveTickets();
  game.feedback=tr('薯条券')+' +1';game.feedbackTime=.8;
  tone([[730,0,.09],[980,.09,.15]]);
}
function showResult(success, reason = '') {
  bodyLesson=null;showBodyLesson();
  game.carry = 0;
  const feast=success && game.deposited>0;
  showTicketShop();
  $('result').dataset.ending=feast?'feast':success?'empty':'miss';
  $('resultTitle').textContent=feast?tr(game.deposited>=3?'全巢开席！':'一根也要掰着吃！'):success?tr('今日菜单：空气！'):reason;
  if(feast)tone([[620,0,.10],[780,.13,.09],[620,.25,.09],[940,.39,.23]]);
  $('resultText').textContent = success
    ? tr('这趟带回 ')+game.deposited+tr(' 根。巢里共有 ')+game.score+tr(' 根薯条。')
    : tr('这趟的薯条掉了。巢里还有 ')+game.score+tr(' 根。');
  if(currentLevel===3 && success)$('resultText').textContent+=' · '+tr('动作门')+' '+game.poseGates.filter(g=>g.matched).length+'/'+game.poseGates.length;
  if (!success) tone([[175,0,.28,'sawtooth'],[120,.11,.24,'triangle']]);
  setPhase('result');
  updateHUD();
  $('nextLevel').hidden=!success || !LEVELS[currentLevel+1];
  $('nextLevel').textContent=tr('关卡')+' 0'+(currentLevel+1)+' →';
  motion=makeMotion();
  heldKeys.clear();
  resultNeutral=false;
  resultGuardUntil=performance.now()+1000;
  resultConfirmAt=null;
  highlightResult($('nextLevel').hidden?'again':'nextLevel');
  $('resultGesture').hidden=mode!=='body';
  $('resultFlap').innerHTML=mode==='body'?gestureIllustration('flap'):'';
  $(resultChoice).focus({preventScroll:true});
}

function updateFlight(dt) {
  prepareRouteObstacles(game);
  const previousRouteTime=game.routeTime||0;
  const frameFrom={z:game.z,x:game.x,flightHeight:game.flightHeight};
  game.elapsed += dt;
  game.routeTime=(game.routeTime||0)+dt;
  game.flash = Math.max(0,game.flash-dt*1.9);
  game.impactTime=Math.max(0,(game.impactTime||0)-dt);
  game.clawSnap = Math.max(0,game.clawSnap-dt);
  keyboardFlap = Math.max(0,keyboardFlap-dt);
  game.slow = Math.max(0,(game.slow || 0)-dt);
  if (game.momentumHold>0) game.momentumHold=Math.max(0,game.momentumHold-dt);
  else if (game.momentum) game.momentum*=Math.exp(-dt/FLIGHT_TUNING[currentLevel].decay);
  if (game.grabPending>0) {
    game.grabPending = Math.max(0,game.grabPending-dt);
    if (!game.grabPending && game.phase==='grab') closeClaw('keyboard');
  }
  if (game.feedbackTime > 0) {
    game.feedbackTime -= dt;
    if (game.feedbackTime <= 0) game.feedback = '';
  }

  if (game.phase === 'approach') {
    const from=frameFrom;

    updateHorizontal(dt,230);
    const folded=mode==='keyboard' ? heldKeys.has('KeyS')||heldKeys.has('ArrowDown') : game.descendInput;
    advanceFlightHeight(game,dt,folded);
    refreshCue();
    game.z = Math.min(APPROACH_LIMIT,game.z+flightSpeed(game)*dt);
    if(from.z<TRAY_Z-FOLD_DIVE_RANGE && standInReach(game))game.cartonLitAt=game.routeTime;
    game.approachVelocity=dt>0?(game.z-from.z)/dt:0;
    resolveObstacleCrossings(from,{z:game.z,x:game.x,flightHeight:game.flightHeight},previousRouteTime,game.routeTime);
    if(game.phase==='result')return;
    if (!game.ready && game.z >= TRAY_Z-323) {
      game.ready = true;
      if (isLinedUp(game)) tone([[690,0,.12]]);
      refreshCue();
    }
    if(game.z>=APPROACH_LIMIT)noticeAtStand();
    const grabReady=mode==='body'&&game.ready&&game.z>=APPROACH_LIMIT-70&&
      isLinedUp(game)&&game.flightHeight<=FLIGHT_HEIGHTS[0]+24;
    if(game.grabReady!==grabReady){
      game.grabReady=grabReady;
      refreshCue();
    }
    if(folded && TRAY_Z-game.z<=FOLD_DIVE_RANGE && isLinedUp(game) &&
       !game.obstacles.some(o=>!o.passed && o.z+OBSTACLE_DEPTH>=game.z && o.z<=APPROACH_LIMIT))beginDive(true);
    if(game.grabReady&&game.palmReady&&game.phase==='approach')beginDive();
    if (mode==='keyboard' && game.ready && isLinedUp(game) && game.z>=APPROACH_LIMIT) beginDive();
  } else if (game.phase === 'dive') {
    const from=frameFrom;
    const progress = limit(game.elapsed/game.diveDuration,0,1);
    game.z = game.diveFrom+(TRAY_Z-105-game.diveFrom)*progress*progress*(3-2*progress)
      +game.diveEntrySpeed*game.diveDuration*progress*(1-progress)**2;
    game.x = smooth(game.x,routeX(game.target),dt,9);
    advanceFlightHeight(game,dt,true);
    resolveObstacleCrossings(from,{z:game.z,x:game.x,flightHeight:game.flightHeight},previousRouteTime,game.routeTime);
    if(game.phase==='result')return;
    if (progress === 1) beginGrab();
  } else if (game.phase === 'chase') {
    game.remaining -= dt;
    const home = NEST_Z;
    const from=frameFrom;
    updateHorizontal(dt,250);
    if(inWindRun(game) && game.windRun.strokes===game.windRun.goal){
      // Completing the set catches an updraft through the crate crossing.
      setFlightHeight(game,2);
      game.heightFlapTimer=0;
      advanceFlightHeight(game,dt);
    }else advanceFlightHeight(game,dt,mode==='keyboard'
      ? heldKeys.has('KeyS')||heldKeys.has('ArrowDown') : game.descendInput);
    game.z = Math.min(home,game.z+flightSpeed(game)*dt);
    passTicketGate(from);
    updatePoseGate(dt);
    resolveObstacleCrossings(from,{z:game.z,x:game.x,flightHeight:game.flightHeight},previousRouteTime,game.routeTime);
    if(game.phase==='result')return;
    const next=game.npcs[game.npcIndex+1];
    if(next && game.z>=next.z-650){
      game.npcIndex++;
      game.cartonLitAt=null;TRAY_Z=next.z;APPROACH_LIMIT=TRAY_Z-293;game.ready=false;game.grabReady=false;
      game.palmReady=false;game.pendingGrab=false;game.attack=null;
      if(game.carry>=MAX_FRIES){
        next.skipped=true;
      }else{
        game.target=next.lane;game.blocked=next.lane;
        setPhase('approach');
      }
    }
    refreshCue();
    if (game.remaining <= 0) {
      showResult(false,tr('没赶回巢'));
      return;
    }
    if(game.z>=home){
      if(Math.abs(game.x-nestX(game))>NEST_HALF_WIDTH)showResult(false,tr('邻居家的外卖到了！'));
      else arrive();
      return;
    }
  } else if (game.phase === 'hit') {
    if (game.elapsed>.78) showResult(false,'BONK!!!');
  } else if (game.phase === 'home') {
    game.z=NEST_Z;
    game.x=smooth(game.x,nestX(game),dt,6);
    if(!game.landed && game.elapsed>=.78){
      game.landed=true;game.deposited=game.carry;game.score+=game.carry;game.carry=0;
      refreshCue();
    }
    if(game.elapsed>=2.15)showResult(true);
  }
  if(game.attack && ['approach','dive','grab','chase'].includes(game.phase))updateAttack(dt);
  if (game.phase !== 'setup') updateHUD();
}

function updateView(dt) {
  const dive = game.phase === 'dive';
  const low = dive || game.phase === 'grab' || game.phase === 'hit';
  const chase = game.phase === 'chase';
  const home = game.phase === 'home';
  const reach=game.phase==='grab' ? (game.clawOpen ? 1 : .86) : game.carry || game.phase==='hit' ? .57 : 0;
  view.reach=smooth(view.reach,reach,dt,9);
  view.x = game.x;
  const cameraResponse=Math.max(10,flightSpeed(game)/12);
  // Hold the final composition on the frame that entered the results screen.
  if(game.phase==='result')return;
  const finalApproach=home||landingApproach(game);
  const distanceToNest=NEST_Z-game.z;
  const blend=finalApproach?limit(1-distanceToNest/460,0,1):0;
  const ease=blend*blend*(3-2*blend);
  view.z=smooth(view.z,game.z-238*ease,dt,dive?16:cameraResponse);
  const eyeHeight=game.flightHeight+(82-game.flightHeight)*ease;
  view.height=finalApproach?smooth(view.height,Math.max(32,eyeHeight),dt,6):game.flightHeight;
  const diveBlend=dive?limit(game.elapsed/game.diveDuration,0,1):1;
  const pitchTarget=low ? -92*diveBlend*diveBlend*(3-2*diveBlend) : finalApproach ? -34+18*ease : chase ? -34 : 0;
  const bodyFeedback=mode==='body'&&['launch','approach','chase'].includes(game.phase);
  view.pitch = smooth(view.pitch,pitchTarget+(bodyFeedback?-inputLift*6:0),dt,bodyFeedback?12:5.2);
  const leanBank=game.lean*(bodyFeedback ? .075 : .042);
  view.bank = smooth(view.bank,limit(-(game.lateralVelocity||0)*.00035+leanBank,-.13,.13),dt,bodyFeedback?18:12);
  const lift = keyboardFlap > 0 ? Math.sin((.31-keyboardFlap)*Math.PI/.31) : inputLift;
  view.lift = smooth(view.lift,dive ? -.23 : lift,dt,mode==='body'?20:11);
  const tune=FLIGHT_TUNING[currentLevel];
  const boostRatio=limit((worldSpeed(game)/tune.base-1)/(tune.max/tune.base-1),0,1);
  const speedTarget=dive ? 1 : chase ? .48+.52*boostRatio
    : game.phase==='approach'&&game.z<APPROACH_LIMIT ? .42+.58*boostRatio : 0;
  const wingFlutter=chase ? Math.sin(game.elapsed*22)*(.04+.08*boostRatio) : 0;
  view.speed = smooth(view.speed,speedTarget,dt,5);
  const foldedWings=mode==='body'?game.descendInput:heldKeys.has('KeyS')||heldKeys.has('ArrowDown');
  view.wings = smooth(view.wings,low || foldedWings ? .16 : Math.max(.62,inputSpread)-wingFlutter,dt,mode==='body'?20:10);
}

function readPose(points, aspect) {
  const visible = i => {
    const joint = points[i];
    return joint && (joint.visibility ?? 1) > .49 && joint.x > .01 && joint.x < .99 &&
      joint.y > .02 && joint.y < .98;
  };
  if (!points || ![11,12].every(visible)) return null;
  const [left,right,hipA,hipB] = [11,12,23,24].map(i => points[i]);
  const shoulders = Math.abs(left.x-right.x)*aspect;
  const shoulderY = (left.y+right.y)/2;
  const hipsVisible=visible(23) && visible(24);
  // Shoulder width gives a scale when the waist is outside the camera frame.
  const torso=hipsVisible ? (hipA.y+hipB.y)/2-shoulderY : shoulders*.95;
  const hipY=shoulderY+torso;
  if (torso < .077 || shoulders < .055) return null;
  const shoulderX = (left.x+right.x)/2, hipX = hipsVisible ? (hipA.x+hipB.x)/2 : shoulderX;
  const orientation = Math.sign(left.x-right.x);
  const shoulderAngle=Math.atan2((right.y-left.y)*orientation,Math.abs(right.x-left.x)*aspect)*180/Math.PI;
  const eyeA=points[2],eyeB=points[5];
  const headVisible=[2,5,0].every(visible);
  const eyeOrientation=Math.sign(eyeA.x-eyeB.x);
  const headAngle=headVisible
    ? Math.atan2((eyeB.y-eyeA.y)*eyeOrientation,Math.abs(eyeB.x-eyeA.x)*aspect)*180/Math.PI
    : null;
  const pose = {x:(1-hipX*.76-shoulderX*.24)*aspect, torso,
    lean:(right.y-left.y)*orientation/shoulders, shoulderAngle,headAngle,shoulderX, shoulderY, hipY, span:null,
    wrists:[15,16].filter(visible).map(arm=>({arm,x:points[arm].x,y:points[arm].y}))};
  if (!visible(13) || !visible(14)) return pose;
  const elbowA = points[13], elbowB = points[14];
  pose.span = Math.abs(elbowA.x-elbowB.x)*aspect/shoulders;
  pose.lift = (shoulderY-(elbowA.y+elbowB.y)*.5)/torso;
  pose.elbowLiftA=(left.y-elbowA.y)/torso;
  pose.elbowLiftB=(right.y-elbowB.y)/torso;
  pose.bothOut = Math.min((elbowA.x-shoulderX)*orientation,(shoulderX-elbowB.x)*orientation)*aspect/shoulders;
  return pose;
}

function updateLeanControl(pose,now){
  const shoulder=pose.shoulderAngle-neutral.shoulderAngle;
  const head=Number.isFinite(pose.headAngle)&&Number.isFinite(neutral.headAngle)
    ? pose.headAngle-neutral.headAngle : null;
  let degrees=shoulder;
  if(head!==null){
    if(Math.sign(shoulder)===Math.sign(head)){
      degrees=(shoulder*LEAN_CONTROL.shoulderWeight+head*LEAN_CONTROL.headWeight)*LEAN_CONTROL.sameDirectionBoost;
    }else{
      degrees=shoulder*LEAN_CONTROL.conflictShoulderWeight+
        Math.sign(shoulder)*Math.min(Math.abs(shoulder),Math.abs(head))*(1-LEAN_CONTROL.conflictShoulderWeight);
    }
  }
  const magnitude=Math.abs(degrees);
  const selecting=menuPhase();
  const deadzone=game.phase==='levelSelect' ? BODY_INPUT.menuNeutralDegrees : selecting ? LEAN_CONTROL.neutralDegrees : LEAN_CONTROL.flightNeutral;
  const trigger=selecting ? LEAN_CONTROL.triggerDegrees : LEAN_CONTROL.flightTrigger;
  const target=magnitude<=deadzone?0:
    Math.sign(degrees)*limit((magnitude-deadzone)/
      (trigger-deadzone),0,1);
  const elapsed=now-(motion.leanAt??now);
  game.lean=smooth(game.lean,target,Math.min(elapsed,100)/1000,12);
  motion.lean=degrees;
  motion.leanAt=now;
  if(game.phase!=='levelSelect'){
    motion.currentAction=magnitude>LEAN_CONTROL.neutralDegrees
      ? '倾斜 '+(degrees<0?'LEFT':'RIGHT') : '滑翔';
  }
  motion.steerDirection=0;
  if(magnitude<=deadzone){
    motion.leanCandidate=0;
    motion.leanCandidateAt=0;
    motion.selectionArmed=true;
    return 0;
  }
  const direction=Math.sign(degrees);
  if(magnitude>=trigger){
    if(motion.leanCandidate!==direction){
      motion.leanCandidate=direction;
      motion.leanCandidateAt=now;
    }else if(now-motion.leanCandidateAt>=(selecting?LEAN_CONTROL.confirmMs:LEAN_CONTROL.flightConfirmMs)){
      if(!selecting) motion.steerDirection=direction;
      else if(motion.selectionArmed){
        moveMenu(direction);
        motion.selectionArmed=false;
      }
    }
  }else{
    motion.leanCandidate=0;
    motion.leanCandidateAt=0;
  }
  return degrees;
}

function resetStandEscape(){
  motion.escapeAt=null;
  motion.escapeBase=motion.escapeLow=motion.escapePeak=null;
}

function trackStandEscape(pose,now){
  // Measure opening from the player's observed grabbing position.
  if(!motion.escapeBase || pose.bothOut<motion.escapeBase.bothOut)motion.escapeBase=pose;
  const opened=pose.bothOut>=BODY_INPUT.escapeOut && pose.span>=BODY_INPUT.escapeSpan &&
    (pose.bothOut-motion.escapeBase.bothOut>=STAND_ESCAPE.outTravel ||
     pose.span-motion.escapeBase.span>=STAND_ESCAPE.spanTravel);
  if(opened)motion.escapeAt??=now;
  else motion.escapeAt=null;

  // Already spread? A fresh bilateral upstroke followed by a downstroke
  // also counts. Each elbow is measured relative to its own shoulder.
  let flapped=false;
  if(pose.span>BODY_INPUT.flapSpan && Number.isFinite(pose.elbowLiftA) && Number.isFinite(pose.elbowLiftB)){
    const low=motion.escapeLow;
    if(!low || pose.lift<low.lift)motion.escapeLow=pose;
    else if(Math.min(pose.elbowLiftA-low.elbowLiftA,pose.elbowLiftB-low.elbowLiftB)>=STAND_ESCAPE.flapTravel &&
            (!motion.escapePeak || pose.lift>motion.escapePeak.lift))motion.escapePeak=pose;
    const peak=motion.escapePeak;
    flapped=peak && Math.min(peak.elbowLiftA-pose.elbowLiftA,peak.elbowLiftB-pose.elbowLiftB)>=STAND_ESCAPE.flapTravel;
  }else motion.escapeLow=motion.escapePeak=null;
  if(now-motion.lastGrabAt<BODY_INPUT.grabGuardMs)return;
  if(flapped || (motion.escapeAt!=null && now-motion.escapeAt>=STAND_ESCAPE.holdMs)){
    setFlightHeight(game,2);
    beginChase(true);
  }
}

function trackMotion(pose, now) {
  if (motion.poseAt!==null && now-motion.poseAt>(menuPhase()?TRACKING_GRACE:120)) {
    motion.leanCandidate=0;
    motion.steerDirection=0;
    if(now-motion.poseAt>STAND_ESCAPE.maxGapMs)resetStandEscape();
    motion.raised=false;
    motion.flapPeak=motion.flapLow=null;
    motion.flapStartedAt=null;
  }
  motion.poseAt=now;
  if(menuPhase() && (selectionCountdown||resultConfirmAt!==null))return;
  if(game.phase==='levelSelect' && (pose.span===null || now-(motion.menuElbowsAt??-Infinity)>TRACKING_GRACE)){
    motion.menuStroke=null;
    motion.raised=false;motion.flapLow=motion.flapPeak=null;
  }
  if(menuPhase() && pose.span!==null){
    if(now-motion.menuElbowsAt>TRACKING_GRACE){motion.raised=false;motion.flapLow=motion.flapPeak=null;}
    motion.menuElbowsAt=now;
  }
  if(game.phase==='result'&&!resultNeutral){
    if(now<resultGuardUntil||pose.span===null)return;
    if(Math.abs(pose.shoulderAngle-neutral.shoulderAngle)<=LEAN_CONTROL.flightNeutral &&
      pose.lift<=(neutral.lift??-.27)+BODY_INPUT.flapTravel){
      resultNeutral=true;
      motion.flapLow=pose.lift;
    }
    return;
  }
  if(menuPhase() && pose.span===null){
    motion.leanCandidate=0;
    return;
  }
  if(game.phase==='handPractice'){
    if(practice.state!=='WAITING_FOR_INPUT')return;
    const action=PRACTICE_STEPS[practice.index].action;
    if(action==='left'||action==='right'){
      const degrees=updateLeanControl(pose,now);
      if(Math.abs(degrees)<=LEAN_CONTROL.flightNeutral)practice.centered=true;
      if(practice.centered && motion.steerDirection===(action==='left'?-1:1))practiceInput(action,now);
      return;
    }
    if(action==='glide'){
      const drop=(pose.shoulderY-neutral.shoulderY)/neutral.torso;
      if(drop<=BODY_INPUT.squatRelease)practice.centered=true;
      if(practice.centered && drop>BODY_INPUT.squatEnter)practiceInput(action,now);
      return;
    }
    if(action!=='flap')return;
  }
  if(game.phase!=='handPractice')updateLeanControl(pose,now);
  const flightPhase=game.phase==='approach'||game.phase==='chase';
  const drop=(pose.shoulderY-neutral.shoulderY)/neutral.torso;
  game.descendInput=flightPhase && drop>(game.descendInput?BODY_INPUT.squatRelease:BODY_INPUT.squatEnter);
  if (pose.span === null) {
    resetStandEscape();
    motion.raised = false;
    motion.flapPeak=motion.flapLow=null;
    motion.flapStartedAt=null;
    return;
  }
  inputSpread = limit((pose.span-1.06)/.7,0,1);
  const relativeLift=pose.lift-(neutral.lift ?? -.27);
  inputLift = limit(relativeLift*1.6,-1,1);
  if(game.phase==='grab' || (game.phase==='approach' && game.attack)){
    trackStandEscape(pose,now);
    return;
  }
  if(game.descendInput){
    motion.raised=false;motion.flapLow=motion.flapPeak=null;
    motion.currentAction='下蹲下降';
    return;
  }
  if(Math.abs(inputLift)>.2)motion.currentAction=inputLift>0?'拍翅上行':'拍翅下行';
  else motion.currentAction='停止拍翅，自然下降';
  if(menuPhase()){
    if(game.phase==='levelSelect'){
      // A new stroke starts on the first centered frame, even with bent elbows.
      if(!motion.selectionArmed || Math.abs(motion.lean)>BODY_INPUT.menuNeutralDegrees){
        motion.menuStroke=null;
        return;
      }
      const a=pose.elbowLiftA??pose.lift, b=pose.elbowLiftB??pose.lift;
      if(!Number.isFinite(a)||!Number.isFinite(b)){motion.menuStroke=null;return;}
      const stroke=motion.menuStroke??={lowA:a,lowB:b,raised:false};
      if(!stroke.raised){
        stroke.lowA=Math.min(stroke.lowA,a);
        stroke.lowB=Math.min(stroke.lowB,b);
        if(Math.min(a-stroke.lowA,b-stroke.lowB)>=BODY_INPUT.menuTravel){
          stroke.raised=true;stroke.peakA=a;stroke.peakB=b;
        }
      }else{
        stroke.peakA=Math.max(stroke.peakA,a);
        stroke.peakB=Math.max(stroke.peakB,b);
        if(Math.min(stroke.peakA-a,stroke.peakB-b)>=BODY_INPUT.menuTravel){
          motion.menuStroke=null;
          confirmMenu(now);
          if(selectionCountdown)confirmArmAction('已识别拍翅');
        }
      }
      return;
    }
    if(pose.span>BODY_INPUT.menuSpan){
      motion.flapPeak??=pose.lift;
      motion.flapLow??=pose.lift;
      if(!motion.raised){
        motion.flapLow=Math.min(motion.flapLow,pose.lift);
        if(pose.lift-motion.flapLow>=BODY_INPUT.menuTravel){
          motion.raised=true;motion.flapPeak=pose.lift;motion.flapStartedAt=now;
        }
      }else{
        motion.flapPeak=Math.max(motion.flapPeak,pose.lift);
        if(motion.flapPeak-pose.lift>=BODY_INPUT.menuTravel&&now-motion.lastFlapAt>=BODY_INPUT.flapCooldownMs){
          motion.raised=false;motion.flapLow=pose.lift;motion.lastFlapAt=now;
          motion.currentAction='拍翅确认';
          confirmMenu(now);
          if(selectionCountdown)confirmArmAction('已识别拍翅');
        }
      }
    }else{motion.raised=false;motion.flapLow=motion.flapPeak=null;}
    return;
  }

  if (['handPractice','launch','approach','chase'].includes(game.phase) && pose.span>BODY_INPUT.flapSpan) {
    motion.flapPeak ??= pose.lift;
    motion.flapLow ??= pose.lift;
    if (!motion.raised) {
      motion.flapLow=Math.min(motion.flapLow,pose.lift);
      if (pose.lift-motion.flapLow>=BODY_INPUT.flapTravel || (game.phase!=='handPractice' && relativeLift>BODY_INPUT.flapTravel)) {
        motion.raised=true; motion.flapPeak=pose.lift;motion.flapStartedAt=now;
      }
    } else {
      motion.flapPeak=Math.max(motion.flapPeak,pose.lift);
      if (motion.flapPeak-pose.lift>=BODY_INPUT.flapTravel && now-motion.lastFlapAt>=BODY_INPUT.flapCooldownMs) {
        motion.raised=false; motion.flapLow=pose.lift;motion.lastFlapAt=now;
        motion.currentAction='拍翅确认';
        if(game.phase==='handPractice')practiceInput('flap',now);
        else flap(now);
      }
    }
  } else {
    motion.raised=false;motion.flapPeak=motion.flapLow=null;
  }
}

function classifyHand(points, aspect, category) {
  if (category?.score>=.52 && ['Open_Palm','Closed_Fist'].includes(category.categoryName)) return category.categoryName;
  let straight = 0, folded = 0;
  const vector = (from,to) => [(to.x-from.x)*aspect,to.y-from.y,((to.z ?? 0)-(from.z ?? 0))*aspect];
  const length = (from,to) => Math.hypot(...vector(from,to));
  for (const base of [5,9,13,17]) {
    const joint = points[base+1], tip = points[base+3];
    if (!points[base] || !joint || !tip || !points[0]) return null;
    const a = vector(points[base],joint), b = vector(joint,tip);
    const bend = (a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(Math.hypot(...a)*Math.hypot(...b));
    const reach = length(points[0],tip)/length(points[0],joint);
    if (bend>.72 && reach>1.16) straight++;
    if (bend<.23 || reach<1.09) folded++;
  }
  if (straight===4) return 'Open_Palm';
  if (folded>=3 && !straight) return 'Closed_Fist';
  return null;
}

const GRAB_INPUT = Object.freeze({stableMs:50, graceMs:300, cooldownMs:120});
const PRACTICE_STEPS=[
  {action:'flap',goal:3,title:'拍动双臂',help:'请让两侧手肘入镜，再上下拍动双臂'},
  {action:'left',goal:1,title:'向左侧倾',help:'先站直，再向左侧倾并保持片刻'},
  {action:'right',goal:1,title:'向右侧倾',help:'先站直，再向右侧倾并保持片刻'},
  {action:'glide',goal:1,title:'下蹲下降',help:'先站直，再轻轻下蹲。'},
  {action:'grab',goal:2,title:'快抢薯条！',help:'双手反复张开、握拳，抢夺薯条。'}
];
let practice=null;

function startHandPractice(){
  if(!neutral)return;
  mode='body';
  selectionCountdown=0;
  practice={index:0};
  setPhase('handPractice');
  enterPracticeStep(performance.now());
}

function enterPracticeStep(now){
  motion=makeMotion();
  Object.assign(practice,{state:'ENTER',count:0,helpShown:false,centered:false,started:now});
  const {action}=PRACTICE_STEPS[practice.index];
  practice.state='DEMONSTRATE';
  $('handSchool').dataset.step=action;
  $('practiceFlightArt').innerHTML=gestureIllustration(action);
  practice.state='WAITING_FOR_INPUT';
  showPractice(now);
}

function showPractice(now){
  const step=PRACTICE_STEPS[practice.index];
  const success=practice.state==='SUCCESS';
  const paused=practice.state==='PAUSED';
  $('handSchool').dataset.ok=success||practice.count>0?'yes':'no';
  $('practiceTitle').textContent=(success?'✓ ':'')+tr(step.title)+' · '+practice.count+'/'+step.goal;
  const next=PRACTICE_STEPS[practice.index+1];
  $('practiceHint').textContent=paused?tr('追踪暂停，请回到镜头前继续'):success?
    (next?tr('下一步')+' · '+tr(next.title):tr('练习完成，马上进入选关。')):
    tr(now-practice.started>=5000||step.action==='grab'?step.help:'跟着示范完成动作');
}

function practiceInput(action,now){
  if(game.phase!=='handPractice'||mode!=='body'||practice?.state!=='WAITING_FOR_INPUT')return;
  const step=PRACTICE_STEPS[practice.index];
  if(step.action!==action)return;
  practice.state='VALIDATING';
  practice.count++;
  tone([[620,0,.08],[840,.08,.10]]);
  if(practice.count===step.goal){
    practice.state='SUCCESS';
    practice.successUntil=now+900;
  }else practice.state='WAITING_FOR_INPUT';
  showPractice(now);
}

function pausePractice(now){
  if(practice.state==='PAUSED')return;
  practice.resumeState=practice.state;
  practice.state='PAUSED';
  practice.pausedAt=now;
  practice.centered=false;
  motion=makeMotion();
  showPractice(now);
}

function resumePractice(now){
  if(practice?.state!=='PAUSED')return;
  practice.state=practice.resumeState;
  if(practice.state==='SUCCESS')practice.successUntil+=now-practice.pausedAt;
  showPractice(now);
}

function updatePractice(now){
  if(!practice)return;
  if(!latestPose||now-lastValidAt>TRACKING_GRACE){pausePractice(now);return;}
  if(practice.state==='SUCCESS' && now>=practice.successUntil){
    practice.state='NEXT_STEP';
    if(++practice.index===PRACTICE_STEPS.length){startLevelSelection('body');return;}
    enterPracticeStep(now);
  }else if(practice.state==='WAITING_FOR_INPUT' && now-practice.started>=5000 && !practice.helpShown){
    practice.helpShown=true;showPractice(now);
  }
}

function trackHand(result, pose, aspect, crop, now) {
  const preparing=game.phase==='approach'&&game.grabReady;
  const diving=game.phase==='dive';
  if (game.phase!=='grab'&&game.phase!=='handPractice'&&!preparing&&!diving) return;
  const distance = (a,b) => Math.hypot((a.x-b.x)*aspect,a.y-b.y);
  const fullFrame = point => ({x:crop.x+point.x*crop.width,y:crop.y+point.y*crop.height});

  const handedness = result.handedness ?? result.handednesses;
  const hands = result.landmarks.map((points,index) => {
    if (!points[0] || !points[9]) return null;
    const palm = fullFrame(points[9]);
    const wrist = fullFrame(points[0]);
    const side = handedness?.[index]?.[0]?.categoryName;
    let closest = pose.torso*.63, arm;
    for (const candidate of pose.wrists) {
      const gap = distance(wrist,candidate);
      if (gap<closest) { closest = gap; arm = candidate.arm; }
    }
    const world = result.worldLandmarks?.[index];
    const shape = classifyHand(world || points,world ? 1 : aspect*crop.width/crop.height,result.gestures[index]?.[0]);
    const inFront = Math.abs(palm.x-pose.shoulderX)*aspect<pose.torso*1.48 &&
      palm.y>pose.shoulderY-pose.torso*.94 && palm.y<pose.hipY+pose.torso*.26;
    return {side,arm,shape,inFront,wrist};
  }).filter(Boolean);

  if(game.phase==='handPractice' && (practice.state!=='WAITING_FOR_INPUT'||PRACTICE_STEPS[practice.index].action!=='grab'))return;
  updateGrabHands(hands,now,pose.torso,aspect);
}

function syncClawPreview(){
  game.clawOpen=Array.from(motion.gripTracks.values()).some(grip=>grip.armed);
}

function updateGrabHands(hands,now,torso,aspect){
  const tracks=motion.gripTracks;
  for(const [id,grip] of tracks){
    if(now-grip.seen>GRAB_INPUT.graceMs)tracks.delete(id);
  }
  // Both wrists use raw camera coordinates. Mirroring is display-only.
  const claimed=new Map();
  for(const hand of hands.filter(h=>h.inFront)){
    const near=[...tracks.entries()].filter(([,g])=>
      Math.hypot((hand.wrist.x-g.wrist.x)*aspect,hand.wrist.y-g.wrist.y)<torso*.48);
    const id=hand.arm ?? (near.length===1 ? near[0][0] : hand.side);
    if(id==null)continue;
    // Two observations assigned to the same wrist are ambiguous.
    claimed.set(id,claimed.has(id)?null:hand);
  }
  for(const [id,grip] of tracks){
    if(!claimed.get(id)){grip.candidate=null;if(claimed.has(id))grip.armed=false;}
  }
  for(const [id,hand] of claimed){
    if(!hand)continue;
    const grip=tracks.get(id) ?? {armed:false, pending:false,lastClose:-Infinity};
    tracks.set(id,grip);
    grip.seen=now;grip.wrist=hand.wrist;
    if(!hand.shape){
      grip.candidate=null;
      if(now-grip.lastPalm>GRAB_INPUT.graceMs)grip.armed=false;
      continue;
    }
    if(grip.armed && now-grip.lastPalm>GRAB_INPUT.graceMs)grip.armed=false;
    if(grip.candidate!==hand.shape){
      grip.candidate=hand.shape;grip.since=now;continue;
    }
    if(now-grip.since<GRAB_INPUT.stableMs)continue;
    if(hand.shape==='Open_Palm'){
      if(!grip.armed)confirmArmAction('已识别张手');
      grip.armed=true;grip.lastPalm=now;
      if(game.phase==='approach' && game.grabReady){game.palmReady=true;beginDive();}
    }else if(grip.armed){
      if(now-grip.lastClose<GRAB_INPUT.cooldownMs)continue;
      grip.armed=false;
      grip.lastClose=now;
      if(game.phase==='handPractice')practiceInput('grab',now);
      if(game.phase==='dive'){grip.pending=true;game.pendingGrab=true;}
      if(game.phase==='grab')collectFry();
    }
  }
  if(game.phase==='grab'){
    const wasOpen=game.clawOpen;
    syncClawPreview();
    if(wasOpen!==game.clawOpen)refreshCue();
  }
}

function detectHand(pose, aspect, now) {
  const width = video.videoWidth, height = video.videoHeight;
  if (!motion.handCrop) {
    const cropWidth = Math.min(1,Math.max(.40,pose.torso*4.7/aspect));
    const cropHeight = Math.min(1,Math.max(.54,pose.torso*3.3));
    const x = limit(pose.shoulderX-cropWidth/2,0,1-cropWidth);
    const y = limit(pose.shoulderY+pose.torso*.25-cropHeight/2,0,1-cropHeight);
    motion.handCrop = {x,y,width:cropWidth,height:cropHeight};
  }
  const crop = motion.handCrop;
  const inputHeight = Math.round(640*crop.height/(aspect*crop.width));
  if (handFrame.width!==640 || handFrame.height!==inputHeight) {
    handFrame.width = 640;
    handFrame.height = inputHeight;
  }
  handContext.drawImage(video,crop.x*width,crop.y*height,crop.width*width,crop.height*height,
    0,0,handFrame.width,handFrame.height);
  trackHand(handTracker.recognizeForVideo(handFrame,now),pose,aspect,crop,now);
}

function newCalibration() {
  return {started:null,lastSample:null,count:0,x:0,torso:0,shoulderY:0,lean:0,shoulderAngle:0,headAngle:0,headCount:0,lift:0};
}

function recordCalibration(pose, now) {
  const bar = $('calibrationProgress');
  const unstable=pose&&calibration.count&&(
    now-calibration.lastSample>TRACKING_GRACE ||
    Math.abs(pose.shoulderY-calibration.shoulderY/calibration.count)>pose.torso*.18 ||
    Math.abs(pose.x-calibration.x/calibration.count)>pose.torso*.24 ||
    Math.abs(pose.shoulderAngle-calibration.shoulderAngle/calibration.count)>8 ||
    Math.abs(pose.lift-calibration.lift/calibration.count)>.14
  );
  if((!pose || pose.span===null) && calibration.count && now-calibration.lastSample<=TRACKING_GRACE)return;
  if (!pose || pose.span===null || unstable) {
    calibration = newCalibration();
    bar.value = 0;
    $('calibrationHint').textContent=tr(!pose || pose.span===null ? '请后退或调整镜头，让双肩和双肘都入镜。' : '姿势发生变化，请回到舒服的起始姿势。');
    return;
  }
  if(calibration.started===null) $('calibrationHint').textContent=tr('已看到双肩和双肘，请保持不动直到进度条走满。');
  calibration.started ??= now;
  calibration.lastSample=now;
  calibration.torso+=pose.torso;
  calibration.shoulderY+=pose.shoulderY;
  calibration.x += pose.x;
  calibration.lean += pose.lean;
  calibration.shoulderAngle+=pose.shoulderAngle;
  calibration.lift+=pose.lift;
  if(Number.isFinite(pose.headAngle)){
    calibration.headAngle+=pose.headAngle;
    calibration.headCount++;
  }
  calibration.count++;
  bar.value = Math.min(1,(now-calibration.started)/CALIBRATION_MS);
  if (bar.value < 1) return;
  neutral = {
    torso:calibration.torso/calibration.count,shoulderY:calibration.shoulderY/calibration.count,
    lift:calibration.lift/calibration.count,
    lean:calibration.lean/calibration.count,
    shoulderAngle:calibration.shoulderAngle/calibration.count,
    headAngle:calibration.headCount?calibration.headAngle/calibration.headCount:null
  };
  calibration = null;
  $('calibrationHint').textContent=tr('校准完成，开始动作练习');
  cameraStatus(tr('校准完成。向左右倾斜选关，拍翅确认。'));
  updateCameraButtons();
  startHandPractice();
}

function drawVideoPreview() {
  if (!stream) return;
  drawMirror(video,previewContext,preview.width,preview.height,landmarks,Boolean(latestPose));
}

function drawCalibrationPreview(){
  if(!stream)return;
  const canvas=$('calibrationCanvas'),context=canvas.getContext('2d');
  if(canvas.width!==poseFrame.width||canvas.height!==poseFrame.height){
    canvas.width=poseFrame.width;canvas.height=poseFrame.height;
  }
  drawMirror(video,context,canvas.width,canvas.height,landmarks,Boolean(latestPose));
}

function schedulePoseInference(){
  if(!stream||!tracker||video.readyState<2||poseInferenceScheduled)return;
  poseInferenceScheduled=true;
  setTimeout(()=>{
    try { updatePose(performance.now()); }
    finally { poseInferenceScheduled=false; }
  },0);
}

function updatePose(now) {
  if (!stream || !tracker || video.readyState<2 || video.currentTime===lastVideoTime ||
      now-lastPoseAt<BODY_INPUT_PERF.poseIntervalMs) return;
  lastVideoTime = video.currentTime;
  lastPoseAt = now;
  const aspect = video.videoWidth/video.videoHeight;
  if (poseFrame.width!==BODY_INPUT_PERF.poseWidth || poseFrame.height!==Math.round(BODY_INPUT_PERF.poseWidth/aspect)) {
    poseFrame.width = preview.width = BODY_INPUT_PERF.poseWidth;
    poseFrame.height = preview.height = Math.round(BODY_INPUT_PERF.poseWidth/aspect);
    $('preview').style.aspectRatio = String(aspect);
  }
  poseContext.drawImage(video,0,0,poseFrame.width,poseFrame.height);

  try {
    landmarks = tracker.detectForVideo(poseFrame,now).landmarks[0] || null;
    poseSamples++;
    if(now-lastPoseFpsAt>=1000){
      poseFps=Math.round(poseSamples*1000/(now-lastPoseFpsAt));
      poseSamples=0;
      lastPoseFpsAt=now;
    }
  } catch (error) {
    console.warn('Pose tracking interrupted',error);
    tracker.close();
    handTracker.close();
    tracker = handTracker = modelTask = null;
    closeCamera();
    returnToSetup();
    cameraStatus(tr('姿态识别中断。请重新开启摄像头。'),true);
    return;
  }
  latestPose = readPose(landmarks,aspect);
  if(game.phase==='calibrating'&&calibration)recordCalibration(latestPose,now);
  if (!latestPose) {
    if(practice)pausePractice(now);
    motion.leanCandidate=0;
    motion.steerDirection=0;
    resetStandEscape();
    if(!menuPhase())motion.raised=false;
    motion.candidate=null;
    motion.flapStartedAt=null;
    motion.currentAction='未识别姿态';
    inputLift=0;
    game.descendInput=false;
    return;
  }
  lastValidAt = now;
  if (mode==='body' && neutral && ['handPractice','levelSelect','result','launch','approach','dive','grab','chase'].includes(game.phase)) {
    if (trackingPaused) {
      trackingPaused = false;
      if(!menuPhase() || now-(motion.menuElbowsAt ?? -Infinity)>TRACKING_GRACE){
        motion = makeMotion();
        if(game.phase==='levelSelect')motion.selectionArmed=false;
        if(game.phase==='result')resultNeutral=false;
      }
      game.clawOpen = false;
      game.lean = 0;
      refreshCue();
    }
    const learning=game.phase==='handPractice';
    if(learning)resumePractice(now);
    const handPhase=learning&&practice.state==='WAITING_FOR_INPUT'&&PRACTICE_STEPS[practice.index].action==='grab'||game.phase==='grab'||game.phase==='dive'||
      game.phase==='approach'&&game.grabReady;
    if (handPhase && (learning || game.carry<MAX_FRIES) && now-motion.handSampleAt>=BODY_INPUT_PERF.handIntervalMs) {
      motion.handSampleAt = now;
      try {
        detectHand(latestPose,aspect,now);
      } catch (error) {
        console.warn('Hand tracking interrupted',error);
        handTracker.close();
        tracker.close();
        tracker = handTracker = modelTask = null;
        closeCamera();
        returnToSetup();
        cameraStatus(tr('手势识别中断。请重新开启摄像头。'),true);
      }
    }
    if(latestPose)trackMotion(latestPose,now);
  }
}

function cameraStatus(message,error = false) {
  $('cameraStatus').textContent = message;
  $('cameraStatus').classList.toggle('error',error);
}

function updateCameraButtons() {
  $('cameraButton').disabled = opening;
  $('cameraButton').textContent = stream ? tr('关闭摄像头') : tr('开启摄像头');
  $('calibrate').disabled = true;
  $('bodyStart').disabled = true;
  $('calibrationProgress').hidden = !calibration;
  $('previewEmpty').hidden = Boolean(stream);
  preview.hidden = !stream;
}

function closeCamera() {
  session++;
  cameraRequest++;
  opening = false;
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
  latestPose = landmarks = neutral = calibration = null;
  lastVideoTime = -1;
  lastValidAt = lastPoseAt = -Infinity;
  updateCameraButtons();
}

async function listCameras(selected = stream?.getVideoTracks()[0]?.getSettings().deviceId || device.value) {
  if (!navigator.mediaDevices?.enumerateDevices) return;
  const request = ++cameraRequest;
  const inputs = (await navigator.mediaDevices.enumerateDevices()).filter(input => input.kind==='videoinput' && input.deviceId);
  if (request !== cameraRequest) return;
  device.replaceChildren(new Option(tr('系统默认摄像头'),''));
  inputs.forEach((input,index) => device.add(new Option(input.label || tr('视频输入 ')+(index+1),input.deviceId)));
  if (inputs.some(input => input.deviceId===selected)) device.value = selected;
}

async function createTracker(root) {
  let expired = false;
  let timeout;
  const load = (async () => {
    const vision = await import(root+'/vision_bundle.mjs');
    const files = await vision.FilesetResolver.forVisionTasks(root+'/wasm');
    if (expired) return null;
    const pose = await vision.PoseLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:POSE_MODEL,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,
      minPoseDetectionConfidence:.50,minPosePresenceConfidence:.50,minTrackingConfidence:.50
    });
    if (expired) { pose.close(); return null; }
    try {
      const hand = await vision.GestureRecognizer.createFromOptions(files,{
        baseOptions:{modelAssetPath:HAND_MODEL,delegate:'CPU'},runningMode:'VIDEO',numHands:2,
        minHandDetectionConfidence:.47,minHandPresenceConfidence:.47,minTrackingConfidence:.45
      });
      if (expired) { pose.close(); hand.close(); return null; }
      return {pose,hand};
    } catch (error) {
      pose.close();
      throw error;
    }
  })();
  const deadline = new Promise((_,reject) => {
    timeout = setTimeout(() => { expired = true; reject(new Error('Model load timed out')); },15000);
  });
  return Promise.race([load,deadline]).finally(() => clearTimeout(timeout));
}

async function getTracker() {
  if (tracker && handTracker) return tracker;
  modelTask ??= (async () => {
    for (const root of VISION_ROOTS) {
      try {
        return await createTracker(root);
      } catch (error) {
        console.warn('Pose model unavailable',error);
      }
    }
    return null;
  })();
  const models = await modelTask;
  tracker = models?.pose ?? null;
  handTracker = models?.hand ?? null;
  if (!models) modelTask = null;
  return tracker;
}

async function openCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatus(tr('体感请用 Chrome 打开本地试玩网址，再开启摄像头。'),true);
    return;
  }
  const selected = device.value;
  closeCamera();
  const ticket = session;
  opening = true;
  updateCameraButtons();
  cameraStatus(tr('等待相机权限…'));
  try {
    const input = selected ? {deviceId:{exact:selected}} : {};
    let received;
    try {
      received = await navigator.mediaDevices.getUserMedia({
        audio:false,video:{...input,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}
      });
    } catch (error) {
      if (session!==ticket || !['OverconstrainedError','NotReadableError','AbortError'].includes(error.name)) throw error;
      received = await navigator.mediaDevices.getUserMedia({audio:false,video:input});
    }
    if (session!==ticket) {
      received.getTracks().forEach(track => track.stop());
      return;
    }
    const track = received.getVideoTracks()[0];
    stream = received;
    video.srcObject = stream;
    let playbackTimeout;
    try {
      await Promise.race([
        video.play(),
        new Promise((_,reject) => {
          playbackTimeout = setTimeout(() => reject(new DOMException(tr('相机未输出视频'),'NotReadableError')),8000);
        })
      ]);
    } finally {
      clearTimeout(playbackTimeout);
    }
    if (session!==ticket) return;
    track.addEventListener('ended',() => {
      if (stream !== received) return;
      closeCamera();
      returnToSetup();
      cameraStatus(tr('相机已断开。重新连接后点击开启摄像头。'),true);
    });
    listCameras().catch(() => {});
    opening = false;
    updateCameraButtons();
    cameraStatus(tr('正在加载身体和手势识别…'));
    const model = await getTracker();
    if (session!==ticket) return;
    cameraStatus(model ? (track.label || tr('摄像头已连接'))+tr(' · 调整镜头，让双肩和两侧手肘入镜，再校准；不必拍到髋部。')
      : tr('体感识别加载失败。检查网络后重新开启相机。'),!model);
    if(model){
      calibration=newCalibration();
      neutral=null;
      $('calibrationProgress').value=0;
      $('calibrationHint').textContent=tr('请自然站立，保持双肩与双肘稳定');
      setPhase('calibrating');
      cameraStatus(tr('自动校准中：请让双肩入镜，并保持双肩与双肘稳定。'));
    }
    updateCameraButtons();
  } catch (error) {
    if (session!==ticket) return;
    closeCamera();
    const hints = {
      NotAllowedError:tr('请允许 Chrome 访问摄像头，再点开启。'),
      NotReadableError:tr('相机正被占用或读不到画面。关闭正在使用相机的页面后重试。'),
      NotFoundError:tr('未找到相机。检查 DJI 已进入 Webcam 模式并重新选择。')
    };
    cameraStatus(hints[error.name] || tr('相机启动失败。请重新选择视频输入。'),true);
  }
}

const armMonitor=$('armMonitor'), armDiagram=$('armDiagram'), armCaption=$('armCaption');
const armPen=armDiagram.getContext('2d');
const armPhases=new Set(['result','levelSelect','launch','approach','dive','grab','chase']);
let lastArmFrame=null, lastArmLabel='';

function confirmArmAction(label){
  if(mode!=='body')return;
  motion.armLabel=label;
  motion.armLabelUntil=performance.now()+700;
}

function renderArmMonitor(now){
  armMonitor.hidden=Boolean(selectionCountdown) || !stream || !(game.phase==='calibrating' || mode==='body' && armPhases.has(game.phase));
  if(armMonitor.hidden){lastArmFrame=null;return;}
  const pose=now-lastPoseAt<=TRACKING_GRACE && latestPose ? landmarks : null;
  const seen=i=>pose && pose[i] && (pose[i].visibility??1)>.49 &&
    pose[i].x>.01 && pose[i].x<.99 && pose[i].y>.02 && pose[i].y<.98;
  const full=seen(13)&&seen(14);
  const recentAction=now<motion.armLabelUntil && full ? motion.armLabel : '';
  const steering=full && ['approach','chase'].includes(game.phase) ? motion.steerDirection : 0;
  const confirmed=Boolean(recentAction || steering);
  const menuHint=menuPhase() && full && !selectionCountdown && (
    game.phase==='result'&&!resultNeutral?'站直放低双肘':motion.raised?'向下拍动确认':'展开双肘，上下拍一次');
  const label=tr(!pose?'等待手臂入镜':!full?'请让双肘入镜':menuHint || recentAction || (steering?
      (steering<0?'已识别左倾':'已识别右倾'):!seen(15)||!seen(16)?'手腕未完全入镜':'手臂追踪中'));
  if(lastArmFrame===pose && lastArmLabel===label && armCaption.textContent===label)return;
  lastArmFrame=pose;lastArmLabel=label;
  if(armCaption.textContent!==label)armCaption.textContent=label;
  armPen.clearRect(0,0,240,128);
  if(!pose)return;
  const cx=(pose[11].x+pose[12].x)/2,cy=(pose[11].y+pose[12].y)/2;
  const aspect=video.videoWidth/video.videoHeight || 1;
  const width=Math.max(.08,Math.abs(pose[11].x-pose[12].x)*aspect);
  const scale=49/width;
  const points=[];
  let fit=1;
  for(let i=11;i<=16;i++){
    if(!seen(i)) continue;
    const x=(cx-pose[i].x)*aspect*scale,y=(pose[i].y-cy)*scale;
    points[i]=[x,y];
    fit=Math.min(fit,111/(Math.abs(x)||1),56/(Math.abs(y)||1));
  }
  armPen.save();
  armPen.translate(120,64);
  armPen.scale(fit,fit);
  armPen.lineCap='round';
  // A quiet body reference makes the shoulder line legible at HUD scale.
  armPen.fillStyle='#75969b';
  armPen.beginPath();armPen.arc(0,-15,8,0,2*Math.PI);armPen.fill();
  armPen.beginPath();armPen.moveTo(-19,4);armPen.lineTo(19,4);
  armPen.lineTo(13,25);armPen.lineTo(-13,25);armPen.closePath();armPen.fill();
  armPen.strokeStyle=confirmed?'#ffd578':'#90e7d5';
  armPen.lineWidth=5/fit;
  for(const [a,b] of [[11,12],[11,13],[13,15],[12,14],[14,16]]){
    if(!points[a]||!points[b])continue;
    armPen.beginPath();armPen.moveTo(...points[a]);armPen.lineTo(...points[b]);armPen.stroke();
  }
  armPen.fillStyle='#fff2d1';
  for(const point of points){
    if(!point)continue;
    armPen.beginPath();armPen.arc(...point,4/fit,0,2*Math.PI);armPen.fill();
  }
  armPen.restore();
}

function tick(now) {
  gameFrames++;
  if(now-lastGameFpsAt>=1000){
    gameFps=Math.round(gameFrames*1000/(now-lastGameFpsAt));
    gameFrames=0;
    lastGameFpsAt=now;
  }
  const dt = Math.min(.055,Math.max(0,(now-lastTick)/1000));
  lastTick = now;
  if (game.phase==='setup') updateCameraButtons();
  const active = ['launch','approach','dive','grab','chase','hit','home'].includes(game.phase);
  const trackingPhase=active||menuPhase();
  trackingPaused = mode==='body' && trackingPhase && !['home','hit'].includes(game.phase) && now-lastValidAt>TRACKING_GRACE;
  if(mode==='body'&&menuPhase()&&latestPose?.span==null)trackingPaused=true;
  if(game.phase==='result')updateResultMenu(now);
  const elbowsMissing=mode==='body' && ['launch','chase'].includes(game.phase) &&
    latestPose && latestPose.span===null;
  $('wingPrompt').hidden=true;
  $('motionStatus').hidden = !trackingPaused && !elbowsMissing;
  if (trackingPaused || elbowsMissing) $('motionStatus').textContent=!latestPose
    ? tr('请后退或调整镜头，让双肩入镜（只有脸无法识别拍翅）')
    : tr('请让两侧手肘入镜，再上下拍动双臂');
  if(game.phase==='levelSelect'){
    $('selectFlap').hidden=mode!=='body'||Boolean(selectionCountdown)||trackingPaused;
    $('levelSelectHint').textContent=trackingPaused?tr('追踪暂停，请回到镜头前继续')
      :selectionCountdown?tr('保持姿势，倒计时中'):mode==='keyboard'?tr('左右方向键切换 · 空格确认'):
      !motion.selectionArmed?tr('身体回正，再侧倾换关或拍翅确认'):practiceSelected?tr('拍翅确认重练动作'):tr('侧倾选关 · 回正后抬肘、下拍一次确认');
    $('levelSelectHint').hidden=Boolean(selectionCountdown)&&!trackingPaused;
    $('levelCountdown').hidden=!selectionCountdown;
    updateLevelSelection(dt);
  }
  if (active && !trackingPaused) {
    updateFlight(dt);
    updateView(dt);
  }
  if(game.phase==='handPractice')updatePractice(now);
  renderArmMonitor(now);
  if (game.phase==='setup') drawVideoPreview();
  if (game.phase==='calibrating') drawCalibrationPreview();
  if (mode==='body' && stream && game.phase==='launch') {
    drawMirror(video,paint,W,H,landmarks,Boolean(latestPose),true);
    if(game.phase==='launch'){
      const beat=(1+Math.sin(now/220))/2;
      paint.save();
      paint.translate(0,-H*.20);
      drawWing(-1,.8,beat,0);
      drawWing(1,.8,beat,0);
      paint.restore();
    }
  } else {
    drawFlight(game,view,now/1000);
  }
  updateGuide(game,now);
  updateInputDebug(now);
  schedulePoseInference();
  requestAnimationFrame(tick);
}

$('welcomeLanguage').onclick=()=>{
  const select=$('language');
  select.value=select.value==='en'?'zh-CN':'en';
  select.onchange();
  $('gullQuip').textContent=tr('看什么看？我只拿一根。');
};
let gullPokes=0;
$('pokeGull').onclick=()=>{
  const quips=['嘎！这根已经沾我口水了。','两根也算一小把吧？','别戳了，游客看过来了！'];
  $('gullQuip').textContent=tr(quips[gullPokes++%quips.length]);
  $('pokeGull').classList.remove('peck');
  void $('pokeGull').offsetWidth;
  $('pokeGull').classList.add('peck');
  startAudio();tone([[430,0,.07,'triangle'],[670,.08,.09,'triangle']]);
};
$('enterPier').onclick=()=>{startAudio();setPhase('setup');$('cameraButton').focus();};
$('cameraButton').onclick = () => {
  if (stream) {
    closeCamera();
    cameraStatus(tr('摄像头已关闭。'));
  } else {startAudio();openCamera();}
};
device.onchange = () => { if (stream || opening) openCamera(); };
navigator.mediaDevices?.addEventListener('devicechange',() => listCameras().catch(() => {}));
listCameras().catch(() => {});
$('calibrate').onclick = () => {
  cameraStatus(tr('摄像头连接后会自动校准。'));
};
$('bodyStart').onclick = () => {
  if(neutral)startHandPractice();
};
$('lessonRetry').hidden=true;
$('lessonSkip').textContent=tr('隐藏指引');
$('lessonSkip').onclick=()=>{bodyLesson=null;showBodyLesson();};
$('keyboardStart').onclick = () => {startAudio();startLevelSelection('keyboard');};
$('repeatPractice').onclick=()=>{if(!selectionCountdown)startHandPractice();};
$('skipPractice').onclick=()=>{closeCamera();returnToSetup();};
$('levelCard1').onclick=()=>chooseLevel(1,true);
$('levelCard2').onclick=()=>chooseLevel(2,true);
$('levelCard3').onclick=()=>chooseLevel(3,true);
for(const id of ['again','nextLevel','resultRoutes']){
  $(id).onclick=()=>{
    if(game.phase!=='result'||!resultOptions().includes(id)||resultConfirmAt!==null)return;
    highlightResult(id);confirmMenu(performance.now());
  };
}
$('back').onclick = returnToSetup;
$('settings').onclick = returnToSetup;
$('sound').onclick = () => {
  muted = !muted;
  $('sound').setAttribute('aria-pressed',String(muted));
  if (!muted) startAudio();
};
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('fullscreen').textContent = tr('用浏览器全屏');
  }
};
createInputDebug();
document.addEventListener('fullscreenchange',() => {
  $('fullscreen').textContent = document.fullscreenElement ? tr('退出全屏') : tr('全屏');
});
window.addEventListener('keydown',event => {
  const {code} = event;
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(game.phase==='result'&&mode==='keyboard'&&['ArrowLeft','KeyA','ArrowRight','KeyD','Space'].includes(code)){
    event.preventDefault();
    if(!event.repeat){
      if(code==='Space')confirmMenu(performance.now());
      else moveMenu(['ArrowLeft','KeyA'].includes(code)?-1:1);
    }
    return;
  }
  if(game.phase==='levelSelect'&&mode==='keyboard'){
    if(['ArrowLeft','KeyA'].includes(code)||['ArrowRight','KeyD'].includes(code)){
      event.preventDefault();
      if(event.repeat)return;
      moveMenu(['ArrowLeft','KeyA'].includes(code)?-1:1);
      return;
    }
    if(code==='Space'){
      event.preventDefault();
      if(!event.repeat)confirmLevelSelection();
      return;
    }
  }
  if (mode!=='keyboard' || ['setup','calibrating','levelSelect','result','home','hit'].includes(game.phase)) return;
  if (event.target instanceof HTMLButtonElement && ['Space','Enter'].includes(code)) return;
  if (['Space','KeyW','ArrowUp','KeyA','ArrowLeft','KeyD','ArrowRight','KeyS','ArrowDown','KeyE','KeyF'].includes(code)) {
    event.preventDefault();
    if (['KeyA','ArrowLeft','KeyD','ArrowRight','KeyS','ArrowDown'].includes(code)) {
      heldKeys.add(code);
      return;
    }
    if (event.repeat) return;
    if (['Space','KeyW','ArrowUp'].includes(code)) flap();
    else if (code==='KeyE') keyboardGrab();
    else if (code==='KeyF') closeClaw('keyboard');
  }
});
window.addEventListener('keyup',event => heldKeys.delete(event.code));
window.addEventListener('pagehide',() => {
  closeCamera();
  if (game.phase!=='setup') returnToSetup();
});
updateCameraButtons();
if (new URLSearchParams(window.location.search).get('mode') === 'keyboard') {
  beginRound('keyboard',true);
}
// The scene decoration script follows this one in the page.
document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(tick),{once:true});
