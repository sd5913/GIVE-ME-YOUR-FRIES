'use strict';
// Fixed routes are authored by gaps. A new leg starts after each fry stand.
const RUNNER = {
  spawnDistance: Infinity, // Both short routes are instantiated once at round start.
  renderDistance: 2100, fadeDistance: 340, visibleCount: 3, reactionSeconds: 3,
  exitOffset: 25, depth: 58,
  1: {firstDelay: 2, minGap: 450, maxGap: 520},
  2: {firstDelay: 2, minGap: 400, maxGap: 460}
};
function obstacleLeg(level,stand,base,entries){
  const tune=RUNNER[level];
  let z=stand+RUNNER.exitOffset+RUNNER.depth+base*tune.firstDelay;
  return entries.map(([gap,kind,lane],i)=>{
    if(i && (gap<tune.minGap || gap>tune.maxGap))throw RangeError('Obstacle gap outside route tuning');
    z+=gap;
    return {z,kind,lane};
  });
}
const LEVELS={
 1:{gates:[[1830,1,1],[2250,1,2],[2670,1,0]],end:3500,capacity:3,escape:20,targets:[
  {name:'Tourist / 普通游客',z:720,lane:-1,stock:3,warning:5.3}
 ],obstacles:obstacleLeg(1,720,130,[
   [0,'sign',-1],[480,'sign',1],[490,'crates',0],[470,'sign',-1],[510,'sign',1]
 ])},
 2:{gates:[[5350,-1,2],[5820,-1,1],[6730,1,0]],cruise:{start:4800,ramp:1900,min:270,max:315},end:25400,capacity:12,escape:68,targets:[
  {name:'Tourist / 普通游客',z:1050,lane:-1,stock:3,warning:5.3},
  {name:'Watchful tourist / 警觉游客',z:3100,lane:1,stock:4,warning:4.9},
  {name:'Fry chef / 薯条店老板',z:4800,lane:-1,stock:6,warning:4.7},
  {name:'Picnic / 野餐客',z:12600,lane:1,stock:4,warning:5.3},
  {name:'Night market / 夜市摊主',z:19800,lane:-1,stock:6,warning:4.9}
 ],obstacles:[
   ...obstacleLeg(2,1050,145,[[0,'crates',0],[430,'sign',-1],[420,'cart',1],[400,'sign',-1]]),
   ...obstacleLeg(2,3100,145,[[0,'umbrella',1],[440,'crates',0],[415,'sign',1]]),
   ...obstacleLeg(2,4800,145,[[0,'highCrates',0],[430,'restaurant',1],[440,'gull',0],
     [450,'cart',1],[410,'sign',-1],[430,'crates',0],[435,'sign',-1]])
 ]}
,
 3:{end:6100,capacity:4,escape:45,gates:[],targets:[
   {name:'Dance captain / 领舞游客',z:940,lane:1,stock:4,warning:5.5}
 ],obstacles:[],poses:[
   {z:2100,move:'left'},{z:3100,move:'squat'},{z:4150,move:'right'},{z:5100,move:'wings'}
 ]}
};
// Extra night-market legs alternate obstacles with clear stretches around each stall.
const nightRoute=LEVELS[2];
const marketPattern=['umbrella','crates','restaurant','cart','sign','highCrates','bunting'];
for(let i=0,z=8330;z<nightRoute.end-1000;i++,z+=770){
  if(nightRoute.targets.some(stand=>Math.abs(stand.z-z)<940))continue;
  nightRoute.obstacles.push({z,kind:marketPattern[i%marketPattern.length],lane:i%2?1:-1});
}
nightRoute.gates.push([10300,1,1],[15600,-1,0],[22800,1,2]);
