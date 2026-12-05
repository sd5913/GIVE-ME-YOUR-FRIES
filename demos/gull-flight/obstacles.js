'use strict';
const signArt=new Image();signArt.src='assets/no-seagulls.svg';
const OBSTACLE_TYPES={
 windCrates:{action:'flap',width:260},lowCanopy:{action:'duck',width:460},
 deckBox:{action:'lean',width:84,top:66,sprite:'crate_fish_wood'},
 flowers:{action:'lean',width:94,top:66,sprite:'planter_yellow_flowers'},
 pottedCrate:{action:'lean',width:60,top:75,sprite:'plant_on_crate'},
 crates:{action:'flap',width:430},highCrates:{action:'flap',width:430},
 sign:{action:'lean',width:104},umbrella:{action:'lean',width:150},
 bunting:{action:'lean',width:180},restaurant:{action:'lean',width:125},
 cart:{action:'lean',width:100},gull:{action:'lean',width:100}
};
const FLIGHT_TUNING={
  1:{base:130,flap:35,max:300,hold:.6,decay:1.5},
  3:{base:145,flap:36,max:310,hold:.6,decay:1.5},
  2:{base:145,flap:40,max:360,hold:.6,decay:1.5}
};
const FLIGHT_HEIGHTS=[65,155,215];
const HEIGHT_TRANSITION_SECONDS=.3;
const LANE_TRANSITION_SECONDS=.75;
const GLIDE_START_SECONDS=1.05;
const FOLD_SECONDS=.46, COAST_SECONDS=.94;
const FOLD_DIVE_RANGE=430, FOLD_DIVE_SECONDS=.55;
const DIVE_SECONDS=1.20;
const OBSTACLE_REACTION_SECONDS=RUNNER.reactionSeconds;
const OBSTACLE_DEPTH=RUNNER.depth;
const CART_TRAVERSE_DISTANCE=FLIGHT_TUNING[2].max*3.5;
function cartProgress(o,playerZ){
 const linear=limit((playerZ-(o.z-CART_TRAVERSE_DISTANCE))/CART_TRAVERSE_DISTANCE,0,1);
 return linear*linear*(3-2*linear);
}
function cartDirection(o){return -Math.sign(o.lane||-1);}
function obstacleX(o,time,playerZ=0){
 if(o.kind==='gull')return 134*Math.sin((time||0)*1.7);
 if(o.kind!=='cart')return routeX(o.lane);
 const progress=cartProgress(o,playerZ);
 const start=routeX(o.lane),end=routeX(cartDirection(o));
 return start+(end-start)*progress;
}
function obstacleCollision(o,g,time){
 const type=OBSTACLE_TYPES[o.kind];
 const height=g.flightHeight??g.height??105;
 const dx=g.x-obstacleX(o,time,g.z);
 if(o.kind==='windCrates')return g.x<52 && height<175 && !(g.windRun && g.windRun.strokes===g.windRun.goal);
 if(o.kind==='lowCanopy')return height>108;
 if(type.sprite)return Math.abs(dx)<type.width/2+12 && height<type.top+7;
 if(type.action==='flap')return height<(o.kind==='highCrates'?190:145);
 if(o.kind==='gull')return Math.abs(dx)<type.width/2+16&&height>82&&height<205;
 if(o.kind==='cart'&&height>=FLIGHT_HEIGHTS[2]-25)return false;
 if(o.kind==='sign')return Math.hypot(dx,height-200)<70 || (Math.abs(dx)<24 && height<160);
 return Math.abs(dx)<type.width/2+16;
}
function flightSpeed(g){
 const tune=FLIGHT_TUNING[currentLevel];
 let speed=limit(tune.base+(g.momentum||0),tune.base,tune.max);
 const cruise=LEVELS[currentLevel].cruise;
 if(cruise && g.z>cruise.start){
   const t=limit((g.z-cruise.start)/cruise.ramp,0,1);
   const pace=(speed-tune.base)/(tune.max-tune.base);
   speed+=(cruise.min+pace*(cruise.max-cruise.min)-speed)*t;
 }
 return (landingApproach(g)?Math.min(160,speed):speed)*(g.slow?0.62:1);
}
function setFlightHeight(g,level){
 const next=limit(level,0,FLIGHT_HEIGHTS.length-1);
 if(next===g.heightLevel && !g.descent)return;
 g.descent=null;
 g.heightFlapTimer=0;
 g.heightLevel=next;
 g.heightFrom=g.flightHeight??FLIGHT_HEIGHTS[1];
 const descendingTime=g.phase==='dive' ? .72 : .43;
 const transition=FLIGHT_HEIGHTS[next]<g.heightFrom ? descendingTime : HEIGHT_TRANSITION_SECONDS;
 g.heightDuration=Math.max(transition,Math.abs(FLIGHT_HEIGHTS[next]-g.heightFrom)/90*transition);
 g.heightElapsed=0;
 g.heightTarget=FLIGHT_HEIGHTS[next];
}
function advanceFlightHeight(g,dt,descending=false){
 g.heightLevel??=1;
 g.flightHeight??=FLIGHT_HEIGHTS[g.heightLevel];
 g.heightTarget??=FLIGHT_HEIGHTS[g.heightLevel];
 g.heightFlapTimer=(g.heightFlapTimer||0)+dt;
 if(descending || g.heightFlapTimer>=GLIDE_START_SECONDS || g.descent){
   const floor=FLIGHT_HEIGHTS[0];
   if(!g.descent || (descending && !g.descent.fast)){
     const drop=Math.max(0,g.flightHeight-floor);
     const duration=Math.max(.12,(descending?FOLD_SECONDS:COAST_SECONDS)*Math.sqrt(drop/150));
     const speed=limit(g.descent?.speed||0,0,2*drop/duration);
     g.descent={start:g.flightHeight,drop,duration,entrySpeed:speed,speed,elapsed:0,fast:descending};
   }
   const d=g.descent;
   d.elapsed=Math.min(d.duration,d.elapsed+dt);
   const t=d.elapsed/d.duration;
   // One curve to the floor. Height bands describe position, never pause the motion.
   g.flightHeight=d.start-d.drop*t*t*(3-2*t)-d.entrySpeed*d.duration*t*(1-t)**2;
   d.speed=6*d.drop*t*(1-t)/d.duration+d.entrySpeed*(1-t)*(1-3*t);
   g.heightLevel=g.flightHeight>=185?2:g.flightHeight>=110?1:0;
   g.heightTarget=floor;
   return;
 }
 g.heightDuration??=HEIGHT_TRANSITION_SECONDS;
 g.heightElapsed=Math.min(g.heightDuration,(g.heightElapsed||0)+dt);
 const progress=g.heightElapsed/g.heightDuration;
 const eased=progress*progress*(3-2*progress);
 g.flightHeight=(g.heightFrom??g.flightHeight)+((g.heightTarget??g.flightHeight)-(g.heightFrom??g.flightHeight))*eased;
 if(progress>=1)g.flightHeight=g.heightTarget;
}
function applyFlapLift(g){
 g.gliding=false;
 g.heightFlapTimer=0;
 setFlightHeight(g,(g.heightLevel??1)+1);
}
function worldSpeed(g){
 if(g.phase==='approach'||g.phase==='chase')return flightSpeed(g);
 if(g.phase==='dive'){
  const t=limit(g.elapsed/g.diveDuration,0,1);
  return (TRAY_Z-105-g.diveFrom)*6*t*(1-t)/g.diveDuration + g.diveEntrySpeed*(1-t)*(1-3*t);
 }
 if(g.phase==='home')return 75;
 return 0;
}
function prepareRouteObstacles(g){
 if(g.routePrepared===undefined)return;
 const layout=LEVELS[currentLevel].obstacles;
 const horizon=g.z+Math.max(RUNNER.renderDistance,RUNNER.spawnDistance);
 while(g.routePrepared<layout.length && layout[g.routePrepared].z<=horizon){
   g.obstacles.push({...layout[g.routePrepared++],state:'upcoming',passed:false});
 }
}
function upcomingObstacle(g){
 const next=g.obstacles?.find(o=>!o.passed && o.z>=g.z-OBSTACLE_DEPTH);
 const wall=g.phase==='chase' && nextPoseGate(g);
 if(wall && next && wall.z<next.z)return;
 if(next && next.z-g.z-OBSTACLE_DEPTH<=worldSpeed(g)*OBSTACLE_REACTION_SECONDS &&
    (g.phase!=='approach'||next.z<=APPROACH_LIMIT))return next;
}
function sweptObstacleCollision(o,g,from,to,timeFrom,timeTo){
 const start=Math.max(from.z,o.z-OBSTACLE_DEPTH);
 const end=Math.min(to.z,o.z+OBSTACLE_DEPTH);
 if(end<start)return false;
 const heightDelta=Math.abs((to.flightHeight??105)-(from.flightHeight??105));
 const samples=Math.max(5,Math.ceil(Math.abs(to.x-from.x)/20),Math.ceil(heightDelta/15));
 for(let i=0;i<samples;i++){
  const z=start+(end-start)*i/(samples-1);
  const progress=to.z===from.z?i/(samples-1):(z-from.z)/(to.z-from.z);
  const sampleTime=timeFrom+(timeTo-timeFrom)*progress;
  const sample={...g,
   z,
   x:from.x+(to.x-from.x)*progress,
   flightHeight:(from.flightHeight??105)+((to.flightHeight??105)-(from.flightHeight??105))*progress};
  if(obstacleCollision(o,sample,sampleTime))return true;
 }
 return false;
}
