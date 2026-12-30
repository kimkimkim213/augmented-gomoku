'use strict';
let updateSide=1,mirrorAxis='x',smuggleId=null,growthDirection=1;
const updateIds=new Set(Gomoku.UPDATE_ONE_IDS),pairCards=new Set(['A044','A046','A051']);
for(const id of updateIds){if(['A058','A040','A045'].includes(id))fields.add(id);else positionCards.add(id);const c=CARDS.find(c=>c.id===id);AugmentText[id]=[c.description,c.rules,c.details];}
for(const id of ['A035','A040','A044','A045','A046','A051','A055','A058','A079'])confirmationCards.add(id);
cardVisuals.A058=['손패 폭탄과 합성','합성 무료 · 설치 1차례',cardVisuals.A007[2]];
cardVisuals.A049=['직선 2칸 · 강도 1','즉시 · 이후 매 차례',cardVisuals.A009[2]];
cardVisuals.A082=['대각선 최대 8칸','이동은 1턴','<path d="M9 31h18L23 21l3-9-8-9-8 9 3 9Zm5-19 7-5M12 25h12"/>'];
cardVisuals.A053=['돌 하나 · 삭제 방어','1회 방어 후 소모','<path d="m18 3 12 5v11c0 7-12 14-12 14S6 26 6 19V8Z"/>'];
const updateReset=resetInput;
resetInput=function(){updateReset();updateSide=1<<game.s.player;mirrorAxis='x';smuggleId=null;growthDirection=1;};
const updateStatus=positionStatus;
positionStatus=function(x,y,id=selected){if(!updateIds.has(id))return updateStatus(x,y,id);const s=game.s,p=windowNet()?net.player:s.player,b=s.blind[p];if(!Gomoku.inside(x,y))return {valid:false,reason:'판 안의 위치를 선택하세요.'};if(b&&(b.side==='left'?x<=7:x>=8))return {valid:true,unknown:true,reason:'관측이 제한된 구역입니다.'};const o=game.at(x,y),first=s.objects.find(o=>o.id===target);let valid;
 if(['A049','A099'].includes(id))valid=!o;
 else if(id==='A055')valid=game.releaseLegal(s.queue.find(o=>o.id===smuggleId),x,y);
 else if(pairCards.has(id)&&target)valid=game.pairLegal(id,first,o,mirrorAxis);
 else if(pairCards.has(id))valid=s.objects.some(t=>game.pairLegal(id,o,t,mirrorAxis,p));
 else valid=id==='A079'?game.growLegal(o,growthDirection):game.cardTarget(id,o,p);
 return {valid:!!valid,reason:valid?'':id==='A055'?'버린 돌 더미에서 돌을 고른 뒤 전체를 놓을 빈 공간을 선택하세요.':id==='A046'?'같은 줄의 두 돌 중 하나는 이동 기물이어야 합니다.':({A059:'폭발 대기 중인 폭탄을 선택하세요.',A039:'무생물이나 드라이아이스를 선택하세요.',A079:'성장할 일반 돌과 위아래 빈칸을 확인하세요.',A053:'보험이 없는 돌을 선택하세요.',A035:card(id).description,A051:card(id).description})[id]||'효과를 적용할 수 없는 대상입니다.'};
};
const updateHandle=handle;
handle=function(x,y){if(locked()||game.s.draft||game.s.result!==null||game.s.kingPending.length||windowNet()&&!netCanAct())return updateHandle(x,y);if(updateIds.has(selected)&&!['A058','A040','A045'].includes(selected)){hoverPoint={x,y};const status=positionStatus(x,y);if(!status.valid)return rejectTarget(status.reason);const o=game.at(x,y);if(pairCards.has(selected)&&!target){target=o?.id;render();return;}execute({type:'card',id:selected,x,y,target:pairCards.has(selected)?target:o?.id,second:pairCards.has(selected)?o?.id:undefined,side:1<<game.s.player,axis:mirrorAxis,queueId:smuggleId,dy:growthDirection});return;}if(!selected&&target&&game.at(x,y)?.id===target&&!game.s.reward&&!game.s.choice){cancelSelection();return;}if(!selected&&!target&&game.directMover(game.at(x,y))){target=game.at(x,y).id;render();return;}return updateHandle(x,y);};
const firstUpdatePreview=abilityPreview;
abilityPreview=function(g,id,q,t,anchor){if(!updateIds.has(id))return firstUpdatePreview(g,id,q,t,anchor);const out={cells:[],arrows:[],valid:true,text:''};if(g.s.draft||g.s.result!==null)return out;const blind=g.s.blind[windowNet()?net.player:g.s.player],visible=q=>!blind||!(blind.side==='left'?q.x<=7:q.x>=8),add=(q,kind='target')=>{if(visible(q))out.cells.push({...q,kind});};if(['A058','A040','A045'].includes(id)){out.valid=g.canUse(id);out.text=id==='A058'?'폭탄과 무료 합성 · 설치는 별도 1차례':'손패 하위 증강 1장 강화';return out;}const action=stagedAction?.id===id?stagedAction:null;if(action)q={x:action.x,y:action.y};const first=g.s.objects.find(o=>o.id===(action?.target??t));if(q){const status=positionStatus(q.x,q.y,id);out.valid=status.valid;if(status.unknown){out.text=status.reason;return out;}out.text=status.reason;const at=g.at(q.x,q.y);if(id==='A079'&&at)for(const c of g.footprint(g.growthObject(at,action?.dy??growthDirection)))add(c,status.valid?'target':'invalid');else if(id==='A055'){const o=g.s.queue.find(o=>o.id===smuggleId);if(o)for(const c of g.footprint(o,q.x,q.y))add(c,status.valid?'target':'invalid');}else add(q,status.valid?'target':'invalid');if(pairCards.has(id)&&first){add(first);if(id==='A051'&&at&&status.valid){const plan=g.linkedPlan([{o:first,x:at.x,y:at.y},{o:at,x:first.x,y:first.y}],{external:true,strength:1});for(const m of plan||[])if(visible(m.o)&&visible(m))out.arrows.push({from:m.o,to:m});}}if(id==='A049'&&status.valid&&!blind){
 // Include the proposed magnet as a blocker for both direct and linked moves.
 const magnet={id:g.s.nextId,kind:'magnet',x:q.x,y:q.y,space:'board',z:0};
 const preview=Object.create(g);
 preview.s={...g.s,objects:[...g.s.objects,magnet]};
 const sites=preview.magnetSites(magnet),dist=m=>Math.abs(m.o.x-q.x)+Math.abs(m.o.y-q.y);
 const near=Math.min(...sites.map(dist));
 for(const m of sites)if(dist(m)===near)out.arrows.push({from:m.o,to:m});
 }if(id==='A049')for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])for(let d=1;d<=2;d++){const c={x:q.x+dx*d,y:q.y+dy*d};if(Gomoku.inside(c.x,c.y))add(c,'area');}}return out;};
