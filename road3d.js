/* Nocturne Runner v0.4 — lightweight native WebGL 3D road. No internet dependency. */
(function(){'use strict';
let W=900,H=1400;const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false});
if(!gl){window.NR3D=null;return;}
const vert=`attribute vec3 p;attribute vec4 c;uniform mat4 vp;varying vec4 v;varying vec3 world;void main(){gl_Position=vp*vec4(p,1.);v=c;world=p;}`;
const frag=`precision mediump float;varying vec4 v;varying vec3 world;uniform vec4 gaps[12];uniform int gapCount;void main(){if(v.a<1.5){for(int i=0;i<12;i++){if(i>=gapCount)break;if(world.y<.08 && world.x>gaps[i].x && world.x<gaps[i].y && world.z>gaps[i].z && world.z<gaps[i].w)discard;}}gl_FragColor=vec4(v.rgb,min(v.a,1.));}`;
function shader(type,s){const q=gl.createShader(type);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q;}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vert));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);const locP=gl.getAttribLocation(prog,'p'),locC=gl.getAttribLocation(prog,'c'),locVP=gl.getUniformLocation(prog,'vp');const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(locP);gl.enableVertexAttribArray(locC);gl.vertexAttribPointer(locP,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(locC,4,gl.FLOAT,false,28,12);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}function norm(a){const n=Math.hypot(...a);return a.map(t=>t/n);}
let camera,front,right,up,f,shiftY=0,mobileView=false,chaseHeight=0,chaseX=0;
const vp=new Float32Array(16);
function resize(width,height,mobile=false,follow=0,followX=0){
 if(camera&&W===width&&H===height&&mobileView===mobile&&chaseHeight===follow&&chaseX===followX)return;
 W=width;H=height;mobileView=mobile;chaseHeight=follow;chaseX=followX;
 const portrait=mobile&&W<H;
 camera=mobile?[followX,(portrait?5.2:5.6)+follow,portrait?15:16.5]:[0,5.9,14];const target=mobile?[followX,(portrait?2.5:2.1)+follow,-34]:[0,-3.2,-34],aspect=W/H,near=.2,far=400;
 front=norm(sub(target,camera));right=norm(cross(front,[0,1,0]));up=cross(right,front);
 // Mobile portrait framing: slightly closer chase camera and an upward
 // lens shift reduce empty sky. All world-space sprites and obstacles
 // continue to use this same projection to preserve visual alignment.
 // The portrait lens is bounded to preserve room at the outer lanes.
 f=mobile?Math.min(portrait?1.60:1.58,aspect*3.85):1/Math.tan(Math.PI/2.3/2);shiftY=mobile?(portrait?-.01:-.035):0;
 const nf=1/(near-far),persp=[f/aspect,0,0,0,0,f,0,0,0,shiftY*2,(far+near)*nf,-1,0,0,2*far*near*nf,0];
 const view=[right[0],up[0],-front[0],0,right[1],up[1],-front[1],0,right[2],up[2],-front[2],0,-dot(right,camera),-dot(up,camera),dot(front,camera),1];
 for(let col=0;col<4;col++)for(let row=0;row<4;row++){let n=0;for(let k=0;k<4;k++)n+=persp[k*4+row]*view[col*4+k];vp[col*4+row]=n;}
 gl.uniformMatrix4fv(locVP,false,vp);
}
resize(W,H);
let a=[],vertexData=new Float32Array(0);
const gapLoc=gl.getUniformLocation(prog,'gaps[0]'),gapCountLoc=gl.getUniformLocation(prog,'gapCount');
const gapData=new Float32Array(48),visibleGaps=[];
let pitGeometry=false; // Alpha=2 is an opaque interior material flag, consumed by the shader.
let materialUnfogged=false;
function tri(v1,v2,v3,color){const n=cross(sub(v2,v1),sub(v3,v1)),length=Math.hypot(...n)||1;const shade=.72+.28*Math.abs(n[1]/length)+.12*Math.abs(n[2]/length);for(const p of [v1,v2,v3]){const fog=materialUnfogged?1:Math.max(.12,Math.min(1,(p[2]+240)/180));a.push(...p,color[0]*shade*fog+.055*(1-fog),color[1]*shade*fog+.035*(1-fog),color[2]*shade*fog+.12*(1-fog),pitGeometry?2:color[3]);}}
function quad(p0,p1,p2,p3,col){tri(p0,p1,p2,col);tri(p0,p2,p3,col);}
function box(x0,y0,z0,x1,y1,z1,col){quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],col);quad([x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0],col);quad([x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],col);quad([x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z0],col);quad([x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],col);quad([x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[x1,y0,z0],col);}
const cRoad=[.055,.069,.13,1],cJoint=[.19,.12,.32,1],cTrim=[.42,.13,.68,1],cCyan=[.03,.74,.95,1],cRail=[.075,.09,.16,1],cLine=[.55,.47,.83,1];
function segment(z0,z1,boost){box(-5.5,-.27,z0,5.5,0,z1,cRoad);box(-5.68,-.45,z0,-5.5,.30,z1,cRail);box(5.5,-.45,z0,5.68,.30,z1,cRail);box(-5.55,.04,z0,-5.43,.075,z1,cCyan);box(5.43,.04,z0,5.55,.075,z1,cCyan);box(-5.72,.32,z0,-5.49,.42,z1,cTrim);box(5.49,.32,z0,5.72,.42,z1,cTrim);box(-5.5,.018,z0,-5.35,.033,z0+.11,cJoint);box(5.35,.018,z0,5.5,.033,z0+.11,cJoint);
// Steel decking: thin panel joints, alternating strip plating and recessed ribs.
for(let z=z0+.4;z<z1;z+=3.4){
  box(-5.3,.021,z,5.3,.026,z+.085,cJoint);
  for(let x of [-5.06,-2.95,-.85,1.25,3.35])
    box(x,.022,z+.2,x+.045,.028,Math.min(z+3.0,z1),[.14,.16,.26,1]);
  for(let x of [-4.55,4.55])
    box(x-.09,.035,z+.2,x+.09,.046,Math.min(z+2.6,z1),[.08,.31,.51,1]);
}
// Two narrow steel side shoulders and emissive beacons.
box(-5.35,.035,z0,-5.08,.053,z1,[.12,.15,.26,1]);
box(5.08,.035,z0,5.35,.053,z1,[.12,.15,.26,1]);
for(let x of [-1.833,1.833])for(let z=z0+.9;z<z1;z+=2.9)box(x-.065,.02,z,x+.065,.034,Math.min(z+1.6,z1),cLine);
if(boost){for(let dz=2;dz<z1-z0-1;dz+=3.6){const z=z0+dz;for(let x of [-3.66,0,3.66]){quad([x-1,.05,z+.65],[x,.05,z-.18],[x+1,.05,z+.65],[x,.05,z+.25],cCyan);}}}
}
function projection(x,y,z){const rel=sub([x,y,z],camera),depth=dot(rel,front);if(depth<=.1)return null;const scale=f*H/2/depth;return{x:W/2+dot(rel,right)*scale,y:H/2-dot(rel,up)*scale+shiftY*H,scale:scale/145,depth};}
// Original modular city assets built as geometry: the same perspective and
// scroll as the road, no external textures or runtime dependencies.

