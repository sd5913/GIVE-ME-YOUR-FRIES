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
  {name:'Tourist / 普通游客',z:720,lane:-1,stock:3,trigger:2,warning:2.8}
 ],obstacles:obstacleLeg(1,720,130,[
   [0,'deckBox',-1],[480,'flowers',1],[490,'crates',0],[470,'pottedCrate',-1],[510,'sign',1]
 ])},
 2:{gates:[[5350,-1,2],[5820,-1,1],[6730,1,0]],end:8000,capacity:12,escape:28,targets:[
  {name:'Tourist / 普通游客',z:1050,lane:-1,stock:3,trigger:2,warning:2.8},
  {name:'Watchful tourist / 警觉游客',z:3100,lane:1,stock:4,trigger:1,warning:2.4},
  {name:'Fry chef / 薯条店老板',z:4800,lane:-1,stock:6,trigger:2,warning:2.2}
 ],obstacles:[
   {z:595,lane:1,kind:'flowers'},
   ...obstacleLeg(2,1050,145,[[0,'crates',0],[430,'flowers',-1],[420,'cart',1],[400,'deckBox',-1]]),
   ...obstacleLeg(2,3100,145,[[0,'umbrella',1],[440,'crates',0],[415,'pottedCrate',1]]),
   ...obstacleLeg(2,4800,145,[[0,'highCrates',0],[430,'restaurant',1],[440,'gull',0],
     [450,'cart',1],[410,'sign',-1],[430,'crates',0],[435,'sign',-1]])
 ]}
};