const updateRender=render;
render=function(){updateRender();if(!selected||!updateIds.has(selected)||stagedAction)return;let controls='';if(selected==='A079')controls='<div class="direction-controls">'+[[-1,'↑ 위'],[1,'↓ 아래']].map(([v,n])=>`<button data-growth-direction="${v}" aria-pressed="${growthDirection===v}">${n}</button>`).join('')+'</div>';if(selected==='A055')controls='<div class="smuggler-queue" aria-label="방출할 돌 선택">'+game.s.queue.map((o,i)=>`<button data-smuggle="${o.id}" aria-pressed="${smuggleId===o.id}" title="${i+1}번째 돌">${queueStone(o,i,true)}</button>`).join('')+'</div>';if(controls)$('actionbar').insertAdjacentHTML('afterbegin',controls);if(pairCards.has(selected))$('previewHint').textContent=target?'두 번째 돌을 선택하세요.':'첫 번째 돌을 선택하세요.';};
document.addEventListener('click',e=>{const growth=e.target.closest?.('[data-growth-direction]'),side=e.target.closest?.('[data-update-side]'),axis=e.target.closest?.('[data-mirror-axis]'),q=e.target.closest?.('[data-smuggle]');if(growth)growthDirection=+growth.dataset.growthDirection;else if(side)updateSide=+side.dataset.updateSide;else if(axis){mirrorAxis=axis.dataset.mirrorAxis;target=null;}else if(q)smuggleId=+q.dataset.smuggle;else return;stagedAction=null;render();});
const updateStone=stoneSvg;
stoneSvg=function(o){let markup=updateStone(o),x=40+o.x*40,y=40+o.y*40;if(o.kind==='capy'&&o.side!==3)markup=markup.replaceAll('url(#capy)',o.side===1?'url(#blackStone)':o.side===2?'url(#whiteStone)':'#bcbcbc');const glyph=o.role==='bishop'?'♝':o.kind==='magnet'?'∩':o.kind==='chameleon'?'◈':'';if(glyph)markup+=`<text x="${x}" y="${y+6}" text-anchor="middle" font-size="20" fill="${o.side===1?'white':'#171717'}" pointer-events="none">${glyph}</text>`;if(o.insured)markup+=`<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#7a6aaa" stroke-width="2" pointer-events="none"/>`;if(o.diamagnetic)markup+=`<text x="${x+13}" y="${y-12}" font-size="12" pointer-events="none">⊘</text>`;if(o.petrified)markup+=`<text x="${x-18}" y="${y-12}" font-size="12" pointer-events="none">${o.petrified.remaining}</text>`;if(o.kind==='ice'&&o.expires!=null)markup+='<text x="'+(x+12)+'" y="'+(y-10)+'" font-size="15" fill="#173e63" stroke="white" stroke-width="3" paint-order="stroke">'+Math.max(0,o.expires-game.s.turn)+'</text>';return markup;};
const updateBoard=board;
function magnetPath(from,to){
 const dx=to.x-from.x,dy=to.y-from.y;
 const angle=Math.atan2(dy,dx)*180/Math.PI;
 const x=40+40*from.x,y=40+40*from.y;
 const tip=Math.hypot(dx,dy)*40-5;
 return `<g data-magnet-preview="true" pointer-events="none" transform="translate(${x} ${y}) rotate(${angle})">
  <circle r="18" stroke="#7344ac" stroke-width="2" fill="none"/>
  <path d="M19 0H${tip}m-6 -5 6 5-6 5" stroke="white" stroke-width="6" stroke-linejoin="round" fill="none"/>
  <path d="M19 0H${tip}m-6 -5 6 5-6 5" stroke="#64339a" stroke-width="3" stroke-linejoin="round" fill="none"/>
 </g>`;
}
function mirrorGuide(axis,position){
 const u=40+position*40;
 return `<path data-mirror-axis="${axis}" d="${axis==='x'?'M'+u+' 30V610':'M30 '+u+'H610'}" stroke="#a36026" opacity=".7" stroke-width="2" stroke-dasharray="8 4 2 4" pointer-events="none"/>`;
}
board=function(){updateBoard();let svg='';const visible=o=>o&&!game.s.blind[windowNet()?net.player:game.s.player]||o&&!(game.s.blind[windowNet()?net.player:game.s.player].side==='left'?o.x<=7:o.x>=8);for(const bond of game.s.bonds||[]){const a=game.s.objects.find(o=>o.id===bond.ids[0]),b=game.s.objects.find(o=>o.id===bond.ids[1]);if(a?.space==='board'&&b?.space==='board'&&visible(a)&&visible(b)){
 if(bond.moveFrom>game.s.turn)continue;
 if(bond.type==='mirror')svg+=mirrorGuide(bond.axis,bond.axisPosition);
 svg+=`<path d="M${40+a.x*40} ${40+a.y*40}L${40+b.x*40} ${40+b.y*40}" stroke="${bond.type==='mirror'?'#9b7c58':'#7a6aaa'}" stroke-width="2" stroke-dasharray="${bond.type==='entangled'?'8 2':'4 5'}" opacity=".85" pointer-events="none"/>`;}}
 for(const e of game.s.events.filter(e=>e.type==='magnet')){const o=game.s.objects.find(o=>o.id===e.target);if(o&&e.to&&visible(o)&&visible(e.to))svg+=magnetPath(o,e.to);}
 if(stagedAction&&pairCards.has(stagedAction.id)){
  const [a,b]=[stagedAction.target,stagedAction.second].map(id=>game.s.objects.find(o=>o.id===id));
  if(a&&b&&visible(a)&&visible(b)){
   if(stagedAction.id==='A046')svg+=a.y===b.y?mirrorGuide('x',(a.x+b.x)/2):mirrorGuide('y',(a.y+b.y)/2);
   svg+=`<path d="M${40+a.x*40} ${40+a.y*40}L${40+b.x*40} ${40+b.y*40}" stroke="#256fbe" stroke-width="3" stroke-dasharray="5 3" pointer-events="none"/>`;
  }
 }
 $('board').insertAdjacentHTML('beforeend',svg);
};
const updateScene=setupScene;
const updateCard=card;
originalCard=updateCard;
const actionSummaries={A044:'두 돌을 공생으로 연결해 같은 방향과 거리로 움직입니다.',A049:'자석이 상하좌우 두 칸 안에서 매 턴 가장 가까운 돌 하나를 한 칸 당깁니다.',A053:'보험으로 돌이 사라지는 것을 한 번 막습니다.',A099:'변온동물은 주변 여덟 칸의 다수 색을 따릅니다. 놓은 사람만 움직일 수 있습니다.'};
card=function(id){const c=updateCard(id);
 if(id==='A003'){
  const n=game.whiteCount(windowNet()?net.player:game.s.player);
  return {...c,description:`남은 방출량 ${n}개 · 5×5 빈칸에 최대 ${Math.min(25,n)}개 방출`};
 }
 if(actionSummaries[id]&&!(id==='A044'&&game.s.entangledHand?.[game.s.player]>0))return {...c,description:actionSummaries[id]};if(['A040','A045','A058'].includes(id))return {...c,upgrade:true};if(id==='A044'&&game.s.entangledHand?.[game.s.player]>0)return {...c,name:'얽힘',description:'두 돌을 얽힘으로 연결합니다.',rules:'직접 삭제와 버린 돌 더미 입장은 개별 판정'};if(id==='A036'&&game.s.permanentPetrify?.[game.s.player]>0)return {...c,name:'사망신고',description:'돌 하나를 영구 무생물로 바꿉니다.',rules:'강화된 석화 · 영구 적용'};return id==='A007'&&game.s.fusedBombs?.[game.s.player]>0?{...c,name:'결합 폭탄',description:'결합 폭탄을 설치합니다.',rules:'기폭장치와 합성한 폭탄입니다. 설치에 한 행동을 소비합니다.'}:c;};