// All cosmetic geometry is outside the playable lanes. District changes are
// selected in world blocks and approach the camera naturally, not by a screen swap.
const districtMeshes=new Map(),dFog=[.055,.035,.12,1];
const districtMod=(n,m)=>(n%m+m)%m;
function district(id){
 return (window.NRStore?.waveTrial||window.NRStore?.armTrial)?'gardens':window.NRStore?.shortTrial?'works':window.NRTrack?.districtAt(id*60).id??'avenue';
}
function buildSideDistrict(s,id,style,low){
 const m=districtMod(id+(s===1?1:0),6);
 const R=(x,y,z,X,Y,Z,c)=>box(s===1?x:-X,y,z,s===1?X:-x,Y,Z,c);
 if(style==='works'){
   const wall=[.155,.123,.16,1], rib=[.245,.164,.175,1], roof=[.074,.095,.15,1], ember=[.66,.35,.17,1], cool=[.095,.31,.37,1];
   const edge=9.0+(m%2)*2.1, h=5.0+(m%3)*1.5;
   R(edge,0,-28,28,h,-3,wall); R(edge-.45,h,-28.5,29,h+.44,-2.5,roof);
   R(edge-.47,h+.17,-28.0,edge-.38,h+.27,-3,ember);
   R(edge+5,h,-22,edge+13,h+7+(m%2)*3,-13,roof);
   R(edge+6,h+7,-20,edge+7,h+12+(m%2)*3,-19,rib);
   R(edge+11,h+6.9,-16,edge+12,h+10,-15,rib);
   for(let p=-25;p<-4;p+=low?7:4.05){
     R(edge-.21,0,p,edge+.22,h+.12,p+.38,rib);
     R(edge-.11,1.05,p+.49,edge+.02,3.8,p+3.45,roof);
     R(edge-.22,1.32,p+.61,edge-.09,1.44,p+3.32,ember);
     R(edge-.19,4.14,p+.62,edge-.05,4.80,p+3.34,cool);
   }
   for(const p of [-19,-7]){
     R(6.65,0,p,6.83,3.7,p+.19,rib);
     R(6.3,3.56,p-.17,6.83,3.71,p+.26,ember);
     R(7.7,.0,p-2.6,8.35,.76,p-1.10,roof);
   }
 }else if(style==='gardens'){
   const stone=[.087,.16,.20,1], frame=[.15,.28,.33,1];
   const mint=[.24,.57,.45,1], moss=[.085,.30,.23,1], shade=[.052,.17,.16,1];
   const glass=[.126,.31,.31,1], bloom=[.49,.33,.50,1];
   const edge=9.7+(m%2)*2.1, roof=5.1+(m%3)*.65, peak=roof+3.1, center=edge+4.9;
   // Low verandas, stepped glass roofs and pools on the other side of the rail.
   R(edge-.25,-.02,-27.5,edge+10.2,.35,-2.5,stone);
   R(edge,0,-27,edge+.17,roof,-3.3,frame);
   R(edge+.20,.6,-26.8,edge+9.7,roof-.15,-3.5,shade);
   const X=x=>s*x;
   const panel=(start,end)=> {
    const left=[X(edge),roof,start],ridge=[X(center),peak,start],right=[X(edge+9.8),roof,start];
    quad(left,ridge,[X(center),peak,end],[X(edge),roof,end],glass);
    quad(ridge,right,[X(edge+9.8),roof,end],[X(center),peak,end],[.10,.245,.28,1]);
   };
   panel(-27,-3.7);
   for(let z=-26.9;z<-3.6;z+=low?7.2:3.85){
    const zz=Math.min(z+.17,-3.55);
    R(edge-.13,.33,z,edge+.17,roof+.1,zz,frame);
    R(edge-.16,2.38,z,edge+.05,2.48,Math.min(z+3.18,-3.5),mint);
    quad([X(edge-.05),roof,z],[X(center),peak+.08,z],[X(center),peak+.08,zz],[X(edge-.05),roof,zz],mint);
    quad([X(center),peak+.08,z],[X(edge+9.8),roof,z],[X(edge+9.8),roof,zz],[X(center),peak+.08,zz],frame);
    const poolX=6.7+(m%2)*.35;
    R(poolX,.02,z-1.6,poolX+1.4,.15,z+.45,stone);
    R(poolX+.15,.15,z-1.44,poolX+1.25,.17,z+.29,[.11,.29,.31,1]);
    R(poolX+.25,.16,z+.19,poolX+1.11,.19,z+.34,[.18,.42,.37,1]);
    if(!low){
      const bx=edge-.9, bz=z+1.1;
      R(bx,.02,bz,bx+.87,.43,bz+1.04,stone);
      R(bx+.13,.34,bz+.19,bx+.72,.96,bz+.86,moss);
      R(bx+.27,.89,bz+.37,bx+.63,1.15,bz+.68,bloom);
    }
   }
   R(center-.09,peak,-27,center+.09,peak+.06,-3.6,mint);
   R(edge-.06,roof-.18,-27,edge+.08,roof-.11,-3.6,mint);
 }else{
   const deck=[.10,.16,.24,1], face=[.14,.24,.31,1], mint=[.22,.55,.49,1], cold=[.21,.48,.67,1];
   // Open terraces and a staggered distant skyline.
   R(8,-.012,-29,26,.17,-1,deck);
   R(7.0,.04,-28,7.21,1.24,-1.3,face); R(6.95,1.15,-29,7.28,1.23,-1,cold);
   for(let p=-26;p<-2;p+=low?7:4){
    R(7,.22,p,7.29,1.22,p+.25,face);
    R(8.5,.15,p-.6,9.3,.51,p+1.5,deck);
    R(8.57,.51,p-.5,9.15,.82,p+1.36,mint);
   }
   const x=17+(m%3)*2.4,h=9+((m*7)%4)*3.2;
   R(x,0,-26,x+12,h,-7,deck);
   R(x+2,h,-23,x+10,h+2.6,-10,face);
   R(x-.04,h-.23,-25.5,x+.12,h-.12,-7.2,cold);
   for(let p=-24;p<-8;p+=low?6:3)
    for(let y=2;y<h-1;y+=low?3.5:2.1)
     R(x-.11,y,p,x+.04,y+.65,p+1.5,(Math.round(p+y+m)%3===0)?mint:face);
 }
}
function distantBlock(id,style){
 for(const s of [-1,1]){
  const n=districtMod(id+(s===1?2:0),6);
  const x=style==='works'?9+n%2:style==='heights'?17+n%3:style==='gardens'?10+n%2:9+n%4;
  const h=style==='works'?6+n%3:style==='heights'?10+n*1.6:style==='gardens'?5.2+n*.49:n===0?4.3:10+n*2.7;
  const tint=style==='works'?[.15,.12,.17,1]:style==='gardens'?[.09,.21,.23,1]:[.11,.18,.27,1];
  const R=(l,y,z,r,Y,Z,c)=>box(s===1?l:-r,y,z,s===1?r:-l,Y,Z,c);
  R(x,0,-25,x+11,h,-2,tint);
  R(x+2,h,-22,x+9,h+1.4,-5,[.075,.115,.20,1]);
  R(x-.06,h-.2,-24,x+.02,h-.08,-2.1,style==='works'?[.31,.19,.16,1]:[.16,.33,.41,1]);
 }
}
// District-specific foreground landmarks. Nothing extends into the playable lanes.
function districtOrnaments(side,id,style,low){
 const R=(x,y,z,X,Y,Z,c)=>box(side===1?x:-X,y,z,side===1?X:-x,Y,Z,c), X=x=>side*x;
 const dark=[.082,.112,.17,1],steel=[.22,.28,.35,1];
 const signals={
  avenue:[[.24,.15,.28,1],[.60,.31,.52,1]],
  works:[[.245,.152,.115,1],[.66,.35,.19,1]],
  heights:[[.13,.19,.28,1],[.28,.49,.59,1]],
  gardens:[[.12,.25,.24,1],[.28,.55,.44,1]]
 };
 const [pool,edge]=signals[style],fast=id%2;
 for(const z of [-19.8,-7.2]){
  quad([X(5.96),.009,z-2.45],[X(8.43),.009,z-1.11],[X(8.43),.009,z+.44],[X(5.96),.009,z+.98],pool);
  R(6.14,.01,z-.06,6.53,.22,z+.26,dark);R(6.19,.17,z-.07,6.48,.24,z+.24,edge);
  R(6.18,.025,z-2.49,6.29,.048,z-1.44,edge);
 }
 if(style==='avenue'){
  // Vertical signs and kiosk, framed in plum metal instead of full-width bridges.
  const x=7.65+fast*.4,z=-12.6;
  R(x-1.1,.02,z-1.31,x+.4,2.38,z+1.57,dark);
  R(x-1.14,2.36,z-1.43,x+.47,2.53,z+1.68,steel);
  R(x-1.16,.65,z-1.09,x-1.08,1.9,z+1.27,pool);
  R(x-.04,.02,z-3.1,x+.12,5.98,z-2.91,steel);
  R(x-.14,3.8,z-3.35,x+.22,5.85,z-2.65,dark);
  R(x-.17,3.97,z-3.29,x-.11,5.69,z-2.71,edge);
  for(let k=0;k<3;k++)R(x-.35,4.14+k*.44,z-3.14,x-.15,4.26+k*.44,z-2.86,edge);
  if(!low)R(x-1.06,2.37,z-1.36,x-1.02,2.53,z+1.57,[.60,.46,.32,1]);
 }else if(style==='works'){
  const x=8.32+fast*.71;
  R(x,.0,-24.3,x+.84,3.11,-23.42,steel);R(x,2.74,-24.3,x+.84,3.47,-5.35,dark);
  R(x+.04,3.39,-24.3,x+.78,3.48,-5.43,pool);
  R(x,.0,-6.14,x+.84,3.43,-5.35,steel);
  for(let z=-23;z<-6;z+=low?6:3){
   R(x-.07,2.70,z,x+.92,3.49,z+.15,steel);
   R(x-.095,2.86,z,x-.05,3.06,z+.29,edge);
  }
  R(7.10,.02,-14.5,7.92,.88,-12.1,dark);
  R(7.08,.72,-14.46,7.16,.80,-12.16,edge);
 }else if(style==='heights'){
  // Stepped lookout decks and paired beacons break up the skyline.
  const z=-10-fast*3;
  R(7.75,-.03,z-7.34,24,.25,z+2.35,dark);
  R(10.3,.25,z-6.64,24,.48,z+1.8,pool);
  R(11.9,.48,z-6,24,.68,z+1.42,steel);
  for(const x of [8.44,12.46]){
   R(x-.12,.25,z-.11,x+.12,4.6,z+.11,steel);
   R(x-.20,4.20,z-.19,x+.20,4.48,z+.19,pool);
   R(x-.13,4.34,z-.23,x+.13,4.44,z+.23,edge);
  }
 }else{
  // Plant islands stand nearer to the path than the greenhouses behind them.
  const leafA=[.117,.32,.28,1],leafB=[.20,.43,.33,1];
  for(let i=0;i<2;i++){
   const x=8.22+i*.90+fast*.38,z=-14.4+i*8.15;
   R(x-.81,.01,z-.96,x+.81,.40,z+.92,dark);
   R(x-.73,.39,z-.88,x+.73,.43,z+.85,pool);
   R(x-.065,.42,z-.075,x+.065,2.5,z+.075,steel);
   const count=low?3:6;
   for(let j=0;j<count;j++){
    const angle=j*(2*Math.PI/count)+i*.8,dx=Math.sin(angle),dz=Math.cos(angle),peak=2.06+(j%3)*.26;
    const px=x+dx*1.52,pz=z+dz*1.52;
    quad([X(x),peak-.18,z],[X(x+dx*.75-dz*.28),peak+.35,z+dz*.75+dx*.28],[X(px),peak-.28,pz],[X(x+dx*.82+dz*.19),peak+.27,z+dz*.82-dx*.19],j%2?leafA:leafB);
   }
   R(x-.54,.45,z+.68,x+.54,.50,z+.76,edge);
  }
 }
}
function cityBlock(id,style,low){
 const z=0;
 const prior=a.length;
 materialUnfogged=true;
 try{
 if(low===2)distantBlock(id,style);else{
 const ink=[.052,.083,.15,1], slate=[.112,.181,.29,1], blue=[.15,.31,.45,1];
 const fascia=[.18,.27,.39,1], ice=[.26,.66,.82,1], amber=[.84,.49,.19,1], gold=[1,.72,.34,1];
 const pink=[.54,.18,.38,1], paving=[.105,.124,.18,1], trim=[.15,.18,.25,1], planter=[.12,.16,.19,1];
 const mod=(x,n)=>(x%n+n)%n;
 const rect=(s,x,y,z,X,Y,Z,c)=>box(s===1?x:-X,y,z,s===1?X:-x,Y,Z,c);
  for(const s of [-1,1]){
   districtOrnaments(s,id,style,low);
   if(style!=='avenue'){buildSideDistrict(s,id,style,low);continue;}
   const k=mod(id+(s===1?3:0),6), open=k===0, neon=k===4?pink:amber;
   const setback=open?16:[8.9,10.5,8.0,12.4,8.7,10.1][k];
   const height=[4.4,17.4,11.3,25.9,15.2,20.8][k], end=z-(k===5?18:24), start=z-1.6;
   const sideColor=k%2?ink:slate;
   for(let p=z-4;p>z-29;p-=4){
    rect(s,6.08,-.059,p-.05,setback+.3,-.03,p,trim);
   }
   if(open){
    // A lower, open plaza: wide sidewalk, stepped benches and planted islands.
    rect(s,7.35,-.061,z-27.5,26.8,-.028,z-.8,[.114,.149,.22,1]);
    for(const offset of [7,19]){
     const pz=z-offset;
     rect(s,9,-.016,pz-3.1,14.4,.29,pz+1.3,planter);
     rect(s,9.24,.29,pz-2.95,14.16,.33,pz+1.13,[.071,.153,.16,1]);
     rect(s,9.12,.34,pz+1.09,14.36,.53,pz+1.51,[.27,.20,.16,1]);
     for(const b of [0,1,2]){
      const x=10.4+b*1.35, zz=pz-2+b*.72;
      rect(s,x,.31,zz,x+.13,1.12+b*.22,zz+.15,[.18,.126,.112,1]);
      rect(s,x-.29,.84,zz-.3,x+.47,1.51+b*.22,zz+.48,[.092,.27,.25,1]);
      rect(s,x-.12,1.02,zz-.51,x+.30,1.64+b*.22,zz+.60,[.077,.206,.24,1]);
     }
    }
    // An upright light sculpture makes the plaza recognizable from a distance.
    for(const [x,h,d] of [[11.7,4.0,12.5],[12.35,5.25,13.2],[13.0,6.42,13.9]]){
      rect(s,x,-.02,z-d,x+.28,h,z-d+.34,fascia);
      rect(s,x-.045,.61,z-d+.27,x+.09,h-.14,z-d+.41,amber);
      rect(s,x+.07,h-.15,z-d,x+.32,h+.02,z-d+.37,gold);
    }
    rect(s,17.0,.07,z-24,28,3.8,z-16,slate);
    rect(s,16.3,3.8,z-25,28.7,4.27,z-15,ink);
    rect(s,16.08,4.18,z-24.7,17,4.24,z-15.35,ice);
    rect(s,16.79,.65,z-23.4,17.03,3.06,z-16.6,[.38,.22,.16,1]);
   } else {
    // Set-back towers of different heights. The lower storefront is a separate volume.
    const back=setback+10.2, topEnd=end+3.1, topStart=start-2.2;
    rect(s,setback,0,end,back,4.28,start,sideColor);
    rect(s,setback+1.15,4.18,topEnd,back+2,height,topStart,slate);
    rect(s,setback+3.9,height-.15,topEnd+2,back+1.1,height+2.35,topStart-2,ink);
    rect(s,setback+4.0,height+2.35,topEnd+2.2,back+.95,height+2.46,topStart-2.2,blue);
    rect(s,setback+1.07,height-.7,topEnd,setback+1.3,height-.56,topStart,ice);
    // The front face is visible from the street, too: recessed glass and a stepped crown.
    rect(s,setback+1.14,4.43,topStart-.03,back+1.95,height-.36,topStart+.09,[.072,.125,.23,1]);
    for(let x=setback+1.55;x<back+1.15;x+=2.05){
      rect(s,x,4.4,topStart-.02,x+.17,height-.3,topStart+.42,fascia);
      for(let y=5.1;y<height-1.1;y+=1.88){
        const lit=mod(Math.round(y*11+x*13)+k,8)<3;
        rect(s,x+.28,y,topStart+.08,x+1.77,y+.99,topStart+.15,lit?[.17,.40,.52,1]:[.052,.106,.20,1]);
      }
    }
    rect(s,setback+1.05,4.33,topStart+.08,back+1.97,4.48,topStart+.26,[.31,.25,.20,1]);
    rect(s,setback+1.05,height-.28,topStart+.08,back+1.97,height-.17,topStart+.26,ice);
    for(let dz=topEnd+.55;dz<topStart-.72;dz+=3.1){
     rect(s,setback+1.04,4.35,dz,setback+1.36,height-.65,dz+.23,fascia);
     for(let yy=5.1;yy<height-1.25;yy+=low?3.7:1.88){
      const on=mod(Math.round(yy*7+dz*3)+k,8)<3;
      rect(s,setback+1.03,yy,dz+.34,setback+1.20,yy+1.16,Math.min(dz+2.53,topStart),on?[.14,.33,.46,1]:[.044,.092,.16,1]);
      if(on&&!low)rect(s,setback+.99,yy+.17,dz+.66,setback+1.20,yy+.50,dz+1.04,[.285,.49,.56,1]);
     }
    }
    for(let p=end+1.2;p<start-3.7;p+=5.55){
     rect(s,setback-.04,.24,p,setback+.04,3.35,p+4.8,ink);
     rect(s,setback-.13,.40,p+.18,setback+.04,2.77,p+4.58,[.32,.19,.155,1]);
     rect(s,setback-.17,.59,p+.42,setback-.1,2.55,p+2.25,[.83,.47,.21,1]);
     rect(s,setback-.17,.56,p+2.47,setback-.1,2.62,p+4.35,[.62,.35,.19,1]);
     rect(s,setback-.22,1.97,p+.26,setback-.11,2.04,p+4.48,fascia);
     rect(s,setback-.22,.35,p+2.24,setback-.1,2.65,p+2.38,ink);
     rect(s,setback-1.42,3.25,p-.15,setback,3.40,p+4.96,trim);
     rect(s,setback-1.46,3.22,p+.02,setback-1.40,3.29,p+4.77,neon);
     rect(s,setback-2.1,-.059,p+.12,setback-.18,-.034,p+4.48,[.23,.174,.15,1]);
     if(mod(k+Math.round(p-end),3)===0){
      rect(s,setback-.82,3.53,p+.22,setback-.04,5.40,p+.55,ink);
      rect(s,setback-.76,3.68,p+.18,setback-.63,5.26,p+.23,neon);
      for(let j=0;j<3;j++)rect(s,setback-.56,3.84+j*.43,p+.18,setback-.22,4+j*.43,p+.23,j===0?gold:neon);
     }
    }
   }
   for (const off of [8.6,22.9]){
    const p=z-off;
    rect(s,6.85,-.03,p-.06,7.02,3.66,p+.08,fascia);
    rect(s,6.42,3.55,p-.24,7.03,3.70,p+.23,ink);
    rect(s,6.43,3.53,p-.19,6.80,3.57,p+.18,[.66,.61,.43,1]);
    rect(s,6.55,-.056,p-.75,7.50,-.031,p+.70,[.145,.15,.19,1]);
   }
  }

 }
 }finally{materialUnfogged=false;}
 const mesh=Float32Array.from(a.slice(prior));a.length=prior;return mesh;
}
function city(scroll){
 const pace=scroll*25, block=30, phase=pace%block, passed=Math.floor(pace/block);
 const low=window.NRProfile?.options.quality==='low';
 for (const s of [-1,1]){
  const lo=s<0?-34:5.86,hi=s<0?-5.86:34;
  box(lo,-.42,-258,hi,-.065,13,[.105,.124,.18,1]);
  box(s<0?-6.03:5.86,-.063,-258,s<0?-5.86:6.03,-.022,13,[.15,.18,.25,1]);
 }
 for(let i=0;i<9;i++){
   const z=11-i*block+phase, id=passed+i, style=district(id), reduced=i>=4?2:low?1:0;
   const variant=districtMod(8-id,6), key=style+':'+variant+':'+Number(reduced);
   if(!districtMeshes.has(key))districtMeshes.set(key,cityBlock(variant,style,reduced));
   const mesh=districtMeshes.get(key);
   for(let j=0;j<mesh.length;j+=7){
     const zz=z+mesh[j+2],f=Math.max(.12,Math.min(1,(zz+240)/180)),k=1-f;
     a.push(mesh[j],mesh[j+1],zz,mesh[j+3]*f+dFog[0]*k,mesh[j+4]*f+dFog[1]*k,mesh[j+5]*f+dFog[2]*k,mesh[j+6]);
   }
 }
}

