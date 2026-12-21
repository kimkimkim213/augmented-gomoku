(function(root){
'use strict';
// Read-only targeting information. Never run act() or consume the random seed.
function abilityPreview(game,id,point,target,center){
 if(game.previewUpdateOne&&['A035','A036','A039','A040','A044','A045','A046','A049','A050','A051','A053','A055','A058','A059','A079','A082','A099'].includes(id))return game.previewUpdateOne(id,point,target);
 const s=game.s,inside=(x,y)=>x>=0&&y>=0&&x<15&&y<15;
 const out={cells:[],arrows:[],valid:true,text:''};
 const add=(x,y,kind='area')=>{if(inside(x,y)&&!out.cells.some(c=>c.x===x&&c.y===y&&c.kind===kind))out.cells.push({x,y,kind});};
 const square=(q,n,offset)=>{for(let dy=0;dy<n;dy++)for(let dx=0;dx<n;dx++)add(q.x+dx-offset,q.y+dy-offset);};
 const all=(predicate)=>{for(let y=0;y<15;y++)for(let x=0;x<15;x++)if(predicate(x,y))add(x,y,'legal');};
 if(s.draft||s.result!==null||s.kingPending.length)return out;
 const o=s.objects.find(o=>o.id===target),q=point,at=q&&game.at(q.x,q.y);
 if(['A004','A005','A031','A095'].includes(id)){
  out.valid=game.canUse(id);out.text=({A004:'행마 돌만 진영 아래로 이동 · 2턴 간격 4회',A005:'중력 반대 방향 · 중력과 겹치는 기간에는 무중력',A031:'양측 다음 일반 착수 1회 색 반전 · 추가 돌은 원래 색',A095:'즉시 및 2턴 뒤 무생물 돌이 버린 돌 더미 맨 뒤에 추가됩니다.'})[id];
  if(['A004','A005'].includes(id)){
   const type=id==='A004'?'gravity':'anti',entry=s.gravityEntry;
   const zero=game.zeroGravity()||s.events.some(e=>['gravity','anti'].includes(e.type)&&e.type!==type)||(entry&&s.turn<entry.until&&entry.type!==type);
   out.suppressed=!!zero;
   const moves=zero?[]:game.gravityPlan({dy:id==='A004'?1:-1});
   out.text=zero?'무중력 · 이동 없음':'현재 배치 기준 '+moves.length+'개 이동 · 2턴 간격 4회';
   for(const m of moves){add(m.o.x,m.o.y,'target');add(m.x,m.y,'legal');out.arrows.push({from:m.o,to:m});}
  }
  return out;
 }
 if(id==='A012'){for(const t of s.objects)if(t.space==='board'&&t.kind==='giant'&&t.owner===s.player)for(const c of game.footprint(t))add(c.x,c.y,'legal');out.text='버섯 돌은 1개, 나머지 큰 돌은 2개로 무작위 분열';if(q){out.valid=at?.kind==='giant'&&at.owner===s.player;add(q.x,q.y,out.valid?'target':'invalid');}return out;}
 if(id==='A013'){all((x,y)=>game.canOpenArea(x,y));out.text='선택한 칸부터 오른쪽·아래 2×2 영구 개방';if(q){out.valid=game.canOpenArea(q.x,q.y);for(const c of game.columnArea(q.x,q.y))add(c.x,c.y,out.valid?'target':'invalid');}return out;}
 if(id==='A010'){if(q){square(q,2,0);out.valid=game.placementZ(q.x,q.y,'giant')!==null;add(q.x,q.y,out.valid?'target':'invalid');}out.text='2×2 전체 한 돌 · 네 칸 모두 비어 있거나 같은 높이의 개방 좌표 필요';return out;}
 if(id==='A021'){out.valid=!!s.queue.length;if(q){square(q,3,1);const sites=game.releaseSites(q);out.valid=sites.length>0;for(const c of sites)add(c.x,c.y,'legal');}out.text='버린 돌 더미 맨 앞 돌 1개 · 표시된 합법 위치 중 무작위 방출';return out;}
 if(id==='A009'){if(q){square(q,5,2);out.valid=!at;for(const m of game.neutronSites(q)){add(m.o.x,m.o.y,'legal');out.arrows.push({from:m.o,to:m});}add(q.x,q.y,out.valid?'target':'invalid');}out.text='5×5 외곽 → 안쪽 3×3 · 설치 즉시 첫 대상 추첨·이동 · 총 3회';return out;}
 if(id==='A030'){out.valid=!s.six;out.text=out.valid?'전역 효과 · 양측 각 3차례 동안 평면 승리 조건 6목 (수직은 5목)':'이미 육목이 활성화되어 있습니다.';return out;}
 if(id==='A017'){out.text='자동 효과 · 추가 착수 위치는 무작위이며 미리 확정되지 않습니다.';return out;}
 if(!id&&o){all((x,y)=>game.legalMove(o,x,y));out.text='표시된 원: 이동 가능한 위치';if(q&&(q.x!==o.x||q.y!==o.y)){out.valid=game.legalMove(o,q.x,q.y);add(q.x,q.y,out.valid?'target':'invalid');if(out.valid)out.arrows.push({from:o,to:q});}return out;}
 if(['A020','A081','A083'].includes(id)||id==='A014'&&!o){
  const eligible=t=>id==='A020'?t&&t.space==='board'&&game.eligibleStone(t):id==='A014'?game.pushable(t):game.canRole(t,s.player);
  for(const t of s.objects)if(eligible(t))add(t.x,t.y,'legal');
  out.text=id==='A020'?'표시된 돌을 체공 · 3턴 뒤 원위치 착지 (쌓인 돌은 돌 정보에서 선택)':id==='A014'?'밀 돌을 선택한 뒤, 표시되는 인접 빈칸을 선택하세요.':'표시된 자기 일반 돌에 행마 부여 · 이동은 다음 차례';
  if(q){out.valid=id==='A020'?s.objects.some(t=>t.x===q.x&&t.y===q.y&&eligible(t)):!!eligible(at);add(q.x,q.y,out.valid?'target':'invalid');}return out;
 }
 if(id==='A014'&&o){const legal=(x,y)=>game.pushable(o)&&Math.abs(o.x-x)+Math.abs(o.y-y)===1&&(game.pushPlan?!!game.pushPlan(o,x-o.x,y-o.y)?.every(m=>game.transferCheck(m.o,m).ok):game.canShift(o,x,y));all(legal);add(o.x,o.y,'target');out.text='인접한 원: 밀어낼 수 있는 위치';if(q&&(q.x!==o.x||q.y!==o.y)){out.valid=legal(q.x,q.y);add(q.x,q.y,out.valid?'target':'invalid');if(out.valid)out.arrows.push({from:o,to:q});}return out;}
 if(!id)return out;
 if(id==='A019'||id==='A096'){out.valid=game.canUse(id);out.text='양측 일반 착수 '+(id==='A019'?1:2)+'회씩 변경 · 턴 무소모';return out;}
 if(!q&&!center){out.text='보드에 커서를 올려 적용 범위를 확인하세요. 터치는 한 번 미리보기, 같은 칸을 다시 누르면 선택합니다.';return out;}
 const anchor=id==='A003'&&center?center:q;
 if(id==='A001'){
  square(anchor,2,0);out.valid=game.vortexFree(anchor.x,anchor.y);
  if(out.valid)for(const m of game.rotationPlan(anchor)){add(m.o.x,m.o.y,m.allowed?'target':'blocked');if(m.allowed)out.arrows.push({from:m.o,to:m});}
  out.text=out.valid?'2×2 시계 방향 회전 · 현재 배치 기준 이동 예측 · 즉시 및 2턴 뒤 발동':'설치 불가 · 보드 경계 또는 다른 회오리와 겹칩니다.';
 }else if(id==='A002'){
  square(anchor,3,1);out.valid=!game.at(anchor.x,anchor.y);out.text='3×3 흡수 후보 범위 · 무작위 대상은 설치 후 결정 · 즉시부터 매 턴 1개 삭제';
 }else if(id==='A003'){
  square(anchor,5,2);const sites=game.whiteSites(anchor);out.valid=sites.length>0;
  for(const c of sites)add(c.x,c.y,'legal');
  out.text='5×5 빈칸에 '+Math.min(game.whiteCount(),sites.length)+'개 무작위 방출 · 보유 '+game.whiteCount()+'개';
 }else if(id==='A007'){
  const wide=!!s.redHand?.[s.player]&&!s.fusedBombs?.[s.player],visited=new Set();const blast=(x,y)=>{add(x,y);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],...(game.at(x,y)?.red||wide&&x===anchor.x&&y===anchor.y?[[1,1],[1,-1],[-1,1],[-1,-1]]:[])]){const nx=x+dx,ny=y+dy;add(nx,ny);const t=game.at(nx,ny);if(t?.kind==='bomb'&&!visited.has(t.id)){visited.add(t.id);blast(nx,ny);}}};blast(anchor.x,anchor.y);
  out.valid=!at;out.text=(s.fusedBombs?.[s.player]?'즉시':'3턴 뒤')+(wide?' 3×3 폭발':' 십자 폭발')+' · 연결된 폭탄의 연쇄 범위 포함 (현재 배치 기준)';
 }else{add(anchor.x,anchor.y);out.valid=id==='A018'?game.placementZ(anchor.x,anchor.y,'capy')!==null:!at;out.text='선택한 교차점에 특수 돌 1개 설치';}
 if(q)add(q.x,q.y,out.valid?'target':'invalid');
 if(!out.valid&&!out.text.startsWith('설치 불가'))out.text='사용 불가 · '+out.text;
 return out;
}
if(typeof module!=='undefined')module.exports={abilityPreview};root.abilityPreview=abilityPreview;
})(typeof globalThis!=='undefined'?globalThis:window);
