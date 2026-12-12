/* Painted night horizons. Cached offscreen; no effects are drawn over hazards. */
(()=>{
'use strict';
const W=960,H=600, horizons=new Map();
const art={
 avenue:{top:'#09091f',mid:'#24144a',rim:'#75558e',far:'#282448',near:'#181734',metal:'#353259',light:'#e5a56d',halo:'171,97,187',moon:[.67,.24,16],seed:951},
 works:{top:'#110d1f',mid:'#30202c',rim:'#8c5440',far:'#3b252e',near:'#201828',metal:'#51333a',light:'#f0a166',halo:'212,124,80',moon:null,seed:470},
 heights:{top:'#070f24',mid:'#182a52',rim:'#4d6d96',far:'#283c67',near:'#152a4a',metal:'#466687',light:'#9bc7df',halo:'135,182,239',moon:[.74,.19,21],seed:733},
 gardens:{top:'#0b1429',mid:'#18424b',rim:'#3d827b',far:'#244453',near:'#142e3f',metal:'#427978',light:'#a0e3c2',halo:'90,171,153',moon:[.26,.23,18],seed:241}
};
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function poly(c,list,fill){c.fillStyle=fill;c.beginPath();c.moveTo(...list[0]);for(const p of list.slice(1))c.lineTo(...p);c.closePath();c.fill();}
function glow(c,x,y,rx,ry,rgb,alpha){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,.03,0,0,1);
 g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.42,'rgba('+rgb+','+alpha*.44+')');g.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function terrain(c,id,p,rand){
 const horizon=H*.81;let l;
 if(id==='heights'||id==='gardens'){
  l=[[0,horizon]];for(let i=0;i<32;i++){
   const x=i*W/31,h=(.38+.62*Math.abs((x-W/2)/(W/2)))*(30+rand()*74+(i%7===0?37:0));
   l.push([x,horizon-h]);
  }l.push([W,horizon+42],[0,horizon+42]);poly(c,l,p.far);
 }
 for(let layer=0;layer<2;layer++){
  let x=-17;
  while(x<W+20){
   const w=17+rand()*45, center=Math.abs((x-W/2)/(W/2));
   const b=horizon+18+layer*34, h=(22+rand()*(layer?105:145))*(.48+.65*center);
   const y=b-h;
   c.fillStyle=layer?p.near:p.far;c.fillRect(x,y,w,b-y);
   if(id==='works'){
    if(rand()>.36){
     const n=2+Math.floor(rand()*3);
     for(let q=0;q<n;q++){
      const tx=x+6+q*w/n,peak=y-18-rand()*45,wide=3+rand()*4;
      c.fillStyle=p.near;c.fillRect(tx,peak,wide,b-peak);
      c.fillStyle=p.metal;c.fillRect(tx-1,peak+1,wide+2,2);
      if(layer===0&&q===0)glow(c,tx+4,peak-7,35,13,p.halo,.12);
     }
    }
   }else if(id==='gardens'){
    const middle=x+w*.54,peak=y-12-rand()*17;
    poly(c,[[x,y],[middle,peak],[x+w,y]],p.near);
    c.strokeStyle=p.metal;c.lineWidth=.85;c.beginPath();c.moveTo(x,y);c.lineTo(middle,peak);c.lineTo(x+w,y);c.stroke();
   }else{
    c.fillStyle=p.near;c.fillRect(x+w*.16,y-3-rand()*18,w*.68,22);
    if(rand()>.76){c.fillStyle=p.metal;c.fillRect(x+w*.45,y-12,1.3,14);}
   }
   if(center>.13){
    for(let px=x+4;px<x+w-4;px+=5+layer*2)
     for(let py=y+9;py<b-11;py+=7+layer*3)if(rand()>(id==='works'?.86:.72)){
      c.globalAlpha=layer?.33+rand()*.16:.13+rand()*.19;
      c.fillStyle=p.light;c.fillRect(px,py,id==='works'?4:2,1.4);
     }
    c.globalAlpha=1;
   }
   x+=w+2+rand()*8;
  }
 }
}
function make(id){
 const p=art[id],rand=random(p.seed),canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const c=canvas.getContext('2d');
 const sky=c.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,p.top);sky.addColorStop(.57,p.mid);sky.addColorStop(.82,p.rim);sky.addColorStop(1,p.near);
 c.fillStyle=sky;c.fillRect(0,0,W,H);
 glow(c,W*.51,H*.73,W*.49,H*.48,p.halo,.32);
 glow(c,W*.23,H*.48,W*.30,H*.25,p.halo,.145);
 glow(c,W*.81,H*.46,W*.31,H*.23,p.halo,.13);
 if(id!=='works'){
  const count=id==='heights'?117:id==='gardens'?54:83;
  for(let i=0;i<count;i++){
   const x=rand()*W,y=18+rand()*H*.60;
   c.globalAlpha=.16+rand()*.53;c.fillStyle=rand()<.83?'#c9dafb':'#f9d5a5';
   const r=.55+(rand()>.94?1.13:0);c.fillRect(x,y,r,r);
  }c.globalAlpha=1;
 }
 if(p.moon){
  const [u,v,r]=p.moon,mx=W*u,my=H*v;
  glow(c,mx,my,r*6+30,r*5,p.halo,.49);
  const tone=c.createRadialGradient(mx-r*.22,my-r*.36,2,mx,my,r*1.12);
  tone.addColorStop(0,'#eef5f0');tone.addColorStop(.68,'#cbd7ed');tone.addColorStop(1,p.rim);
  c.fillStyle=tone;c.beginPath();c.arc(mx,my,r,0,Math.PI*2);c.fill();
 }
 for(let i=0;i<8;i++){
  const y=H*(.46+i*.038)+rand()*13;
  glow(c,W*(.18+rand()*.64),y,120+rand()*220,6+rand()*24,p.halo,.09+rand()*.07);
 }
 terrain(c,id,p,rand);
 glow(c,W*.53,H*.82,W*.58,35,p.halo,.28);
 c.fillStyle=p.near;c.fillRect(0,H*.94,W,H*.06);
 return canvas;
}
function layer(id){if(!horizons.has(id))horizons.set(id,make(id));return horizons.get(id);}
function blendAt(distance,store,track){
 if(store?.waveTrial||store?.armTrial)return ['gardens','gardens',0];
 if(store?.shortTrial)return ['works','works',0];
 const id=track.districtAt(distance).id,next=track.districtAt(distance+64),mix=next.id===id?0:
   Math.min(1,Math.max(0,1-((next.start-(distance%track.circuitLength)+track.circuitLength)%track.circuitLength)/64));
 return [id,next.id,mix*mix*(3-2*mix)];
}
function draw(ctx,width,height,horizon,distance){
 const [id,next,mix]=blendAt(distance,window.NRStore,window.NRTrack);
 const bottom=Math.min(height,Math.max(height*.65,horizon+height*.19)), h=bottom, w=Math.max(width*1.05,h*1.37), x=(width-w)/2;
 ctx.save();ctx.globalAlpha=1;ctx.fillStyle=art[id].near;ctx.fillRect(0,0,width,height);
 ctx.drawImage(layer(id),x,0,w,h);
 if(mix>0){ctx.globalAlpha=mix;ctx.drawImage(layer(next),x,0,w,h);}
 ctx.restore();
}
window.NRAtmosphere=Object.freeze({draw,blendAt});
})();