// Four original industrial meshes, baked once in local coordinates. Rendering
// translates their cached vertices; gameplay still uses the same container type.
const moduleDark=[.07,.095,.145,1],moduleMetal=[.27,.31,.40,1],moduleEdge=[.44,.48,.57,1],moduleCyan=[.08,.81,.94,1],moduleViolet=[.68,.18,.91,1];
function extrudedFace(points,depth,color){
 for(let i=1;i<points.length-1;i++)tri([points[0][0],points[0][1],depth],[points[i][0],points[i][1],depth],[points[i+1][0],points[i+1][1],depth],color);
 for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];quad([p[0],p[1],-depth],[q[0],q[1],-depth],[q[0],q[1],depth],[p[0],p[1],depth],moduleMetal);}
}
function buildModule(variant,low){
 if(variant===0){
  extrudedFace([[-1.4,0],[1.4,0],[1.4,3.85],[.95,4.6],[-.95,4.6],[-1.4,3.85]],.9,moduleDark);
  box(-1.05,.55,.91,1.05,3.4,1.02,[.105,.16,.23,1]);
  for(const x of [-1.2,1.06])box(x,.25,.92,x+.14,3.78,1.08,moduleCyan);
  box(-.65,3.62,.91,.65,3.9,1.04,moduleViolet);
 }else if(variant===1){
  box(-1.4,0,-.9,1.4,2.1,.9,moduleDark);box(-1.15,2.1,-.75,1.15,4.6,.75,moduleDark);
  box(-1.4,1.9,-.94,1.4,2.15,.98,moduleMetal);box(-1.15,4.35,-.78,1.15,4.6,.82,moduleMetal);
  for(const x of [-1.05,.9])box(x,2.35,.77,x+.15,4.15,.87,moduleViolet);
  box(-.9,.55,.92,.9,1.1,1.03,moduleCyan);
 }else if(variant===2){
  extrudedFace([[-1.4,0],[1.4,0],[1.4,3.7],[.95,4.6],[-.8,4.4],[-1.4,3.5]],.9,moduleDark);
  quad([-1.2,.6,.93],[.85,1,.93],[1.12,1.36,.93],[-1.05,.96,.93],moduleMetal);
  quad([-1.05,3.65,.93],[.8,2.8,.93],[1,3.08,.93],[-.92,3.95,.93],moduleEdge);
  box(-1.2,1.35,.92,-1.04,3.3,1.02,moduleViolet);box(.94,.4,.92,1.1,2.65,1.04,moduleCyan);
 }else{
  extrudedFace([[-.95,0],[.95,0],[1.4,.55],[1.4,3.9],[.85,4.6],[-.85,4.6],[-1.4,3.9],[-1.4,.55]],.88,moduleDark);
  box(-.55,.5,.90,.55,4.05,1.02,[.12,.13,.26,1]);
  for(const x of [-.74,.60])box(x,.6,.94,x+.14,3.9,1.08,moduleViolet);
  box(-.25,1.7,1.03,.25,2.9,1.11,moduleCyan);
 }
 // Common solid foot and warning band keep every silhouette unmistakably blocked.
 box(-1.3,0,-.88,1.3,.22,1.08,moduleMetal);
 for(const x of [-1.2,.92])box(x,.24,1.04,x+.28,.4,1.11,moduleCyan);
 if(!low){
  for(const x of [-1.08,.96])for(const y of [.6,3.4])box(x,y,1.03,x+.12,y+.12,1.12,moduleEdge);
  for(let y=1.45;y<2.9;y+=.38)box(-.58,y,1.04,.58,y+.07,1.13,moduleMetal);
 }
}
const moduleMeshes=[false,true].map(low=>[0,1,2,3].map(variant=>{a.length=0;buildModule(variant,low);const mesh=new Float32Array(a);a.length=0;return mesh;}));
function moduleVariant(o){return Math.abs(Math.trunc(o.id??((o.rowId||0)*3+o.lane)))%4;}
function securityModule(o,x,z){const mesh=moduleMeshes[window.NRProfile?.options.quality==='low'?1:0][moduleVariant(o)];for(let i=0;i<mesh.length;i+=7){const zz=z+mesh[i+2],fog=Math.max(.12,Math.min(1,(zz+240)/180));a.push(x+mesh[i],mesh[i+1],zz,mesh[i+3]*fog+.055*(1-fog),mesh[i+4]*fog+.035*(1-fog),mesh[i+5]*fog+.12*(1-fog),mesh[i+6]);}}