const updateMeta=cardMeta;
cardMeta=function(id){if(id==='A058')return '<span class="card-meta"><span>손패 폭탄과 결합</span><span class="cost">합성 무료 · 설치 1차례</span></span>';if(id==='A007'&&game.s.fusedBombs?.[game.s.player]>0)return '<span class="card-meta"><span>설치 즉시 폭발</span></span>';return updateMeta(id);};
setupScene=function(id,seed){updateScene(id,seed);if(id==='A040')game.grant('A036');if(id==='A045')game.grant('A044');if(id==='A039')game.stone(7,7,1,'inert');if(id==='A046')game.stone(9,5,1).role='rook';if(['A035','A051'].includes(id)){game.at(5,5).side=2;game.at(5,5).owner=1;for(const o of [game.at(6,5),game.at(5,6)]){o.side=1;o.owner=0;}}if(id==='A058')game.grant('A007');if(id==='A059'){const o=game.stone(7,7,1,'bomb');game.s.events.push({type:'bomb',object:o.id,due:game.s.turn+3});}if(id==='A055')for(let i=0;i<3;i++){const o=game.stone(i,0,i%2);game.absorb(o);}if(id==='A079'){game.remove(game.at(6,5));game.remove(game.at(5,6));}render();};
render();

// Enlargement shares the existing giant renderer; preview covers all four cells.
const growthPaintPreview=paintPreview;
paintPreview=function(){growthPaintPreview();if(selected!=='A079')return;const q=stagedAction?.id==='A079'?stagedAction:hoverPoint;if(!q)return;const o=game.at(q.x,q.y),status=positionStatus(q.x,q.y);if(!o||status.unknown)return;const grown=game.growthObject(o,stagedAction?.dy??growthDirection),p=game.representativePoint(grown);$('abilityPreview').innerHTML='<g data-preview="growth" opacity=".4">'+puyoSvg({...grown,id:'growth-preview'})+'</g><circle cx="'+(40+p.x*40)+'" cy="'+(40+p.y*40)+'" r="4" fill="'+(status.valid?'#36a777':'#d15369')+'"/>';};

