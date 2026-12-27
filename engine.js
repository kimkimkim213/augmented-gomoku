(function(root){
'use strict';
const CARDS=[
 ['A001','회오리','2×2를 시계 방향으로 회전. 즉시 1회, 2턴 뒤 1회 발동.',['물리','이세계']],
 ['A002','블랙홀','주변 3×3에서 매 턴 돌 1개 삭제. 대상이 없으면 소멸. 종료 시 흡수한 수만큼 상대에게 화이트홀 지급.',['천체','차원']],
 ['A003','화이트홀','상대 블랙홀이 삭제한 수만큼 5×5 빈칸에 돌을 무작위 방출.',['천체','차원']],
 ['A007','폭탄','3턴 뒤 중심과 상하좌우 폭발. 인접 폭탄 연쇄.',['기계']],
 ['A014','피스톤','돌을 선택하고 인접 빈칸을 선택해 한 칸 밀기. 강도 2.',['기계']],
 ['A019','미다스의 손','양측 다음 일반 착수 1회씩 무생물로 변경.',['생명공학','연금술']],
 ['A018','카피바라','흑과 백 양측의 연결에 모두 포함되는 돌.',['생명공학','연금술']],
 ['A020','체공','돌을 들어 올려 3턴 뒤 원위치에 착지. 겹치면 위층에 적층.',['물리','차원']],
 ['A017','기생수','발동 후 다음 일반 착수에 무작위 추가 돌 1개.',['생명공학']],
 ['A030','육목','대국 종료까지 평면 승리에 6개 필요.',[]],
 ['A081','나이트','자기 일반 돌에 L자 행마 부여. 이동은 별도 한 차례.',['체스']],
 ['A083','룩','자기 일반 돌에 직선 최대 2칸 행마 부여. 포획 불가.',['체스']],
 ['A004','중력','8턴 동안 2턴마다 행마 돌을 획득 진영의 아래로 1칸 이동. 일반 돌은 영향 없음.',['물리']],
 ['A005','반중력','중력 반대 방향으로 2턴마다 이동, 총 4회. 중력과 겹치면 무중력.',['물리']],
 ['A009','중성자별','5×5 외곽의 돌 하나를 안쪽으로 당김. 즉시 및 2·3턴 뒤 발동, 대상과 목적지 예고.',['천체','물리']],
 ['A010','대왕 돌','2×2를 차지하는 하나의 돌. 연결 판정에서 1개로 셈. 체공 불가.',[]],
 ['A012','분열','자기 대왕 돌을 원래 영역 안 무작위 두 칸의 일반 돌로 분열.',['연금술']],
 ['A013','3차원 오목','판 전체를 영구 개방. 양측 모두 위로 착수 가능. 수직·입체 사선 5목 승리.',[]],
 ['A021','요실금','버린 돌 더미 맨 앞 돌 하나를 선택한 3×3의 합법 위치에 무작위 방출.',['생명공학','겜블']],
 ['A031','유체이탈','양측의 다음 일반 착수 1회가 상대 색으로 바뀜. 기생수 추가 돌은 원래 색.',[]],
 ['A095','요로결석','즉시 및 2턴 뒤 무생물 돌을 하나씩 버린 돌 더미 맨 뒤에 삽입.',[]],
 ['A096','드라이아이스','양측 일반 착수 2회씩 5턴 뒤 사라지는 드라이아이스로 변경.',[]]
].map(([id,name,description,tags])=>({id,name,description,tags}));
const N=15,dirs=[[1,0],[0,1],[1,1],[1,-1]],orth=[[1,0],[-1,0],[0,1],[0,-1]];
const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<N&&y<N;
const clone=v=>JSON.parse(JSON.stringify(v));
class Game{
 constructor(seed=Date.now()){this.s={version:2,seed:seed>>>0||1,turn:1,player:0,nextId:1,objects:[],queue:[],events:[],hands:[[],[]],parasite:[0,0],counts:[0,0],tags:{},six:null,columns:[],ghost:null,result:null,draft:null,kingsStarted:false,kingLost:[false,false],kingPending:[],log:[],stats:Object.fromEntries(CARDS.map(c=>[c.id,{offered:0,selected:0,used:0}]))};this.init?.();}
 random(){let x=this.s.seed;x^=x<<13;x^=x>>>17;x^=x<<5;this.s.seed=x>>>0;return this.s.seed/4294967296;}
 pick(a){return a[Math.floor(this.random()*a.length)];}
 log(t){this.s.log.push({turn:this.s.turn,text:t});}
 footprint(o,x=o.x,y=o.y){return o.kind==='giant'?[{x,y},{x:x+1,y},{x,y:y+1},{x:x+1,y:y+1}]:[{x,y}];}
 at(x,y,z=0){return this.s.objects.find(o=>o.space==='board'&&o.z===z&&this.footprint(o).some(q=>q.x===x&&q.y===y));}
 empty(){const a=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!this.at(x,y))a.push({x,y});return a;}
 stone(x,y,owner=this.s.player,kind='normal',z=0){const o={id:this.s.nextId++,x,y,z,owner,kind,side:kind==='capy'?3:['normal','giant'].includes(kind)?1<<owner:0,space:'board',role:null};if(kind==='ice')o.expires=this.s.turn+3;this.s.objects.push(o);return o;}
 resistance(o){return ['hole','neutron'].includes(o.kind)?Infinity:o.role?0:['inert','ice','giant','bomb'].includes(o.kind)?2:1;}
 eligibleStone(o){return o&&['normal','capy','inert','ice'].includes(o.kind);}
 isMushroomLarge(o){return o?.kind==='giant'&&!o.shape&&o.cells?.length===2&&o.cells.every(c=>c[0]===0)&&o.cells.some(c=>c[1]===0)&&o.cells.some(c=>Math.abs(c[1])===1);}
 columnArea(x,y){return [{x,y},{x:x+1,y},{x,y:y+1},{x:x+1,y:y+1}];}
 canOpenArea(x,y){const cells=this.columnArea(x,y);return cells.every(q=>inside(q.x,q.y))&&cells.some(q=>!this.columnOpen(q.x,q.y));}
 columnOpen(x,y){return this.s.columns.some(q=>q.x===x&&q.y===y);}
 placementZ(x,y,kind='normal'){const shape={kind,x,y},cs=this.footprint(shape);if(cs.some(q=>!inside(q.x,q.y)))return null;const heights=cs.map(q=>{const a=this.s.objects.filter(o=>o.space==='board'&&this.footprint(o).some(t=>t.x===q.x&&t.y===q.y));return a.length?Math.max(...a.map(o=>o.z))+1:0;});if(heights.every(z=>z===0))return 0;if(!['normal','giant','capy','inert','ice'].includes(kind)||cs.some(q=>!this.columnOpen(q.x,q.y)))return null;if(!heights.every(z=>z===heights[0]))return null;const z=heights[0];return cs.every(q=>this.eligibleStone(this.at(q.x,q.y,z-1))||this.at(q.x,q.y,z-1)?.kind==='giant')?z:null;}
 canShift(o,x,y){return o&&o.space==='board'&&this.footprint(o,x,y).every(q=>inside(q.x,q.y)&&(!this.at(q.x,q.y,o.z)||this.at(q.x,q.y,o.z).id===o.id));}
 pushable(o){return o&&o.space==='board'&&this.resistance(o)<=2;}
 zeroGravity(){return this.s.zeroGravityUntil!==undefined?this.s.turn<this.s.zeroGravityUntil:this.s.events.some(e=>e.type==='gravity')&&this.s.events.some(e=>e.type==='anti');}
 // Whitehole takes the eligible FIFO prefix, but assigns its stones to the chosen
 // anchors uniformly among legal arrangements. Validation never advances the RNG.
 whiteCount(p=this.s.player){return this.s.whiteCredits?.[p]||0;}
 whiteSites(center){
  return this.whiteCount()&&!this.zeroGravity()?this.releaseSites(center,{kind:'normal'},2):[];
 }
 placementKind(p=this.s.player){
  const rule=this.s.forcedPlacement;
  return rule?.left[p]>0?rule.kind:'normal';
 }
 releaseSites(center,o=this.s.queue[0],radius=1){if(!o||!center||!inside(center.x,center.y))return [];const a=[];for(let y=Math.max(0,center.y-radius);y<=Math.min(14,center.y+radius);y++)for(let x=Math.max(0,center.x-radius);x<=Math.min(14,center.x+radius);x++)if(this.footprint(o,x,y).every(q=>inside(q.x,q.y)&&Math.abs(q.x-center.x)<=radius&&Math.abs(q.y-center.y)<=radius&&!this.at(q.x,q.y)))a.push({x,y});return a;}
 canUse(id,p=this.s.player){
 const s=this.s,es=this.empty();
 if(id==='A003')return !this.zeroGravity()&&this.whiteCount(p)>0&&es.length>0;
 if(id==='A021')return s.queue.length>0&&Array.from({length:225},(_,i)=>({x:i%15,y:Math.floor(i/15)})).some(q=>this.releaseSites(q).length);
 if(id==='A030')return !s.six;
 if(id==='A031')return !s.ghost;
 if(id==='A004')return s.events.some(e=>e.type==='gravity')||s.objects.some(o=>o.space==='board'&&o.z===0&&this.resistance(o)===0);
 if(id==='A005')return s.events.some(e=>e.type==='anti'||e.type==='gravity'&&e.owner!==p);
 if(id==='A095')return true;
 if(id==='A012')return s.objects.some(o=>o.space==='board'&&o.kind==='giant'&&o.owner===p);
 if(id==='A013')return s.columns.length<225;
 if(id==='A010')return Array.from({length:196},(_,i)=>({x:i%14,y:Math.floor(i/14)})).some(q=>this.placementZ(q.x,q.y,'giant')!==null);
 if(id==='A020')return s.objects.some(o=>o.space==='board'&&this.eligibleStone(o));
 if(['A081','A083'].includes(id))return s.objects.some(o=>this.canRole(o,p));
 if(id==='A014')return s.objects.some(o=>this.pushable(o)&&orth.some(([dx,dy])=>this.canShift(o,o.x+dx,o.y+dy)));
 if(id==='A001')return this.hasVortexSpace();
 if(id==='A019'||id==='A096')return !s.forcedPlacement;
 if(id==='A018')return Array.from({length:225},(_,i)=>this.placementZ(i%15,Math.floor(i/15),'capy')).some(z=>z!==null);
 return es.length>0;
 }
 grant(id,p=this.s.player){const c=CARDS.find(c=>c.id===id);if(!c)throw Error('Unknown card');if(id==='A017'&&this.s.ruleset==='leaky')this.s.parasite[p]++;else this.s.hands[p].push(id);}
 acquire(id,p=this.s.player){this.grant(id,p);this.log(`${p===0?'흑':'백'}: ${CARDS.find(c=>c.id===id).name} 획득`);}
 fail(t){return {ok:false,error:t};}
 available(id,p=this.s.player){return id!=='A003'&&!this.s.hands[p].includes(id)&&this.canUse(id,p);}
 vortexFree(x,y){return inside(x,y)&&inside(x+1,y+1)&&!this.s.events.some(e=>e.type==='vortex'&&Math.abs(e.x-x)<2&&Math.abs(e.y-y)<2);}
 hasVortexSpace(){for(let y=0;y<14;y++)for(let x=0;x<14;x++)if(this.vortexFree(x,y))return true;return false;}
 canRole(o,p){return o&&o.space==='board'&&o.z===0&&o.kind==='normal'&&o.owner===p&&o.side===(1<<p)&&!o.role&&!o.king;}
 choices(p){const pool=CARDS.filter(c=>this.available(c.id,p)),a=[];while(pool.length&&a.length<3){const w=pool.map(c=>c.weight);let r=this.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<w.length-1&&r>=w[i])r-=w[i++];const c=pool.splice(i,1)[0];a.push(c.id);this.s.stats[c.id].offered++;}return a;}
 startDraft({opening=false,recipient=null}={}){if(!opening&&recipient===null)this.s.counts=this.s.counts.map(n=>n-3);this.s.draft={...(opening?{opening:true}:{}),offers:[0,1].map(p=>recipient===null||recipient===p?this.choices(p):[]),chosen:[null,null]};for(let p=0;p<2;p++)if(!this.s.draft.offers[p].length)this.s.draft.chosen[p]='skip';this.log(recipient===null?'공동 드래프트: 각자 비공개 선택':'반란 오목 · '+(recipient?'백':'흑')+' 단독 드래프트');this.resolveDraft();}
 choose(p,id){const d=this.s.draft;if(!d||d.chosen[p]!==null||!d.offers[p].includes(id))return this.fail('선택할 수 없는 카드입니다.');d.chosen[p]=id;this.resolveDraft();return {ok:true};}
 resolveDraft(){const d=this.s.draft;if(!d||d.chosen.some(x=>x===null))return;for(let p=0;p<2;p++)if(d.chosen[p]!=='skip'){this.s.stats[d.chosen[p]].selected++;this.acquire(d.chosen[p],p);}this.applyLifeChanges(d);this.s.draft=null;if(!d.opening)this.advance();}
 winningLine(p){
  const spatial=this.s.columns.length===N*N;
  const axes=dirs.map(([x,y])=>[x,y,0]);
  axes.push([0,0,1]);
  if(spatial)for(const [x,y] of dirs)axes.push([x,y,1],[x,y,-1]);
  const cells=new Map();
  const key=(x,y,z)=>x+','+y+','+z;
  for(const o of this.s.objects){
   if(o.space!=='board'||!(o.side&(1<<p)))continue;
   for(const {x,y} of this.footprint(o))cells.set(key(x,y,o.z),{x,y,z:o.z,id:o.id});
  }
  for(const {x,y,z} of cells.values())for(const [dx,dy,dz] of axes){
   if(!dz&&z!==0&&!spatial)continue;
   if(cells.has(key(x-dx,y-dy,z-dz)))continue;
   const need=!dz&&this.s.six?6:5;
   const line=[],ids=new Set();
   for(let i=0;;i++){
    const cell=cells.get(key(x+i*dx,y+i*dy,z+i*dz));
    if(!cell)break;
    line.push(cell);ids.add(cell.id);
    if(ids.size>=need)return line;
   }
  }
  return null;
 }
 hasWinningLine(p){return !!this.winningLine(p);}
 victory(){const winners=[0,1].filter(p=>this.hasWinningLine(p));if(winners.length){this.s.result=winners.length===2?'draw':winners[0];this.log(winners.length===2?'동시 승리 → 무승부':(winners[0]===0?'흑':'백')+' 승리');}return this.s.result!==null;}
 remove(o){if(!o)return;if(o.king){const p=o.owner;this.s.kingLost[p]=true;for(const a of [...this.s.objects,...this.s.queue])if(a.owner===p){a.role=null;delete a.rebuild;}this.log(`${p===0?'흑':'백'} 킹 상실 · 기존 행마 해제`);}this.s.objects=this.s.objects.filter(a=>a.id!==o.id);this.s.queue=this.s.queue.filter(a=>a.id!==o.id);this.s.events=this.s.events.filter(e=>e.object!==o.id);}
 absorb(o){if(o.king)this.remove(o);else{this.s.objects=this.s.objects.filter(a=>a.id!==o.id);o.space='queue';o.source='blackhole';this.s.queue.push(o);}this.log('블랙홀 흡수 → 버린 돌 더미');}
 fall(){for(const o of this.s.objects.filter(o=>o.space==='board').sort((a,b)=>a.z-b.z)){while(o.z>0&&this.footprint(o).every(q=>!this.at(q.x,q.y,o.z-1)))o.z--;}}
 kings(){const s=this.s;if(!s.kingsStarted&&[0,1].every(p=>s.objects.some(o=>o.space==='board'&&o.z===0&&o.owner===p&&o.role&&!o.king)))s.kingsStarted=true;if(!s.kingsStarted)return;for(let p=0;p<2;p++){if(s.objects.some(o=>o.owner===p&&o.king))continue;const ready=!s.kingLost[p]||s.objects.filter(o=>o.space==='board'&&o.z===0&&o.owner===p&&o.role&&o.rebuild).length>=2;if(ready&&s.objects.some(o=>this.canRole(o,p))&&!s.kingPending.includes(p))s.kingPending.push(p);}}
 setKing(p,id){if(!this.s.kingPending.includes(p))return this.fail('킹 지정 차례가 아닙니다.');const o=this.s.objects.find(o=>o.id===id);if(!this.canRole(o,p))return this.fail('해당 진영의 지상 일반 돌을 선택하세요.');o.king=true;this.s.kingPending=this.s.kingPending.filter(x=>x!==p);this.s.kingLost[p]=false;this.log(`${p===0?'흑':'백'} 킹 지정`);this.autoPass();return {ok:true};}
 explode(o,seen=new Set(),remains=[]){if(!o||seen.has(o.id))return;const outer=seen.size===0;seen.add(o.id);const targets=orth.map(([dx,dy])=>this.at(o.x+dx,o.y+dy)).filter(Boolean);this.remove(o);for(const t of targets){if(seen.has(t.id))continue;if(t.kind==='bomb')this.explode(t,seen,remains);else{seen.add(t.id);if(t.kind==='giant'&&!this.isMushroomLarge(t))remains.push({cells:this.footprint(t),owner:t.owner,side:t.side,z:t.z});this.remove(t);}}if(outer)for(const r of remains){const cs=r.cells.filter(q=>!this.at(q.x,q.y,r.z));if(cs.length){const q=this.pick(cs),n=this.stone(q.x,q.y,r.owner,'normal',r.z);n.side=r.side;}}this.log('폭발 → 중심 및 인접 네 칸 제거');}
 preview(e){const h=this.s.objects.find(o=>o.id===e.object);if(!h)return;const targets=this.s.objects.filter(o=>o.space==='board'&&o.z===0&&this.eligibleStone(o)&&Math.abs(o.x-h.x)<=1&&Math.abs(o.y-h.y)<=1);e.target=targets.length?this.pick(targets).id:null;}
 rotationPlan(e){const all=this.s.objects.filter(o=>o.space==='board'&&o.z===0&&o.x>=e.x&&o.x<=e.x+1&&o.y>=e.y&&o.y<=e.y+1);const plan=all.map(o=>({o,x:e.x+1-(o.y-e.y),y:e.y+o.x-e.x}));let moves=plan.filter(m=>this.resistance(m.o)<=1),again=true;while(again){const old=moves.length;moves=moves.filter(m=>{const t=this.at(m.x,m.y);return !t||moves.some(n=>n.o.id===t.id);});again=old!==moves.length;}return plan.map(m=>({...m,allowed:moves.includes(m)}));}
 rotate(e){const moves=this.rotationPlan(e).filter(m=>m.allowed);for(const m of moves){m.o.x=m.x;m.o.y=m.y;}this.log(`회오리 · ${moves.length}개 이동`);}

 gravityPlan(e){const all=this.s.objects.filter(o=>o.space==='board'&&o.z===0&&this.resistance(o)===0);let moves=all.map(o=>({o,x:o.x,y:o.y+e.dy})).filter(m=>inside(m.x,m.y));let changed=true;while(changed){const n=moves.length;moves=moves.filter(m=>{const t=this.at(m.x,m.y);return !t||moves.some(a=>a.o.id===t.id);});changed=n!==moves.length;}return moves;}
 neutronSites(h){return this.s.objects.filter(o=>o.space==='board'&&o.z===0&&['normal','capy'].includes(o.kind)&&this.resistance(o)<=1&&Math.max(Math.abs(o.x-h.x),Math.abs(o.y-h.y))===2).map(o=>({o,x:o.x+Math.sign(h.x-o.x),y:o.y+Math.sign(h.y-o.y)})).filter(m=>!this.at(m.x,m.y));}
 previewNeutron(e){const h=this.s.objects.find(o=>o.id===e.object),a=h?this.neutronSites(h):[],m=a.length?this.pick(a):null;e.target=m?.o.id??null;e.to=m?{x:m.x,y:m.y}:null;}
 waveBegin(){const s=this.s,zero=this.zeroGravity();
  // Expiration is independent of the space occupied by an object.
  for(const o of [...s.objects,...s.queue])if(o.expires!==undefined&&o.expires<=s.turn){this.remove(o);this.log('드라이아이스 휘발');}
  for(const e of [...s.events]){if(!s.events.includes(e)||e.due>s.turn)continue;
   if(e.type==='kidney'){const o=this.stone(0,0,e.owner,'inert');s.objects=s.objects.filter(a=>a.id!==o.id);o.space='queue';o.source='kidney';s.queue.push(o);e.remaining--;e.due++;this.log('요로결석 → 버린 돌 더미 맨 뒤 삽입');}
   if(e.type==='neutron'){const h=s.objects.find(o=>o.id===e.object),m=h&&this.neutronSites(h).find(m=>m.o.id===e.target&&m.x===e.to?.x&&m.y===e.to?.y);if(m&&!zero){m.o.x=m.x;m.o.y=m.y;this.log('중성자별 인력');}else this.log('중성자별 → 예고 이동 실패');e.remaining--;e.due++;if(e.remaining)this.previewNeutron(e);else this.remove(h);}
   if(['gravity','anti'].includes(e.type)){if(!zero){const moves=this.gravityPlan(e);for(const m of moves){m.o.x=m.x;m.o.y=m.y;}this.log((e.type==='gravity'?'중력':'반중력')+' → '+moves.length+'개 이동');}else this.log('무중력 → 이동 회차 소모');e.remaining--;e.due+=2;}
   if(e.remaining===0)s.events=s.events.filter(a=>a!==e);
  }
  return zero;
 }
 begin(){const s=this.s,zero=this.waveBegin();for(const e of [...s.events]){if(!s.events.includes(e)||e.due>s.turn)continue;if(e.type==='bomb')this.explode(s.objects.find(o=>o.id===e.object));if(e.type==='vortex'){this.rotate(e);e.remaining--;e.due+=2;if(!e.remaining)s.events=s.events.filter(a=>a!==e);}if(e.type==='hole'){const h=s.objects.find(o=>o.id===e.object),o=s.objects.find(o=>o.id===e.target);if(!zero&&h&&o&&o.space==='board'&&o.z===0&&Math.abs(o.x-h.x)<=1&&Math.abs(o.y-h.y)<=1)this.absorb(o);else this.log('블랙홀 · 예고 대상 무효, 회차 소모');e.remaining--;e.due++;if(!e.remaining)this.remove(h);else this.preview(e);}if(e.type==='air'){const o=s.objects.find(o=>o.id===e.object);if(!o){s.events=s.events.filter(a=>a!==e);continue;}const base=this.at(o.x,o.y);if(base?.kind==='hole'){if(!zero){this.absorb(o);s.events=s.events.filter(a=>a!==e);}else e.due++;}else if(base&&!this.eligibleStone(base)&&base.kind!=='giant'){e.due++;}else{o.space='board';o.z=base?Math.max(...s.objects.filter(a=>a.id!==o.id&&a.space==='board'&&this.footprint(a).some(q=>q.x===o.x&&q.y===o.y)).map(a=>a.z))+1:0;s.events=s.events.filter(a=>a!==e);this.log('체공 돌 착지');}}}this.fall();if(!this.victory())this.kings();}
 finish(sixCreated=false){const s=this.s;this.fall();if(this.victory())return;this.kings();this.ageHand();if(s.ruleset==='rebellion')return this.finishRebellion();s.counts[s.player]++;if(s.counts.every(n=>n>=3))this.startDraft();else this.advance();}
 advance(){if(this.s.result!==null)return;this.s.player=1-this.s.player;this.s.turn++;this.begin();this.autoPass();}
 legalMove(o,x,y,p=this.s.player){if(!o||o.owner!==p||!o.role||o.space!=='board'||o.z!==0||!inside(x,y)||this.at(x,y))return false;const dx=x-o.x,dy=y-o.y;if(o.role==='knight')return Math.abs(dx)*Math.abs(dy)===2;const distance=Math.abs(dx+dy);if((dx===0)===(dy===0)||distance>4)return false;for(let i=1;i<distance;i++)if(this.at(o.x+Math.sign(dx)*i,o.y+Math.sign(dy)*i))return false;return true;}
 hasAction(p){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(this.placementZ(x,y)!==null)return true;return this.s.hands[p].some(id=>this.canUse(id,p))||this.s.objects.some(o=>o.owner===p&&o.role&&Array.from({length:225},(_,i)=>({x:i%15,y:Math.floor(i/15)})).some(q=>this.legalMove(o,q.x,q.y,p)));}
 autoPass(){const s=this.s;if(s.result!==null||s.draft||s.kingPending.length)return;if(!this.hasAction(s.player)){if(!this.hasAction(1-s.player)){s.result='draw';this.log('양측 합법 행동 없음 · 무승부');}else{this.log('합법 행동 없음 · 자동 패스');this.finish();}}}
 act(a){const s=this.s;if(s.result!==null||s.draft||s.kingPending.length)return this.fail('드래프트 또는 킹 지정을 먼저 마치세요.');const p=s.player,o=s.objects.find(o=>o.id===a.target);let sixCreated=false;
 if(a.type==='place'){const z=this.placementZ(a.x,a.y);if(z===null)return this.fail('착수할 수 없는 위치입니다.');const kind=this.placementKind(p),placed=this.stone(a.x,a.y,p,kind,z);s.lastPlacementId=placed.id;if(kind==='normal'&&s.ghost?.[p]){placed.side=1<<(1-p);s.ghost[p]=0;if(s.ghost.every(n=>n===0))s.ghost=null;}this.log(`${p===0?'흑':'백'} 착수 · ${a.x+1},${a.y+1}`);if(s.parasite[p]){s.parasite[p]--;if(s.ruleset==='leaky')s.stats.A017.used++;const empty=this.empty();if(empty.length){const q=this.pick(empty);this.stone(q.x,q.y,p,kind);this.log('기생수 · 추가 착수');}}
  if(kind!=='normal'){
   const left=s.forcedPlacement.left;
   left[p]--;
   if(!left[0]&&!left[1])delete s.forcedPlacement;
  }
 }
 else if(a.type==='move'){if(!this.legalMove(o,a.x,a.y))return this.fail('행마할 수 없는 위치입니다.');o.x=a.x;o.y=a.y;this.log('체스 행마');}
 else if(a.type==='card'){const id=a.id;if(!s.hands[p].includes(id))return this.fail('보유하지 않은 카드입니다.');
 if(id==='A019'||id==='A096'){
  const ice=id==='A096';
  s.forcedPlacement={kind:ice?'ice':'inert',left:ice?[2,2]:[1,1]};
 }
 else if(['A018','A007','A002','A009','A010'].includes(id)){const kind={A018:'capy',A007:'bomb',A002:'hole',A009:'neutron',A010:'giant'}[id],z=this.placementZ(a.x,a.y,kind);if(z===null)return this.fail('전체 영역이 비어 있거나 같은 높이로 개방되어야 합니다.');const q=this.stone(a.x,a.y,p,kind,z);if(id==='A009'){const e={type:'neutron',object:q.id,due:s.turn,remaining:3,activateNow:true};this.previewNeutron(e);s.events.push(e);}if(id==='A007')s.events.push({type:'bomb',object:q.id,due:s.turn+3});if(id==='A002'){const e={type:'hole',object:q.id,due:s.turn,activateNow:true};this.preview(e);s.events.push(e);}}
 else if(id==='A001'){if(!this.vortexFree(a.x,a.y))return this.fail('판 안의 겹치지 않는 2×2 영역을 선택하세요.');s.events.push({type:'vortex',x:a.x,y:a.y,due:s.turn,remaining:2,activateNow:true});}
 else if(['A004','A005'].includes(id)){if(!this.canUse(id,p))return this.fail('현재 중력 조건을 충족하지 않습니다.');const type=id==='A004'?'gravity':'anti',active=s.events.find(e=>e.type===type),entry=s.gravityEntry&&s.turn<s.gravityEntry.until?s.gravityEntry:null,overlap=this.zeroGravity()||s.events.some(e=>['gravity','anti'].includes(e.type)&&e.type!==type)||entry&&entry.type!==type,until=s.turn+8;if(active){active.reapplied=true;s.gravityEntry={type,until};}else{s.events.push({type,owner:p,dy:id==='A004'?1:-1,due:s.turn+2,remaining:4});if(entry)s.gravityEntry={...entry,until};}if(overlap)s.zeroGravityUntil=until;}
 else if(id==='A095'){s.events.push({type:'kidney',owner:p,due:s.turn,remaining:2,activateNow:true});}
 else if(id==='A017')s.parasite[p]++;
 else if(id==='A031'){if(s.ghost)return this.fail('유체이탈 효과가 이미 활성화되어 있습니다.');s.ghost=[1,1];}
 else if(id==='A013'){
  if(!this.canUse(id,p))return this.fail('이미 판 전체에 돌을 쌓을 수 있습니다.');
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!this.columnOpen(x,y))s.columns.push({x,y,openedTurn:s.turn});
 }
 else if(id==='A012'){if(!o||o.space!=='board'||o.kind!=='giant'||o.owner!==p)return this.fail('자기 대왕 돌을 선택하세요.');const cs=this.footprint(o),chosen=[];while(chosen.length<(this.isMushroomLarge(o)?1:2))chosen.push(cs.splice(Math.floor(this.random()*cs.length),1)[0]);this.remove(o);for(const q of chosen){const n=this.stone(q.x,q.y,o.owner,'normal',o.z);n.side=o.side;}}
 else if(id==='A021'){const sites=this.releaseSites(a);if(!sites.length)return this.fail('버린 돌 더미 맨 앞 돌을 방출할 공간이 없습니다.');const q=this.pick(sites),t=s.queue.shift();Object.assign(t,{space:'board',x:q.x,y:q.y,z:0});s.objects.push(t);}
 else if(id==='A030'){if(s.six)return this.fail('육목이 이미 활성화되어 있습니다.');s.six=true;}
 else if(id==='A020'){if(!o||o.space!=='board'||!this.eligibleStone(o))return this.fail('체공시킬 돌을 선택하세요.');o.space='air';s.events.push({type:'air',object:o.id,due:s.turn+3});}
 else if(id==='A014'){if(!this.pushable(o)||Math.abs(o.x-a.x)+Math.abs(o.y-a.y)!==1||!this.canShift(o,a.x,a.y))return this.fail('대상에서 상하좌우 한 칸의 빈칸을 선택하세요.');o.x=a.x;o.y=a.y;}
 else if(['A081','A083'].includes(id)){if(!this.canRole(o,p))return this.fail('자기 진영의 지상 일반 돌에 부여하세요.');o.role=id==='A081'?'knight':'rook';o.rebuild=!!s.kingLost[p];}
 else return this.fail('지원하지 않는 카드입니다.');
 s.hands[p].splice(s.hands[p].indexOf(id),1);if(s.life)delete s.life[p][id];s.stats[id].used++;this.log(`${p===0?'흑':'백'}: ${CARDS.find(c=>c.id===id).name} 사용`);
 }else return this.fail('알 수 없는 행동입니다.');this.finish(sixCreated);return {ok:true};}
}
const api={Game,CARDS,N,inside,clone};if(typeof module!=='undefined'){module.exports=api;require('./advanced.js')(api,require('./catalog.js'));require('./update-one.js')(api);require('./modes.js')(api);}root.Gomoku=api;
})(typeof globalThis!=='undefined'?globalThis:window);