// Opening bounds stay identical to the gameplay interval (length/2 each side).
// Opaque interior material bypasses only the deck-cut mask, in the same draw call.
const pitDark=[.018,.026,.055,1],pitWall=[.055,.074,.105,1],pitSteel=[.24,.29,.35,1],pitEdge=[.35,.39,.44,1];
function gapRim(x,z,half){
 for(const side of [-1,1]){
  const zz=z+side*half;box(x-1.78,.09,zz-.045,x+1.78,.16,zz+.045,pitSteel);
  box(x-1.65,.17,zz-.018,x+1.65,.20,zz+.018,moduleCyan);
 }
 for(const side of [-1,1]){const xx=x+side*1.74;box(xx-.04,.09,z-half,xx+.04,.17,z+half,pitSteel);}
 if(window.NRProfile?.options.quality!=='low'){
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const xx=x-1.5+i*1.04,zz=z+side*half;
   tri([xx,.17,zz],[xx+.42,.18,zz],[xx+.26,.29,zz-side*.22],pitEdge);
  }
 }
}
function pitInterior(o,low){const x=(o.lane-1)*3.66,z=o.z,half=o.length/2;
 box(x-1.77,-3.05,z-half,x+1.77,-2.95,z+half,pitDark);
 box(x-1.78,-3,z-half,x-1.65,0,z+half,pitWall);box(x+1.65,-3,z-half,x+1.78,0,z+half,pitWall);
 box(x-1.77,-3,z-half,x+1.77,0,z-half+.10,pitWall);box(x-1.77,-3,z+half-.10,x+1.77,0,z+half,pitWall);
 // Broken grate hangs from the inside left wall, never bridging the opening.
 for(let i=0;i<(low?2:4);i++){
  const zz=z-half+.25+i*(o.length-.5)/(low?2:4);
  quad([x-1.7,-.10,zz],[x-.92,-.85,zz],[x-.92,-.85,zz+.07],[x-1.7,-.10,zz+.07],pitSteel);
 }
 for(const xx of [-1.6,-1.05]){const yy=-.10+(-1.7-xx)*.96;box(x+xx,yy-.055,z-half+.18,x+xx+.06,yy,z+half-.18,pitSteel);}
 // Decorative recessed spikes: no physics objects or extra collision surfaces.
 for(let i=0;i<(low?2:4);i++){
  const sx=x+(i%2? .72:-.72),sz=z+(i<2?-.42:.42),base=-2.94,tip=i<2?-.38:-.6;
  tri([sx-.18,base,sz-.16],[sx+.18,base,sz-.16],[sx,tip,sz],pitEdge);
  tri([sx+.18,base,sz-.16],[sx,base,sz+.18],[sx,tip,sz],pitSteel);
  tri([sx,base,sz+.18],[sx-.18,base,sz-.16],[sx,tip,sz],pitWall);
 }
 box(x+1.62,-1.75,z-half+.2,x+1.65,-1.65,z+half-.2,[.05,.30,.37,1]);
 if(!low){for(const xx of [-1.63,1.60])box(x+xx,-2.9,z-half+.2,x+xx+.04,-.35,z-half+.28,pitSteel);}
}
function uploadGeometry(){if(vertexData.length<a.length)vertexData=new Float32Array(Math.ceil(a.length*1.2));vertexData.set(a);const data=vertexData.subarray(0,a.length);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/7);return data.length/7;}

