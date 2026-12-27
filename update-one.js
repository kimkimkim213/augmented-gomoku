(function(root,factory){if(typeof module!=='undefined')module.exports=factory;else factory(root.Gomoku);})(globalThis,function(api){
'use strict';
const {Game,CARDS,inside,clone}=api,P=Game.prototype,orth=[[1,0],[-1,0],[0,1],[0,-1]];
// Provisional balance choices, not additional confirmed rules. No expiry until decided.
api.UPDATE_ONE_SETTINGS={diamagneticTurns:null,chameleonCapyVotes:[1,1,0],chameleonNeutralVotes:[0,0,1],dudDelay:1};
const additions=[
 ['A035','염색약','상하좌우에 내 색 돌이 2개 이상 붙은 상대 색 지상 일반 돌만 염색합니다. 주인은 그대로입니다.'],
 ['A036','석화','돌 하나를 상대의 두 차례 동안 무생물로 바꿉니다.'],
 ['A039','생명 부여','무생물이나 드라이아이스를 내 일반 돌로 바꿉니다. 불발탄은 다시 작동하는 폭탄이 됩니다.'],
 ['A040','사망신고','손패의 석화 1장을 강화합니다. 석화한 돌은 시간이 지나도 원래대로 돌아오지 않습니다.'],
 ['A044','공생','두 돌을 공생으로 연결합니다.'],
 ['A045','얽힘','손패의 공생 1장을 얽힘으로 강화합니다.'],
 ['A046','거울','이동 가능한 기물이나 동물과 같은 줄의 다른 돌을 거울로 연결합니다.'],
 ['A049','자석','자석을 설치합니다.'],
 ['A050','반자성체','돌 하나를 반자성체로 바꿉니다.'],
 ['A051','스위치','내 돌 둘 이상과 상하좌우로 붙은 상대 돌을 그중 하나와 바꿉니다. 지상 일반 돌만 가능합니다.'],
 ['A053','보험','돌 하나에 보험을 적용합니다.'],
 ['A055','밀수업자','순서와 관계없이 버린 돌 더미에서 돌 하나를 골라 원하는 빈자리에 놓습니다.'],
 ['A058','기폭장치','손패의 폭탄 1장을 결합 폭탄으로 강화합니다.'],
 ['A059','불발탄','터지기 전의 폭탄을 불발탄으로 바꿉니다.'],
 ['A079','마리오 버섯','위나 아래에 빈칸이 있는 일반 돌을 버섯 돌로 키웁니다.'],
 ['A082','체스-비숍','내 일반 돌을 비숍으로 바꿉니다.'],
 ['A099','변온동물','변온동물을 놓습니다.']
];
const additionTags={
 A035:['연금술'],A036:['연금술'],A039:['생명공학','연금술'],A040:['생명공학','연금술'],
 A044:['생명공학','결속'],A045:['물리','결속'],A046:['결속','차원'],A049:['물리','기계'],
 A050:['물리','연금술'],A051:['차원'],A053:['보호'],A055:['재활용'],
 A058:['기계','폭발물'],A059:['폭발물','보호'],A079:['대규모','이세계'],A082:['체스'],A099:['생물','생명공학']
};
for(const [id,name,description] of additions)CARDS.push({id,name,description,tags:additionTags[id],rules:description,details:'',system:false});
CARDS.find(c=>c.id==='A049').rules='설치 즉시, 이후 매 턴 상하좌우 두 칸 안에서 가장 가까운 이동 가능한 돌 하나를 한 칸 당깁니다.';
CARDS.find(c=>c.id==='A050').rules='돌 하나를 골라 다른 효과에 의해 강제로 움직이지 않게 합니다.';
CARDS.find(c=>c.id==='A053').rules='선택한 돌이 제거될 때 한 번만 막아 줍니다.';
CARDS.find(c=>c.id==='A059').rules='설치된 폭탄이 터지기 전에 무생물로 바꿉니다. 생명 부여로 다시 작동시킬 수 있습니다.';
CARDS.find(c=>c.id==='A082').rules='내 색의 지상 일반 돌을 선택합니다. 비숍은 대각선으로 최대 8칸 이동하며 다른 돌을 넘지 못합니다. 이동은 1턴을 씁니다.';
CARDS.find(c=>c.id==='A044').rules='두 돌 중 하나가 움직이면 다른 돌도 같은 방향으로 같은 거리만큼 움직입니다. 상대 돌과 연결하면 다음 내 턴부터 함께 움직입니다.';
CARDS.find(c=>c.id==='A079').rules='일반 돌 하나를 바로 위나 아래 빈칸까지 늘립니다. 세로 두 칸을 차지하는 한 돌이 됩니다.';
CARDS.find(c=>c.id==='A099').rules='주변 여덟 칸에서 가장 많은 진영을 따릅니다. 놓은 사람만 직접 한 칸씩 움직일 수 있습니다.';
CARDS.find(c=>c.id==='A046').rules='같은 행 또는 열의 돌 두 개를 선택합니다. 하나는 직접 이동 가능한 체스 기물, 카피바라, 카멜레온이어야 합니다. 두 돌의 중간을 축으로 이동을 반사합니다. 상대 돌과 연결하면 다음 내 턴부터 함께 움직입니다.';
CARDS.find(c=>c.id==='A079').details='분열 시 원래 점유 칸 중 한 칸에 일반 돌 1개가 남습니다. 폭발로 파괴되면 잔류 돌 없이 소멸합니다.';
api.UPDATE_ONE_IDS=additions.map(c=>c[0]);
const disabledCards=new Set(['A035','A044','A045','A046','A051','A097']);
P.cardEnabled=function(id){return !disabledCards.has(id);};
const old={};for(const k of ['init','stone','eligibleStone','resistance','legalMove','canUse','advancedAction','begin','finish','victory','remove','processEvent','hasAction'])old[k]=P[k];
P.init=function(){const s=old.init.call(this);s.bonds ||= [];s.fusedBombs ||= [0,0];s.permanentPetrify ||= [0,0];s.entangledHand ||= [0,0];return s;};
// Draft upgrades enhance a held card immediately without taking an action.
api.upgradeFields={};
const draftUpgrades={A008:['A007','redHand'],A098:['A033','upgraded'],A040:['A036','permanentPetrify'],A045:['A044','entangledHand'],A058:['A007','fusedBombs']};
P.plainBombCount=function(p=this.s.player){
 const s=this.init();
 return s.hands[p].filter(id=>id==='A007').length-s.redHand[p]-s.fusedBombs[p];
};
for(const [base,field] of Object.values(draftUpgrades))(api.upgradeFields[base] ||= []).push(field);
const availableBeforeUpgrade=P.available,acquireBeforeUpgrade=P.acquire;
P.available=function(id,p=this.s.player){const spec=draftUpgrades[id],s=this.init();if(spec&&(spec[0]==='A007'?this.plainBombCount(p)<=0:s.hands[p].filter(x=>x===spec[0]).length<=s[spec[1]][p]))return false;return availableBeforeUpgrade.call(this,id,p);};
P.acquire=function(id,p=this.s.player){const spec=draftUpgrades[id];if(!spec)return acquireBeforeUpgrade.call(this,id,p);const s=this.init();if(spec[0]==='A007'?this.plainBombCount(p)<=0:s.hands[p].filter(x=>x===spec[0]).length<=s[spec[1]][p])throw Error('No held card to upgrade: '+id);acquireBeforeUpgrade.call(this,id,p);s.hands[p].splice(s.hands[p].lastIndexOf(id),1);s[spec[1]][p]++;s.stats[id].used++;};
P.stone=function(...args){const o=old.stone.apply(this,args);if(o.kind==='ice')o.expires=this.s.turn+5;if(o.kind==='chameleon')o.side=1<<o.owner;return o;};
P.eligibleStone=function(o){return old.eligibleStone.call(this,o)||o?.kind==='chameleon';};
P.resistance=function(o,channel='move'){if(o?.kind==='magnet')return channel==='move'||channel==='stack'?Infinity:0;return old.resistance.call(this,o,channel);};
P.transformable=function(o){return !!o&&o.space==='board'&&!o.king&&(this.eligibleStone(o)||o.kind==='giant');};
P.changeSide=function(o,side){o.side=side;if(o.petrified){o.petrified.side=side;if(side!==(1<<o.owner)){o.petrified.role=null;delete o.petrified.rebuild;}}if(o.role&&side!==(1<<o.owner)){o.role=null;delete o.rebuild;}return o;};
P.changeKind=function(o,kind,side){o.kind=kind;o.side=side;o.role=null;delete o.rebuild;for(const e of this.s.events)if(e.type==='hole'&&e.target===o.id&&!this.eligibleStone(o)&&o.kind!=='snake')this.preview(e);return o;};
P.chameleonVote=function(o){const counts=[0,0,0];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const n=this.at(o.x+dx,o.y+dy,o.z);if(!n||!this.transformable(n))continue;const votes=n.side===3?api.UPDATE_ONE_SETTINGS.chameleonCapyVotes:n.side===0?api.UPDATE_ONE_SETTINGS.chameleonNeutralVotes:n.side===1?[1,0,0]:[0,1,0];votes.forEach((v,i)=>counts[i]+=v);}const max=Math.max(...counts),w=counts.map((n,i)=>n===max?i:-1).filter(i=>i>=0);return w.length===1?[1,2,0][w[0]]:null;};
P.updateChameleons=function(){
 const updates=[];
 for(const o of this.s.objects){
  if(o.kind!=='chameleon'||o.space!=='board')continue;
  const side=this.chameleonVote(o);
  if(side!==null)updates.push([o,side]);
 }
 for(const [o,side]of updates)this.changeSide(o,side);
};
P.growthObject=function(o,dy=1){return {...o,kind:'giant',cells:[[0,0],[0,dy]]};};
P.growLegal=function(o,dy){if(dy===undefined)return this.growLegal(o,-1)||this.growLegal(o,1);if(dy!==-1&&dy!==1)return false;if(!o||o.kind!=='normal'||o.king||o.space!=='board')return false;const cells=this.footprint(this.growthObject(o,dy));return cells.every(q=>inside(q.x,q.y)&&(!this.at(q.x,q.y,o.z)||this.at(q.x,q.y,o.z)===o))&&(o.z===0||cells.every(q=>this.columnOpen(q.x,q.y)&&this.at(q.x,q.y,o.z-1)));};
P.externalMovable=function(o,strength=1){return !!o&&o.space==='board'&&!o.diamagnetic&&this.resistance(o)<=strength;};
// New-entry/zero-gravity windows follow the latest application; periodic clocks stay independent.
P.settleGravityEntries=function(previous){
 if(this.gravitySettling||this.zeroGravity())return;
 const window=this.s.gravityEntry,e=window?(this.s.turn<window.until?window:null):this.s.events.find(e=>['gravity','anti'].includes(e.type)&&e.reapplied);if(!e)return;
 const entrants=this.s.objects.filter(o=>o.space==='board'&&o.z===0&&!previous.some(p=>p.id===o.id&&p.space==='board')&&o.gravityEntryTurn!==this.s.turn);
 for(const o of entrants)o.gravityEntryTurn=this.s.turn;
 const active=new Set(entrants.filter(o=>this.externalMovable(o,0)).map(o=>o.id)),seen=new Set();
 this.gravitySettling=true;
 try{while(active.size){const key=JSON.stringify(this.s.objects.filter(o=>active.has(o.id)).map(o=>[o.id,o.x,o.y]));if(seen.has(key))break;seen.add(key);
  const moves=this.gravityPlan({...e,dy:e.type==='gravity'?1:-1}).filter(m=>active.has(m.o.id));
  const plan=this.linkedPlan(moves,{external:true,strength:0});if(!plan?.length)break;
  if(plan.some(m=>!this.transferCheck(m.o,m).ok))break;
  const before=clone(this.s.objects);this.commitMoves(plan,'gravity-entry');this.contacts(before);this.validateSnakeConnections();
  for(const id of active){const o=this.s.objects.find(o=>o.id===id);if(!o||o.z!==0||!this.externalMovable(o,0))active.delete(id);}
 }}finally{this.gravitySettling=false;}
};
// Expand a whole connected component before testing occupancy; swaps and cycles are legal.
P.linkedPlan=function(initial,{external=false,strength=Infinity}={}){const plan=new Map(),queue=[...initial];while(queue.length){const m=queue.shift(),o=m.o;if(!o||o.space!=='board'||external&&!this.externalMovable(o,strength))return null;const prev=plan.get(o.id);if(prev){if(prev.x!==m.x||prev.y!==m.y)return null;continue;}plan.set(o.id,m);for(const link of this.s.bonds||[]){if(link.moveFrom>this.s.turn||!link.ids.includes(o.id))continue;const other=this.s.objects.find(t=>t.id===link.ids.find(id=>id!==o.id));if(!other||other.space!=='board')return null;let dx=m.x-o.x,dy=m.y-o.y;if(link.type==='mirror'){if(link.axis==='x')dx=-dx;else dy=-dy;}queue.push({o:other,x:other.x+dx,y:other.y+dy});}}
 const occupied=new Set();for(const m of plan.values())for(const q of this.footprint(m.o,m.x,m.y)){const key=[q.x,q.y,m.o.z].join(',');if(!inside(q.x,q.y)||occupied.has(key))return null;occupied.add(key);const block=this.at(q.x,q.y,m.o.z);if(block&&!plan.has(block.id))return null;}return [...plan.values()];};
P.commitMoves=function(plan,type='linked'){if(!plan)return false;const before=clone(this.s.objects);for(const m of plan){m.o.x=m.x;m.o.y=m.y;}this.motionDiff(type,before);this.updateChameleons();return true;};
P.directMover=function(o,p=this.s.player){return !!o&&o.space==='board'&&o.z===0&&(o.owner===p&&['capy','chameleon'].includes(o.kind)||!!o.role&&(o.owner===p||o.kind==='capy'));};
P.legalMove=function(o,x,y,p=this.s.player){if(!this.directMover(o,p)||!inside(x,y))return false;const dx=x-o.x,dy=y-o.y,ax=Math.abs(dx),ay=Math.abs(dy);let valid=false;if(o.owner===p&&['capy','chameleon'].includes(o.kind)&&ax+ay===1)valid=true;if(o.role==='knight'&&ax*ay===2)valid=true;if(o.role==='rook'&&((dx===0)!==(dy===0))&&ax+ay<=8)valid=true;if(o.role==='bishop'&&ax===ay&&ax>0&&ax<=8)valid=true;if(!valid)return false;if(o.role!=='knight')for(let i=1;i<Math.max(ax,ay);i++)if(this.at(o.x+Math.sign(dx)*i,o.y+Math.sign(dy)*i,o.z))return false;return !!this.linkedPlan([{o,x,y}]);};
P.hasAction=function(p){return old.hasAction.call(this,p)||this.s.objects.some(o=>this.directMover(o,p)&&orth.some(([dx,dy])=>this.legalMove(o,o.x+dx,o.y+dy,p)));};
P.supportCount=function(o,p){
 return [[0,1],[0,-1],[1,0],[-1,0]].filter(([dx,dy])=>this.at(o.x+dx,o.y+dy)?.side===(1<<p)).length;
};
P.cardTarget=function(id,o,p=this.s.player){if(id==='A082')return this.canRole(o,p);if(id==='A059')return o?.space==='board'&&o.kind==='bomb'&&this.s.events.some(e=>e.type==='bomb'&&e.object===o.id);if(id==='A079')return this.growLegal(o);if(['A050','A053'].includes(id))return !!o&&o.space==='board'&&(this.transformable(o)||o.king||o.kind==='bomb')&&(id==='A050'?!o.diamagnetic:!o.insured);if(!this.transformable(o))return false;if(id==='A035'||id==='A051'){
 if(o.kind!=='normal'||o.z!==0||o.role||o.king||this.at(o.x,o.y,1))return false;
 return o.side===(1<<p)?id==='A051':o.side===(1<<(1-p))&&this.supportCount(o,p)>=2;
}if(id==='A039')return ['inert','ice'].includes(o.kind);if(['A044','A046'].includes(id))return o.z===0;return ['A036','A040'].includes(id);};
P.pairLegal=function(id,a,b,axis='x',p=this.s.player){if(!this.cardTarget(id,a,p)||!this.cardTarget(id,b,p)||a===b)return false;if(id==='A051')return a.side!==b.side&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1&&!!this.linkedPlan([{o:a,x:b.x,y:b.y},{o:b,x:a.x,y:a.y}],{external:true,strength:1});if(id==='A046')return (a.x===b.x||a.y===b.y)&&[a,b].some(o=>this.directMover(o,o.owner));return !(this.s.bonds||[]).some(l=>l.ids.includes(a.id)&&l.ids.includes(b.id));};
P.releaseLegal=function(o,x,y){return !!o&&inside(x,y)&&this.footprint(o,x,y).every(q=>inside(q.x,q.y)&&!this.at(q.x,q.y));};
P.canUse=function(id,p=this.s.player){if(!this.cardEnabled(id))return false;const s=this.init();if(!api.UPDATE_ONE_IDS.includes(id))return old.canUse.call(this,id,p);if(id==='A045')return s.hands[p].filter(id=>id==='A044').length>s.entangledHand[p];if(id==='A040')return s.hands[p].filter(id=>id==='A036').length>s.permanentPetrify[p];if(id==='A058')return this.plainBombCount(p)>0;if(['A049','A099'].includes(id))return this.empty().length>0;if(id==='A055')return s.queue.some(o=>this.empty().some(q=>this.releaseLegal(o,q.x,q.y)));if(['A044','A046','A051'].includes(id)){const a=s.objects.filter(o=>this.cardTarget(id,o,p));return a.some(o=>a.some(t=>this.pairLegal(id,o,t,'x',p)||id==='A046'&&this.pairLegal(id,o,t,'y',p)));}return s.objects.some(o=>this.cardTarget(id,o,p));};
P.magnetSites=function(h){if(!h||h.space!=='board')return [];return this.s.objects.filter(o=>o.z===0&&this.externalMovable(o,1)&&o!==h&&(o.x===h.x||o.y===h.y)&&Math.abs(o.x-h.x)+Math.abs(o.y-h.y)<=2).map(o=>({o,x:o.x+Math.sign(h.x-o.x),y:o.y+Math.sign(h.y-o.y)})).filter(m=>this.linkedPlan([m],{external:true,strength:1}));};
P.previewMagnet=function(e){const h=this.s.objects.find(o=>o.id===e.object),sites=this.magnetSites(h),dist=m=>Math.abs(m.o.x-h.x)+Math.abs(m.o.y-h.y),min=sites.length?Math.min(...sites.map(dist)):0,nearest=sites.filter(m=>dist(m)===min),m=nearest.length?this.pick(nearest):null;e.target=m?.o.id??null;e.to=m?{x:m.x,y:m.y}:null;};
P.processEvent=function(e){if(e.type!=='magnet')return old.processEvent.call(this,e);const h=this.s.objects.find(o=>o.id===e.object);if(!h)return;const m=this.magnetSites(h).find(m=>m.o.id===e.target&&m.x===e.to?.x&&m.y===e.to?.y);if(m)this.commitMoves(this.linkedPlan([m],{external:true,strength:1}),'magnet');else this.log('자석 · 예고 대상 무효, 이번 회차 소모');e.due++;this.previewMagnet(e);};
P.advancedAction=function(a){const s=this.s,p=s.player,o=s.objects.find(o=>o.id===a.target),id=a.id,done=()=>{this.consume(id);this.finish();return {ok:true};};
 if(a.type==='move'){if(!this.legalMove(o,a.x,a.y))return this.fail('이동할 수 없는 위치입니다.');const plan=this.linkedPlan([{o,x:a.x,y:a.y}]);if(plan.some(m=>!this.transferCheck(m.o,m).ok))return this.fail('전송 출구가 막혔습니다.');this.commitMoves(plan);this.log('직접 이동');this.finish();return {ok:true};}
 if(a.type!=='card')return old.advancedAction.call(this,a);
 if(!this.cardEnabled(id))return this.fail('현재 비활성화된 증강입니다.');
 if(id==='A014'){const plan=this.linkedPlan([{o,x:a.x,y:a.y}],{external:true,strength:2});if(!o||Math.abs(a.x-o.x)+Math.abs(a.y-o.y)!==1||!plan||plan.some(m=>!this.transferCheck(m.o,m).ok))return this.fail('연결된 돌의 이동 공간 또는 저항을 확인하세요.');this.commitMoves(plan);for(const m of plan)this.cutSnake(m.o);return done();}
 if(id==='A007'&&s.fusedBombs[p]>0){if(this.placementZ(a.x,a.y,'bomb')!==0)return this.fail('빈 지상 칸을 선택하세요.');const bomb=this.stone(a.x,a.y,p,'bomb');bomb.fused=true;if(this.plainBombCount(p)<0&&s.redHand[p]>0)s.redHand[p]--;s.fusedBombs[p]--;s.events.push({type:'bomb',object:bomb.id,due:s.turn,period:1,activateNow:true});return done();}
 if(!api.UPDATE_ONE_IDS.includes(id))return old.advancedAction.call(this,a);
 if(id==='A045'){s.entangledHand[p]++;return done();}
 if(id==='A040'){s.permanentPetrify[p]++;return done();}
 if(id==='A058'){if(this.plainBombCount(p)<=0)return this.fail('강화하지 않은 폭탄이 필요합니다.');this.consume(id);s.fusedBombs[p]++;this.log('기폭장치 + 폭탄 합성 · 행동 비용 없음');return {ok:true};}
 if(['A049','A099'].includes(id)){if(!inside(a.x,a.y)||this.at(a.x,a.y))return this.fail('빈 지상 칸을 선택하세요.');const n=this.stone(a.x,a.y,p,id==='A049'?'magnet':'chameleon');if(id==='A049'){const e={type:'magnet',object:n.id,due:s.turn,activateNow:true};this.previewMagnet(e);s.events.push(e);}this.updateChameleons();return done();}
 if(id==='A055'){const q=s.queue.find(o=>o.id===a.queueId);if(!this.releaseLegal(q,a.x,a.y))return this.fail('버린 돌 더미의 돌과 전체를 놓을 빈 공간을 선택하세요.');s.queue=s.queue.filter(o=>o!==q);Object.assign(q,{space:'board',x:a.x,y:a.y,z:0});s.objects.push(q);return done();}
 if(!this.cardTarget(id,o,p))return this.fail('이 카드의 유효한 대상 돌을 선택하세요.');
 if(['A044','A046','A051'].includes(id)){const t=s.objects.find(o=>o.id===a.second);if(!this.pairLegal(id,o,t,a.axis))return this.fail('연동 또는 교환 가능한 두 돌을 선택하세요.');if(id==='A051')this.commitMoves(this.linkedPlan([{o,x:t.x,y:t.y},{o:t,x:o.x,y:o.y}],{external:true,strength:1}),'switch');else s.bonds.push({id:s.nextId++,...(o.owner===1-p||t.owner===1-p?{moveFrom:s.turn+2}:{}),type:id==='A044'?(s.entangledHand[p]>0?'entangled':'symbiosis'):'mirror',ids:[o.id,t.id],axis:o.y===t.y?'x':'y',axisPosition:o.y===t.y?(o.x+t.x)/2:(o.y+t.y)/2});if(id==='A044'&&s.entangledHand[p]>0){s.entangledHand[p]--;this.s.bonds.at(-1).shared=[this.sharedState(o),this.sharedState(t)];}return done();}
 if(id==='A035'){if(a.side!==(1<<p))return this.fail('내 색으로만 변경할 수 있습니다.');this.changeSide(o,a.side);}
 if(id==='A036'&&s.permanentPetrify[p]>0){s.permanentPetrify[p]--;delete o.petrified;this.changeKind(o,'inert',0);return done();}
 if(id==='A036'){if(!o.petrified)o.petrified={kind:o.kind,side:o.side,role:o.role,rebuild:o.rebuild,owner:o.owner,caster:p,remaining:2,created:s.turn};if(o.kind==='giant'&&!o.cells){o.cells=this.footprint(o).map(q=>[q.x-o.x,q.y-o.y]);o.petrified.generatedCells=true;}this.changeKind(o,'inert',0);}
 if(id==='A039'&&o.dormantBomb){const saved=o.dormantBomb;delete o.dormantBomb;delete o.petrified;this.changeKind(o,'bomb',saved.side);s.events.push({...saved.event,object:o.id,due:s.turn+saved.remaining});return done();}
 if(id==='A039'||id==='A040'){delete o.petrified;this.changeKind(o,id==='A039'?'normal':'inert',id==='A039'?1<<p:0);if(id==='A039'){o.owner=p;delete o.cells;delete o.shape;}}
 if(id==='A079'){const dy=a.dy??1;if(!this.growLegal(o,dy))return this.fail('선택한 방향으로 커질 공간이 필요합니다.');delete o.petrified;this.changeKind(o,'giant',o.side);o.cells=[[0,0],[0,dy]];}
 if(id==='A050'){o.diamagnetic=true;const turns=api.UPDATE_ONE_SETTINGS.diamagneticTurns;if(turns!==null)o.diamagneticUntil=s.turn+turns;}
 if(id==='A053')o.insured=true;
 if(id==='A059'){const event=s.events.find(e=>e.type==='bomb'&&e.object===o.id);o.dormantBomb={event:clone(event),remaining:Math.max(1,event.due-s.turn),side:o.side};s.events=s.events.filter(e=>!(e.type==='bomb'&&e.object===o.id));this.changeKind(o,'inert',0);this.log('불발탄 · 폭탄 비활성화');}
 if(id==='A082'){o.role='bishop';if(s.kingLost[p])o.rebuild=true;}
 return done();
};
const sharedKeys=['kind','side','cells','shape','rotation','role','rebuild','expires','petrified','insured','diamagnetic','diamagneticUntil','dormantBomb','red','fused'];
P.sharedState=function(o){const state={};for(const k of sharedKeys)if(o[k]!==undefined)state[k]=clone(o[k]);return state;};
P.syncEntanglement=function(){const objects=[...this.s.objects,...this.s.queue],links=this.s.bonds.filter(b=>b.type==='entangled');for(let pass=0;pass<=links.length;pass++){let changed=false;for(const b of links){const pair=b.ids.map(id=>objects.find(o=>o.id===id));if(pair.some(o=>!o))continue;const current=pair.map(o=>this.sharedState(o));if(!b.shared){b.shared=current;continue;}for(const k of sharedKeys){const sources=current.map((v,i)=>JSON.stringify(v[k])!==JSON.stringify(b.shared[i][k])?i:-1).filter(i=>i>=0);if(!sources.length)continue;if(sources.length===2&&JSON.stringify(current[0][k])!==JSON.stringify(current[1][k]))throw Error('얽힘 상태 변경이 충돌합니다.');const value=current[sources[0]][k];for(const o of pair){if(value===undefined)delete o[k];else o[k]=clone(value);}changed=true;}for(const o of pair)if(o.role&&o.side!==(1<<o.owner)){o.role=null;delete o.rebuild;}b.shared=pair.map(o=>this.sharedState(o));}if(!changed)break;}
 for(const o of objects.filter(o=>o.space==='board'))if(links.some(b=>b.ids.includes(o.id)))for(const q of this.footprint(o)){if(!inside(q.x,q.y)||objects.some(t=>t!==o&&t.space==='board'&&t.z===o.z&&this.footprint(t).some(c=>c.x===q.x&&c.y===q.y)))throw Error('얽힘 변환 공간이 막혔습니다.');}
};
P.tickPetrification=function(){for(const o of [...this.s.objects,...this.s.queue]){const t=o.petrified;if(t&&t.caster!==this.s.player&&t.created<this.s.turn&&t.lastTick!==this.s.turn){t.lastTick=this.s.turn;if(--t.remaining<=0){o.kind=t.kind;o.side=t.side;o.role=t.role;if(t.generatedCells)delete o.cells;delete o.petrified;if(t.rebuild)o.rebuild=true;}}if(o.diamagneticUntil!==undefined&&o.diamagneticUntil<=this.s.turn){delete o.diamagnetic;delete o.diamagneticUntil;}}};
const freeCards=new Set(['A017','A019','A096','A095','A050','A053','A059','A013','A081','A082','A083','A044','A046','A027','A097']);
P.isFreeCard=function(id){return freeCards.has(id)&&!(id==='A017'&&this.s.ruleset==='leaky');};
const usableBeforeLimit=P.canUse;
P.canUse=function(id,p=this.s.player){
 if(freeCards.has(id)&&p===this.s.player&&this.s.freeCardTurn===this.s.turn&&!this.buildingDraft&&!this.s.draft)return false;
 return usableBeforeLimit.call(this,id,p);
};
P.finish=function(...args){
 if(freeCards.has(this.actionId)){
  const s=this.s;
  s.freeCardTurn=s.turn;
  this.actionId=null;
  this.resolveImmediateEvents();
  this.syncEntanglement();
  if(!this.victory())this.kings();
  this.log('턴 무소모 카드 사용 · 이번 턴에 추가로 한 수를 둘 수 있습니다.');
  this.autoPass();
  return;
 }
 this.syncEntanglement();this.tickPetrification();this.syncEntanglement();return old.finish.apply(this,args);
};
P.remove=function(o,force=false){if(!o)return false;if(!force&&(o.insured||this.defendedIds?.has(o.id))){if(o.insured){delete o.insured;this.defendedIds?.add(o.id);(this.s.defenses ||= []).push({id:o.id,turn:this.s.turn,x:o.x,y:o.y});this.log('보험 · 삭제 1회 방어');}return false;}if(o.king)for(const t of [...this.s.objects,...this.s.queue])if(t.owner===o.owner&&t.petrified){t.petrified.role=null;delete t.petrified.rebuild;}old.remove.call(this,o);if(!this.s.objects.includes(o)&&!this.s.queue.includes(o)){this.s.bonds=(this.s.bonds||[]).filter(l=>!l.ids.includes(o.id));return true;}return false;};
api.LINE_CLEAR_LOG='테트리스 · 가로 15칸 한 줄 제거';
P.clearTetris=function(){const selected=new Map();for(const z of new Set(this.s.objects.filter(o=>o.space==='board').map(o=>o.z)))for(let y=0;y<15;y++){let run=[];const flush=()=>{if(run.length===15&&run.some(o=>o.shape))for(const o of run)selected.set(o.id,o);run=[];};for(let x=0;x<=15;x++){const o=x<15&&this.at(x,y,z);if(o)run.push(o);else flush();}}
 if(!selected.size)return false;const remains=[];let changed=false;for(const o of selected.values()){if(!this.s.objects.includes(o))continue;if(o.kind==='bomb'){this.explode(o);changed=true;}else{const cells=this.footprint(o);if(this.remove(o)){changed=true;if(cells.length>1)remains.push({o,cells});}}}for(const {o,cells}of remains){const free=cells.filter(q=>!this.at(q.x,q.y,o.z));if(free.length){const q=this.pick(free),n=this.stone(q.x,q.y,o.owner,'normal',o.z);n.side=o.side;}}if(changed){this.log(api.LINE_CLEAR_LOG);this.fall();}return changed;};
// Count distinct stones as hasWinningLine does, even across a giant footprint.
P.forcingLines=function(objects,p,attacksOnly=false){
 const board=Array(225),goal=this.s.six?6:5,lines=new Map(),fours=new Map(),threes=[];
 for(const o of objects)if(o.space==='board'&&o.z===0)
  for(const q of this.footprint(o))board[q.y*15+q.x]=o;
 for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
  const extensions=new Map();
  for(let start=0;start<225;start++){
   const ids=new Set(),gaps=[],cells=[];
   for(let x=start%15,y=Math.floor(start/15);inside(x,y);x+=dx,y+=dy){
    const i=y*15+x,o=board[i];
    if(!o){if(gaps.push(i)>2)break;}
    else if(o.side&(1<<p))ids.add(o.id);
    else break;
    cells.push(i);
    if(ids.size+gaps.length<goal)continue;
    if(!gaps.length)lines.set(cells.join(','),goal+'목');
    else if(gaps.length===1){
     if(!fours.has(gaps[0]))fours.set(gaps[0],[]);
     fours.get(gaps[0]).push({axis:dx+','+dy,ids});
    }
    else for(const a of gaps){
     const key=a+':'+[...ids].join(',');
     if(!extensions.has(key))extensions.set(key,{a,ids,ends:new Set()});
     extensions.get(key).ends.add(a===gaps[0]?gaps[1]:gaps[0]);
    }
    break;
   }
  }
  // A live three must extend to two distinct winning points on this axis.
  for(const {a,ids,ends} of extensions.values())if(ends.size>=2&&!fours.has(a))
   threes.push({axis:dx+','+dy,a,ids,ends,key:[a,...ends].join('.')});
 }
 if(attacksOnly){
  const attacks=new Set();
  for(const group of fours.values())for(const f of group)attacks.add('4:'+f.axis+':'+[...f.ids].join(','));
  for(const t of threes)attacks.add('3:'+t.axis+':'+[...t.ids].join(','));
  return attacks;
 }
 // A 33 or 34 must share a stone. Two separate winning points still force a win.
 const crosses=(t,u)=>t.axis!==u.axis&&[...t.ids].some(id=>u.ids.has(id));
 const points=[...fours.keys()].sort((a,b)=>a-b);
 for(const [i,a] of points.entries()){
  for(const b of points.slice(i+1))lines.set('4:'+a+':'+b,'열린 4 또는 44');
  for(const t of threes)if(a!==t.a&&!t.ends.has(a)&&fours.get(a).some(f=>crosses(t,f)))lines.set('34:'+a+':'+t.key,'34');
 }
 for(const [i,t] of threes.entries())for(const u of threes.slice(i+1))
  if(crosses(t,u)&&![t.a,...t.ends].some(a=>a===u.a||u.ends.has(a)))lines.set('33:'+t.key+':'+u.key,'33');
 return lines;
};
P.movementThreat=function(before,p){
 const now=new Map(this.s.objects.map(o=>[o.id,o]));
 if(!before.some(o=>{
  const t=now.get(o.id);
  return o.space==='board'&&t?.space==='board'&&(o.x!==t.x||o.y!==t.y||o.z!==t.z);
 }))return null;
 const after=this.forcingLines(this.s.objects,p);
 if(!after.size)return null;
 const prior=this.forcingLines(before,p);
 for(const [key,name] of after)if(!prior.has(key))return name;
 return null;
};
// Validate the optional move separately so a rejected destination preserves the shot.
const rewardMove=P.rewardMove;
P.rewardMove=function(q=null){
 if(q&&this.s.reward){
  const probe=Object.create(P);
  probe.s=clone(this.s);
  probe.pendingFinish=this.pendingFinish;
  probe.actionBefore=this.s.objects;
  probe.moveCheck={turn:this.s.turn,player:this.s.player};
  probe.victory=function(){P.victory.call(this);return true;};
  const result=rewardMove.call(probe,q);
  if(!result.ok)return result;
  if(probe.moveCheck.reason)return this.fail('돌 이동으로 '+probe.moveCheck.reason+'을 만들 수 없습니다.');
 }
 return rewardMove.call(this,q);
};
const performAction=P.advancedAction;
const reachable=P.legalMove;
P.legalMove=function(o,x,y,p=this.s.player){
 if(!reachable.call(this,o,x,y,p))return false;
 if(this.moveCheck)return true;
 return this.previewMovement({type:'move',target:o.id,x,y},p);
};
P.previewMovement=function(action,p=this.s.player){
 const probe=Object.create(P);
 probe.s=clone(this.s);probe.s.player=p;
 probe.actionBefore=this.s.objects;
 probe.victory=function(){P.victory.call(this);return true;};
 return probe.advancedAction(action).ok;
};
P.advancedAction=function(a){
 if(a.type!=='move'&&(a.type!=='card'||a.id==='A034'))return performAction.call(this,a);
 // Billiards permits threats from the shot itself. rewardMove checks the optional follow-up.
 if(a.type==='card'&&a.id==='A033'&&this.s.upgraded[this.s.player]>0)return performAction.call(this,a);
 const check=this.moveCheck={turn:this.s.turn,player:this.s.player};
 try{
  const result=performAction.call(this,a);
  return check.reason?this.fail('돌 이동으로 '+check.reason+'을 만들 수 없습니다.'):result;
 }finally{delete this.moveCheck;}
};
P.victory=function(){
 this.syncEntanglement();this.updateChameleons();this.syncEntanglement();while(this.clearTetris()){}this.updateChameleons();
 const check=this.moveCheck;
 if(check&&check.turn===this.s.turn&&this.actionBefore){
  check.reason=this.movementThreat(this.actionBefore,check.player);
  if(check.reason)return true; // Stop finish before advancing. act rolls back the rejected action.
 }
 return old.victory.call(this);
};
const explode=P.explode;
P.explode=function(o,...args){const outer=!this.defendedIds;if(outer)this.defendedIds=new Set();try{return explode.call(this,o,...args);}finally{if(outer)delete this.defendedIds;}};
const contacts=P.contacts;
P.contacts=function(...args){const outer=!this.defendedIds;if(outer)this.defendedIds=new Set();try{return contacts.apply(this,args);}finally{if(outer)delete this.defendedIds;}};
const transferPoint=P.transferPoint;
P.transferPoint=function(o,to,from=o){const links=this.s.links,result=transferPoint.call(this,o,to,from);if(result.ok&&result.link&&this.s.bonds.some(l=>l.ids.includes(o.id))){const plan=this.linkedPlan([{o,x:result.point.x,y:result.point.y}],{external:true,strength:Infinity});if(!plan){this.s.links=links;return {ok:false};}result.linkedPlan=plan;}return result;};
const absorb=P.absorb;
P.absorb=function(o){if(o?.king)return this.remove(o,true);return absorb.call(this,o);};
const shoot=P.shoot;
P.shoot=function(source,dx,dy){
 const before=clone(this.s),refs=new Map([...this.s.objects,...this.s.queue].map(o=>[o.id,o])),outer=!this.defendedIds;
 if(outer)this.defendedIds=new Set();
 try{shoot.call(this,source,dx,dy);}finally{if(outer)delete this.defendedIds;}
 if(!before.bonds.length)return;
 const original=new Map(before.objects.map(o=>[o.id,o])),moved=this.s.objects.filter(o=>{const a=original.get(o.id);return a&&a.space==='board'&&o.space==='board'&&(a.x!==o.x||a.y!==o.y);}).map(o=>({o,x:o.x,y:o.y}));
 if(!moved.some(m=>before.bonds.some(l=>l.ids.includes(m.o.id))))return;
 for(const m of moved){m.o.x=original.get(m.o.id).x;m.o.y=original.get(m.o.id).y;}
 const plan=this.linkedPlan(moved,{external:true,strength:2});
 if(!plan){for(const key of ['objects','queue'])before[key]=before[key].map(o=>{const ref=refs.get(o.id);if(!ref)return o;for(const k of Object.keys(ref))delete ref[k];return Object.assign(ref,o);});for(const k of Object.keys(this.s))delete this.s[k];Object.assign(this.s,before);this.s.trace=[];this.s.lastShot={object:source.id,count:0,boosted:this.s.upgraded[this.s.player]>0,impacts:[],elapsed:0,duration:.18};this.log('연결 이동 막힘 · 전체 이동 취소');return;}
 this.commitMoves(plan,'physical-linked');
 // Coupled final settlement is one operation. Its trace is presented as a synchronous move.
 this.s.trace=[];this.s.lastShot.count=plan.filter(m=>m.o.id!==source.id&&(m.x!==original.get(m.o.id)?.x||m.y!==original.get(m.o.id)?.y)).length;
};
P.begin=function(){this.syncEntanglement();for(const o of [...this.s.objects,...this.s.queue])if(o.expires!==undefined&&o.expires<=this.s.turn)this.remove(o,true);return old.begin.call(this);};
P.pushable=function(o){return this.externalMovable(o,2);};
P.pushPlan=function(o,dx,dy){
 if(!o||!orth.some(d=>d[0]===dx&&d[1]===dy))return null;
 const x=o.x+dx,y=o.y+dy,plan=this.linkedPlan([{o,x,y}],{external:true,strength:2});
 return plan&&this.previewMovement({type:'card',id:'A014',target:o.id,x,y})?plan:null;
};
const canShift=P.canShift;
P.canShift=function(o,x,y){
 return canShift.call(this,o,x,y)&&!!this.pushPlan(o,x-o.x,y-o.y);
};
const rotationPlan=P.rotationPlan,gravityPlan=P.gravityPlan,neutronSites=P.neutronSites;
P.expandAutoPlan=function(moves,strength){const complete=this.linkedPlan(moves,{external:true,strength});if(complete)return complete;const accepted=new Map();for(const m of moves){const group=this.linkedPlan([m],{external:true,strength});if(group)for(const t of group)accepted.set(t.o.id,t);}return this.linkedPlan([...accepted.values()],{external:true,strength})||[];};
P.rotationPlan=function(e){const original=rotationPlan.call(this,e),moves=this.expandAutoPlan(original.filter(m=>m.allowed),1);return original.map(m=>({...m,allowed:false})).filter(m=>!moves.some(t=>t.o.id===m.o.id)).concat(moves.map(m=>({...m,allowed:true})));};
P.gravityPlan=function(e){return this.expandAutoPlan(gravityPlan.call(this,{...e,dy:e.type==='anti'?-1:1}),0);};
P.neutronSites=function(h){return neutronSites.call(this,h).filter(m=>this.linkedPlan([m],{external:true,strength:1}));};
const act=P.act;
P.act=function(a){
 if(a?.type==='card'&&freeCards.has(a.id)&&this.s.freeCardTurn===this.s.turn)
  return this.fail('턴 무소모 카드는 한 턴에 1장만 사용할 수 있습니다.');
 const length=this.history?.length||0,result=act.call(this,a);
 if(result.ok&&a.type==='card'&&a.id==='A058')this.history.splice(length);
 return result;
};
P.previewUpdateOne=function(id,q,target,options={}){const out={cells:[],arrows:[],valid:true,text:''};if(this.s.draft||this.s.result!==null)return out;const add=(p,kind='target')=>out.cells.push({x:p.x,y:p.y,kind}),first=this.s.objects.find(o=>o.id===target),at=q&&this.at(q.x,q.y);if(['A058','A040','A045'].includes(id)){out.valid=this.canUse(id);out.text=id==='A058'?'폭탄과 무료 합성 · 설치 1차례':'손패 하위 증강 1장 강화';return out;}if(!q)return out;if(['A049','A099'].includes(id))out.valid=inside(q.x,q.y)&&!at;else if(id==='A055')out.valid=this.releaseLegal(this.s.queue.find(o=>o.id===options.queueId),q.x,q.y);else if(['A044','A046','A051'].includes(id)&&first)out.valid=this.pairLegal(id,first,at,options.axis||'x');else out.valid=id==='A079'?this.growLegal(at,options.dy??1):this.cardTarget(id,at);const object=id==='A079'&&at?this.growthObject(at,options.dy??1):id==='A055'?this.s.queue.find(o=>o.id===options.queueId):null;if(object)for(const cell of this.footprint(object,q.x,q.y))add(cell,out.valid?'target':'invalid');else add(q,out.valid?'target':'invalid');if(id==='A051'&&first&&at&&out.valid)for(const m of this.linkedPlan([{o:first,x:at.x,y:at.y},{o:at,x:first.x,y:first.y}],{external:true,strength:1}))out.arrows.push({from:{x:m.o.x,y:m.o.y},to:{x:m.x,y:m.y}});return out;};
});
