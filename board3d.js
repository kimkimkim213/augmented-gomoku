/* Local view only. The engine always receives the original board coordinates. */
(()=>{
 'use strict';
 const svg=$('board'),wrap=svg.parentElement;
 wrap.style.position='relative';
 const pane=document.createElement('div'),toggle=document.createElement('button');
 pane.id='spatialBoard';
 pane.innerHTML='<canvas aria-label="입체 오목판"></canvas><canvas aria-hidden="true"></canvas><output></output><button type="button">시점 초기화</button>';
 toggle.type='button';toggle.id='spatialToggle';
 wrap.append(pane,toggle);
 const [ground,overlay]=pane.querySelectorAll('canvas'),readout=pane.querySelector('output');
 const style=document.createElement('style');
 style.textContent=`
 #spatialBoard,#spatialBoard canvas{position:absolute;inset:0;width:100%;height:100%}
 #spatialBoard{z-index:4;background:#f5f5f5;overflow:hidden}
 #spatialBoard canvas{pointer-events:none}
 #spatialBoard canvas:last-of-type{pointer-events:auto;touch-action:none;cursor:grab}
 #spatialBoard canvas:active{cursor:grabbing}
 #spatialBoard button,#spatialToggle,#spatialBoard output{position:absolute;z-index:5;top:9px;right:9px;background:#fff;color:#333;border:1px solid #ccc;border-radius:5px;padding:4px 9px;font:500 12px/18px system-ui;min-height:0;width:auto;box-shadow:none}
 #spatialBoard button{left:9px;right:auto}
 #spatialBoard output{top:auto;bottom:10px;left:50%;right:auto;transform:translateX(-50%);white-space:nowrap;pointer-events:none}
 #spatialBoard[hidden],#spatialToggle[hidden]{display:none!important}`;
 document.head.append(style);
 let yaw,pitch,zoom,drag,hover,frame,flat=false,active=false,renderer,requested=false;
 function reset(){yaw=-.28;pitch=.82;zoom=1;hover=null;schedule();}
 function schedule(){if(!pane.hidden&&!frame)frame=requestAnimationFrame(draw);}
 function load(){
  if(requested)return;
  requested=true;
  // Reuse the same camera and geometry across turns. Canvas also works offline.
  import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js').then(T=>{
   const gl=new T.WebGLRenderer({alpha:true,antialias:true});
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000);
   const rim=new T.MeshBasicMaterial({color:'#55565a',side:T.BackSide});
   const shape=new T.SphereGeometry(.44,32,20),materials=new Map(),pool=[];
   renderer=(stones,size,span,height)=>{
    if(gl.domElement.width!==size)gl.setSize(size,size,false);
    const r=span/2,d=100+height;
    Object.assign(camera,{left:-r,right:r,bottom:-r,top:r});
    camera.position.set(d*Math.sin(yaw)*Math.cos(pitch),height+d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(0,height,0);camera.updateProjectionMatrix();
    for(const mesh of pool)mesh.visible=false;
    stones.forEach(({x,y,h,color},i)=>{
     if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color}));
     const material=materials.get(color);
     if(!pool[i]){
      const edge=new T.Mesh(shape,rim);
      edge.scale.set(1.055,1.105,1.055);edge.position.y=-.017;
      pool[i]=new T.Mesh(shape,material);pool[i].add(edge);scene.add(pool[i]);
     }
     const mesh=pool[i];mesh.material=material;mesh.visible=true;
     mesh.position.set(x-7,h,y-7);mesh.scale.y=.68;
    });
    gl.render(scene,camera);
   };
   gl.domElement.addEventListener('webglcontextlost',()=>{renderer=null;gl.domElement.remove();schedule();});
   overlay.before(gl.domElement);schedule();
  }).catch(()=>{ /* Keep the software view on unsupported devices. */ });
 }
 function sync(){
  const s=game.s,enabled=s.columns.length===225;
  if(enabled&&!active){flat=false;reset();}
  active=enabled;
  const forced=selected||target||s.kingPending.length||s.reward||s.choice||s.blind?.[windowNet()?net.player:s.player]||(inspectionMode&&!autoInspect);
  toggle.hidden=!enabled||!!forced;
  pane.hidden=toggle.hidden||flat;
  toggle.textContent=flat?'3D 보기':'2D 보기';
  svg.style.visibility=pane.hidden?'':'hidden';
  if(pane.hidden){drag=hover=null;return;}
  inspectPoint=null;$('inspect').hidden=true;
  load();schedule();
 }
 inspectToggle.addEventListener('click',sync);
 const original=render;
 render=function(){original();sync();};
 toggle.onclick=()=>{flat=!flat;sync();};
 pane.querySelector('button').onclick=reset;
 new ResizeObserver(schedule).observe(wrap);
 let pick=()=>null;
 function draw(){
  frame=0;if(pane.hidden)return;
  const width=pane.clientWidth;
  if(!width)return;
  const size=Math.round(width*Math.min(2,devicePixelRatio)),scale=size/width;
  const [b,c]=[ground,overlay].map(canvas=>{
   if(canvas.width!==size)canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,width);return ctx;
  });
  const s=game.s,stones=[];
  for(const o of s.objects)if(o.space==='board')for(const {x,y} of game.footprint(o)){
   const color=o.side===1?'#252628':o.side===2?'#fff':o.side===3?'#999':'#808790';
   stones.push({x,y,h:.32+o.z*.64,color,o});
  }
  const a=Math.cos(yaw),u=Math.sin(yaw),v=Math.sin(pitch),w=Math.cos(pitch);
  const height=stones.reduce((h,t)=>Math.max(h,t.h),0)*.5;
  const span=Math.max(17*(Math.abs(a)+Math.abs(u)),(16*(Math.abs(a)+Math.abs(u))*v+2*height*w+1)*1.13)/zoom;
  const step=width/span;
  function project(x,y,h=0){
   const depth=(x-7)*u+(y-7)*a;
   return {X:width/2+step*((x-7)*a-(y-7)*u),Y:width/2+step*(v*depth-w*(h-height)),D:w*depth+v*h};
  }
  function path(ctx,points,color,line,fill){
   ctx.beginPath();for(const {X,Y} of points)ctx.lineTo(X,Y);
   if(fill){ctx.fillStyle=fill;ctx.fill();}
   ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();
  }
  const corners=h=>[[-.72,-.72],[14.72,-.72],[14.72,14.72],[-.72,14.72],[-.72,-.72]].map(([x,y])=>project(x,y,h));
  path(b,corners(-.2),'#aaa',1,'#d5d5d5');
  path(b,corners(0),'#aaa',1,'#fff');
  b.fillStyle='#606060';b.textAlign='center';b.textBaseline='middle';b.font='600 '+Math.max(9,step*.32)+'px system-ui';
  for(let i=0;i<15;i++){
   path(b,[project(i,0),project(i,14)],'#b8b8b8',Math.max(.8,step*.031));
   path(b,[project(0,i),project(14,i)],'#b8b8b8',Math.max(.8,step*.031));
   const col=project(i,-.43),row=project(-.43,i);
   b.fillText(String.fromCharCode(65+i),col.X,col.Y);b.fillText(i+1,row.X,row.Y);
  }
  for(const x of [3,7,11])for(const y of [3,7,11]){
   const {X,Y}=project(x,y);b.beginPath();b.arc(X,Y,step*.09,0,7);b.fill();
  }
  for(const t of stones)Object.assign(t,project(t.x,t.y,t.h));
  stones.sort((l,r)=>l.D-r.D);
  const radius=step*.44,ratio=Math.hypot(v,.68*w);
  function ellipse(ctx,t,r,fill,stroke){
   ctx.beginPath();ctx.ellipse(t.X,t.Y,r,r*ratio,0,0,7);
   if(fill){ctx.fillStyle=fill;ctx.fill();}
   if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}
  }
  if(renderer)renderer(stones,size,span,height);
  else for(const t of stones){
   ellipse(b,{X:t.X,Y:t.Y+step*.017*w},radius*1.065,'#55565a');
   ellipse(b,t,radius,t.color);
  }
  c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.max(10,step*.36)+'px system-ui';
  for(const t of stones){
   const o=t.o;
   if(o.id===s.lastPlacementId)ellipse(c,t,radius*.3,'#ffac38','#834a14');
   if(o.king||o.role||o.kind!=='normal'){
    c.fillStyle=o.side===1?'white':'#1b2735';c.fillText(o.king?'♚':o.role?'♟':o.kind==='capy'?'½':o.kind==='giant'?'◆':'•',t.X,t.Y);
   }
  }
  let slope='';
  if(s.result!==null)for(const p of [0,1]){
   const line=game.winningLine(p);if(!line)continue;
   const pts=line.map(q=>project(q.x,q.y,.32+.64*q.z));
   c.lineCap='round';
   path(c,pts,'#e9962c',Math.max(2,step*.09));
   for(const t of pts)ellipse(c,t,radius*1.06,null,'#e9962c');
   if(line[0].z!==line[1].z&&(line[0].x!==line[1].x||line[0].y!==line[1].y)){
    slope='입체 사선 · '+line.map(q=>q.z+1).join(' → ')+'층';
    pts.forEach((t,i)=>{
     const badge={X:t.X+radius*.74,Y:t.Y+radius*.68};
     ellipse(c,badge,Math.max(8,radius*.59),'#303030','#fff');
     c.fillStyle='#fff';c.fillText(line[i].z+1,badge.X,badge.Y);
    });
   }
  }
  pick=(X,Y)=>{
   for(let i=stones.length-1;i>=0;i--){
    const t=stones[i];if(Math.hypot(X-t.X,(Y-t.Y)/ratio)<=radius)return {x:t.x,y:t.y};
   }
   const right=(X-width/2)/step,depth=((Y-width/2)/step-height*w)/v;
   const x=Math.round(7+a*right+u*depth),y=Math.round(7-u*right+a*depth);
   return Gomoku.inside(x,y)?{x,y}:null;
  };
  readout.textContent=slope||(s.result!==null?'드래그 회전 · 휠 확대':'드래그 회전 · 휠 확대 · 클릭 착수');
  if(hover&&s.result===null){
   const {x,y}=hover,top=game.columnView(x,y).top,z=game.placementZ(x,y);
   const base=project(x,y),next=project(x,y,.32+(z??top?.z??0)*.64);
   path(c,[base,next],'#008979',2);
   ellipse(c,next,radius,'#19b59948',z===null?'#c24338':'#008979');
   readout.textContent=coord(hover)+' · '+(top?top.z+1+'층':'빈칸')+(z===null?' · 착수 불가':' → '+(z+1)+'층 착수');
  }
 }
 function point(e){const box=overlay.getBoundingClientRect();return pick(e.clientX-box.left,e.clientY-box.top);}
 overlay.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};overlay.setPointerCapture(e.pointerId);
 };
 overlay.onpointermove=e=>{
  if(!e.isPrimary)return;
  if(drag){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)<5&&!drag.moved)return;
   drag.moved=true;yaw=drag.yaw-dx*.009;pitch=Math.max(.24,Math.min(1.55,drag.pitch+dy*.008));hover=null;
  }else hover=point(e);
  schedule();
 };
 overlay.onpointerup=e=>{
  if(!e.isPrimary||!drag)return;
  const tap=!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5;
  drag=null;if(inspectionMode||!tap||pane.hidden||game.s.result!==null||game.s.draft)return;
  const q=point(e);if(!q)return;
  inputType=e.pointerType;hover=null;handle(q.x,q.y);schedule();
 };
 overlay.onpointercancel=()=>{drag=null;};
 overlay.onpointerleave=()=>{hover=null;schedule();};
 overlay.onwheel=e=>{e.preventDefault();zoom=Math.max(.7,Math.min(2.2,zoom*Math.exp(-e.deltaY*.001)));hover=null;schedule();};
 sync();
})();