function maintenanceShuttle(x,z){
 const shell=[.18,.21,.27,1],glass=[.062,.185,.217,1],steel=[.38,.40,.45,1];
 const warm=[1,.72,.24,1],lamp=[1,.96,.78,1],base=[.081,.11,.15,1];
 // Front bumper matches the ordinary container collision length at the nose.
 box(x-1.42,.19,z-4.9,x+1.42,2.1,z+.78,shell);
 box(x-1.29,2.05,z-4.4,x+1.29,2.82,z+.36,steel);
 box(x-1.21,1.56,z+.36,x+1.21,2.53,z+.56,glass);
 box(x-1.47,.16,z+.69,x+1.47,.53,z+1.12,base);
 box(x-1.13,.53,z+.78,x+1.13,.68,z+1.02,steel);
 box(x-.49,2.8,z-.72,x+.49,2.94,z+.31,warm);
 for(const side of [-1,1]){
  const cx=x+side*.92;
  box(cx-.27,.84,z+.78,cx+.27,1.24,z+.96,warm);
  box(cx-.15,.92,z+.96,cx+.15,1.14,z+1.035,lamp);
  for(let k=0;k<3;k++){
   const off=z-1.3-k*.92;
   box(x+side*1.41-.037,.92,off,x+side*1.41+.037,1.11,off+.53,warm);
  }
  // Restrained light reflected on the same lane, never in the escape lanes.
  quad([cx-.18,.055,z+1.025],[cx+.18,.055,z+1.025],[x+side*.62,.055,z+5.9],[x+side*1.11,.055,z+5.9],[.285,.21,.113,1]);
 }
}
function lockFrame(o,x,z){
 const steel=[.28,.32,.40,1],dark=[.088,.118,.165,1],panel=[.18,.24,.31,1];
 const warm=[1,.59,.22,1],red=[.97,.25,.25,1],laser=[.98,.28,.53,1];
 const phase=o.phase||0,status=phase>=.999?red:warm;
 const low=window.NRProfile?.options.quality==='low';
 for (const side of [-1,1]){
  const cx=x+side*1.52;
  box(cx-.08,0,z-.30,cx+.08,4.55,z+.31,steel);
  box(cx-.14,.03,z-.37,cx+.14,.29,z+.39,dark);
  box(cx-.16,2.9,z+.23,cx+.16,3.17,z+.39,status);
 }
 box(x-1.6,4.25,z-.35,x+1.6,4.54,z+.36,steel);
 if(o.security==='gate'){
  const bottom=3.9*(1-phase), top=4.26;
  box(x-1.48,bottom,z-.36,x+1.48,top,z+.29,panel);
  for(let y=bottom+.20;y<top-.12;y+=low?.65:.40)
    box(x-1.42,y,z+.28,x+1.42,y+.055,z+.33,dark);
  box(x-1.48,bottom+.02,z+.29,x+1.48,bottom+.13,z+.35,status);
  if(phase>.055){
   for(const cx of [x-.94,x-.34,x+.26,x+.86])
    quad([cx,bottom+.23,z+.37],[cx+.21,bottom+.23,z+.37],[cx+.35,bottom+.41,z+.37],[cx+.14,bottom+.41,z+.37],warm);
  }
 }else{
  const y=3.98-2.27*phase;
  for(const offset of [-.045,.045])box(x-1.5,y+offset,z-.06,x+1.5,y+offset+.024,z+.10,laser);
  box(x-1.52,y-.12,z-.16,x-1.32,y+.12,z+.19,status);
  box(x+1.32,y-.12,z-.16,x+1.52,y+.12,z+.19,status);
  for(const cx of [x-.85,x,x+.85])
    quad([cx-.20,.049,z+1.16],[cx+.20,.049,z+1.16],[cx,.049,z+.65],[cx,.049,z+.65],[.42,.16,.28,1]);
 }
}
function waveSurface(o,x,z){
 const start=z-o.length*.5,end=z+o.length*.5;
 const metal=[.108,.182,.208,1],low=window.NRProfile?.options.quality==='low';
 // Warning lamps physically stand outside the rails. The safe aisle is
 // communicated by the blue lines on the floor, not by an overhead object.
 if(o.waveTile==='risk'){
  for(const side of [-1,1])for(let k=0;k<3;k++){
   const p=start+.6+k*(o.length-.9)/3,lx=side*6.28;
   const lit=(o.phase||0)<(.90-k*.24);
   const c=lit?[.88,.53,.18,1]:metal;
   box(lx-.14,.03,p-.11,lx+.14,1.46,p+.12,metal);
   box(lx-.16,1.08,p+.085,lx+.16,1.40,p+.154,c);
  }
 }
 if(o.waveTile==='safe'){
  const rail=[.12,.62,.77,1],pale=[.25,.78,.85,1];
  for(const dx of [-1.52,1.43])box(x+dx,.033,start,x+dx+.10,.062,end,rail);
  for(let touch=start+.3;touch<end-.3;touch+=1.75)
   quad([x-.40,.049,touch-.12],[x,.049,touch-.42],[x+.40,.049,touch-.12],[x,.049,touch+.06],pale);
 }else if(o.waveTile==='risk'){
  const phase=o.phase||0;
  if(!o.open){
   const deck=[.15+phase*.18,.12+phase*.06,.155,1],edge=[.55+.25*phase,.34+.14*phase,.12,1];
   box(x-1.70,.029,start,x+1.70,.043,end,deck);
   for(const dx of [-1.65,1.55])box(x+dx,.046,start,x+dx+.10,.068,end,edge);
   if(phase>.26){
    const fissure=[.063,.052,.066,1];
    let lastX=x-1.63,lastZ=start+o.length*.54;
    const points=[[-1.16,.52],[-.65,.61],[-.27,.46],[.13,.53],[.64,.42],[1.16,.53],[1.64,.46]];
    for(let i=0;i<points.length&&i<Math.ceil((phase-.22)*10);i++){
     const [dx,dz]=points[i],tx=x+dx,tz=start+o.length*dz;
     quad([lastX,.056,lastZ-.045],[tx,.056,tz-.07],[tx,.056,tz+.07],[lastX,.056,lastZ+.045],fissure);
     if(!low&&i%2===1){
      quad([tx-.045,.057,tz],[tx+.05,.057,tz],[tx+.24,.057,tz+.63],[tx+.17,.057,tz+.66],fissure);
     }
     lastX=tx;lastZ=tz;
    }
   }
  }else{
   // Open geometry and collisions are switched by the same state bit.
   // Fragments of decking drop below the road without forming a new hitbox.
   const f=Math.min(1,Math.max(0,(end+3)/5.6));
   if(f<1)for(const [dx,dz,twist] of [[-.76,-1.68,.7],[.80,-.28,1.18],[-.32,1.45,1.4]]){
    const h=-.19-f*f*3.65, tilt=Math.sin(f*twist)*1.12,zz=z+dz;
    pitGeometry=true;
    quad([x+dx-.69,h,zz-.77],[x+dx+.69,h-tilt,zz-.55],[x+dx+.59,h-tilt-.28,zz+.63],[x+dx-.63,h-.19,zz+.69],[.20,.15,.173,1]);
    pitGeometry=false;
   }
  }
 }
}
function irrigationModel(o){
 const g=window.NRTrack.irrigationArm(o);
 const y=1.69, steel=[.31,.40,.41,1],dark=[.088,.18,.21,1],mint=[.22,.55,.49,1],amber=[.92,.61,.23,1];
 box(g.x-.16,0,g.z-.21,g.x+.16,3.98,g.z+.23,dark);
 box(g.x-.23,1.55,g.z-.23,g.x+.23,1.86,g.z+.23,steel);
 box(g.x-.10,2.53,g.z-.08,g.x+.1,2.64,g.z+.08,o.warned?amber:mint);
 const dx=g.tipX-g.x,dz=g.tipZ-g.z,l=Math.hypot(dx,dz),nx=-dz/l*.105,nz=dx/l*.105;
 const p0=[g.x+nx,y,g.z+nz],p1=[g.tipX+nx,y,g.tipZ+nz],p2=[g.tipX-nx,y,g.tipZ-nz],p3=[g.x-nx,y,g.z-nz];
 quad(p0,p1,p2,p3,steel);
 const high=3.82;
 quad([p0[0],high,p0[2]],[p1[0],high,p1[2]],[p2[0],high,p2[2]],[p3[0],high,p3[2]],steel);
 quad([p0[0],high,p0[2]],[p1[0],high,p1[2]],[p1[0],high-.12,p1[2]],[p0[0],high-.12,p0[2]],mint);
 for(const t of [.38,.96]){
  const bx=g.x+t*dx,bz=g.z+t*dz;
  box(bx-.055,y,bz-.055,bx+.055,high,bz+.055,steel);
 }
 quad(p0,p1,[p1[0],y-.15,p1[2]],[p0[0],y-.15,p0[2]],steel);
 quad(p3,p2,[p2[0],y-.15,p2[2]],[p3[0],y-.15,p3[2]],steel);
 for(let k=1;k<6;k++){
  const t=k/6,x=g.x+t*dx,z=g.z+t*dz;
  box(x-.073,y-.20,z-.072,x+.073,y-.04,z+.072,k===5&&o.warned?amber:mint);
 }
}
function obstacles(list){for(const o of list||[]){if(o.destroyed||o.z>12)continue;const x=(o.lane-1)*3.66,z=o.z;
 const dark=[.08,.10,.17,1],metal=[.24,.23,.33,1],pink=[.94,.16,.76,1],cyan=[.15,.87,.97,1];
 if(o.type==='irrigator'){if(z>-100)irrigationModel(o);continue;}
 if(o.waveTile){waveSurface(o,x,z);if(o.type==='gap'&&o.open)gapRim(x,z,o.length/2);continue;}
 if(o.security){if(z>-150)lockFrame(o,x,z);continue;}
 if(o.type==='gap'){gapRim(x,z,o.length/2);continue;}
 if(o.type==='container'){if(o.shuttle){if(z>-150)maintenanceShuttle(x,z);}else securityModule(o,x,z);continue;}
 if(o.type==='crate'){
 const w=o.type==='container'?1.4:1.05,h=o.type==='container'?4.6:1.65;
 box(x-w,0,z-.9,x+w,h,z+.9,dark);box(x-w,h,z-.9,x+w,h+.12,z+.9,metal);
 for(const dx of [-w,w-.12])box(x+dx,0,z+.91,x+dx+.12,h,z+1.05,metal);
 for(const yy of [.12,h-.25])box(x-w,yy,z+.92,x+w,yy+.13,z+1.08,pink);
 quad([x-.55,h*.72,z+1.09],[x+.55,h*.72,z+1.09],[x,h*.30,z+1.09],[x,h*.30,z+1.09],pink);
 for(const dx of [-w+.12,w-.3])box(x+dx,.12,z+1.08,x+dx+.18,.30,z+1.13,cyan);
 if(o.type==='container')for(let y=.7;y<h-.5;y+=.55)box(x-w+.25,y,z+1.04,x+w-.25,y+.1,z+1.12,metal);
 }else if(o.type==='barrier'){
 for(const dx of [-1.2,1.05])box(x+dx,0,z-.3,x+dx+.15,1.15,z+.3,metal);
 box(x-1.3,.65,z-.26,x+1.3,1.25,z+.26,dark);
 for(let dx=-1.1;dx<1.1;dx+=.5)quad([x+dx,.72,z+.28],[x+dx+.2,.72,z+.28],[x+dx+.5,1.18,z+.28],[x+dx+.3,1.18,z+.28],cyan);
 }else if(o.type==='laser'){
 for(const dx of [-1.35,1.18]){box(x+dx,0,z-.28,x+dx+.17,3.4,z+.28,metal);box(x+dx,0,z+.29,x+dx+.17,3.4,z+.35,pink);}
 box(x-1.35,2.05,z-.22,x+1.35,3.45,z+.22,dark);
 for(const yy of [2.12,2.65,3.2])box(x-1.2,yy,z+.24,x+1.2,yy+.07,z+.30,pink);
 }
}}

