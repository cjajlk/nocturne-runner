/* Circuit de minuit. Original synthesized loop, bundled locally. */
(()=>{
'use strict';
let track=null,active=false,ducked=false,timer=null;
const SOURCE='assets/audio/circuit-de-minuit.mp3';
function settings(){return window.NRProfile?.options;}
function adjust(){
 if(!track)return;
 const volume=Number(settings()?.musicVolume);
 track.volume=Math.min(1,Math.max(0,Number.isFinite(volume)?volume:.22))*(ducked?.38:1);
}
function getTrack(){
 if(!track&&typeof Audio==='function'){
  track=new Audio(SOURCE);track.loop=true;track.preload='none';
 }
 return track;
}
function sync(){
 const sound=getTrack();if(!sound)return;
 adjust();
 if(active&&settings()?.music&&sound.paused){try{Promise.resolve(sound.play()).catch(()=>{});}catch{}}
 else if(!active||!settings()?.music){try{sound.pause();}catch{}}
}
window.NRAudio={
 unlock(){active=true;sync();},
 pause(){active=false;if(timer!==null){clearTimeout(timer);timer=null;}ducked=false;sync();},
 sync,
 duck(){
  if(!active||!settings()?.music||!settings()?.effects)return;
  ducked=true;adjust();if(timer!==null)clearTimeout(timer);
  timer=setTimeout(()=>{timer=null;ducked=false;adjust();},480);
 },
 get supplied(){return true;}
};
})();
