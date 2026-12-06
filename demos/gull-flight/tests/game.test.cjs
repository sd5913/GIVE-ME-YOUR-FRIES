const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const root=path.join(__dirname,'..');
const noop=()=>{};const ctx=new Proxy({}, {get:()=>noop,set:()=>true});
const elements=new Map();const el=()=>({hidden:false,style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>ctx,addEventListener:noop,setAttribute:noop,blur:noop,focus:noop,options:[],appendChild:noop});
const sandbox={tr:x=>x,console,performance:{now:()=>10000},document:{documentElement:{lang:'zh'},getElementById:id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)},createElement:el,addEventListener:noop},window:{addEventListener:noop,location:{search:''}},navigator:{},requestAnimationFrame:noop,Path2D:function(){},matchMedia:()=>({matches:true,addEventListener:noop}),URLSearchParams,setTimeout,clearTimeout,Image:function(){}};
vm.createContext(sandbox);
const inputListeners={};
sandbox.window.addEventListener=(name,listener)=>{inputListeners[name]=listener;};
for(const file of ['scene.js','levels.js','obstacles.js','guide.js','flight.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),sandbox,{filename:file});
vm.runInContext('tr=x=>x;startAudio=()=>{};closeCamera=()=>{};playGrabImpact=()=>{};playHey=()=>{};playWind=()=>{};',sandbox);
const run=s=>vm.runInContext(s,sandbox);
function steerForTicket(){
  run(`{
    const gate=nextGate(game);
    if(gate && gate.z-game.z<210){
      heldKeys.clear();
      heldKeys.add(gate.lane<0?'KeyA':'KeyD');
      if(game.heightLevel<gate.band)flap();
    }
  }`);
}
for(const level of [1,2,3]){
 run('heldKeys.clear()');
 run(`currentLevel=${level};beginRound('keyboard',true);flap();flap();`);
 assert.equal(run('game.phase'),'approach');
 let frames=0,grabs=0;
 while(run('game.phase')!=='result' && frames++<10000){
  run(`if(game.phase==='approach'){const o=upcomingObstacle(game);game.laneTarget=o&&o.z-game.z<250&&OBSTACLE_TYPES[o.kind].action==='lean'?(o.lane===1?-1:1):game.target;game.x=routeX(game.laneTarget);game.laneFrom=game.x;game.laneElapsed=LANE_TRANSITION_SECONDS;game.lateralVelocity=0;}
   if(game.phase==='grab'){
    if(!game.npcs[game.npcIndex].stolen){openClaw('keyboard');closeClaw('keyboard');}
    else beginChase();
   }
   if(game.phase==='chase'){
    if(!game.obstacles.some(o=>o.kind==='lowCanopy' && !o.passed && o.z-game.z<320) && !(nextGate(game)&&nextGate(game).z-game.z<210)&&!landingApproach(game)&&(game.routeTime||0)-(game.lastSimFlap||0)>=.35){flap();game.lastSimFlap=game.routeTime||0;}
    if(landingApproach(game)){heldKeys.clear();heldKeys.add(nestX(game)<0?'KeyA':'KeyD');}
    if(!game.obstacles.some(o=>o.kind==='lowCanopy'&&!o.passed))heldKeys.delete('KeyS');
    const o=game.obstacles.find(o=>!o.passed&&o.z>=game.z-OBSTACLE_DEPTH);
    if(o&&o.z-game.z<280){
     if(o.kind==='lowCanopy'){heldKeys.add('KeyS');}
     else if(!['crates','highCrates','windCrates'].includes(o.kind)){game.laneTarget=o.lane===1?-1:1;game.x=routeX(game.laneTarget);game.laneFrom=game.x;game.laneElapsed=LANE_TRANSITION_SECONDS;}
     game.lateralVelocity=0;
    }
   }
   `);steerForTicket();run('updateFlight(.04);updateGuide(game,performance.now());');
 }
 console.log('Level '+level+' simulated route: '+(frames*.04).toFixed(1)+'s');assert(frames<10000,'level must finish');if(level===2)assert(frames*.04>=35 && frames*.04<=45);assert.equal(run('game.score'),level===2?4:level===3?2:1);assert.equal(run('game.deposited'),level===2?4:level===3?2:1);
}
run("heldKeys.clear();currentLevel=2;beginRound('keyboard',true);setPhase('chase')");
assert.equal(run('flightSpeed(game)'),145);
run('flap()');const oneFlapSpeed=run('flightSpeed(game)');
run('flap()');const twoFlapSpeed=run('flightSpeed(game)');
assert.equal(oneFlapSpeed,185);assert.equal(twoFlapSpeed,225);
run('flap();flap();flap()');assert.equal(run('flightSpeed(game)'),345);
run('flap()');assert.equal(run('flightSpeed(game)'),360);
run('updateFlight(.5)');assert.equal(run('flightSpeed(game)'),360);
run('updateFlight(.4);updateFlight(.1)');assert(run('flightSpeed(game)')<360&&run('flightSpeed(game)')>145);
run("currentLevel=2;beginRound('body',true);setPhase('chase');flap()");
assert.equal(run('flightSpeed(game)'),185);
run('trackingPaused=true;flap()');assert.equal(run('flightSpeed(game)'),185);
run("currentLevel=1;beginRound('keyboard',true);setPhase('approach');flap()");
assert.equal(run('flightSpeed(game)'),165);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.z=1000;game.obstacles=[]");
for(let i=0;i<100;i++)run('updateFlight(.01)');
const noFlapDistance=run('game.z-1000');
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.z=1000;game.obstacles=[]");
for(let i=0;i<100;i++){if(i%20===0)run('flap()');run('updateFlight(.01)')}
const repeatedFlapDistance=run('game.z-1000');
assert(repeatedFlapDistance>noFlapDistance*1.6);
console.log(`SPEED: level 2 base 145, 5 flaps 345, 6 flaps 360; 1s distance ${noFlapDistance.toFixed(0)} -> ${repeatedFlapDistance.toFixed(0)}`);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase')");
for(let i=0;i<100;i++)run('updateFlight(.05)');
assert.equal(run('game.flightHeight'),65);
assert.equal(run('flightSpeed(game)'),145);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');setFlightHeight(game,0);advanceFlightHeight(game,.3);flap()");
assert.equal(run('game.heightLevel'),1);
run('advanceFlightHeight(game,.15)');
const halfHeight=run('game.flightHeight');
assert(halfHeight>65&&halfHeight<155);
run('advanceFlightHeight(game,.15)');
assert.equal(run('game.flightHeight'),155);
run('flap();advanceFlightHeight(game,.3)');assert.equal(run('game.heightLevel'),2);assert.equal(run('game.flightHeight'),215);
assert.equal(run('flightSpeed(game)'),225);
run('flap();flap();flap();flap()');assert.equal(run('flightSpeed(game)'),360);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.flightHeight=160;heldKeys.add('KeyS')");
run('updateFlight(.5)');
assert(run('game.flightHeight')<160);
run('heldKeys.clear()');
run("currentLevel=2;beginRound('body',true);setPhase('chase');game.flightHeight=160;game.descendInput=true");
run('updateFlight(.5)');
assert(run('game.flightHeight')<160);
run('game.flightHeight=175;updateView(.05)');
assert.equal(run('view.height'),175);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');heldKeys.add('KeyD')");
for(let i=0;i<5;i++)run('updateFlight(.025)');
const halfwayX=run('game.x');
assert(halfwayX>-124&&halfwayX<124);
assert.equal(run("obstacleCollision({kind:'sign',lane:1},{x:game.x,flightHeight:155},game.routeTime)"),false);
assert.equal(run("obstacleCollision({kind:'sign',lane:1},{x:routeX(1),flightHeight:155},game.routeTime)"),true);
for(let i=5;i<40;i++)run('updateFlight(.025)');
const rightX=run('game.x');
run("heldKeys.clear();heldKeys.add('KeyA')");
for(let i=0;i<80;i++)run('updateFlight(.025)');
assert(rightX>0&&run('game.x')<rightX);
run('heldKeys.clear()');
run("currentLevel=2;beginRound('body',true);setPhase('chase');motion.steerDirection=1");
for(let i=0;i<40;i++)run('updateFlight(.025)');
assert(run('game.x')>0);
// Give the simulated player 300 ms to react after the previous collision
// window, then use the real lane easing, height transitions and swept hit test.
for(const level of [1,2])for(const input of ['keyboard','body'])for(const pace of ['base','max']){
 const hits=run(`(()=>{
   currentLevel=${level};beginRound('${input}',true);trackingPaused=false;
   const speed=FLIGHT_TUNING[currentLevel]['${pace}'],dt=1/60;
   const hits=[];
   const route=LEVELS[currentLevel];
   for(const [i,stand] of route.targets.entries()){
     const leg=route.obstacles.filter(o=>o.z>stand.z && o.z<(route.targets[i+1]?.z??route.end));
     let z=stand.z+RUNNER.exitOffset,time=0,delay=.30;
     game.x=game.laneFrom=routeX(stand.lane);game.laneTarget=stand.lane;game.laneElapsed=1;
     game.heightLevel=0;game.flightHeight=game.heightTarget=game.heightFrom=65;
     for(const o of leg){
       let nextFlap=0;
       while(z<=o.z+OBSTACLE_DEPTH){
         const from={z,x:game.x,flightHeight:game.flightHeight};
         heldKeys.clear();motion.steerDirection=0;
         if(delay<=0){
           const lane=o.kind==='cart'?o.lane:-o.lane;
           if(lane){heldKeys.add(lane<0?'KeyA':'KeyD');motion.steerDirection=lane;}
           if(OBSTACLE_TYPES[o.kind].action==='flap' && time>=nextFlap){applyFlapLift(game);nextFlap=time+.26;}
         }
         updateHorizontal(dt,250);advanceFlightHeight(game,dt,false);
         z+=speed*dt;
         if(sweptObstacleCollision(o,game,from,{z,x:game.x,flightHeight:game.flightHeight},time,time+dt))hits.push(o.z);
         time+=dt;delay-=dt;
       }
       delay=.30;
     }
   }
   return hits.join(',');
 })()`);
 assert.equal(hits,'',`Level ${level}, ${input}, ${pace}`);
}
console.log('PASS: glide floor, lift, active descent, continuous steering, camera steering, obstacle spacing.');
run("currentLevel=2;beginRound('keyboard',true);game.z=50;game.momentum=0;game.phase='approach'");
let approachFrames=0;
while(run('game.z')<run('APPROACH_LIMIT')&&approachFrames++<1000)run('updateFlight(.01)');
const baseApproachTime=approachFrames*.01;
assert(baseApproachTime>=4&&baseApproachTime<=6);
console.log(`LEVEL 2 base-speed approach: ${baseApproachTime.toFixed(2)}s`);
run("currentLevel=2;beginRound('keyboard',true);game.z=APPROACH_LIMIT-400");
const approachFar=run('worldSpeed(game)');
run('game.z=APPROACH_LIMIT-160');assert.equal(run('worldSpeed(game)'),approachFar);
run("currentLevel=2;game={phase:'chase',z:1000,momentum:0,slow:0,obstacles:[{z:1850,kind:'sign',lane:1}]}");
assert.equal(run('upcomingObstacle(game)'),undefined);
run('game.momentum=174');assert.equal(run('upcomingObstacle(game)').z,1850);
const sweep=run(`sweptObstacleCollision({kind:'umbrella',lane:0,z:1050},{routeTime:0},{z:1000,x:124,flightHeight:105},{z:1100,x:-124,flightHeight:105},0,1)`);
assert.equal(sweep,true);
assert.equal(run(`sweptObstacleCollision({kind:'sign',lane:1,z:1050},{routeTime:0},{z:1000,x:-124,flightHeight:155},{z:1050,x:0,flightHeight:155},0,1)`),false);
assert.equal(run(`sweptObstacleCollision({kind:'sign',lane:1,z:1050},{routeTime:0},{z:1050,x:0,flightHeight:155},{z:1100,x:124,flightHeight:155},0,1)`),true);
const cartStart=run("obstacleX({kind:'cart',lane:-1,z:4250},1.2,2990)");
const cartMiddle=run("obstacleX({kind:'cart',lane:-1,z:4250},1.2,3620)");
const cartEnd=run("obstacleX({kind:'cart',lane:-1,z:4250},1.2,4250)");
assert(cartStart<cartMiddle&&cartMiddle<cartEnd);
assert.equal(run("cartDirection({kind:'cart',lane:-1})"),1);
assert.equal(run(`obstacleCollision({kind:'cart',lane:-1,z:4250},{z:4250,x:${cartEnd},flightHeight:65},1.2)`),true);
assert.equal(run(`obstacleCollision({kind:'cart',lane:-1,z:4250},{z:4250,x:${cartEnd},flightHeight:155},1.2)`),true);
assert.equal(run(`obstacleCollision({kind:'cart',lane:-1,z:4250},{z:4250,x:${cartEnd},flightHeight:215},1.2)`),false);
assert.equal(run(`sweptObstacleCollision({kind:'cart',lane:-1,z:4250},{routeTime:1.2},{z:4250,x:-124,flightHeight:155},{z:4250,x:0,flightHeight:155},1.2,1.2)`),false);
assert.equal(run(`sweptObstacleCollision({kind:'cart',lane:-1,z:4250},{routeTime:1.2},{z:4250,x:0,flightHeight:155},{z:4250,x:124,flightHeight:155},1.2,1.2)`),true);
assert.equal(run("guideCopy.cart[1].includes('高空')"),true);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.z=4200;game.x=routeX(1);game.laneTarget=1;game.carry=3;game.obstacles=[{z:4250,kind:'cart',lane:-1,state:'upcoming',passed:false}];updateFlight(.3)");
assert.equal(run('game.obstacles[0].passed'),true);
assert.equal(run('game.carry'),2);
run('game.x=routeX(-1);updateFlight(.1)');
assert.equal(run('game.carry'),2);
run("currentLevel=1;beginRound('keyboard',true);game.phase='approach';game.z=250;game.x=routeX(-1);game.carry=2;game.obstacles=[{z:300,kind:'sign',lane:-1,state:'upcoming',passed:false}];updateFlight(.3)");
assert.equal(run('game.obstacles[0].state'),'hit');assert.equal(run('game.carry'),1);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.z=1110;game.x=routeX(-1);game.carry=3;game.momentum=450;game.momentumHold=.6;game.obstacles=[{z:1200,kind:'sign',lane:-1,state:'upcoming',passed:false}];updateFlight(.3)");
assert.equal(run('game.obstacles[0].state'),'hit');assert.equal(run('game.carry'),2);
run('game.x=routeX(1);updateFlight(.2)');assert.equal(run('game.carry'),2);
run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.z=1000;game.x=0;game.carry=3;game.momentum=215;game.momentumHold=.6;game.flightHeight=220;game.obstacles=[{z:1200,kind:'crates',lane:0,state:'upcoming',passed:false}];updateFlight(.3);updateFlight(.7)");
assert.equal(run('game.obstacles[0].state'),'cleared');assert.equal(run('game.carry'),3);
run("currentLevel=1;beginRound('keyboard',true);setPhase('chase');game.z=2140;game.gates=[];game.x=routeX(-1);game.carry=2;game.obstacles=[{z:2200,kind:'sign',lane:1,state:'upcoming',passed:false}];updateFlight(.95)");
assert.equal(run('game.obstacles[0].state'),'cleared');assert.equal(run('game.carry'),2);
run('game.x=routeX(1);updateFlight(.05)');assert.equal(run('game.carry'),2);
run("currentLevel=2;beginRound('keyboard',true);setPhase('grab');openClaw('keyboard');closeClaw('keyboard');openClaw('keyboard');closeClaw('keyboard');");assert.equal(run('game.carry'),2);assert.equal(run('game.attack.duration'),5.3);run('updateAttack(5.4)');assert.equal(run('game.carry'),0);
run("beginRound('body',true);setPhase('approach');game.x=routeX(game.target);game.z=APPROACH_LIMIT;updateFlight(.01);updateFlight(.5)");
assert.equal(run('game.phase'),'approach');assert(run('game.attack.elapsed')>=.5);
run("updateFlight(5.4)");assert.equal(run('game.phase'),'hit');assert.equal(run('game.carry'),0);
console.log('PASS: all three levels finish; cumulative stealing, attack loss, late alignment and grab, reset, live guide updates.');
assert.equal(run("obstacleCollision({kind:'sign',lane:0},{x:80,flightHeight:200},0)"),false);
assert.equal(run("obstacleCollision({kind:'sign',lane:0},{x:0,flightHeight:200},0)"),true);
assert.equal(run("obstacleCollision({kind:'sign',lane:0},{x:40,flightHeight:48},0)"),false);
assert.equal(run("obstacleCollision({kind:'gull',lane:0},{x:0,flightHeight:55},0)"),false);
assert.equal(run("obstacleCollision({kind:'gull',lane:0},{x:0,flightHeight:105},0)"),true);
assert.equal(run("sweptObstacleCollision({kind:'gull',lane:0,z:1050},{routeTime:0},{z:1000,x:0,flightHeight:55},{z:1100,x:0,flightHeight:55},0,1)"),false);
assert.equal(run("obstacleCollision({kind:'crates',lane:0},{x:0,flightHeight:150},0)"),false);
assert.equal(run("obstacleCollision({kind:'highCrates',lane:0},{x:0,flightHeight:180},0)"),true);
assert.equal(run("obstacleCollision({kind:'highCrates',lane:0},{x:0,flightHeight:200},0)"),false);
run("currentLevel=1;beginRound('keyboard',true);setPhase('chase');game.carry=3;game.z=1449;game.laneTarget=-1;game.x=routeX(-1);game.laneFrom=game.x;game.obstacles=[{z:1450,kind:'sign',lane:-1,state:'upcoming',passed:false}];updateFlight(.04)");assert.equal(run('game.carry'),2);run('updateFlight(.04)');assert.equal(run('game.carry'),2);
console.log('PASS: sign face/pole shape and single collision deduction.');
run("currentLevel=2;beginRound('keyboard',true);setPhase('launch');learnedActions.add('flap');updateGuide(game,10000)");assert.equal(elements.get('bodyLesson').dataset.animate,'false');
run("setPhase('chase');game.z=3300;game.obstacles=[{z:3450,kind:'umbrella',lane:1}];seenObstacleTypes.clear();resetGuide();updateGuide(game,10000)");assert.equal(elements.get('bodyLesson').dataset.animate,'true');
run("seenObstacleTypes.add('umbrella');resetGuide();updateGuide(game,10000)");assert.equal(elements.get('bodyLesson').dataset.animate,'false');
const before=run('JSON.stringify(game)');run('updateGuide(game,20000)');assert.equal(run('JSON.stringify(game)'),before);
run("updatePose=()=>{};drawFlight=()=>{};mode='body';lastValidAt=0;lastTick=9900;tick(10000)");assert.equal(run('JSON.stringify(game)'),before);
console.log('PASS: learned action suppression, first/repeat obstacle, guide immutability, tracking-loss pause.');
const posePoints=Array.from({length:25},()=>({x:.5,y:.5,visibility:1}));
posePoints[0]={x:.5,y:.3,visibility:1};posePoints[2]={x:.55,y:.31,visibility:1};posePoints[5]={x:.45,y:.29,visibility:1};
posePoints[11]={x:.65,y:.52,visibility:1};posePoints[12]={x:.35,y:.48,visibility:1};
posePoints[13]={x:.25,y:.65,visibility:1};posePoints[14]={x:.75,y:.65,visibility:1};
posePoints[23].visibility=0;posePoints[24].visibility=0;
const headPose=run(`readPose(${JSON.stringify(posePoints)},16/9)`);
assert(Number.isFinite(headPose.shoulderAngle)&&Number.isFinite(headPose.headAngle));
posePoints[2].visibility=0;
const shoulderOnlyPose=run(`readPose(${JSON.stringify(posePoints)},16/9)`);
assert.equal(shoulderOnlyPose.headAngle,null);
run("trackingPaused=false;startLevelSelection('body');neutral={lean:0,shoulderAngle:0,headAngle:0};motion=makeMotion();updateLeanControl({shoulderAngle:12,headAngle:20},1000);updateLeanControl({shoulderAngle:12,headAngle:20},1121)");
assert.equal(run('selectedLevel'),2);
assert(Math.abs(run('motion.lean')-17.024)<.001);
run("updateLeanControl({shoulderAngle:0,headAngle:0},1200);startLevelSelection('body');neutral={lean:0,shoulderAngle:0,headAngle:0};motion=makeMotion();updateLeanControl({shoulderAngle:14,headAngle:-60},2000);updateLeanControl({shoulderAngle:14,headAngle:-60},2121)");
assert.equal(run('selectedLevel'),2);
run("updateLeanControl({shoulderAngle:0,headAngle:0},2200);startLevelSelection('body');neutral={lean:0,shoulderAngle:0,headAngle:null};motion=makeMotion();updateLeanControl({shoulderAngle:-12,headAngle:null},3000);updateLeanControl({shoulderAngle:-12,headAngle:null},3121)");
assert.equal(run('selectedLevel'),1);
run("startLevelSelection('keyboard');selectedLevel=2;updateSelectedCard();const beats=[];tone=notes=>beats.push(notes[0][0]);flap()");
assert.equal(run('selectionCountdown'),3);
assert.equal(run('game.flaps||0'),0);
run("selectionCountdown=3;trackingPaused=true;updateLevelSelection(1)");
assert.equal(run('selectionCountdown'),3);
assert.equal(run("$('countdownDigit').textContent"),3);
run("trackingPaused=false;updateLevelSelection(1);updateLevelSelection(.2)");
assert.equal(run("$('countdownDigit').textContent"),2);
run("updateLevelSelection(.8)");
assert.equal(run("$('countdownDigit').textContent"),1);
assert.equal(run("beats.join(',')"),'520,660,880');
run("updateLevelSelection(1.01)");

assert.equal(run('currentLevel'),2);
assert.equal(run('game.phase'),'launch');
run("calibration=newCalibration();neutral=null;const restPose={span:1.3,x:.5,shoulderY:.34,torso:.2,lift:-.6,lean:0,shoulderAngle:2,headAngle:1};recordCalibration(restPose,4000);recordCalibration(restPose,6000)");
assert.equal(run('neutral'),null,'separated samples cannot complete calibration');
run("for(let t=6050;t<=8050;t+=50)recordCalibration(restPose,t)");
assert(Math.abs(run('neutral.lift')+.6)<.00001);
run("trackMotion(restPose,8100)");
assert(Math.abs(run('inputLift'))<.00001,'resting arm height must give neutral lift');
assert.equal(run('game.phase'),'handPractice');
run("let pt=8100;const poseFrameTest=(lift=-.6,angle=2)=>{pt+=50;latestPose={...restPose,lift,shoulderAngle:angle,headAngle:angle,span:1.7};lastValidAt=pt;resumePractice(pt);trackMotion(latestPose,pt);updatePractice(pt)};const frames=n=>{for(let i=0;i<n;i++)poseFrameTest()};frames(600)");
assert.equal(run('practice.index'),0);assert.equal(run('practice.count'),0);
run("const beat=()=>{poseFrameTest(-.3);poseFrameTest(-.6);poseFrameTest()};beat()");
assert.equal(run('practice.count'),1);
run("latestPose=null;updatePractice(pt+1000);pt+=31000;updatePractice(pt)");
assert.equal(run('practice.state'),'PAUSED');assert.equal(run('practice.count'),1);
run("frames(2);beat();beat();frames(20)");
assert.equal(run('practice.index'),1);
run("const leanTest=a=>{for(let i=0;i<8;i++)poseFrameTest(-.6,a)};frames(2);leanTest(22)");
assert.equal(run('practice.count'),0);
run("frames(2);leanTest(-22);frames(22)");
assert.equal(run('practice.index'),2);
run("leanTest(22);frames(20)");
assert.equal(run('practice.index'),3);
run("frames(2);trackMotion({...restPose,shoulderY:.40},pt+10);frames(22)");
assert.equal(run('practice.index'),4);
run("const exercise=(shape,arms)=>{for(let i=0;i<3;i++){poseFrameTest();updateGrabHands(arms.map(arm=>({arm,wrist:{x:arm===15?.42:.58,y:.5},inFront:true,shape})),pt,.2,1)}};exercise('Closed_Fist',[15]);exercise('Open_Palm',[15]);exercise('Closed_Fist',[15]);exercise('Closed_Fist',[15]);frames(30)");
assert.equal(run('practice.count'),1);
run("exercise('Open_Palm',[15,16]);exercise('Closed_Fist',[15,16]);latestPose=null;updatePractice(pt+1000);pt+=30000;updatePractice(pt)");
assert.equal(run('game.phase'),'handPractice');
run("frames(22)");
assert.equal(run('game.phase'),'levelSelect');
run("startHandPractice();frames(600)");
assert.equal(run('practice.index'),0);assert.equal(run('practice.count'),0);
run("for(let i=0;i<1800;i++){pt+=17;gestureIllustration('flap');updatePractice(pt)}");
assert.equal(run('practice.index'),0);assert.equal(run('practice.count'),0);
run("startLevelSelection('body')");
assert.equal(run('game.phase'),'levelSelect');
assert.equal(run('practice'),null);
assert.equal(run('neutral.shoulderAngle'),2);
assert.equal(run('neutral.headAngle'),1);
console.log('PASS: head/shoulder fusion, shoulder-priority conflict, head fallback, auto-calibration and selection countdown.');
run("currentLevel=2;beginRound('body',true);setPhase('chase');neutral={lean:0,shoulderAngle:0,headAngle:null};motion=makeMotion();trackMotion({span:1.3,lift:-.3,shoulderAngle:0,headAngle:null,bothOut:0},5000);trackMotion({span:1.3,lift:.1,shoulderAngle:8,headAngle:null,bothOut:0},5050);updateView(.016)");
assert(run('view.lift')>.14);
assert(run('view.bank')>0);
run("updateHorizontal(.016,250)");
assert.equal(run('game.laneTarget'),-1,'a brief eight-degree tilt must not change lanes');
const transitionX=run('game.x');
run("trackMotion({span:1.3,lift:-.2,shoulderAngle:8,headAngle:null,bothOut:0},5100)");
assert.equal(run('game.heightLevel'),2);
assert.equal(run('flightSpeed(game)'),185);
assert.equal(run('lastFlapLatencyMs'),50);
run("trackMotion({span:1.3,lift:-.2,shoulderAngle:0,headAngle:null,bothOut:0},5150);updateFlight(.016);updateView(.016)");
assert.equal(run('flightSpeed(game)'),185);
assert.equal(run('view.height'),run('game.flightHeight'));
const heightBeforeRetarget=run('game.flightHeight');
const alternateHeight=run('game.heightLevel===1?2:1');
run(`setFlightHeight(game,${alternateHeight})`);
assert.equal(run('game.heightFrom'),heightBeforeRetarget);
assert.equal(run('game.heightElapsed'),0);
run("game.lean=-1;updateHorizontal(.016,250)");
assert(Math.abs(run('game.x')-transitionX)<30);
console.log('PASS: immediate body wing/bank feedback, live lane retarget, one speed/height trigger per flap, synchronized view height.');
run("currentLevel=2;beginRound('body',true);setPhase('chase');game.heightLevel=2;game.flightHeight=215;game.heightTarget=215;game.heightFrom=215;game.heightElapsed=.3;game.heightDuration=.3;game.heightFlapTimer=0");
for(let i=0;i<400;i++)run('advanceFlightHeight(game,.01,false)');
assert.equal(run('game.heightLevel'),0);
assert.equal(run('game.flightHeight'),65);
run("currentLevel=2;beginRound('body',true);game.phase='approach';game.flightHeight=215;game.heightLevel=2;game.heightTarget=215;game.heightFrom=215;game.heightElapsed=.3;game.heightDuration=.3;game.heightFlapTimer=0;game.obstacles=[]");
for(let i=0;i<400;i++)run('updateFlight(.01)');
assert.equal(run('game.heightLevel'),0);
assert.equal(run('game.phase'),'approach');
const cameraPose={torso:.2,shoulderX:.5,shoulderY:.4,hipY:.7,wrists:[]};
const fullCrop={x:0,y:0,width:1,height:1};
const handFrame=shape=>{
 const points=Array.from({length:21},()=>({x:.5,y:.5,z:0}));
 points[0]={x:.5,y:.55,z:0};points[9]={x:.5,y:.5,z:0};
 return {landmarks:[points],handedness:[[{categoryName:'Right'}]],
   gestures:[[{categoryName:shape,score:.99}]]};
};
const sendHand=(shape,at,side='Right')=>{
 const result=handFrame(shape);result.handedness=[[{categoryName:side}]];
 run(`trackHand(${JSON.stringify(result)},${JSON.stringify(cameraPose)},16/9,${JSON.stringify(fullCrop)},${at*3})`);
};
run("currentLevel=2;beginRound('body',true);game.npcIndex=0;game.phase='approach';game.target=-1;game.x=routeX(-1);game.laneTarget=-1;game.z=APPROACH_LIMIT;game.ready=true;game.grabReady=true;game.flightHeight=65;game.heightLevel=0;game.heightTarget=65;game.heightFrom=65;game.heightElapsed=.3;game.heightDuration=.3;trackingPaused=false;motion=makeMotion();updateFlight(.01)");
assert.equal(run('game.phase'),'approach');
sendHand('Open_Palm',6000);sendHand('Open_Palm',6040);
assert.equal(run('game.phase'),'dive');
sendHand('Closed_Fist',6100);sendHand('Closed_Fist',6140);
assert.equal(run('game.pendingGrab'),true);
run('beginGrab()');
assert.equal(run('game.carry'),1);
assert.equal(run('game.npcs[0].stolen'),1);
sendHand('Closed_Fist',6200);sendHand('Closed_Fist',6240);
assert.equal(run('game.carry'),1);
sendHand('Open_Palm',6300,'Left');sendHand('Open_Palm',6340,'Left');
assert.equal(run('game.clawOpen'),true);
sendHand('Open_Palm',6400);sendHand('Open_Palm',6440);
assert.equal(run('game.clawOpen'),true);
sendHand('Closed_Fist',6500);sendHand('Closed_Fist',6540);
assert.equal(run('game.carry'),2);
run(`neutral={lean:0,shoulderAngle:0,headAngle:null};motion.lastGrabAt=10000;
 function standSample(out,span,t){trackMotion({span,lift:0,shoulderAngle:0,headAngle:null,bothOut:out},t)}
 for(let t=10000;t<=10700;t+=50)standSample(.82,1.85,t);`);
assert.equal(run('game.phase'),'grab'); // Already spread while grabbing.
run('standSample(.42,1.25,10750);standSample(.42,1.25,10850);standSample(.8,1.8,10900);standSample(.8,1.8,11180);standSample(.8,1.8,11240);standSample(.8,1.8,11300)');
assert.equal(run('game.phase'),'grab'); // Tracking gap invalidates the movement.
run('standSample(.42,1.25,11350);standSample(.42,1.25,11450);standSample(.8,1.8,11500);standSample(.8,1.8,11600);standSample(.8,1.8,11700)');
assert.equal(run('game.phase'),'chase');
assert.equal(run('game.heightTarget'),215);
for(let npc=0;npc<3;npc++){
 run(`currentLevel=2;beginRound('body',true);game.npcIndex=${npc};TRAY_Z=LEVELS[2].targets[${npc}].z;APPROACH_LIMIT=TRAY_Z-293;game.target=LEVELS[2].targets[${npc}].lane;game.x=routeX(game.target);game.laneTarget=game.target;game.z=APPROACH_LIMIT;game.ready=true;game.grabReady=true;game.flightHeight=65;game.heightLevel=0;game.phase='approach';trackingPaused=false;motion=makeMotion()`);
 sendHand('Open_Palm',7000+npc*100);sendHand('Open_Palm',7040+npc*100);
 sendHand('Closed_Fist',7080+npc*100);sendHand('Closed_Fist',7120+npc*100);
 run('beginGrab()');
 assert.equal(run(`game.npcs[${npc}].stolen`),1);
}
console.log('PASS: camera glide descent, palm-triggered approach, buffered fist, same-hand repeated grabs, two-arm escape, all three NPCs.');
// Feed both tracks through the recognizer adapter, including a reversed result order.
run("currentLevel=2;beginRound('body',true);game.npcIndex=2;setPhase('grab')");
const dualPose={...cameraPose,wrists:[{x:.44,y:.55,arm:15},{x:.56,y:.55,arm:16}]};
function pair(left,right,at,swap=false){
 const result={landmarks:[],gestures:[],handedness:[]};
 for(const [i,shape] of (swap?[[1,right],[0,left]]:[[0,left],[1,right]])){
  if(!shape)continue;
  const frame=handFrame(shape);
  frame.landmarks[0].forEach(p=>p.x=dualPose.wrists[i].x);
  result.landmarks.push(frame.landmarks[0]);result.gestures.push(frame.gestures[0]);
  result.handedness.push([{categoryName:(Boolean(i)!==swap)?'Right':'Left'}]);
 }
 run(`trackHand(${JSON.stringify(result)},${JSON.stringify(dualPose)},16/9,${JSON.stringify(fullCrop)},${at})`);
}
const palm='Open_Palm',fist='Closed_Fist';
function stable(l,r,t){pair(l,r,t);pair(l,r,t+110,true);}
stable(palm,palm,0);stable(fist,fist,180);stable(fist,fist,320);
assert.equal(run('game.carry'),2);
stable(palm,null,470);stable(fist,palm,650);stable(null,fist,820);
assert.equal(run('game.carry'),4);
stable(palm,null,1020);stable(null,null,1180);stable(fist,null,1560);
assert.equal(run('game.carry'),4);
run('game.npcs[2].stock=1');stable(palm,palm,1800);stable(fist,fist,1980);
assert.equal(run('game.carry'),5);assert.equal(run('game.npcs[2].stock'),0);
run('game.npcs[2].stock=3;game.carry=MAX_FRIES-1');stable(palm,palm,2200);stable(fist,fist,2390);
assert.equal(run('game.carry'),run('MAX_FRIES'));assert.equal(run('game.npcs[2].stock'),2);
run('beginChase(true)');assert.equal(run('game.phase'),'chase');assert.equal(run('game.carry'),run('MAX_FRIES'));
console.log('PASS: independent hands, simultaneous and alternating closes, label flips, occlusion, stock/capacity limits and escape.');

run("beginRound('body',true);setPhase('chase');neutral={shoulderAngle:0,headAngle:null,lift:-.6};motion=makeMotion()");
run("for(let t=0;t<=500;t+=50){trackMotion({...restPose,shoulderAngle:8},t);updateHorizontal(.05)}");
assert.equal(run('game.laneTarget'),-1);
run("for(let t=550;t<=650;t+=50){trackMotion({...restPose,shoulderAngle:15},t);updateHorizontal(.05)}");
assert.equal(run('game.laneTarget'),-1);
run("for(let t=700;t<=800;t+=50){trackMotion({...restPose,shoulderAngle:15},t);updateHorizontal(.05)}");
assert.equal(run('game.laneTarget'),1);
assert(run('game.x')<0,'confirmed steering should still be crossing gradually');
console.log('PASS: calibrated vertical rest, sustained steering and slower crossing');
run("stream={};mode='body';game.phase='launch';motion=makeMotion();latestPose={};lastPoseAt=10000;video.videoWidth=640;video.videoHeight=480;landmarks=[];for(let i=11;i<=16;i++)landmarks[i]={x:i%2?.7:.3,y:.5,visibility:1};renderArmMonitor(10000)");
assert.equal(run('armCaption.textContent'),'手臂追踪中');
run("confirmArmAction('已识别拍翅');renderArmMonitor(10010)");
assert.equal(run('armCaption.textContent'),'已识别拍翅');
run('landmarks[13].visibility=.2;renderArmMonitor(10020)');
assert.equal(run('armCaption.textContent'),'请让双肘入镜');
run('renderArmMonitor(11000)');
assert.equal(run('armCaption.textContent'),'等待手臂入镜');
run("mode='keyboard';renderArmMonitor(11020)");
assert.equal(run('armMonitor.hidden'),true);
console.log('PASS: live arm tracking, confirmation, partial and stale frames, keyboard mode');

// Once the visitor notices the gull, no grab or phase change buys extra time.
run("currentLevel=1;beginRound('keyboard',true);var heyCount=0;var originalHey=playHey;playHey=()=>heyCount++;beginGrab();updateFlight(.8)");
assert.equal(run("$('attackClock').hidden"),false);
run("openClaw('keyboard');closeClaw('keyboard');openClaw('keyboard');closeClaw('keyboard')");
assert.equal(run('heyCount'),1);assert.equal(run('game.attack.elapsed'),.8);
run("beginChase();updateFlight(.2)");assert.equal(run('game.attack.resolved'),true);
run("beginRound('body',true);beginGrab();beginChase(true);updateFlight(.2)");
assert.equal(run('game.phase'),'chase');assert.equal(run('game.carry'),0);
run('playHey=originalHey');
console.log('PASS: immediate warning, continuous anger through grabs and empty-handed escape.');

// Follow the real first-level layout, starting in the lane of its visitor.
for(const guided of [false,true]){
  run("currentLevel=1;beginRound('keyboard',true);setPhase('chase');game.z=LEVELS[1].targets[0].z;game.carry=3;game.remaining=60;heldKeys.clear()");
  for(let i=0;i<1600 && run("game.phase==='chase'");i++){
    if(guided)run(`{
      const o=upcomingObstacle(game);
      heldKeys.clear();
      if(!o&&landingApproach(game))heldKeys.add(nestX(game)<0?'KeyA':'KeyD');
      if(o&&OBSTACLE_TYPES[o.kind].action==='lean')heldKeys.add(o.lane<0?'KeyD':'KeyA');
      if(o?.kind==='crates' && game.heightLevel<2)flap();
    }`);
    if(guided)steerForTicket();
    run('updateFlight(.04)');
  }
  assert.equal(run('game.phase'),guided?'home':'result');
  assert.equal(run("game.obstacles.filter(o=>o.state==='hit').length"),guided?0:3);
}
run("currentLevel=1;beginRound('body',true);setPhase('chase');game.z=950;trackingPaused=false;game.x=routeX(-1);updateGuide(game,100)");
assert.equal(run("$('lessonTitle').textContent"),'向右侧倾');
run("game.x=routeX(1);game.laneTarget=1;updateGuide(game,200)");
assert.equal(run("$('bodyLesson').hidden"),false);
assert.equal(run("$('lessonTitle').textContent"),'保持右线');
run("game.z=2900;updateGuide(game,300)");
assert.equal(run("$('lessonTitle').textContent"),'向左侧倾');
console.log('PASS: first-level straight flight hits obstacles, guided flight clears all, turn cues persist.');

for(const [offset,height,carry,ending] of [[0,65,1,'feast'],[0,65,0,'empty'],[45,215,3,'feast'],[75,65,3,'miss'],[0,155,3,'feast']]){
  run(`currentLevel=2;beginRound('body',true);setPhase('chase');game.npcIndex=game.npcs.length-1;
    game.z=NEST_Z-1;game.remaining=10;game.x=nestX(game)+${offset};game.laneFrom=game.x;
    game.laneTarget=-game.blocked;game.laneElapsed=0;game.flightHeight=game.heightFrom=game.heightTarget=${height};
    game.carry=${carry};updateFlight(.01);if(game.phase==='home')updateFlight(2.2)`);
  assert.equal(run("$('result').dataset.ending"),ending);
  assert.equal(run('game.score'),ending==='miss'?0:carry);
}
console.log('PASS: automatic landing from every altitude, missed lane, empty landing and feast payout.');

run("ticketWallet={balance:0,shades:false};currentLevel=1;beginRound('body',true);setPhase('chase');game.z=1745;game.x=routeX(1);game.flightHeight=65;passTicketGate({z:1740})");
assert.equal(run('game.ticketCount'),0);
assert.equal(run('game.z'),1745);
run("game.flightHeight=155;passTicketGate({z:1745});passTicketGate({z:1745})");
assert.equal(run('ticketWallet.balance'),1);
run("$('redeem').onclick()");
assert.equal(run('ticketWallet.shades'),false);
run("ticketWallet.balance=3;$('redeem').onclick();$('redeem').onclick()");
assert.equal(run('ticketWallet.balance'),0);
assert.equal(run('ticketWallet.shades'),true);
run("game.flightHeight=65;game.z=NEST_Z-460;view.height=65;view.z=game.z-16");
for(let i=0;i<230;i++){
 const before=run('view.height');
 run('game.z+=2;updateView(.016)');
 assert(Math.abs(run('view.height')-before)<1);
 assert(run('view.height')>=32);
}
run("setPhase('result')");
const poseAtEnd=run('JSON.stringify(view)');
run('updateView(.016)');
assert.equal(run('JSON.stringify(view)'),poseAtEnd);
console.log('PASS: altitude-gate checks, one ticket per ring, redemption, continuous final camera.');

run("currentLevel=2;beginRound('keyboard',true);setPhase('chase');game.npcIndex=2;game.z=5710;game.x=routeX(1);game.laneTarget=1;game.laneFrom=game.x;game.flightHeight=65;game.heightLevel=0;game.heightTarget=65;game.heightFrom=65;game.remaining=13.3;game.gates[0].collected=true;game.ticketCount=1;heldKeys.clear()");
for(let i=0;i<32;i++){
  const old=run('game.z');run('updateFlight(.04)');assert(run('game.z')>old);
}
assert.equal(run('game.gates[1].missed'),true);
assert.equal(run('game.ticketCount'),1);
for(const t of [1,3]){
  const x=run(`obstacleX({kind:'gull',lane:1},${t})`);
  assert.equal(Math.sign(x),t===1?1:-1);
  assert(run(`obstacleCollision({kind:'gull',lane:1},{x:${x},flightHeight:155},${t})`));
  assert(!run(`obstacleCollision({kind:'gull',lane:1},{x:${-x},flightHeight:155},${t})`));
}
console.log('PASS: missed mid-height ticket keeps moving; gull collision follows the flying bird.');

run("currentLevel=1;beginRound('keyboard',true);setPhase('chase');game.carry=1");
for(let i=0;i<3;i++){
  run("game.obstacles=[{kind:'sign',lane:1,z:1000}];var crashSample={z:1000,x:124,flightHeight:155};resolveObstacleCrossings(crashSample,crashSample,0,0);resolveObstacleCrossings(crashSample,crashSample,0,0)");
  assert.equal(run('game.feathers'),2-i);
}
assert.equal(run('game.phase'),'result');
run("beginRound('keyboard',true);game.carry=2;arrive();updateFlight(.4)");
assert.equal(run('game.feathers'),3);
assert.equal(run('game.score'),0);
run('updateFlight(.4)');
assert.equal(run('game.score'),2);
assert.equal(run('game.phase'),'home');
run('updateFlight(1.4)');
assert.equal(run('game.score'),2);
assert.equal(run('game.phase'),'result');
console.log('PASS: one feather per crash, empty-claw forced landing, reset and touchdown-only deposit.');

// Folding should bypass the passive glide delay and stay active through both bands.
run("beginRound('body',true);setPhase('approach');neutral={lift:-.27,shoulderY:.3,torso:.3,shoulderAngle:0};trackingPaused=false;game.flightHeight=game.heightFrom=game.heightTarget=215;game.heightLevel=2");
run("trackMotion({span:1.65,shoulderY:.38,lift:-.27,bothOut:.5,shoulderAngle:0,headAngle:null},20000);updateFlight(.016)");
assert.equal(run('game.descendInput'),true);
assert(run('game.flightHeight')<215);
run("trackMotion({span:1.65,shoulderY:.35,lift:-.27,bothOut:.59,shoulderAngle:0,headAngle:null},20016);for(let i=0;i<54;i++)updateFlight(1/60)");
assert.equal(run('game.flightHeight'),65);
run("trackMotion({span:1.05,shoulderY:.31,lift:-.27,bothOut:.5,shoulderAngle:0,headAngle:null},21000)");
assert.equal(run('game.descendInput'),false);
console.log('PASS: shallow squat descends immediately, stays active through both bands and releases on standing.');
for(const hz of [30,60,120]){
 const samples=run(`(()=>{
   const g={flightHeight:215,heightLevel:2};
   const heights=[];
   for(let i=0;i<${hz}/2;i++){advanceFlightHeight(g,1/${hz},true);heights.push(g.flightHeight);}
   return heights;
 })()`);
 assert.equal(samples.at(-1),65);
 for(let i=1;i<samples.length;i++)if(samples[i]>130 && samples[i]<175)
   assert((samples[i-1]-samples[i])*hz>300,'continuous speed across middle band');
}
run("beginRound('body',true);setPhase('approach');trackingPaused=false;game.z=TRAY_Z-425;game.flightHeight=215;game.heightLevel=2;game.descendInput=true;updateFlight(.016)");
assert.equal(run('game.phase'),'dive');
run('for(let i=0;i<34;i++)updateFlight(1/60)');
assert.equal(run('game.phase'),'grab');assert.equal(run('game.z'),run('TRAY_Z-105'));assert.equal(run('game.carry'),0);
console.log('PASS: uninterrupted descent at 30/60/120 Hz; aligned descent swoops to the carton without auto-grabbing.');
run(`currentLevel=1;beginRound('body',true);trackingPaused=false;
neutral={lift:-.5,shoulderAngle:0,headAngle:0};const originalNeutral=neutral;
const menuPose=(angle,lift,at)=>trackMotion({shoulderAngle:angle,headAngle:angle,lift,span:1.7},at);
showResult(true);motion.raised=true;menuPose(0,.2,10200);menuPose(0,-.5,10300);
for(let t=11000;t<41000;t+=50)menuPose(0,-.5,t);`);
assert.equal(run('resultChoice'),'nextLevel');assert.equal(run('resultConfirmAt'),null);
run('menuPose(0,.2,41050);trackMotion({span:null,shoulderAngle:0},41100);menuPose(0,-.5,41250);menuPose(0,.2,41300);updateResultMenu(41450)');
assert.equal(run('selectionCountdown'),3);assert.equal(run('selectedLevel'),2);
run('trackingPaused=true;updateLevelSelection(2)');
assert.equal(run('selectionCountdown'),3);
run('trackingPaused=false;updateLevelSelection(3)');
assert.equal(run('game.phase'),'launch');assert.equal(run('currentLevel'),2);assert(run('neutral===originalNeutral'));
run('showResult(false);menuPose(0,-.5,12000);for(let t=12050;t<13300;t+=50)menuPose(20,-.5,t)');
assert.equal(run('resultChoice'),'resultRoutes');assert(run("$('nextLevel').hidden"));
run('menuPose(0,.2,13350);menuPose(0,-.5,13400);updateResultMenu(13600)');
assert.equal(run('game.phase'),'levelSelect');assert.equal(run('selectionCountdown'),0);
run('for(let n=0;n<3;n++){let t=14000+n*500;menuPose(0,-.5,t);for(let i=1;i<=5;i++)menuPose(20,-.5,t+50*i)}');
assert(run('practiceSelected'));
run('for(let t=15300;t<=15550;t+=50)menuPose(0,-.5,t);menuPose(0,.2,15600);menuPose(0,-.5,15650)');
assert.equal(run('game.phase'),'handPractice');
run("currentLevel=2;beginRound('body',true);showResult(false);menuPose(0,-.5,16000);menuPose(0,.2,16050);menuPose(0,-.5,16100);updateResultMenu(16300);updateLevelSelection(3)");
assert.equal(run('game.phase'),'launch');assert.equal(run('currentLevel'),2);
run("currentLevel=1;beginRound('keyboard',true);showResult(true)");
const key=code=>inputListeners.keydown({code,preventDefault:noop});
key('ArrowRight');assert.equal(run('resultChoice'),'again');
key('Space');run('updateResultMenu(10200);updateLevelSelection(3)');
assert.equal(run('currentLevel'),1);assert.equal(run('game.phase'),'launch');
console.log('PASS: idle result, fresh flap, next level, tracking pause, route selection, practice, retry and keyboard confirmation.');
run(`let cameraLifecycleCalls=0;
openCamera=closeCamera=()=>cameraLifecycleCalls++;
mode='body';currentLevel=1;beginRound('body',true);showResult(true);
latestPose=null;lastValidAt=-Infinity;confirmMenu(25000);tick(25200);tick(25500);`);
assert.equal(run('selectionCountdown'),3);
run('latestPose=restPose;lastValidAt=25550;tick(25550)');
assert(run('selectionCountdown<3'));
run('updateLevelSelection(3);showResult(false);confirmMenu(26000);updateResultMenu(26200);updateLevelSelection(3)');
assert.equal(run('cameraLifecycleCalls'),0);assert(run('neutral===originalNeutral'));

run(`beginRound('body',true);setPhase('grab');trackingPaused=false;
const quickHand=(shape,t)=>updateGrabHands([{arm:15,wrist:{x:.4,y:.5},inFront:true,shape}],t,.3,1);
for(const t of [0,250]){
  quickHand('Open_Palm',t);quickHand('Open_Palm',t+60);quickHand(null,t+120);
  quickHand('Closed_Fist',t+180);quickHand('Closed_Fist',t+240);
}
quickHand('Closed_Fist',670);`);
assert.equal(run('game.carry'),2);
run("quickHand('Open_Palm',800);quickHand('Open_Palm',860);quickHand(null,1000);quickHand(null,1200);quickHand('Closed_Fist',1260);quickHand('Closed_Fist',1320)");
assert.equal(run('game.carry'),2);
console.log('PASS: fast repeated grips survive a half-closed frame, expire on prolonged uncertainty, and ignore a held fist.');

run("currentLevel=2;beginRound('keyboard',true);setPhase('approach');game.z=APPROACH_LIMIT;game.ready=true;game.carry=2;game.laneTarget=-game.target;game.x=routeX(game.laneTarget);flap()");
assert.equal(run('game.phase'),'chase');
assert(run('game.npcs[0].skipped'));
assert.equal(run('game.carry'),2);
assert.equal(run('game.npcs[0].stock'),3);
console.log('PASS: flap past an optional stand from the opposite lane without stealing or losing carried fries.');

for(const input of ['keyboard','body']){
 run(`currentLevel=3;beginRound('${input}',true);setPhase('chase');neutral={shoulderY:.3,shoulderAngle:0,torso:.3};`);
 let clock=10000;
 sandbox.performance.now=()=>clock;
 for(const [index,[move,key]] of [['left','KeyA'],['squat','KeyS'],['right','KeyD'],['wings','KeyW']].entries()){
   run(`game.z=game.poseGates[${index}].z-350`);
   function sample(active,frames){
     for(let i=0;i<frames;i++){
       clock+=40;
       const direction=active?(move==='left'?-1:move==='right'?1:0):0;
       run(`heldKeys.clear();${active?"heldKeys.add('"+key+"')":''};
         motion.steerDirection=${direction};lastValidAt=performance.now();
         latestPose={shoulderAngle:${direction*16},shoulderY:${active&&move==='squat'?.4:.3},span:${active&&move==='wings'?2:1},bothOut:${active&&move==='wings'?1:.4}};
         updatePoseGate(.04)`);
     }
   }
   sample(true,12); // Already posing when the wall appears.
   assert.equal(run(`game.poseGates[${index}].matched`),false);
   sample(false,8);sample(true,1);
   if(input==='body'){
     for(let frame=0;frame<20;frame++)run('updatePoseGate(.016)');
     assert.equal(run(`game.poseGates[${index}].matched`),false);
     clock+=400;run('latestPose=null;updatePoseGate(.04)');sample(true,10);
     assert.equal(run(`game.poseGates[${index}].matched`),false);
     sample(false,8);
   }
   sample(true,8);run(`game.z=game.poseGates[${index}].z;updatePoseGate(.01)`);
   assert(run(`game.poseGates[${index}].matched && game.poseGates[${index}].passed`));
 }
 assert.equal(run('game.npcs.length'),3);
 assert.equal(run('game.carry'),0);
 sandbox.performance.now=()=>10000;
}
console.log('PASS: walls require new motion after rest, reject stale and recovered holds, and unlock one optional stand.');
for(const input of ['body','keyboard']){
  run(`currentLevel=2;beginRound('${input}',true);trackingPaused=false;setPhase('approach');game.obstacles=[];game.z=TRAY_Z-FOLD_DIVE_RANGE-1`);
  assert.equal(run('guideCandidate(game,null)'),'spot');
  run('game.z+=2;game.laneTarget=-game.target;game.x=routeX(game.laneTarget)');
  assert.equal(run('guideCandidate(game,null)'),'lean');
  run('flap()');
  assert.equal(run('game.phase'),'chase');
  assert.equal(run('game.npcs[0].skipped'),true);
  assert.equal(run('game.carry'),0);
}
console.log('PASS: far sighting precedes action cues; either control mode can pass a stand without stealing.');

for(const kind of ['deckBox','flowers','pottedCrate']){
  assert(run(`LEVELS[2].obstacles.some(o=>o.kind==='${kind}')`));
  for(const [lane,height,hit] of [[1,65,true],[-1,65,false],[1,155,false]]){
    assert.equal(run(`sweptObstacleCollision({kind:'${kind}',lane:1,z:600},{routeTime:0},
      {z:490,x:routeX(${lane}),flightHeight:${height}},{z:690,x:routeX(${lane}),flightHeight:${height}},0,.6)`),hit);
  }
}
console.log('PASS: deck props intercept low flight; changing lanes or climbing clears them.');

// A fourth obstacle inside the sightline must already be in the draw queue.
assert.deepEqual(Array.from(run(`(()=>{
  const obstacles=[800,1400,2100,2700].map(z=>({kind:'crates',lane:0,z}));
  const queue=[];
  queueRunnerObstacles(queue,{phase:'chase',z:0,obstacles},null,{z:0});
  return queue.map(entry=>entry[0]);
})()`)),[800,1400,2100,2700]);
const coveEvents=Array.from(run(`[...LEVELS[3].obstacles,...LEVELS[3].poses,
 ...LEVELS[3].targets,LEVELS[3].bonusStand].map(e=>e.z).sort((a,b)=>a-b)`));
for(let i=1;i<coveEvents.length;i++)assert(coveEvents[i]-coveEvents[i-1]>=750);
assert(run('RUNNER.renderDistance-RUNNER.fadeDistance>5*FLIGHT_TUNING[2].max'));
console.log('PASS: distant obstacles survive depth sorting, full visibility precedes action cues, and cove encounters are spaced.');

for(const input of ['body','keyboard']){
 run(`currentLevel=2;beginRound('${input}',true);game.npcIndex=2;setPhase('chase');
 game.z=game.npcs[3].z-651;game.carry=MAX_FRIES;game.obstacles=[];game.remaining=30;
 updateFlight(.04);`);
 assert.equal(run('game.phase'),'chase');assert(run('game.npcs[3].skipped'));
 run('while(game.z<game.npcs[3].z+80)updateFlight(.04);flap()');
 assert.equal(run('game.phase'),'chase');assert.equal(run('game.carry'),12);
 assert.equal(run('game.npcs[3].attack'),null);assert.equal(run('game.heightLevel'),1);
 run("game.x=nestX(game);game.laneTarget=Math.sign(game.x);game.laneFrom=game.x;game.z=NEST_Z-1;updateFlight(.04);for(let i=0;i<100&&game.phase==='home';i++)updateFlight(.04)");
 assert.equal(run('game.deposited'),12);
}
run(`startLevelSelection('body');trackingPaused=false;neutral={lift:-.5,shoulderAngle:0,headAngle:0};
 for(let t=20000;t<20300;t+=50)menuPose(0,-.5,t);
 function leanRight(t){
   menuPose(18,-.5,t);menuPose(18,-.2,t+50);menuPose(18,.1,t+100);
   menuPose(18,-.4,t+150);menuPose(18,-.5,t+200);
 }
 leanRight(20300);`);
assert.equal(run('selectedLevel'),2);assert.equal(run('selectionCountdown'),0);
run('menuPose(0,.2,20550);menuPose(0,-.5,20600);leanRight(20650)');
assert.equal(run('selectedLevel'),3);assert.equal(run('selectionCountdown'),0);
run('for(let t=20900;t<21200;t+=50)menuPose(0,-.5,t);menuPose(0,.2,21200);menuPose(0,-.5,21250)');
assert.equal(run('selectedLevel'),3);assert.equal(run('selectionCountdown'),3);
console.log('PASS: full load bypasses final stand and banks twelve; two right leans select level three, fresh centered flap confirms.');

// Every stand uses the same camera exit, including the unlockable cove stand.
for (const level of [1,2,3]) {
 const count=run(`LEVELS[${level}].targets.length + Number(Boolean(LEVELS[${level}].bonusStand))`);
 for (let i=0;i<count;i++) {
  run(`currentLevel=${level};beginRound('body',true);trackingPaused=false;
   if(LEVELS[currentLevel].bonusStand)game.npcs.push({...LEVELS[currentLevel].bonusStand,stolen:0});
   game.npcIndex=${i};TRAY_Z=game.npcs[game.npcIndex].z;game.z=TRAY_Z-105;
   latestPose=null;motion=makeMotion();neutral={lift:0,shoulderAngle:0};
   beginGrab();collectFry();game.obstacles=[];
   function wing(a,b,t){trackMotion({span:1.85,bothOut:.86,lift:(a+b)/2,
    shoulderAngle:0,headAngle:null,elbowLiftA:a,elbowLiftB:b},t)}
   wing(0,0,10100);wing(.3,0,10160);wing(0,0,10220);
   wing(0,0,10280);wing(0,0,10340);`);
  assert.equal(run('game.phase'),'grab');
  run('wing(.3,.3,10400);wing(0,0,10800)'); // No flap across a tracking gap.
  assert.equal(run('game.phase'),'grab');
  run('wing(.3,.3,10860);game.attack.elapsed=game.attack.duration-.01;wing(0,0,10920);updateAttack(.04)');
  assert.equal(run('game.phase'),'chase');
  assert.equal(run('game.carry'),1);
  assert.equal(run('game.npcs[game.npcIndex].escaped'),true);
 }
}
console.log('PASS: post-grab bilateral flap at every stand in all three levels, including bonus stand and warning deadline.');
for(const level of [1,2]){
 run(`currentLevel=${level};beginRound('keyboard',true)`);
 assert.equal(run('game.windRun'),undefined);
}
run(`currentLevel=3;beginRound('body',true);setPhase('chase');game.z=game.windRun.start;
 neutral={shoulderY:.3,shoulderAngle:0,torso:.3,lift:-.27};trackingPaused=false;
 function windSample(lift,t){trackMotion({span:2,bothOut:1,shoulderY:.3,shoulderAngle:0,lift},t);}`);
for(let i=0;i<100;i++)run(`windSample(.2,${i*50})`);
assert.equal(run('game.windRun.strokes'),0);
for(let i=0;i<3;i++){
 run(`windSample(-.3,${5000+i*400});`);
 assert.equal(run('game.windRun.strokes'),i+1);
 for(let j=1;j<=7;j++)run(`windSample(.2,${5000+i*400+j*50})`);
}
assert.equal(run("obstacleCollision({kind:'windCrates'},{...game,x:0,flightHeight:65})"),false);
run("beginRound('keyboard',true);setPhase('chase');game.z=game.windRun.start");
assert.equal(run('game.windRun.strokes'),0);
assert.equal(run("obstacleCollision({kind:'windCrates'},{...game,x:124,flightHeight:65})"),false);
assert.equal(run("obstacleCollision({kind:'windCrates'},{...game,x:-124,flightHeight:65})"),true);
assert.equal(run("obstacleCollision({kind:'lowCanopy'},{...game,flightHeight:65})"),false);
assert.equal(run("obstacleCollision({kind:'lowCanopy'},{...game,flightHeight:155})"),true);
console.log('PASS: level-three-only wind run, held arms vs three strokes, restart, side bypass and crouch clearance.');

// Realistic return posture, bent elbows and a flap immediately after the second lean.
run(`startLevelSelection('body');trackingPaused=false;neutral={shoulderAngle:0,headAngle:0};
 function selectPose(angle,a,b,t){trackMotion({shoulderAngle:angle,headAngle:angle,
  elbowLiftA:a,elbowLiftB:b,lift:(a+b)/2,span:1.04},t)}
 selectPose(16,0,0,20000);selectPose(16,.3,.1,20150);
 selectPose(5,0,0,20200);selectPose(16,.2,.1,20250);selectPose(16,0,0,20400);`);
assert.equal(run('selectedLevel'),3);assert.equal(run('selectionCountdown'),0);
run('selectPose(5,0,0,20450);selectPose(5,.2,0,20500);selectPose(5,0,0,20550)');
assert.equal(run('selectionCountdown'),0);
run('selectPose(5,.24,.22,20600);selectPose(5,0,0,20650)');
assert.equal(run('selectionCountdown'),3);
run('updateLevelSelection(3)');
assert.equal(run('currentLevel'),3);
console.log('PASS: two banks with a relaxed return select level three; a fresh bent-arm flap launches it.');