const visualStats={vertices:0,drawCalls:0,pits:0,railStreaks:0,speedLevel:0};
const speedCyan=[0,0,0,1],speedViolet=[0,0,0,1],speedMarker=[0,0,0,1];
function speedAccents(scroll,speed){
 const low=window.NRProfile?.options.quality==='low',level=Math.max(0,Math.min(1,(speed-.36)/.6548));
 const brightness=(.20+level*.68)*(low?.65:1),length=.65+level*6.2,count=low?6:12;
 speedCyan[0]=(.25+level*.7)*brightness;speedCyan[1]=brightness;speedCyan[2]=brightness;
 speedViolet[0]=.72*brightness;speedViolet[1]=.26*brightness;speedViolet[2]=brightness;
 speedMarker[0]=.07;speedMarker[1]=.18+level*.28;speedMarker[2]=.27+level*.35;
 visualStats.speedLevel=level;visualStats.railStreaks=count*2;
 // Positions move at the same world pace as the deck; only length/luminance vary.
 const spacing=low?26:13,phase=(scroll*25)%spacing,passed=Math.floor(scroll*25/spacing);
 for(let i=0;i<count;i++){
  const z=8-i*spacing+phase,odd=(i+passed)%2!==0;
  for(const side of [-1,1]){
   const x=side*5.6;box(x-.085,1.09,z-length,x+.085,1.12,z, odd?speedViolet:speedCyan);
   if(!low&&!odd){const sx=side*6.25;box(sx-.04,.02,z-length*.6,sx+.04,.045,z,speedViolet);}
   // Small shoulder reflectors strengthen optic flow without moving lane dashes.
   if(!odd){const mx=side*4.9;box(mx-.07,.054,z-.3-level*.4,mx+.07,.066,z,speedMarker);}
  }
 }
}