const actualPlacementPreview=paintPreview;
paintPreview=function(){actualPlacementPreview();if(game.s.draft||game.s.result!==null||game.s.kingPending.length||game.s.choice||game.s.reward||target||stagedAction)return;const kinds={A007:'bomb',A002:'hole',A009:'neutron',A018:'capy',A049:'magnet',A099:'chameleon'},kind=selected?kinds[selected]:game.placementKind(),q=hoverPoint||touchPoint;if(!kind||!q)return;const p=windowNet()?net.player:game.s.player,blind=game.s.blind[p];if(blind&&(blind.side==='left'?q.x<=7:q.x>=8))return;const status=selected?positionStatus(q.x,q.y):{valid:game.placementZ(q.x,q.y)!==null};if(status.unknown||!status.valid)return;const side=kind==='chameleon'?(blind?0:game.chameleonVote({...q,z:0})??0):kind==='capy'?3:['inert','ice'].includes(kind)?0:1<<(!selected&&game.s.ghost?.[p]?1-p:p);const o={id:'placement-preview',kind,x:q.x,y:q.y,z:game.placementZ(q.x,q.y,kind)??0,side,owner:p};$('abilityPreview').innerHTML+='<g data-preview="placement-stone" opacity=".4">'+raisedStone(o,stoneSvg(o))+'</g>';if(kind==='chameleon')$('previewHint').textContent=blind?'시야 제한 중 판정 예측 불가':'현재 배치 기준 · '+['중립','흑','백'][side]+' 진영';$('board').classList.add('has-application-preview');};

