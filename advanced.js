(function(root,factory){if(typeof module!=='undefined')module.exports=factory;else factory(root.Gomoku,root.AugmentCatalog);})(globalThis,function(api,catalog){
'use strict';
const {Game,CARDS,inside,clone}=api,P=Game.prototype;
const old={};for(const k of ['act','grant','canUse','available','choices','finish','remove','footprint','placementZ','explode','resolveDraft','choose','preview','rotationPlan'])old[k]=P[k];
const orth=[[1,0],[0,1],[-1,0],[0,-1]],shapes={I:[[0,0],[1,0],[2,0],[3,0]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[1,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]};
const full=catalog.filter(c=>!c.system).map(c=>({...c,tags:c.tags.filter(t=>t!=='태그 없음')}));CARDS.splice(0,CARDS.length,...full);
for(const c of CARDS){
 if(c.id==='A034')c.name='밑장빼기';
 if(c.id==='A013'||c.id==='A030'){
  c.tags=['룰 카드',...c.tags];
  c.name=c.id==='A013'?'3차원 오목':'육목';
  c.description=c.rules=c.id==='A013'?'대국이 끝날 때까지 판 전체에서 양쪽 모두 돌을 쌓을 수 있습니다.':'대국이 끝날 때까지 평면 승리에 같은 색 돌 6개가 필요합니다.';
  c.details='수직과 3차원 오목의 입체 사선은 5목입니다.';
 }
 if(c.id==='A025'){
  c.tags=['룰 카드',...c.tags];
  c.description=c.rules='대국이 끝날 때까지 양쪽 모두 상하좌우가 막힌 돌 무리를 포획합니다.';
 }
 if(c.id==='A019')c.name='미다스의 손';
 if(c.id==='A022')c.name='외눈박이';
 if(c.id==='A031')c.name='유체이탈';
 for(const field of ['description','rules','details'])if(c[field])c[field]=c[field].replaceAll('다래끼','외눈박이').replaceAll('고스트 오목왕','유체이탈').replace(/(?:(?:공통|공유) *)?큐/g,'버린 돌 더미');
}
// The imported planning catalog is a source snapshot; expose current timing in live rules.
const immediateRules={
 A001:['설치t→준비1턴→t+2/t+4 시작2회','설치t 즉시→t+2 시작 총2회'],
 A002:['설치t 즉시흡수없음·t+1 준비·t+2/t+3/t+4 시작흡수','설치 즉시, 이후 매 턴 대상이 없을 때까지 삭제'],
 A009:['준비1턴·t+2/t+3/t+4시작총3회','설치t 즉시·t+2/t+3 시작 총3회'],
 A095:['사용다음턴시작t+1/t+2','사용 즉시 및 t+2 시작']
};
for(const c of CARDS){
 if(immediateRules[c.id]){const [before,after]=immediateRules[c.id];c.rules=c.rules.replace(before,after);c.description+=' · 첫 발동 즉시';}
 if(c.id==='A016')c.description=c.description.replace('준비1턴후매턴1칸','변환 즉시 1칸, 상대 행동 이후 매턴 1칸');
}
for(const [id,description,rules] of [
 ['A002','주변 3×3에서 매 턴 돌 하나를 삭제합니다.','설치 즉시 시작하고 대상이 없으면 소멸합니다. 종료 시 상대가 흡수한 돌 수만큼 화이트홀로 방출할 수 있습니다.'],
 ['A003','상대 블랙홀이 삭제한 수만큼 5×5 빈칸에 돌을 무작위로 방출합니다.','무생물·드라이아이스 각 30%, 카피바라 20%, 불발탄·변온동물 각 10%. 카피바라와 변온동물은 방출당 각각 최대 1개이며 이후 해당 확률은 무생물과 드라이아이스에 반씩 더합니다.'],
 ['A019','양측의 다음 일반 착수를 1회씩 무생물로 바꿉니다.','턴 무소모. 기생수에도 적용되며 드라이아이스와 중첩되지 않습니다.'],
 ['A096','양측의 다음 일반 착수를 2회씩 드라이아이스로 바꿉니다.','턴 무소모. 각 돌은 5턴 뒤 사라지며 무생물과 중첩되지 않습니다.']
])Object.assign(CARDS.find(c=>c.id===id),{description,rules,details:rules});
api.SYSTEMS=catalog.filter(c=>c.system);api.TEST_POOL=['A001','A002','A003','A007','A014','A019','A018','A020','A017','A030','A081','A083'];
P.init=function(){const s=this.s;for(const [k,v] of Object.entries({version:3,mode:'full',mines:[],links:[],snakes:[],blind:[null,null],poker:[0,0],hidden:[[],[]],rerolls:[0,0],shapes:[[],[]],upgraded:[0,0],redHand:[0,0],go:null,choice:null,reward:null,trace:[]}))if(s[k]===undefined)s[k]=clone(v);for(const c of CARDS)if(!s.stats[c.id])s.stats[c.id]={offered:0,selected:0,used:0};this.history ||= [];this.undoPoints ||= new Set();return s;};
P.footprint=function(o,x=o.x,y=o.y){return o.cells?o.cells.map(([dx,dy])=>({x:x+dx,y:y+dy})):old.footprint.call(this,o,x,y);};
// Stable rotation frames; x/y remain the serialized frame origin, not its visual center.
P.representativePoint=function(o){const p=o.shape?this.shapePivot(o.shape):o.cells?{x:(Math.min(...o.cells.map(c=>c[0]))+Math.max(...o.cells.map(c=>c[0])))/2,y:(Math.min(...o.cells.map(c=>c[1]))+Math.max(...o.cells.map(c=>c[1])))/2}:o.kind==='giant'?{x:.5,y:.5}:{x:0,y:0};return {x:o.x+p.x,y:o.y+p.y};};
P.shapePivot=function(shape){return shape==='I'?{x:1.5,y:.5}:shape==='O'?{x:.5,y:.5}:{x:1,y:1};};
P.shapeCells=function(shape,rotation=0){let a=clone(shapes[shape]||shapes.O),p=this.shapePivot(shape);for(let r=0;r<((rotation%4)+4)%4;r++)a=a.map(([x,y])=>[p.x-(y-p.y),p.y+(x-p.x)]);return a;};
P.placementGeometry=function(kind,point,shape,rotation=0){const offset=kind==='giant'?{x:.5,y:.5}:kind==='tetromino'?this.shapePivot(shape):{x:0,y:0};const x=Math.round(point.x-offset.x)+0,y=Math.round(point.y-offset.y)+0,localCells=kind==='tetromino'?this.shapeCells(shape,rotation):kind==='giant'?this.footprint({kind:'giant',x:0,y:0}).map(q=>[q.x,q.y]):[[0,0]];const occupiedCells=localCells.map(([dx,dy])=>({x:x+dx,y:y+dy}));return {x,y,pivot:{x:x+offset.x,y:y+offset.y},localCells,rotation,occupiedCells,visualBounds:{left:Math.min(...occupiedCells.map(q=>q.x))-.45,right:Math.max(...occupiedCells.map(q=>q.x))+.45,top:Math.min(...occupiedCells.map(q=>q.y))-.45,bottom:Math.max(...occupiedCells.map(q=>q.y))+.45}};};
// Public rendering projection. Never copy owner, hidden hands, mines or private metadata.
P.columnView=function(x,y,viewer=this.s.player){const b=this.s.blind?.[viewer];if(b&&(b.side==='left'?x<=7:x>=8))return {x,y,hidden:true,layers:[]};const layers=this.s.objects.filter(o=>['board','air'].includes(o.space)&&this.footprint(o).some(q=>q.x===x&&q.y===y)).sort((a,b)=>a.z-b.z).map(o=>({id:o.id,x,y,z:o.z,space:o.space,side:o.side,kind:o.kind,shape:o.shape,role:o.role,king:!!o.king,red:!!o.red,remaining:o.expires===undefined?undefined:Math.max(0,o.expires-this.s.turn),occupiedCells:this.footprint(o)}));const board=layers.filter(o=>o.space==='board'),winning=new Set();for(const p of [1,2]){let run=[];for(const o of board){if(!(o.side&p)||run.length&&o.z!==run.at(-1).z+1)run=[];if(o.side&p)run.push(o);if(run.length>=5)for(const t of run)winning.add(t.z);}}return {x,y,hidden:false,layers,top:board.at(-1)||null,winningZ:[...winning]};};
P.shapeZ=function(x,y,cells){const cs=cells.map(([dx,dy])=>({x:x+dx,y:y+dy}));if(cs.some(q=>!inside(q.x,q.y)))return null;const hs=cs.map(q=>{const os=this.s.objects.filter(o=>o.space==='board'&&this.footprint(o).some(c=>c.x===q.x&&c.y===q.y));return os.length?Math.max(...os.map(o=>o.z))+1:0;});if(hs.every(z=>z===0))return 0;if(!hs.every(z=>z===hs[0])||cs.some(q=>!this.columnOpen(q.x,q.y)))return null;return cs.every(q=>{const b=this.at(q.x,q.y,hs[0]-1);return b&&(this.eligibleStone(b)||b.kind==='giant');})?hs[0]:null;};
P.basePlacementZ=function(x,y,kind='normal'){const s=this.init();if(kind==='normal'&&s.links.some(l=>l.type==='teleport'&&l.ends[0].x===x&&l.ends[0].y===y)){const l=s.links.find(l=>l.type==='teleport'&&l.ends[0].x===x&&l.ends[0].y===y);return l.ends.every(q=>!this.at(q.x,q.y))?0:null;}return old.placementZ.call(this,x,y,kind);};
P.placementZ=function(x,y,kind='normal'){
 const z=this.basePlacementZ(x,y,kind),s=this.s;
 if(z===null||kind!=='normal'||this.placementKind()!=='normal'||!s.ghost?.[s.player])return z;
 const ground=s.objects.filter(o=>o.space==='board'&&o.z===0);
 if(!ground.length)return z;
 for(const o of ground)for(const q of this.footprint(o))if(Math.max(Math.abs(q.x-x),Math.abs(q.y-y))<=1)return z;
 for(const o of ground)for(const q of this.footprint(o))for(let j=q.y-1;j<=q.y+1;j++)for(let i=q.x-1;i<=q.x+1;i++)if(inside(i,j)&&this.basePlacementZ(i,j)!==null)return null;
 return z;
};
P.resistance=function(o,channel='move'){if(!o)return Infinity;if(channel==='teleport')return o.kind==='giant'?2:0;if(channel==='stack')return ['hole','neutron','bomb','snake'].includes(o.kind)?Infinity:0;if(channel!=='move')return 0;return ['hole','neutron'].includes(o.kind)?Infinity:o.role||o.kind==='snake'?0:['inert','ice','giant','bomb'].includes(o.kind)?2:1;};
P.motionStep=function(type,id,from,to,jump=false){if(from.x===to.x&&from.y===to.y&&from.z===to.z&&from.space===to.space)return;(this.s.motion ||= []).push({type,moves:[{id,from:clone(from),to:clone(to),jump}]});};
P.motionDiff=function(type,before,skip=new Set()){const moves=[];for(const a of before){const b=this.s.objects.find(o=>o.id===a.id);if(b&&!skip.has(a.id)&&(a.x!==b.x||a.y!==b.y||a.z!==b.z||a.space!==b.space))moves.push({id:a.id,from:{x:a.x,y:a.y,z:a.z,space:a.space},to:{x:b.x,y:b.y,z:b.z,space:b.space}});}if(moves.length)(this.s.motion ||= []).push({type,moves});};
// Outer edges open back into their adjacent board cell; internal exits keep their direction.
P.portalExit=function(q){return inside(q.x+q.dx,q.y+q.dy)?{x:q.x+q.dx,y:q.y+q.dy,dx:q.dx,dy:q.dy}:{x:q.x,y:q.y,dx:-q.dx||0,dy:-q.dy||0};};
P.visibleHand=function(p){const hidden=[...this.s.hidden[p]];return this.s.hands[p].map(id=>{const i=hidden.indexOf(id);if(i<0)return id;hidden.splice(i,1);return null;}).sort((a,b)=>a===null?b===null?0:1:b===null?-1:a.localeCompare(b));};
P.visibleParasite=function(p,viewer=this.s.player){return p===viewer||this.s.ruleset!=='leaky'?this.s.parasite[p]:Math.max(0,this.s.parasite[p]-this.s.hidden[p].filter(id=>id==='A017').length);};
P.allInValid=function(x,y){return this.s.columns.some(q=>q.x===x&&q.y===y&&q.openedTurn!==this.s.turn)&&this.s.queue.length>0&&this.s.queue.every(o=>this.eligibleStone(o)&&!o.king)&&(!this.at(x,y)||this.resistance(this.at(x,y),'stack')<=2);};
P.pushPlan=function(o,dx,dy){if(!o||!orth.some(d=>d[0]===dx&&d[1]===dy)||!this.pushable(o)||!this.canShift(o,o.x+dx,o.y+dy))return null;return [{o,x:o.x+dx,y:o.y+dy}];};
P.shotEligible=function(o,p=this.s.player){return o&&o.space==='board'&&o.z===0&&o.owner===p&&this.eligibleStone(o);};
P.canUse=function(id,p=this.s.player){const s=this.init(),es=this.empty();
 if(id==='A023')return s.poker[p]<2;
 if(id==='A014')return s.objects.some(o=>orth.some(([dx,dy])=>this.pushPlan(o,dx,dy)));
 if(id==='A008')return this.plainBombCount(p)>0||s.objects.some(o=>o.kind==='bomb'&&o.owner===p&&!o.red&&!o.fused);
 if(id==='A098')return s.hands[p].filter(x=>x==='A033').length>s.upgraded[p];
 if(id==='A011'){const shape=s.shapes[p][0]||'I';return [0,1,2,3].some(r=>es.some(q=>this.shapeZ(q.x,q.y,this.shapeCells(shape,r))!==null));}
 if(id==='A016')return s.objects.some(o=>this.canRole(o,p));
 if(id==='A024')return s.columns.some(q=>this.allInValid(q.x,q.y));
 if(id==='A025')return !s.go;
 if(id==='A022')return !s.blind[1-p];
 if(id==='A026')return es.some(q=>!s.mines.some(m=>m.x===q.x&&m.y===q.y));
 if(['A027','A097'].includes(id))return es.length>=2;
 if(id==='A033')return s.objects.some(o=>this.shotEligible(o,p));
 if(id==='A034')return this.undoIndex()>=0&&!this.undoPoints.has(this.history[this.undoIndex()].key)&&s.result===null;
 return old.canUse.call(this,id,p);
};
P.available=function(id,p=this.s.player){this.init();if(this.rerollExcluded?.has(id))return false;if(this.s.mode==='test12'&&!api.TEST_POOL.includes(id))return false;return old.available.call(this,id,p);};
const startDraft=P.startDraft;
P.startDraft=function(options){this.s.draftRound=(this.s.draftRound||0)+1;this.draftCache ||= {};this.buildingDraft=true;try{return startDraft.call(this,options);}finally{this.buildingDraft=false;}};
P.grant=function(id,p=this.s.player){const s=this.init();if(id==='A023'){s.poker[p]=Math.min(2,s.poker[p]+1);return;}if(id==='A011')s.shapes[p].push(this.pick(Object.keys(shapes)));return old.grant.call(this,id,p);};
P.choices=function(p){this.init();const key=this.s.draftRound+':'+p,cached=this.buildingDraft&&this.draftCache?.[key];if(cached&&cached.offers.every(id=>this.available(id,p))){this.s.seed=cached.seed;for(const id of cached.offers)this.s.stats[id].offered++;return clone(cached.offers);}const offers=old.choices.call(this,p);if(this.buildingDraft)this.draftCache[key]={offers:clone(offers),seed:this.s.seed};return offers;};
P.choose=function(p,id,hide=false){this.init();const d=this.s.draft;if((id==='A008'||id==='A058')&&this.plainBombCount(p)<=0)return this.fail('강화하지 않은 손패 폭탄이 필요합니다.');if(this.cardEnabled&&!this.cardEnabled(id)||!d||d.chosen[p]!==null||!d.offers[p].includes(id))return this.fail('선택할 수 없는 카드입니다.');d.hide ||= [false,false];if(hide&&!CARDS.find(c=>c.id===id).instant&&this.s.poker[p]>0){d.hide[p]=true;this.s.poker[p]--;}return old.choose.call(this,p,id);};
P.acquire=function(id,p=this.s.player){this.grant(id,p);this.log(this.s.draft?.hide?.[p]?`${p===0?'흑':'백'}: 비공개 증강 획득`:`${p===0?'흑':'백'}: ${CARDS.find(c=>c.id===id).name} 획득`);};
P.resolveDraft=function(){const d=this.s.draft;if(d&&!d.chosen.some(x=>x===null)){for(let p=0;p<2;p++)if(d.hide?.[p])this.s.hidden[p].push(d.chosen[p]);}return old.resolveDraft.call(this);};
P.reroll=function(p){const s=this.init(),d=s.draft;if(!d||d.chosen[p]!==null||!s.rerolls[p])return this.fail('사용 가능한 리롤권이 없습니다.');const previous=d.offers[p];(this.externalLedger ||= []).push({player:p,reroll:-1});s.rerolls[p]--;let offers;this.rerollExcluded=new Set(previous);try{offers=this.choices(p);}finally{delete this.rerollExcluded;}if(offers.length<previous.length){const rest=previous.filter(id=>!offers.includes(id));while(offers.length<previous.length&&rest.length)offers.push(rest.shift());}d.offers[p]=offers;return {ok:true};};
P.remove=function(o){if(!o)return;this.init();
 if(o.kind==='hole'&&o.absorbed>0&&this.s.objects.includes(o)){
  const p=1-o.owner;
  (this.s.whiteCredits||=[0,0])[p]+=o.absorbed;
  if(!this.s.hands[p].includes('A003'))this.grant('A003',p);
  this.log('블랙홀 종료 · '+(p===0?'흑':'백')+' 화이트홀 방출량 +'+o.absorbed);
 }
 if(o.kind==='snake'&&!o.snakeHead)this.cutSnake(o);const snake=this.s.snakes.find(a=>a.head===o.id);if(snake){this.s.snakes=this.s.snakes.filter(a=>a!==snake);for(const id of snake.ids.filter(id=>id!==o.id)){const t=this.s.objects.find(t=>t.id===id);if(t)old.remove.call(this,t);}for(const t of [...this.s.objects,...this.s.queue].filter(t=>t.snakeOrigin===snake.head))old.remove.call(this,t);}return old.remove.call(this,o);};
P.cutSnake=function(o){const s=this.init(),snake=s.snakes.find(a=>a.ids.includes(o.id));if(!snake)return;const index=snake.ids.indexOf(o.id),cut=index===0?1:index;for(const id of snake.ids.slice(cut)){const t=s.objects.find(t=>t.id===id);if(t){t.kind='ice';t.side=0;t.role=null;t.expires=s.turn+5;t.snakeOrigin=snake.head;delete t.snakeHead;}}snake.ids=snake.ids.slice(0,cut);snake.links=(snake.links||[]).slice(0,Math.max(0,cut-1));};
P.validateSnakeConnections=function(){const s=this.s;for(const snake of [...s.snakes]){for(let i=1;i<snake.ids.length;i++){const a=s.objects.find(o=>o.id===snake.ids[i-1]),b=s.objects.find(o=>o.id===snake.ids[i]);if(a&&b&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1&&!s.links.some(l=>l.id===snake.links?.[i-1]?.id)){this.cutSnake(b);break;}}}};
P.snakeStep=function(e){const s=this.s,snake=s.snakes.find(a=>a.head===e.object),head=s.objects.find(o=>o.id===e.object);if(!snake||!head)return;const v=s.events.find(v=>v.type==='vortex'&&head.x>=v.x&&head.x<v.x+2&&head.y>=v.y&&head.y<v.y+2);if(v)snake.direction=[[[1,0],[0,1]],[[0,-1],[-1,0]]][head.y-v.y][head.x-v.x];const [dx,dy]=snake.direction,pt={x:head.x+dx,y:head.y+dy};const tp=this.transferPoint(head,pt,head);if(!tp.ok){this.remove(head);return;}if(tp.link){const from={x:head.x,y:head.y,z:head.z,space:head.space},entry={...from,x:pt.x,y:pt.y};this.motionStep('approach',head.id,from,entry);this.motionStep('transfer',head.id,entry,{...from,x:tp.point.x,y:tp.point.y},true);}Object.assign(pt,tp.point);const food=this.at(pt.x,pt.y);if(food?.kind==='snake'){const other=s.snakes.find(t=>t.head!==snake.head&&t.ids.includes(food.id));if(other&&(snake.direction[0]!==other.direction[0]||snake.direction[1]!==other.direction[1])){const otherHead=s.objects.find(t=>t.id===other.head);this.remove(head);if(otherHead)this.remove(otherHead);this.log('스네이크 충돌 · 양쪽 소멸');return;}}if(!inside(pt.x,pt.y)||food&&!['normal','capy'].includes(food.kind)){this.remove(head);return;}const prev=snake.ids.map(id=>{const o=s.objects.find(o=>o.id===id);return {x:o.x,y:o.y};});if(food){this.remove(food);const tail=this.stone(prev.at(-1).x,prev.at(-1).y,head.owner,'snake');snake.ids.push(tail.id);}head.x=pt.x;head.y=pt.y;for(let i=1;i<snake.ids.length;i++){const o=s.objects.find(o=>o.id===snake.ids[i]);o.x=prev[i-1].x;o.y=prev[i-1].y;}snake.links=[tp.link&&!tp.cut?{id:tp.link}:null,...(snake.links||[])].slice(0,Math.max(0,snake.ids.length-1));if(tp.direction)snake.direction=tp.direction;if(tp.cut)this.cutSnake(head);e.due++;};
P.transferPoint=function(o,to,from=o){const s=this.init();if(o.z!==0||o.kind==='giant')return {ok:true,point:to};for(const l of s.links){if(l.expires!=null&&l.expires<=s.turn)continue;for(let i=0;i<2;i++){const a=l.ends[i],b=l.ends[1-i];let hit=l.type==='teleport'?i===0&&to.x===a.x&&to.y===a.y:from.x===a.x&&from.y===a.y&&to.x===a.x+a.dx&&to.y===a.y+a.dy;if(!hit)continue;const point=l.type==='teleport'?{x:b.x,y:b.y}:this.portalExit(b);if(!inside(point.x,point.y)||this.at(point.x,point.y)&&this.at(point.x,point.y).id!==o.id)return {ok:false};if(l.type==='teleport')s.links=s.links.filter(t=>t!==l);return {ok:true,point,cut:l.type==='teleport',link:l.id,direction:l.type==='portal'?[point.dx,point.dy]:null};}}return {ok:true,point:to};};
P.transferCheck=function(o,to){if(!o)return {ok:false};const links=this.s.links;this.s.links=clone(links);try{return this.transferPoint(o,to,o);}finally{this.s.links=links;}};
P.contacts=function(previous=[]){const s=this.init();this.settleGravityEntries(previous);for(const o of [...s.objects]){if(o.space!=='board'||o.z!==0)continue;const m=s.mines.find(m=>this.footprint(o).some(q=>q.x===m.x&&q.y===m.y));if(m){s.mines=s.mines.filter(t=>t!==m);const bomb=this.stone(m.x,m.y,m.owner,'bomb');this.explode(bomb);if(s.objects.includes(o))this.remove(o);continue;}const before=previous.find(a=>a.id===o.id);if(!before||before.space!==o.space||before.x!==o.x||before.y!==o.y){const tr=this.transferPoint(o,o,before||{x:-100,y:-100});if(tr.ok){const entry={x:o.x,y:o.y,z:o.z,space:o.space};if(tr.link){const prior=(s.motion||[]).flatMap(f=>f.moves).filter(m=>m.id===o.id).at(-1)?.to;this.motionStep('approach',o.id,prior||before||entry,entry);}if(tr.linkedPlan)this.commitMoves(tr.linkedPlan,'linked-transfer');o.x=tr.point.x;o.y=tr.point.y;if(tr.link)this.motionStep('transfer',o.id,entry,{...entry,x:o.x,y:o.y},true);if(tr.cut)this.cutSnake(o);}}} // A transmission may land on a mine.
 for(const m of [...s.mines]){const o=this.at(m.x,m.y);if(o){s.mines=s.mines.filter(t=>t!==m);const b=this.stone(m.x,m.y,m.owner,'bomb');this.explode(b);if(s.objects.includes(o))this.remove(o);}}
};
P.goGroups=function(){const seen=new Set(),groups=[];for(const o of this.s.objects.filter(o=>o.space==='board'&&o.z===0&&o.kind==='normal'&&[1,2].includes(o.side))){if(seen.has(o.id))continue;const ids=[],stack=[o],lib=new Set();while(stack.length){const a=stack.pop();if(seen.has(a.id))continue;seen.add(a.id);ids.push(a);for(const [dx,dy] of orth){const x=a.x+dx,y=a.y+dy;if(!inside(x,y))continue;const b=this.at(x,y);if(!b)lib.add(x+','+y);else if(b.kind==='normal'&&b.side===a.side&&!seen.has(b.id))stack.push(b);}}groups.push({objects:ids,liberties:lib.size,side:o.side});}return groups;};
P.capture=function(side=null){if(!this.s.go)return;const dead=this.goGroups().filter(g=>g.liberties===0&&(side===null||g.side===side));for(const group of dead)for(const o of group.objects){if(o.king)this.remove(o);else{this.s.objects=this.s.objects.filter(a=>a!==o);o.space='queue';o.source='go';this.s.queue.push(o);}}};
P.explode=function(o,seen=new Set(),remains=[],positions=null){
 if(!o||seen.has(o.id))return;const outer=seen.size===0;seen.add(o.id);
 const position=positions?.get(o.id)||o,red=o.red,center={x:Math.round(position.x)+0,y:Math.round(position.y)+0,owner:o.owner},cs=red?Array.from({length:9},(_,i)=>({x:center.x+i%3-1,y:center.y+Math.floor(i/3)-1})):orth.map(([dx,dy])=>({x:center.x+dx,y:center.y+dy}));
 if(this.remove(o)===false){const event=this.s.events.find(e=>e.type==='bomb'&&e.object===o.id);if(event)event.due=this.s.turn+1;return;}
 (this.s.explosions ||= []).push({id:(this.s.explosionSequence=(this.s.explosionSequence||0)+1),x:center.x,y:center.y});if(this.s.explosions.length>64)this.s.explosions.shift();
 for(const q of cs){
  const m=this.s.mines.find(m=>m.x===q.x&&m.y===q.y);
  if(m){this.s.mines=this.s.mines.filter(a=>a!==m);this.explode(this.stone(m.x,m.y,m.owner,'bomb'),seen,remains,positions);}
  const targets=positions?this.s.objects.filter(t=>t.space==='board'&&t.z===0&&this.footprint(t,positions.get(t.id)?.x??t.x,positions.get(t.id)?.y??t.y).some(p=>Math.hypot(Math.max(0,Math.abs(p.x-q.x)-.5),Math.max(0,Math.abs(p.y-q.y)-.5))<=.4+1e-9)):[this.at(q.x,q.y)].filter(Boolean);
  for(const t of targets){
   if(seen.has(t.id)||!this.s.objects.includes(t))continue;
   if(t.kind==='bomb')this.explode(t,seen,remains,positions);
   else{seen.add(t.id);const residue=t.kind==='giant'&&!this.isMushroomLarge(t)?{cells:this.footprint(t),owner:t.owner,side:t.side,z:t.z}:null;if(this.remove(t)!==false&&residue)remains.push(residue);}
  }
 }
 if(red)this.s.choice={type:'celestial',...center};
 if(outer)for(const r of remains){const cs=r.cells.filter(q=>!this.at(q.x,q.y,r.z));if(cs.length){const q=this.pick(cs),n=this.stone(q.x,q.y,r.owner,'normal',r.z);n.side=r.side;}}
};
P.holeTargets=function(h){
 return this.s.objects.filter(o=>o!==h&&o.space==='board'&&o.z===0&&(this.eligibleStone(o)||o.kind==='snake')&&Math.abs(o.x-h.x)<=1&&Math.abs(o.y-h.y)<=1);
};
P.preview=function(e){
 const h=this.s.objects.find(o=>o.id===e.object);
 const targets=h?this.holeTargets(h):[];
 e.target=targets.length?this.pick(targets).id:null;
};
P.absorb=function(o){this.init();if(o.kind==='snake'){if(o.snakeHead)this.remove(o);else{this.cutSnake(o);this.remove(o);}return;}if(o.king)this.remove(o);else{this.s.objects=this.s.objects.filter(a=>a!==o);o.space='queue';o.source='blackhole';this.s.queue.push(o);}};
P.rotationPlan=function(e){const plan=old.rotationPlan.call(this,e);return plan.filter(m=>m.o.kind!=='snake'&&this.footprint(m.o).every(q=>q.x>=e.x&&q.x<=e.x+1&&q.y>=e.y&&q.y<=e.y+1));};
P.processEvent=function(e){const s=this.s,zero=this.zeroGravity(),o=s.objects.find(o=>o.id===e.object);if(e.type==='bomb'){this.explode(o);return;}
 if(e.type==='snake'){this.snakeStep(e);return;}
 if(e.type==='vortex'){this.rotate(e);e.remaining--;e.due+=2;}
 if(e.type==='kidney'){const o=this.stone(0,0,e.owner,'inert');s.objects=s.objects.filter(a=>a!==o);o.space='queue';o.source='kidney';s.queue.push(o);e.remaining--;e.due++;}
 if(e.type==='hole'){
  if(!o){s.events=s.events.filter(t=>t!==e);return;}
  const targets=this.holeTargets(o);
  if(!zero&&targets.length){
   const t=targets.find(t=>t.id===e.target)||this.pick(targets);
   if(this.remove(t)){
    o.absorbed=(o.absorbed||0)+1;
    (s.motion||=[]).push({type:'absorb',target:t.id,x:o.x,y:o.y,moves:[]});
    this.log('블랙홀 · 돌 1개 삭제');
    this.fall();
   }
  }
  delete e.remaining;
  this.preview(e);
  if(e.target==null){this.remove(o);s.events=s.events.filter(t=>t!==e);}
  else e.due=s.turn+1;
 }
 if(e.type==='neutron'){const m=o&&this.neutronSites(o).find(m=>m.o.id===e.target&&m.x===e.to?.x&&m.y===e.to?.y);if(m&&!zero){if(this.linkedPlan)this.commitMoves(this.linkedPlan([m],{external:true,strength:1}),'neutron');else{m.o.x=m.x;m.o.y=m.y;}this.cutSnake(m.o);}e.remaining--;e.due++;if(e.remaining)this.previewNeutron(e);else this.remove(o);}
 if(['gravity','anti'].includes(e.type)){if(!zero){const moves=this.gravityPlan(e);for(const m of moves){m.o.x=m.x;m.o.y=m.y;}this.validateSnakeConnections();}e.remaining--;e.due+=2;}
 if(e.type==='air'&&o){const base=this.at(o.x,o.y);if(base?.kind==='hole'||base&&this.resistance(base,'stack')>2)e.due++;else{o.space='board';const os=s.objects.filter(a=>a!==o&&a.space==='board'&&this.footprint(a).some(q=>q.x===o.x&&q.y===o.y));o.z=os.length?Math.max(...os.map(a=>a.z))+1:0;e.remaining=0;}}
 if(e.remaining===0)s.events=s.events.filter(t=>t!==e);
};
const processWithMotion=P.processEvent;
P.processEvent=function(e){const before=clone(this.s.objects),start=(this.s.motion||[]).length,snake=e.type==='snake'?clone(this.s.snakes.find(s=>s.head===e.object)||null):null;processWithMotion.call(this,e);const recorded=new Set((this.s.motion||[]).slice(start).flatMap(f=>f.moves.map(m=>m.id)));this.motionDiff(e.type,before,recorded);if(snake&&this.s.motion?.at(-1)?.type==='snake')for(const m of this.s.motion.at(-1).moves){const index=snake.ids.indexOf(m.id);if(index>0&&snake.links?.[index-1]&&this.s.links.some(l=>l.id===snake.links[index-1].id))m.jump=true;}if(e.type==='vortex'&&this.s.motion?.at(-1)?.type==='vortex')this.s.motion.at(-1).center={x:e.x+.5,y:e.y+.5};};
P.begin=function(){const s=this.init();if(!this.actionBefore){s.motion=[];s.motionId=(s.motionId||0)+1;}for(const o of [...s.objects,...s.queue])if(o.expires!==undefined&&o.expires<=s.turn)this.remove(o);for(const l of [...s.links])if(l.expires&&l.expires<=s.turn){s.links=s.links.filter(t=>t!==l);for(const snake of s.snakes){const edge=(snake.links||[]).findIndex(e=>e?.id===l.id);const b=edge>=0&&s.objects.find(o=>o.id===snake.ids[edge+1]);if(b)this.cutSnake(b);}}const before=clone(s.objects);for(const e of [...s.events])if(s.events.includes(e)&&e.due<=s.turn)this.processEvent(e);this.contacts(before);this.capture();this.fall();if(!s.choice&&!this.victory())this.kings();};
// Only new first activations run here, before victory, draft and turn advancement.
// Recurring effects must not fire twice without an intervening player action.
P.resolveImmediateEvents=function(){
 const s=this.s;
 for(const e of [...s.events]){
  if(!s.events.includes(e)||!e.activateNow)continue;
  delete e.activateNow;
  if(e.due>s.turn)continue; // Balance Lab may override the initial delay.
  this.processEvent(e);
  if(s.events.includes(e))e.due=Math.max(e.due,s.turn+(e.type==='hole'?1:2));
 }
};
P.finish=function(sixCreated=false){this.init();const before=this.actionBefore||clone(this.s.objects);this.resolveImmediateEvents();if(this.actionBefore&&this.actionId!=='A033'){const recorded=new Set((this.s.motion||[]).flatMap(f=>f.moves.map(m=>m.id)));this.motionDiff('action',this.actionBefore,recorded);}this.contacts(before);this.capture();this.fall();if(this.s.choice||this.s.reward){this.pendingFinish=sixCreated;return;}if(this.s.blind[this.s.player]){const b=this.s.blind[this.s.player];b.remaining--;b.attempts=0;if(!b.remaining)this.s.blind[this.s.player]=null;}return old.finish.call(this,sixCreated);};
P.consume=function(id){const s=this.s,p=s.player;if(s.life)delete s.life[p][id];s.hands[p].splice(s.hands[p].indexOf(id),1);const h=s.hidden[p].indexOf(id);if(h>=0)s.hidden[p].splice(h,1);s.stats[id].used++;this.log(`${p===0?'흑':'백'}: ${CARDS.find(c=>c.id===id).name} 사용`);};
P.act=function(a){const s=this.init();if(s.result!==null||s.draft||s.kingPending.length||s.choice||s.reward)return this.fail('진행 중인 선택을 먼저 마치세요.');if(a?.type!=='place'&&a?.type!=='move'&&a?.type!=='card')return this.fail('올바르지 않은 입력입니다.');const before=clone(s),refs=[...s.objects,...s.queue],historyLength=this.history.length;const rollback=()=>{if(JSON.stringify(this.s)===JSON.stringify(before))return;for(const key of ['objects','queue'])before[key]=before[key].map(o=>{const ref=refs.find(t=>t.id===o.id);if(!ref)return o;for(const k of Object.keys(ref))delete ref[k];return Object.assign(ref,o);});this.s=before;this.history.length=historyLength;};this.actionBefore=clone(s.objects);this.actionId=a.type==='card'?a.id:null;let r;try{if(a.type==='card'&&(!s.hands[s.player].includes(a.id)||!this.canUse(a.id)))return this.fail('획득 조건 또는 대상 조건을 충족하지 못했습니다.');s.motion=[];s.motionId=(s.motionId||0)+1;r=this.advancedAction(a);if(r===null)r=old.act.call(this,a);if(!r.ok){rollback();return r;}if(a.id!=='A034'){const recorded=new Set((this.s.motion||[]).flatMap(f=>f.moves.map(m=>m.id)));if(a.id!=='A033')this.motionDiff('action',this.actionBefore,recorded);this.recordTurn(before);}return r;}catch(e){rollback();return this.fail('실행 검증 실패: '+e.message);}finally{this.actionBefore=null;this.actionId=null;}};
P.recordTurn=function(before){
 if(this.history.at(-1)?.state.turn===before.turn)return;
 this.history.push({key:before.turn+':'+before.seed,state:before,ledgerIndex:(this.externalLedger||[]).length});
 if(this.history.length>30)this.history.shift();
};
P.undoIndex=function(){
 // A free card may already have recorded the current, unfinished turn.
 return this.history.length-2-(this.history.at(-1)?.state.turn===this.s.turn?1:0);
};
const applyAction=P.act;
P.act=function(a){
 const s=this.init(),blind=s.blind[s.player];
 if(a?.type==='place'&&inside(a.x,a.y)&&blind&&s.result===null&&!s.draft&&!s.kingPending.length&&!s.choice&&!s.reward&&(blind.side==='left'?a.x<=7:a.x>=8)&&this.placementZ(a.x,a.y)===null){
  const before=clone(s);blind.attempts++;
  this.log(`외눈박이 · 착수 실패 ${blind.attempts}/3`);
  if(blind.attempts>=3){this.finish();this.recordTurn(before);return {ok:true,blindTurnLost:true};}
  return {ok:true};
 }
 const p=s.player,hidden=[...s.hidden[p]],beforeParasite=s.parasite[p],publicParasites=s.parasite[p]-hidden.filter(id=>id==='A017').length;
 const result=applyAction.call(this,a);
 if(result.ok){
  const id=s.ruleset==='leaky'&&a.type==='place'&&s.parasite[p]<beforeParasite?'A017':a.type==='card'?a.id:null;
  if(id&&hidden.includes(id)&&(a.type==='card'||publicParasites<=0)&&this.s.hidden[p].filter(t=>t===id).length>=hidden.filter(t=>t===id).length){const i=this.s.hidden[p].indexOf(id);if(i>=0){this.s.hidden[p].splice(i,1);this.log(`${p===0?'흑':'백'}: ${CARDS.find(c=>c.id===id).name} 공개`);}}
 }
 return result;
};
P.advancedAction=function(a){const s=this.s,p=s.player,o=s.objects.find(o=>o.id===a.target),id=a.id;const bad=t=>this.fail(t),done=()=>{this.consume(id);this.finish();return {ok:true};};
 if(a.type==='place'&&s.go&&this.placementKind()==='normal'){const z=this.placementZ(a.x,a.y);if(z===0){const probe=this.stone(a.x,a.y,p);this.capture(1<<(1-p));const group=this.goGroups().find(g=>g.objects.includes(probe));if(group&&group.liberties===0)return bad('자충수입니다. 상대 포획으로 활로가 생겨야 합니다.');this.remove(probe);}}
 if(a.type==='move'){const tr=this.transferCheck(o,a);if(!tr.ok)return bad('전송 출구가 막혔습니다.');return null;}
 if(a.type!=='card')return null;
 if(id==='A014'){const dx=a.x-o?.x,dy=a.y-o?.y,plan=this.pushPlan(o,dx,dy);if(!plan)return bad('밀기 연쇄의 전체 목적지가 비어 있어야 합니다.');if(plan.some(m=>!this.transferCheck(m.o,m).ok))return bad('전송 출구가 막혔습니다.');for(const m of plan){m.o.x=m.x;m.o.y=m.y;this.cutSnake(m.o);}return done();}
 if(id==='A034'){const index=this.undoIndex(),point=this.history[index];if(!point||this.undoPoints.has(point.key))return bad('복원할 수 없는 시점입니다.');this.undoPoints.add(point.key);this.externalLedger ||= [];this.externalLedger.push({player:p,cost:id},{player:1-p,reroll:1});this.s=clone(point.state);this.init();for(const change of this.externalLedger.slice(point.ledgerIndex||0)){if(change.cost){const hand=this.s.hands[change.player],j=hand.indexOf(change.cost);if(j>=0)hand.splice(j,1);this.s.stats[change.cost].used++;}if(change.reroll)this.s.rerolls[change.player]=Math.max(0,this.s.rerolls[change.player]+change.reroll);}this.history.splice(index);this.log('직전 두 차례 복원 · 상대에게 리롤권 지급');return {ok:true};}
 if(id==='A011'){const shape=s.shapes[p][0],cells=this.shapeCells(shape,a.rotation||0),z=this.shapeZ(a.x,a.y,cells);if(z===null)return bad('테트로미노 전체를 배치할 공간이 필요합니다.');const n=this.stone(a.x,a.y,p,'giant',z);n.cells=cells;n.shape=shape;n.rotation=((a.rotation||0)%4+4)%4;s.shapes[p].shift();return done();}
 if(id==='A016'){if(!this.canRole(o,p)||!orth.some(d=>d[0]===a.dx&&d[1]===a.dy))return bad('자기 일반 돌과 이동 방향을 선택하세요.');o.kind='snake';o.side=0;o.snakeHead=true;s.snakes.push({head:o.id,ids:[o.id],direction:[a.dx,a.dy]});s.events.push({type:'snake',object:o.id,due:s.turn,activateNow:true});return done();}
 if(id==='A022'){s.blind[1-p]={side:this.random()<.5?'left':'right',remaining:2,attempts:0};return done();}
 if(id==='A024'){if(!this.allInValid(a.x,a.y))return bad('개방된 기둥과 전량 적층 가능한 버린 돌 더미가 필요합니다.');let z=Math.max(-1,...s.objects.filter(o=>o.space==='board'&&o.x===a.x&&o.y===a.y).map(o=>o.z))+1;const list=s.queue.splice(0);for(const t of list){Object.assign(t,{space:'board',x:a.x,y:a.y,z:z++});s.objects.push(t);}return done();}
 if(id==='A025'){if(s.go)return bad('이미 바둑이 활성화되어 있습니다.');s.go=true;this.capture();return done();}
 if(id==='A026'){if(!inside(a.x,a.y)||this.at(a.x,a.y)||s.mines.some(m=>m.x===a.x&&m.y===a.y))return bad('지뢰가 없는 빈칸을 선택하세요.');s.mines.push({id:s.nextId++,x:a.x,y:a.y,owner:p});return done();}
 if(['A027','A097'].includes(id)){const ends=a.ends;if(!Array.isArray(ends)||ends.length!==2||ends.some(q=>!inside(q.x,q.y)||this.at(q.x,q.y))||ends[0].x===ends[1].x&&ends[0].y===ends[1].y)return bad('서로 다른 두 빈칸을 지정하세요.');if(id==='A097'&&ends.some(q=>!orth.some(([dx,dy])=>dx===q.dx&&dy===q.dy)))return bad('판의 경계와 직교 방향을 지정하세요.');s.links.push({id:s.nextId++,type:id==='A027'?'teleport':'portal',ends:clone(ends),owner:p,expires:id==='A097'?s.turn+6:null});return done();}
 if(id==='A008'){if(a.hand){if(this.plainBombCount(p)<=0)return bad('강화할 손패 폭탄이 없습니다.');s.redHand[p]++;}else{if(!o||o.kind!=='bomb'||o.owner!==p||o.red||o.fused)return bad('자기 대기 폭탄을 선택하세요.');o.red=true;}return done();}
 if(id==='A098'){s.upgraded[p]++;return done();}
 if(id==='A033'){if(!this.shotEligible(o)||!Number.isFinite(a.dx)||!Number.isFinite(a.dy)||Math.hypot(a.dx,a.dy)<.01)return bad('발사할 자기 돌을 드래그하세요. 세기 0은 발사되지 않습니다.');this.shoot(o,a.dx,a.dy);this.consume(id);if(s.upgraded[p]){s.upgraded[p]--;const n=s.lastShot.count;if(n>=2&&s.objects.includes(o))s.reward={object:o.id,max:n>=4?2:1};}this.finish();return {ok:true};}
 if(id==='A003'){
  const sites=this.whiteSites(a),list=[];
  if(!sites.length)return bad('방출할 수량과 5×5 안의 빈칸이 필요합니다.');
  // Each slot is 5%. Split a capped kind's slots without drawing again.
  const capped=new Set();
  while(sites.length&&this.whiteCount(p)){
   const q=this.pick(sites);
   sites.splice(sites.indexOf(q),1);
   const slot=Math.floor(this.random()*20);
   let kind=slot<6?'inert':slot<12?'ice':slot<16?'capy':slot<18?'dud':'chameleon';
   if(capped.has(kind))kind=slot%2?'ice':'inert';
   if(kind==='capy'||kind==='chameleon')capped.add(kind);
   const stone=this.stone(q.x,q.y,p,kind==='dud'?'inert':kind);
   if(kind==='dud')stone.dormantBomb={event:{type:'bomb',object:stone.id},remaining:3,side:0};
   list.push(stone);
   s.whiteCredits[p]--;
  }
  s.motion.push({type:'release',moves:list.map(t=>({id:t.id,from:{x:a.x,y:a.y,z:0,space:'queue'},to:{x:t.x,y:t.y,z:0,space:'board'}}))});
  if(this.whiteCount(p)){s.stats[id].used++;this.log('화이트홀 · 남은 방출 수량 '+this.whiteCount(p));this.finish();return {ok:true};}
  return done();
 }
 if(id==='A007'&&s.redHand[p]>0){const z=this.placementZ(a.x,a.y,'bomb');if(z!==0)return bad('빈 지상 칸에 배치하세요.');const o=this.stone(a.x,a.y,p,'bomb');o.red=true;s.redHand[p]--;s.events.push({type:'bomb',object:o.id,due:s.turn+3});return done();}
 return null;
};
P.chooseCelestial=function(kind){
 const s=this.s,c=s.choice;
 if(!c||!['hole','neutron'].includes(kind))return this.fail('천체를 선택하세요.');
 if(this.at(c.x,c.y))return this.fail('천체 생성 위치가 막혔습니다.');
 const previous=this.actionBefore,before=clone(s.objects);
 // Evolution is a new visible action. Keep its movement frames through turn advancement.
 this.actionBefore=before;s.motion=[];s.motionId=(s.motionId||0)+1;
 try{
  s.choice=null;
  const o=this.stone(c.x,c.y,c.owner,kind),e={type:kind==='hole'?'hole':'neutron',object:o.id,due:s.turn,remaining:3,activateNow:true};
  if(kind==='hole'){delete e.remaining;this.preview(e);}else this.previewNeutron(e);
  s.events.push(e);
  if(this.pendingFinish!==undefined){const f=this.pendingFinish;delete this.pendingFinish;this.finish(f);}
  else{this.resolveImmediateEvents();this.contacts(before);this.capture();this.fall();if(!s.choice&&!this.victory())this.kings();}
  return {ok:true};
 }finally{this.actionBefore=previous;}
};
P.rewardMove=function(q=null){
 const r=this.s.reward;if(!r)return this.fail('보상 이동이 없습니다.');
 const o=this.s.objects.find(o=>o.id===r.object),route=[];
 if(q&&o){
  if(!inside(q.x,q.y))return this.fail('판 안의 교차점을 선택하세요.');
  const dx=q.x-o.x,dy=q.y-o.y,n=Math.abs(dx)+Math.abs(dy);
  if(dx&&dy||!n||n>r.max)return this.fail('한 방향으로 허용 거리 안에서 이동하세요.');
  let previous={...o};
  for(let i=1;i<=n;i++){
   const next={x:o.x+Math.sign(dx)*i,y:o.y+Math.sign(dy)*i};
   if(this.at(next.x,next.y))return this.fail('경로가 막혔습니다.');
   if(this.s.mines.some(m=>m.x===next.x&&m.y===next.y)){route.push(next);break;}
   const tr=this.transferCheck(previous,next);
   if(!tr.ok)return this.fail('전송 출구가 막혔습니다.');
   route.push(next);
   if(tr.link)break;
   previous={...previous,...next};
  }
  for(const next of route){const before=clone(this.s.objects);o.x=next.x;o.y=next.y;this.contacts(before);if(!this.s.objects.includes(o))break;}
 }
 this.s.reward=null;const f=this.pendingFinish;delete this.pendingFinish;this.finish(f);return {ok:true};
};
// Fixed-step circular collision simulation; state changes and trace share one calculation.
// Earliest swept-circle contact with a rectangle (zero width also represents a portal).
function sweepContact(from,to,q,r=.4,hx=.5,hy=.5){
 const x=from.x-q.x,y=from.y-q.y,dx=to.x-from.x,dy=to.y-from.y,eps=1e-10;
 const distance=(x,y)=>Math.hypot(Math.max(0,Math.abs(x)-hx),Math.max(0,Math.abs(y)-hy));
 if(distance(x,y)<=r+eps)return 0;
 const hits=[],add=t=>{if(t>=-eps&&t<=1+eps&&distance(x+dx*t,y+dy*t)<=r+eps)hits.push(Math.max(0,Math.min(1,t)));};
 if(dx)for(const sign of [-1,1]){const t=(sign*(hx+r)-x)/dx;if(Math.abs(y+dy*t)<=hy+eps)add(t);}
 if(dy)for(const sign of [-1,1]){const t=(sign*(hy+r)-y)/dy;if(Math.abs(x+dx*t)<=hx+eps)add(t);}
 const aa=dx*dx+dy*dy;
 if(aa)for(const sx of [-1,1])for(const sy of [-1,1]){
  const ox=x-sx*hx,oy=y-sy*hy,bb=2*(ox*dx+oy*dy),cc=ox*ox+oy*oy-r*r,disc=bb*bb-4*aa*cc;
  if(disc<-eps)continue;
  const t=(-bb-Math.sqrt(Math.max(0,disc)))/(2*aa);
  if(sx*(x+dx*t)>=hx-eps&&sy*(y+dy*t)>=hy-eps)add(t);
 }
 return hits.length?Math.min(...hits):null;
}
api.sweepContact=sweepContact;
P.shoot=function(source,dx,dy){const s=this.s,len=Math.hypot(dx,dy),boosted=s.upgraded[s.player]>0,dragLimit=boosted?3.5:5,friction=boosted?14:9,range=boosted?6.5:5,power=Math.min(2,len/dragLimit),speed=Math.sqrt(2*friction*range*power),dt=1/120,radius=.4;const bodies=s.objects.filter(o=>o.space==='board'&&o.z===0).map(o=>({o,x:o.x,y:o.y,vx:0,vy:0,m:['inert','ice'].includes(o.kind)?2:1,fixed:o.kind==='giant'||this.resistance(o)>2||!!o.diamagnetic,contacts:new Set()})),b=bodies.find(b=>b.o===source);b.vx=dx/len*speed;b.vy=dy/len*speed;const initial=new Map(bodies.map(b=>[b.o.id,{x:b.x,y:b.y}])),moved=new Set(),trace=[],impacts=[];
 // Circle against a cell, including its rounded corner contact region.
 const touching=(a,q)=>Math.hypot(Math.max(0,Math.abs(a.x-q.x)-.5),Math.max(0,Math.abs(a.y-q.y)-.5))<=radius+1e-9;
 const live=a=>s.objects.includes(a.o);
 let clock=0;const record=()=>trace.push(bodies.filter(live).map(a=>({id:a.o.id,x:a.x,y:a.y,t:clock,vx:a.vx,vy:a.vy})));
 const contactsDuring=(a,duration)=>{
   const from={x:a.x,y:a.y},to={x:a.x+a.vx*duration,y:a.y+a.vy*duration},hits=[];
   for(const mine of s.mines){const time=sweepContact(from,to,mine);if(time!==null)hits.push({time,priority:0,mine});}
   for(const l of s.links)for(let i=0;i<2;i++){
    if(l.type==='teleport'&&i!==0)continue;
    const q=l.ends[i],key=l.id+':'+i;
    let start=from,end=to,center=q,hx=.5;
    if(l.type==='portal'){
     const local=p=>({x:(p.x-q.x)*q.dx+(p.y-q.y)*q.dy-.5,y:(p.x-q.x)*q.dy-(p.y-q.y)*q.dx});
     start=local(from);end=local(to);center={x:0,y:0};hx=0;
    }
    if(sweepContact(start,start,center,radius,hx)===null)a.contacts.delete(key);
    if(a.contacts.has(key)||l.type==='portal'&&(start.x>0||end.x<=start.x))continue;
    const time=sweepContact(start,end,center,radius,hx);
    if(time!==null)hits.push({time,priority:1,l,i,key});
   }
   return hits.map(hit=>({...hit,a}));
 };
 const resolveContact=hit=>{
   const a=hit.a;
   if(hit.mine){const mine=hit.mine;record();s.mines=s.mines.filter(m=>m!==mine);this.explode(this.stone(mine.x,mine.y,mine.owner,'bomb'),new Set(),[],new Map(bodies.map(t=>[t.o.id,t])));if(live(a))this.remove(a.o);return;}
   const {l,i,key}=hit,out=l.ends[1-i];a.contacts.add(key);
   const dest=l.type==='teleport'?{x:out.x,y:out.y}:this.portalExit(out);
   if(!inside(dest.x,dest.y)||bodies.some(t=>t!==a&&live(t)&&(t.fixed?this.footprint(t.o):[{x:t.x,y:t.y}]).some(c=>Math.hypot(c.x-dest.x,c.y-dest.y)<2*radius)))return;
   record();a.x=dest.x;a.y=dest.y;
   if(l.type==='teleport')s.links=s.links.filter(t=>t!==l);
   else{const v=Math.hypot(a.vx,a.vy);a.vx=dest.dx*v;a.vy=dest.dy*v;a.contacts.add(l.id+':'+(1-i));}
   if(a.o.kind==='snake')this.cutSnake(a.o);
   record();trace.at(-1).find(p=>p.id===a.o.id).jump=true;
 };
 record();for(const a of bodies)for(const l of s.links)for(let i=0;i<2;i++)if(l.type==='teleport'&&touching(a,l.ends[i]))a.contacts.add(l.id+':'+i);
 for(let step=0;step<1800;step++){
  for(const a of bodies)if(Math.hypot(a.vx,a.vy)<.025)a.vx=a.vy=0;
  if(!bodies.some(a=>live(a)&&!a.fixed&&(a.vx||a.vy)))break;
  let remaining=dt,iterations=0;
  while(remaining>1e-10){
   if(++iterations>10000)throw Error('물리 접촉이 수렴하지 않습니다.');
   const hits=bodies.filter(a=>live(a)&&!a.fixed&&(a.vx||a.vy)).flatMap(a=>contactsDuring(a,remaining));
   for(const a of bodies)if(live(a)&&!a.fixed)for(const [position,velocity,axis]of [[a.x,a.vx,'x'],[a.y,a.vy,'y']]){
    if(!velocity)continue;
    const gate=s.links.some(l=>l.type==='portal'&&l.ends.some(q=>!inside(q.x+q.dx,q.y+q.dy)&&((q.dx&&axis==='x'&&Math.sign(velocity)===q.dx&&Math.abs(a.y-q.y)<=.5+radius)||(q.dy&&axis==='y'&&Math.sign(velocity)===q.dy&&Math.abs(a.x-q.x)<=.5+radius))));
    const edge=velocity>0?(gate?14.5:14):(gate?-.5:0);
    const time=(edge-position)/(velocity*remaining);
    if(time>=0&&time<1)hits.push({time,priority:3,a,boundary:true});
   }
   for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
    let a=bodies[i],b=bodies[j];if(!live(a)||!live(b)||a.fixed&&b.fixed)continue;if(a.fixed)[a,b]=[b,a];
    for(const c of b.fixed?this.footprint(b.o):[{x:b.x,y:b.y}]){
     const x=a.x-c.x,y=a.y-c.y,vx=(a.vx-b.vx)*remaining,vy=(a.vy-b.vy)*remaining,aa=vx*vx+vy*vy,bb=2*(x*vx+y*vy),cc=x*x+y*y-4*radius*radius;
     if(aa<1e-20||bb>=-1e-12)continue;
     const disc=bb*bb-4*aa*cc;if(disc<0)continue;
     const time=cc<=1e-10?0:(-bb-Math.sqrt(disc))/(2*aa);
     if(time>=0&&time<=1)hits.push({time,priority:2,a,b,c,collision:true});
    }
   }
   hits.sort((a,b)=>Math.abs(a.time-b.time)>1e-9?a.time-b.time:a.priority-b.priority||a.a.o.id-b.a.o.id);
   const hit=hits[0],elapsed=remaining*(hit?hit.time:1);
   for(const a of bodies)if(live(a)&&!a.fixed){a.x+=a.vx*elapsed;a.y+=a.vy*elapsed;}
   remaining-=elapsed;clock+=elapsed;
   if(!hit)break;
   if(hit.boundary){record();this.remove(hit.a.o);continue;}
   if(!hit.collision){resolveContact(hit);continue;}
   record();const {a,b,c}=hit,x=(b.fixed?c.x:b.x)-a.x,y=(b.fixed?c.y:b.y)-a.y,d=Math.hypot(x,y);
   if(d<1e-12)throw Error('물리 돌 중심이 중첩되었습니다.');
   const nx=x/d,ny=y/d,rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny,ia=a.fixed?0:1/a.m,ib=b.fixed?0:1/b.m,impulse=(boosted?1.92:1.8)*rv/(ia+ib);
   impacts.push({x:a.x+nx*radius,y:a.y+ny*radius,t:clock,ids:[a.o.id,b.o.id]});
   a.vx-=impulse*ia*nx;a.vy-=impulse*ia*ny;b.vx+=impulse*ib*nx;b.vy+=impulse*ib*ny;
   const overlap=Math.max(0,2*radius-d)+1e-8;a.x-=overlap*ia/(ia+ib)*nx;a.y-=overlap*ia/(ia+ib)*ny;b.x+=overlap*ib/(ia+ib)*nx;b.y+=overlap*ib/(ia+ib)*ny;
   if(ia){moved.add(a.o.id);if(a.o.kind==='snake')this.cutSnake(a.o);}if(ib){moved.add(b.o.id);if(b.o.kind==='snake')this.cutSnake(b.o);}
   for(const t of bodies)t.m=['inert','ice'].includes(t.o.kind)?2:1;record();
  }
  for(const a of bodies)if(live(a)&&!a.fixed){const speed=Math.hypot(a.vx,a.vy),factor=speed?Math.max(0,speed-friction*dt)/speed:0;a.vx*=factor;a.vy*=factor;}
  if(step%8===0)record();
 }
 // An unsuccessful outer entry must not turn a fallen stone into an edge settlement.
 for(const a of bodies)if(live(a)&&!a.fixed&&(a.x<0||a.x>14||a.y<0||a.y>14)){record();this.remove(a.o);}
 record();const moving=bodies.filter(b=>!b.fixed&&s.objects.includes(b.o)&&(Math.abs(b.x-initial.get(b.o.id).x)+Math.abs(b.y-initial.get(b.o.id).y)>.001));const fixed=s.objects.filter(o=>o.space==='board'&&o.z===0&&!moving.some(b=>b.o===o));const occupied=new Set(fixed.flatMap(o=>this.footprint(o).map(q=>q.x+','+q.y)));if(s.choice?.type==='celestial')occupied.add(s.choice.x+','+s.choice.y);const candidates=moving.flatMap(b=>Array.from({length:225},(_,i)=>({b,x:i%15,y:Math.floor(i/15),d:(i%15-b.x)**2+(Math.floor(i/15)-b.y)**2}))).sort((a,b)=>a.d-b.d||a.b.o.id-b.b.o.id);const placed=new Set();for(const c of candidates){const key=c.x+','+c.y;if(placed.has(c.b)||occupied.has(key))continue;c.b.o.x=c.x;c.b.o.y=c.y;placed.add(c.b);occupied.add(key);}s.trace=trace;const count=[...moved].filter(id=>id!==source.id&&(!s.objects.some(o=>o.id===id)||s.objects.some(o=>o.id===id&&(o.x!==initial.get(id).x||o.y!==initial.get(id).y)))).length;s.lastShot={object:source.id,count,boosted,impacts,elapsed:clock,duration:Math.max(.18,clock/1.65+.1)};
};
});