function render(scroll,speed,list){const factor=(window.NRProfile?.options.quality==='low'?.5:1)*Math.min(1,Math.sqrt(1260000/(W*H))),pixelW=Math.round(W*factor),pixelH=Math.round(H*factor);if(canvas.width!==pixelW||canvas.height!==pixelH){canvas.width=pixelW;canvas.height=pixelH;}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);a.length=0;
visibleGaps.length=0;for(const o of list||[])if(o.type==='gap'&&(!o.waveTile||o.open)&&!o.destroyed&&o.z>-240&&o.z<12&&visibleGaps.length<12)visibleGaps.push(o);gapData.fill(0);for(let i=0;i<visibleGaps.length;i++){const o=visibleGaps[i],at=i*4;gapData[at]=(o.lane-1)*3.66-1.78;gapData[at+1]=(o.lane-1)*3.66+1.78;gapData[at+2]=o.z-o.length/2;gapData[at+3]=o.z+o.length/2;}gl.uniform4fv(gapLoc,gapData);gl.uniform1i(gapCountLoc,visibleGaps.length);
const slide=(scroll*25)%16;
city(scroll);
for(let i=0;i<15;i++){const z1=12-i*16+slide;const z0=z1-16;segment(z0,z1,i%9===5);if(i%2===0){for(let side of [-1,1]){let x=side*7.2;box(x-.43,-6,z0-4,x+.43,-.45,z0-3.1,[.085,.075,.19,1]);box(x-.49,-5.8,z0-4,x+.49,-5.6,z0-3.1,cTrim);box(side*5.6-.13,-.8,z0-4,side*7.2+.13,-.5,z0-3.1,[.08,.12,.21,1]);}}}
// Thin real 3D rails/bumpers near the track
for(let i=0;i<12;i++){const z=10-i*17+(scroll*25)%17;for(let side of [-1,1]){box(side*5.65-.22,.37,z,side*5.65+.22,1.2,z+.4,cRail);box(side*5.6-.13,.96,z,side*5.6+.13,1.08,z+17,cCyan);}}
speedAccents(scroll,speed);
obstacles(list);
visualStats.pits=visibleGaps.length;
pitGeometry=true;for(const o of visibleGaps)pitInterior(o,window.NRProfile?.options.quality==='low');pitGeometry=false;
visualStats.vertices=uploadGeometry();visualStats.drawCalls=1;
return canvas;}
window.NR3D={render,resize,project:projection,canvas,available:true,visualStats};
})();