for(const id of ['A008','A098','A040','A045','A058']){const c=CARDS.find(c=>c.id===id),text='획득 즉시 손패의 기존 카드 1장을 강화합니다. 강화에는 차례를 소비하지 않습니다.';AugmentText[id][1]=text;if(id==='A008')AugmentText[id][2]='강화한 폭탄은 적색거성으로 설치됩니다. 폭발 범위는 중심 포함 3×3이며, 폭발 후 블랙홀 또는 중성자별을 선택합니다.';if(id==='A045')AugmentText[id][2]='공생으로 연결한 두 돌이 종류·색·상태·남은 수명도 공유합니다.';if(id==='A008'||id==='A058')AugmentText[id][0]='미강화 폭탄 1장을 '+(id==='A008'?'적색거성':'결합 폭탄')+'으로 강화합니다. 두 강화는 중첩되지 않습니다.';if(id==='A058')AugmentText[id][2]='결합 폭탄은 설치하자마자 터져 중심과 상하좌우 한 칸씩에 피해를 줍니다.';c.rules=text;}

const cardBeforeRedBomb=card,artBeforeRedBomb=cardArt;
card=function(id){const c=cardBeforeRedBomb(id);if(id!=='A007'||!redBombNext())return c;return {...c,name:'적색거성',upgrade:true,tags:originalCard('A008').tags,description:'적색거성을 설치합니다.',rules:'강화된 폭탄을 설치합니다. 폭발 후 블랙홀 또는 중성자별을 선택합니다.',details:'적색거성 강화가 적용된 손패 폭탄입니다.'};};
function redBombNext(){const p=windowNet()?net.player:game.s.player;return game.s.redHand?.[p]>0&&!game.s.fusedBombs?.[p];}
cardArt=function(id){return artBeforeRedBomb(id==='A007'&&redBombNext()?'A008':id);};

