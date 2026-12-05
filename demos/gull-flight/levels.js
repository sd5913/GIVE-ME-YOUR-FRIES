'use strict';
// Fixed routes are authored by gaps. A new leg starts after each fry stand.
const RUNNER = {
  spawnDistance: Infinity, // Both short routes are instantiated once at round start.
  renderDistance: 3200, fadeDistance: 420, reactionSeconds: 3,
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
   [0,'deckBox',-1],[480,'flowers',1],[490,'crates',0],[470,'pottedCrate',-1],[510,'sign',1]
 ])},
 2:{gates:[[5350,-1,2],[5820,-1,1],[6730,1,0]],cruise:{start:4800,ramp:1900,min:270,max:315},end:11100,capacity:12,escape:30,targets:[
  {name:'Tourist / 普通游客',z:1050,lane:-1,stock:3,warning:5.3},
  {name:'Watchful tourist / 警觉游客',z:3100,lane:1,stock:4,warning:4.9},
  {name:'Fry chef / 薯条店老板',z:4800,lane:-1,stock:6,warning:4.7},
  {name:'Picnic / 野餐客',z:8450,lane:1,stock:4,warning:5.3}
 ],obstacles:[
   {z:595,lane:1,kind:'flowers'},
   ...obstacleLeg(2,1050,145,[[0,'crates',0],[430,'flowers',-1],[420,'cart',1],[400,'deckBox',-1]]),
   ...obstacleLeg(2,3100,145,[[0,'umbrella',1],[440,'crates',0],[415,'pottedCrate',1]]),
   ...obstacleLeg(2,4800,145,[[0,'highCrates',0],[430,'restaurant',1],[440,'gull',0],
     [450,'cart',1],[410,'sign',-1],[430,'crates',0],[435,'sign',-1]])
 ]}
,
 3:{windRun:{start:5225,crest:6450,goal:3},end:15500,capacity:9,escape:65,gates:[],targets:[
   {name:'Ferry passenger / 夜渡游客',z:940,lane:1,stock:3,warning:5.5},
   {name:'Night fisher / 夜钓客',z:5200,lane:-1,stock:4,warning:5.1}
 ],bonusStand:{name:'Lantern keeper / 守灯人',z:12400,lane:1,stock:4,warning:4.9},
 obstacles:[
   {z:1700,kind:'crates',lane:0},{z:3300,kind:'umbrella',lane:1},
   {z:4100,kind:'cart',lane:-1},{z:6450,kind:'windCrates',lane:0},
   {z:7250,kind:'umbrella',lane:1},{z:8050,kind:'umbrella',lane:-1},
   {z:8850,kind:'lowCanopy',lane:0},{z:13200,kind:'bunting',lane:1},
   {z:14000,kind:'gull',lane:0},{z:14800,kind:'sign',lane:-1}
 ],poses:[
   {z:2500,move:'left'},{z:9700,move:'squat'},{z:10550,move:'right'},{z:11400,move:'wings'}
 ]}
};
// Extra night-market legs alternate obstacles with clear stretches around each stall.
const nightRoute=LEVELS[2];
const marketPattern=['umbrella','crates','restaurant','cart','sign','highCrates','bunting'];
for(let i=0,z=8330;z<nightRoute.end-1000;i++,z+=770){
  if(nightRoute.targets.some(stand=>Math.abs(stand.z-z)<940))continue;
  nightRoute.obstacles.push({z,kind:marketPattern[i%marketPattern.length],lane:i%2?1:-1});
}
nightRoute.gates.push([10100,1,1]);