const heldUpgradeViews={A033:{stock:'upgraded',art:'A098',name:'당구',description:'내 돌 하나로 당구를 칩니다.',rules:'발사로 승리할 수 있습니다. 이동한 다른 돌이 2~3개면 최대 1칸, 4개 이상이면 최대 2칸 추가 이동을 선택할 수 있습니다. 정밀 이동으로 33·34·44·열린 4·승리 줄을 새로 만들 수 없습니다.',summary:'강화 알까기 · 충돌 후 정밀 이동'},A036:{stock:'permanentPetrify',art:'A040',name:'사망신고',description:'돌 하나를 영구 무생물로 바꿉니다.',rules:'강화된 석화입니다. 자연 만료 없이 무생물 상태가 유지됩니다.',summary:'영구 석화'},A044:{stock:'entangledHand',art:'A045',name:'얽힘',description:'두 돌을 얽힘으로 연결합니다.',rules:'두 돌을 연결해 위치 외의 상태도 공유합니다. 상대 돌과 연결하면 이동만 다음 내 턴부터 연동됩니다. 직접 삭제와 버린 돌 더미 입장은 개별 판정합니다.',summary:'이동·상태·수명 공유'},A007:{stock:'fusedBombs',art:'A058',name:'결합 폭탄',description:'결합 폭탄을 설치합니다.',rules:'강화된 폭탄을 설치합니다. 설치 즉시 중심과 상하좌우를 폭발시킵니다.',summary:'설치 즉시 폭발'}};
const cardBeforeHeldUpgrade=card,artBeforeHeldUpgrade=cardArt,metaBeforeHeldUpgrade=cardMeta;
function heldUpgradeView(id){const v=heldUpgradeViews[id];return v&&game.s[v.stock]?.[game.s.player]>0?v:null;}
card=function(id){const c=cardBeforeHeldUpgrade(id),v=heldUpgradeView(id);if(!v)return c;if(id==='A007'&&redBombNext())return c;return {...c,name:v.name,description:v.description,rules:v.rules,details:v.rules,upgrade:true,tags:originalCard(v.art).tags};};
cardArt=function(id){const v=heldUpgradeView(id);if(id==='A007'&&redBombNext())return artBeforeHeldUpgrade(id);return artBeforeHeldUpgrade(v?v.art:id);};
const blockedBeforeFree=cardBlocked;
cardBlocked=function(id){
 const required=game.requiredCard();
 if(required&&required!==id)return '이번 차례의 증강을 먼저 사용하세요.';
 if(game.isFreeCard(id)&&game.s.freeCardTurn===game.s.turn&&!game.s.draft&&game.s.result===null)return '이번 턴에 무소모 카드를 이미 사용했습니다.';
 return blockedBeforeFree(id);
};
const freeMeta='<span class="cost">턴 무소모 · 턴당 1장</span>';
function opponentCardFace(id,c){
 const meta=['A081','A082','A083'].includes(id)?'':updateMeta(id);
 const cost=game.isFreeCard(id)?'<span class="card-meta">'+freeMeta+'</span>':'';
 return '<div class="card'+(c.upgrade?' upgrade-card':'')+'">'+cardFace(c,artBeforeRedBomb(id,c),meta+cost)+'</div>';
}
cardMeta=function(id,inHand=false){
 const limit=inHand?'<span class="cost">턴당 1장</span>':freeMeta;
 if(game.s.ruleset==='leaky'&&id==='A017')return '<span class="card-meta"><span>획득 즉시 발동 · 다음 일반 착수</span></span>';
 if(['A081','A082','A083'].includes(id))return '<span class="card-meta">'+limit+'</span>';
 if(game.isFreeCard(id)){
  const view=heldUpgradeView(id);
  const meta=view?'<span class="card-meta"><span>'+esc(view.summary)+'</span></span>':metaBeforeHeldUpgrade(id);
  return meta?meta.replace(/<\/span>$/,limit+'</span>'):'<span class="card-meta">'+limit+'</span>';
 }
 if(id==='A007'&&redBombNext())return '<span class="card-meta"><span>3턴 뒤 · 중심 포함 3×3 폭발</span></span>';const v=heldUpgradeView(id);if(v)return '<span class="card-meta"><span>'+esc(v.summary)+'</span></span>';if(['A008','A098','A040','A045','A058'].includes(id))return '<span class="card-meta"><span>획득 즉시 손패 1장 강화</span><span class="cost">강화 시 차례 소비 없음</span></span>';return metaBeforeHeldUpgrade(id);};
