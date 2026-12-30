'use strict';
// One shared targeting/confirmation pipeline for both local and LAN games.
let stagedAction=null,rotation=0,direction=[1,0],endpoints=[],inputLockedUntil=0,dragStart=null,suppressClick=false;
let draftToolsGame=null,draftToolsKey='',draftToolsOffers='';
// Keep the native modal open so board input stays inert while inspecting it.
const boardPeeks=new WeakMap();
function syncBoardPeek(dialog,key,label){
 let state=boardPeeks.get(dialog);
 if(!state){
  const button=document.createElement('button');
  button.type='button';button.className='board-peek';
  state={button,active:false};boardPeeks.set(dialog,state);
  button.onclick=()=>{
   const scroller=dialog.querySelector?.('.dialog')||dialog;
   if(!state.active)state.scroll=scroller.scrollTop;
   setBoardPeek(dialog,!state.active);
   button.focus?.({preventScroll:true});
   if(!state.active)scroller.scrollTop=state.scroll;
  };
  dialog.addEventListener('cancel',e=>{
   if(!state.active)return;
   e.preventDefault();e.stopImmediatePropagation();button.onclick();
  },true);
 }
 if(state.game!==game||state.key!==key||!dialog.open){
  state.game=game;state.key=key;state.label=label;
  setBoardPeek(dialog,false);
  (dialog.querySelector?.('.dialog')||dialog).scrollTop=0;
 }
 const heading=dialog.querySelector?.('h2');
 if(heading&&heading.nextElementSibling!==state.button)heading.after(state.button);
}
function setBoardPeek(dialog,active){
 const state=boardPeeks.get(dialog);
 state.active=active;
 dialog.classList[active?'add':'remove']('board-peeking');
 state.button.textContent=active?state.label+' 돌아가기':'판 보기';
 state.button.setAttribute?.('aria-pressed',String(active));
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const dialog=e.target.closest?.('dialog.board-peeking');
 if(!dialog)return;
 e.preventDefault();e.stopImmediatePropagation();boardPeeks.get(dialog).button.onclick();
},true);
let draftModalGame=null,draftModalPhase='';
const draftScroller=$('dialogCards').parentElement;
function syncDraftOverflow(){
 const more=$('overlay').open&&game.s.draft&&revealed&&draftScroller.scrollHeight>draftScroller.clientHeight+draftScroller.scrollTop+4;
 draftScroller.classList.toggle('has-more-cards',!!more);
}
draftScroller.addEventListener('scroll',syncDraftOverflow);
if(typeof ResizeObserver!=='undefined'){
 const observer=new ResizeObserver(syncDraftOverflow);
 observer.observe(draftScroller);
 observer.observe($('dialogCards'));
}
function syncDraftModal(){
 const dialog=$('overlay'),d=game.s.draft;
 if(dialog.hidden||!d){
  if(dialog.open){dialog.close();$('board').focus?.({preventScroll:true});}
  draftModalGame=null;draftModalPhase='';return;
 }
 const wasOpen=dialog.open;
 const p=windowNet()?net.player:d.chosen[0]===null?0:1;
 const phase=p+':'+(d.chosen[p]!==null?'waiting':revealed?'choosing':'reveal');
 syncBoardPeek(dialog,game.s.draftRound+':'+phase,'증강 선택으로');
 if(!wasOpen)dialog.showModal?.();
 syncDraftOverflow();
 if(draftModalGame!==game||draftModalPhase!==phase){
  draftModalGame=game;draftModalPhase=phase;
  const focus=d.chosen[p]!==null?$('dialogTitle'):revealed?dialog.querySelector?.('[data-choice]'):$('reveal');
  (focus||$('dialogTitle')).focus?.({preventScroll:true});
 }
}
$('overlay').addEventListener('cancel',e=>e.preventDefault());
function renderDraftTools(){
 const s=game.s,d=s.draft,tools=$('draftTools');
 const restoreFocus=document.activeElement?.id==='rerollDraft';
 tools.innerHTML='';tools.hidden=true;
 if(!d){draftToolsGame=null;draftToolsKey='';draftToolsOffers='';$('dialogCards').classList.remove('draft-refreshed');return;}
 const p=windowNet()?net.player:d.chosen[0]===null?0:1;
 if(!revealed||d.chosen[p]!==null)return;
 const key=(s.draftRound||0)+':'+s.turn+':'+p,offers=d.offers[p].join(','),same=draftToolsGame===game&&draftToolsKey===key;
 const refreshed=same&&draftToolsOffers!==offers;
 if(!same||refreshed)$('dialogCards').classList.remove('draft-refreshed');
 if(refreshed){void $('dialogCards').offsetWidth;$('dialogCards').classList.add('draft-refreshed');}
 draftToolsGame=game;draftToolsKey=key;draftToolsOffers=offers;
 if(!s.rerolls[p]&&!s.poker[p]){
  if(restoreFocus)$('dialogTitle').focus({preventScroll:true});
  return;
 }
 $('dialogCards').before(tools);
 tools.hidden=false;
 if(s.poker[p]){const label=document.createElement('label');label.className='draft-conceal';label.innerHTML='<input id="hideDraft" type="checkbox"> 은닉권 사용 ('+s.poker[p]+'회)';tools.append(label);}

 if(!s.rerolls[p]){
  if(restoreFocus)$('dialogTitle').focus({preventScroll:true});
  return;
 }
 const btn=document.createElement('button');btn.id='rerollDraft';btn.type='button';btn.dataset.player=p;btn.disabled=!s.rerolls[p]||!!(windowNet()&&net.busy);
 btn.setAttribute?.('aria-label','증강 후보 다시 뽑기, 리롤권 '+s.rerolls[p]+'회 남음');
 btn.innerHTML='<span class="reroll-icon" aria-hidden="true">↻</span><span>다시 뽑기</span><span class="reroll-count">'+s.rerolls[p]+'</span>';tools.append(btn);
 if(restoreFocus)(btn.disabled?$('dialogTitle'):btn).focus?.({preventScroll:true});
}
const baseRender=render,baseHandle=handle,baseExecute=execute,baseInspect=inspect,baseReset=resetInput,baseBoard=board;
const fields=new Set(['A017','A019','A096','A004','A005','A022','A025','A013','A030','A031','A034','A095','A098']);
const newTargets=new Set(['A008','A011','A016','A024','A026','A027','A097']);
// Only inputs that change the result receive direction controls. Movement guides are separate.
const directionInputs={};
const confirmationCards=new Set(['A001','A024','A027','A097','A034']);
let invalidTargetTimer=null;
const targetNotice=document.createElement('section');targetNotice.id='targetNotice';targetNotice.className='target-notice';targetNotice.hidden=true;targetNotice.setAttribute?.('role','alert');document.body.append(targetNotice);
const aimCancel=document.createElement('button');aimCancel.id='aimCancel';aimCancel.className='aim-cancel';aimCancel.textContent='위치 선택 취소';aimCancel.hidden=true;aimCancel.onclick=()=>{resetInput();render();};document.body.append(aimCancel);
function rejectTarget(reason){
 message=reason;
 if(stagedAction||inspectionMode||game.s.draft||game.s.choice)showTargetNotice('선택할 수 없습니다',reason);
 else targetNotice.hidden=true;
 render();return false;
}
function showBlindFailure(lost){
 const n=lost?3:game.s.blind[windowNet()?net.player:game.s.player]?.attempts;
 if(n)showTargetNotice('외눈박이 · 착수 실패 '+n+'/3',lost?'돌을 놓지 못하고 차례가 끝났습니다.':n===2?'마지막 기회입니다. 다음 실패 시 차례가 끝납니다.':'2회 남았습니다. 다른 칸을 선택하세요.');
}
function showTargetNotice(title,reason){targetNotice.innerHTML='<strong>'+esc(title)+'</strong><span>'+esc(reason)+'</span>';targetNotice.hidden=false;if(invalidTargetTimer)clearTimeout(invalidTargetTimer);invalidTargetTimer=setTimeout(()=>{targetNotice.hidden=true;},2400);invalidTargetTimer?.unref?.();}
const shortLandscape=window.matchMedia('(orientation:landscape) and (max-height:540px) and (max-width:959px)');
const positionCards=new Set(['A001','A002','A003','A007','A008','A009','A010','A011','A012','A014','A016','A018','A020','A021','A024','A026','A027','A033','A081','A083','A097']);
const selectionShade=document.createElement('div');selectionShade.id='selectionShade';selectionShade.className='selection-shade';selectionShade.hidden=true;selectionShade.addEventListener('click',e=>e.stopPropagation());document.body.append(selectionShade);
let portalHover=null;
function positionMode(){const s=game.s;return !s.draft&&s.result===null&&!s.choice&&!!(s.reward||s.kingPending.length||(selected?positionCards.has(selected)&&!['A010','A011','A018'].includes(selected):target));}
function syncPositionFocus(){const active=positionMode();$('board').classList.toggle('bomb-aim',selected==='A007');selectionShade.hidden=true;document.body.classList[active?'add':'remove']('position-aiming');if(active&&window.innerWidth>760&&!shortLandscape.matches){const box=$('board').getBoundingClientRect?.();if(box&&(box.top<0||box.bottom>window.innerHeight))$('board').scrollIntoView?.({block:'center',behavior:'auto'});}}
function portalFaceAt(q){const bx=Math.max(-.5,Math.min(14.5,Math.round(q.x-.5)+.5)),by=Math.max(-.5,Math.min(14.5,Math.round(q.y-.5)+.5));if(Math.abs(q.x-bx)<=Math.abs(q.y-by)){const dx=bx===-.5?-1:bx===14.5?1:q.x<=bx?1:-1;return {x:Math.max(0,Math.min(14,dx===1?Math.floor(bx):Math.ceil(bx))),y:Math.max(0,Math.min(14,Math.round(q.y))),dx,dy:0};}const dy=by===-.5?-1:by===14.5?1:q.y<=by?1:-1;return {x:Math.max(0,Math.min(14,Math.round(q.x))),y:Math.max(0,Math.min(14,dy===1?Math.floor(by):Math.ceil(by))),dx:0,dy};}
function positionStatus(x,y,id=selected){
 const s=game.s,p=windowNet()?net.player:s.player,o=game.at(x,y),q={x,y},blind=s.blind[p];
 if(!Gomoku.inside(x,y))return {valid:false,reason:'판 안의 위치를 선택하세요.'};
 if(blind&&(id==='A010'||id==='A011'?game.footprint({x,y,kind:'giant',...(id==='A011'?{cells:game.shapeCells(s.shapes[p][0],rotation)}:{})}).some(q=>blind.side==='left'?q.x<=7:q.x>=8):(blind.side==='left'?x<=7:x>=8)))return {valid:true,unknown:true,reason:'관측이 제한된 구역입니다.'};
 const result=(valid,reason)=>({valid:!!valid,reason:valid?'':reason});
 if(s.kingPending.length)return result(game.canRole(o,s.kingPending[0]),'킹으로 지정할 자기 색 일반 돌을 선택하세요.');
 if(s.reward){const from=s.objects.find(o=>o.id===s.reward.object),d=from&&Math.abs(x-from.x)+Math.abs(y-from.y);if(!from||!d||d>s.reward.max||x!==from.x&&y!==from.y||o)return result(false,'보상 범위 안의 직선 목적지를 선택하세요.');const probe=new Game(1);probe.s=Gomoku.clone(s);const move=probe.rewardMove(q);return result(move.ok,move.error);}
 if(!id)return result(game.legalMove(s.objects.find(o=>o.id===target),x,y),'현재 기물이 이동할 수 없는 위치입니다.');
 if(['A027','A097'].includes(id))return result(!o&&!endpoints.some(a=>a.x===x&&a.y===y),o?'돌이 놓인 칸에는 출입구를 지정할 수 없습니다.':'첫 번째 출입구와 다른 위치를 선택하세요.');
 if(id==='A026')return result(!o&&!s.mines.some(m=>m.owner===p&&m.x===x&&m.y===y),o?'지뢰는 빈칸에 설치해야 합니다.':'이미 자기 지뢰가 설치된 칸입니다.');
 if(id==='A008')return result(o?.kind==='bomb'&&o.owner===p&&!o.red,'강화할 자기 폭탄을 선택하세요. 손패 폭탄은 강화 버튼을 사용하세요.');
 if(id==='A011')return result(game.shapeZ(x,y,game.shapeCells(s.shapes[p][0],rotation))!==null,'블록 전체를 놓을 공간과 같은 높이의 받침이 필요합니다.');
 const kinds={A010:'giant',A007:'bomb',A002:'hole',A009:'neutron',A018:'capy'};
 if(kinds[id]){
  const valid=game.placementZ(x,y,kinds[id])!==null;
  if(!valid&&o&&id!=='A010')return result(false,coord(q)+'에 이미 돌이 있어요. 빈칸에 '+card(id).name+(id==='A018'?'를':'을')+' 놓으세요.');
  return result(valid,id==='A010'?'2×2 전체를 놓을 공간과 같은 높이의 받침이 필요합니다.':'돌을 놓을 수 없는 칸입니다.');
 }
 if(id==='A001')return result(game.vortexFree(x,y),'2×2 영역이 판 안에 있어야 하며 다른 회오리와 겹칠 수 없습니다.');

 if(id==='A012')return result(o?.kind==='giant'&&o.owner===p,'분열할 자기 대왕 돌이나 테트리스 돌을 선택하세요.');
 if(['A016','A081','A083'].includes(id))return result(game.canRole(o,p),'자기 색의 지상 일반 돌을 선택하세요.');
 if(id==='A033')return result(game.shotEligible(o,p),'발사할 수 있는 자기 지상 돌에서 드래그하세요.');
 if(id==='A020')return result(o&&game.eligibleStone(o),'체공할 수 있는 단일 칸 돌을 선택하세요. 위층 돌은 돌 정보에서 선택할 수 있습니다.');
 if(id==='A014'){if(!target)return result(game.pushable(o),'밀 수 있는 돌을 먼저 선택하세요.');const t=s.objects.find(o=>o.id===target),plan=t&&game.pushPlan(t,x-t.x,y-t.y);return result(plan&&plan.every(m=>game.transferCheck(m.o,m).ok),'막히지 않은 인접 목적지를 선택하세요.');}
 if(id==='A024')return result(game.allInValid(x,y),'이전 턴부터 열려 있고 버린 돌을 모두 쌓을 수 있는 기둥을 선택하세요.');
 if(id==='A021')return result(game.releaseSites(q).length>0,'버린 돌 더미 맨 앞 돌을 방출할 합법적인 공간이 없습니다.');
 if(id==='A003')return result(game.whiteSites(q).length>0,'방출할 돌과 5×5 안의 빈칸이 필요합니다.');
 return result(true,'');
}
const celestialDialog=document.createElement('dialog');celestialDialog.id='celestialDialog';celestialDialog.className='choice-dialog';celestialDialog.setAttribute?.('aria-label','초신성 이후 천체 선택');celestialDialog.addEventListener('cancel',e=>e.preventDefault());document.body.append(celestialDialog);
function renderCelestialChoice(){const c=game.s.choice;if(!c){if(celestialDialog.open)celestialDialog.close();return;}if(!celestialDialog.open&&waitForBoardDialog(renderCelestialChoice))return;
 const allowed=!windowNet()||net.player===c.owner;celestialDialog.innerHTML='<p class="eyebrow">적색거성이 폭발하여 후속 천체를 생성합니다</p><h2>다음 천체를 선택하세요</h2><p>'+coord(c)+' · '+name(c.owner)+'의 선택</p><div class="celestial-options"><button data-evolve="hole" '+(allowed?'':'disabled')+'><strong>◎ 블랙홀</strong><span>매 턴 주변 돌 1개 삭제 · 대상이 없으면 소멸</span></button><button data-evolve="neutron" '+(allowed?'':'disabled')+'><strong>✳ 중성자별</strong><span>바깥 돌을 안쪽으로 이동</span></button></div><p role="status">'+esc(allowed?message||'선택하면 해당 위치에 생성됩니다.':'상대방의 천체 선택을 기다립니다.')+'</p>';syncBoardPeek(celestialDialog,[game.s.turn,c.owner,c.x,c.y].join(':'),'천체 선택으로');if(!celestialDialog.open)celestialDialog.showModal();}
const sourceCard=card;
card=function(id){const c=sourceCard(id),text=AugmentText[id],upgrade=['A008','A098'].includes(id);return {...c,...(text?{description:text[0],rules:text[1],details:text[2]}:{}),...(upgrade?{name:id==='A008'?'적색거성':'당구',upgrade:true}:{})};};
function shotDragLimit(){return game.s.upgraded[windowNet()?net.player:game.s.player]>0?3.5:5;}
function selectPortalEdge(q){if(locked()||stagedAction||game.s.draft||windowNet()&&!netCanAct())return;portalHover={...q};const status=positionStatus(q.x,q.y,'A097');if(!status.valid)return rejectTarget(status.reason);if(endpoints.some(a=>a.x+.5*a.dx===q.x+.5*q.dx&&a.y+.5*a.dy===q.y+.5*q.dy))return rejectTarget('서로 다른 두 경계를 선택하세요.');endpoints.push(q);center=q;if(endpoints.length===2)execute({type:'card',id:'A097',ends:Gomoku.clone(endpoints)});else announce('두 번째 경계에서 진입할 쪽을 선택하세요.');}
let eventGame=null,eventBefore=null,eventTimer=null,eventQueue=[];
const eventNotice=document.createElement('section');eventNotice.id='specialEvent';eventNotice.hidden=true;eventNotice.className='special-event';eventNotice.setAttribute?.('role','status');eventNotice.setAttribute?.('aria-live','polite');document.body.append(eventNotice);
function specialChanges(before,now){
 if(!before)return [];
 const events=[];
 if(now.log.slice(before.log.length).some(entry=>entry.text===Gomoku.LINE_CLEAR_LOG)){
  events.push({title:'라인 클리어',detail:'테트리스 블록이 포함된 가로 15칸을 모두 채워 줄이 사라졌습니다.'});
 }
 for(const [id,title,detail]of [['A008','적색거성 강화','폭탄이 3×3 초신성으로 강화됐습니다.'],['A098','당구 강화','연쇄 충돌 뒤 정밀 이동 보상을 받을 수 있습니다.']])if(now.stats[id].used>before.stats[id].used)events.push({title,detail});
 
 if(now.columns.length===225&&before.columns.length<225)events.push({title:'3차원 오목 시작',detail:'판 전체에 돌을 쌓을 수 있습니다. 한 층씩 오르내리는 사선도 5목이면 승리합니다.'});
 if(now.six&&!before.six)events.push({title:'육목 시작',detail:'대국이 끝날 때까지 평면에서 6개를 연결해야 승리합니다.'});
 if(now.go&&!before.go)events.push({title:'바둑 시작',detail:'대국 종료까지 둘러싸인 일반 돌을 포획합니다.'});
 if(now.ghost?.some((v,i)=>v>(before.ghost?.[i]||0)))events.push({title:'유체이탈',detail:'각자의 다음 일반 착수가 상대 색으로 바뀝니다.'});
 return events;
}
function showSpecialEvent(){
 if(!eventQueue.length||game.s.draft||game.s.result!==null||!eventNotice.hidden)return;
 const event=eventQueue.shift();eventNotice.innerHTML='<span class="special-event-label">효과 적용</span><strong>'+esc(event.title)+'</strong><p>'+esc(event.detail)+'</p>';eventNotice.hidden=false;
 eventTimer=setTimeout(()=>{eventNotice.hidden=true;eventTimer=null;showSpecialEvent();},3600);eventTimer?.unref?.();
}
function updateSpecialEvents(){
 if(eventGame!==game){eventGame=game;eventBefore=null;eventQueue=[];if(eventTimer)clearTimeout(eventTimer);eventTimer=null;eventNotice.hidden=true;}
 eventQueue.push(...specialChanges(eventBefore,game.s));eventBefore=Gomoku.clone(game.s);
 if(game.s.result!==null||game.s.draft||game.s.choice){if(game.s.result!==null)eventQueue=[];eventNotice.hidden=true;if(eventTimer)clearTimeout(eventTimer);eventTimer=null;}else showSpecialEvent();
}
function puyoSvg(o,tone=null){const cells=game.footprint(o),fill=tone||(o.side===1?'#171717':o.side===2?'#fff':o.side===3?'url(#capy)':'#bcbcbc'),id='puyo-'+(o.id??'preview');let shapes='';for(const q of cells){const x=40+q.x*40,y=40+q.y*40;for(const [dx,dy]of [[1,0],[0,1]])if(cells.some(t=>t.x===q.x+dx&&t.y===q.y+dy))shapes+=`<path d="M${x} ${y}l${40*dx} ${40*dy}" stroke="${fill}" stroke-width="32" stroke-linecap="round"/>`;if([[1,0],[0,1],[1,1]].every(([dx,dy])=>cells.some(t=>t.x===q.x+dx&&t.y===q.y+dy)))shapes+=`<rect x="${x}" y="${y}" width="40" height="40" fill="${fill}"/>`;shapes+=`<circle data-blob="true" cx="${x}" cy="${y}" r="16" fill="${fill}"/>`;}return `<g pointer-events="none" data-stone="tetromino"><defs><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="edge"/><feFlood flood-color="#171717"/><feComposite in2="edge" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#${id})">${shapes}</g></g>`;}
const basePaintPreview=paintPreview;
paintPreview=function(){basePaintPreview();refreshFocusMarks();if(selected==='A016'&&target){$('board').classList.add('has-application-preview');return;}if(!['A010','A011'].includes(selected)||game.s.draft||game.s.result!==null)return;const q=hoverPoint||touchPoint;if(!q)return;$('board').classList.add('has-application-preview');const status=positionStatus(q.x,q.y),color=status.unknown?'#888':status.valid?'#171717':'#777',cs=selected==='A011'?game.shapeCells(game.s.shapes[game.s.player][0],rotation):[[0,0],[1,0],[0,1],[1,1]];$('abilityPreview').setAttribute?.('data-placement-valid',String(status.valid));$('abilityPreview').innerHTML=(selected==='A010'?'<g data-preview="giant" opacity=".45">'+stoneSvg({kind:'giant',x:q.x,y:q.y,side:(windowNet()?net.player:game.s.player)===0?1:2})+'</g>':'<g data-preview="tetromino" opacity=".65">'+puyoSvg({x:q.x,y:q.y,cells:cs,side:game.s.player===0?1:2},color)+'</g>');if(selected==='A011'){const pivot=game.representativePoint({x:q.x,y:q.y,shape:game.s.shapes[game.s.player][0]});$('abilityPreview').innerHTML+=`<path data-preview="rotation-pivot" d="M${36+pivot.x*40} ${40+pivot.y*40}h8m-4-4v8" stroke="#e99718" stroke-width="4"/>`;}};
for(const c of CARDS)if(!cardVisuals[c.id])cardVisuals[c.id]=['대상 선택',c.id==='A023'?'획득 즉시 권리 부여':'1행동 / 1회',['<circle cx="18" cy="18" r="12"/><path d="M18 8v20M8 18h20"/>'][0]];
cardVisuals.A004[0]='화면 아래 · +Y';cardVisuals.A005[0]='화면 위 · -Y';cardVisuals.A001[0]='2×2 시계 방향 회전';cardVisuals.A030[1]='대국 종료까지';
Object.assign(cardVisuals,{
 A008:['자기 폭탄 강화','남은 시간 유지','<circle cx="18" cy="20" r="10"/><path d="m16 10 3-6 4 2M18 13v14m-7-7h14"/>'],
 A011:['형태 전체 점유','90° 회전 가능','<path d="M11 3a8 8 0 0 1 8 8c0 3-1 5-3 6h11a8 8 0 1 1-8 8H11a8 8 0 0 1-8-8V11a8 8 0 0 1 8-8Z"/><circle cx="9" cy="10" r="1"/><circle cx="14" cy="10" r="1"/>'],
 A016:['자기 일반 돌','즉시 이동 · 충돌까지','<path d="M5 29h12V17h12V5M24 10l5-5 5 5"/>'],
 A022:['상대 절반 가림','상대 2차례','<path d="M2 18q16-23 32 0-16 23-32 0Z M18 3v30"/><path d="M18 13a5 5 0 0 1 0 10Z"/>'],
 A023:['증강 은닉권','획득 즉시 · 최대 2회','<rect x="6" y="3" width="24" height="30" rx="4"/><path d="m12 12 6 6 6-6m-12 12 6-6 6 6"/>'],
 A024:['버린 돌 더미 전체 → 기둥','FIFO · 전량 확인','<path d="M4 5h9m-9 7h9m-9 7h9m3-7h9l-4-4m4 4-4 4"/><ellipse cx="26" cy="29" rx="7" ry="4"/><path d="M19 24q7 7 14 0"/>'],
 A025:['무활로 집단 포획','대국 종료까지','<circle cx="18" cy="18" r="5"/><circle cx="18" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="31" cy="18" r="3"/><circle cx="18" cy="31" r="3"/>'],
 A026:['숨은 지뢰 설치','접촉 시 십자 폭발','<circle cx="18" cy="18" r="8"/><path d="M18 2v8m0 16v8M2 18h8m16 0h8m-6-22-5 5M8 28l5-5"/>'],
 A027:['출발 → 도착','전송 성공 시 소멸','<ellipse cx="8" cy="18" rx="5" ry="13"/><ellipse cx="28" cy="18" rx="5" ry="13"/><path d="M10 18h16m-5-5 5 5-5 5"/>'],
 A033:['자기 돌 드래그','방향 · 세기 선택','<circle cx="10" cy="24" r="7"/><path d="m17 17 15-13m-10 0h10v10"/>'],
 A034:['직전 두 행동 복원','상대 리롤권 +1','<path d="M7 14a13 13 0 1 1 1 15M7 4v10h10"/><path d="M20 12v10h7"/>'],
 A097:['내부 또는 외곽 경계 두 곳','양방향 · 6턴','<path d="M8 3v30M28 3v30M2 18h12m-4-4 4 4-4 4M22 18h12m-4-4 4 4-4 4"/>'],
 A098:['손패 알까기 강화','연쇄 2개부터 보상','<circle cx="7" cy="25" r="5"/><circle cx="18" cy="17" r="5"/><circle cx="29" cy="9" r="5"/><path d="m17 30 14-11"/>']
});
const baseAbilityPreview=abilityPreview;
abilityPreview=function(g,id,q,target,center){
 if(!['A008','A011','A016','A022','A023','A024','A025','A026','A027','A033','A034','A097','A098'].includes(id))return baseAbilityPreview(g,id,q,target,center);
 const out={cells:[],arrows:[],valid:true,text:cardVisuals[id][0]+' · '+cardVisuals[id][1]};
 if(g.s.draft||g.s.result!==null||!q)return out;
 const add=(x,y,kind='area')=>{if(Gomoku.inside(x,y))out.cells.push({x,y,kind});};
 if(id==='A011'){const cs=g.shapeCells(g.s.shapes[g.s.player][0],rotation);out.valid=g.shapeZ(q.x,q.y,cs)!==null;for(const [x,y]of cs)add(q.x+x,q.y+y,out.valid?'legal':'invalid');}
 if(id==='A016'){const o=g.at(q.x,q.y);out.valid=g.canRole(o,g.s.player);add(q.x,q.y,out.valid?'target':'invalid');out.text=target?'머리 옆의 화살표를 선택하면 시작합니다.':'판에서 자기 일반 돌을 선택하세요.';}
 if(id==='A024'){out.valid=g.allInValid(q.x,q.y);add(q.x,q.y,out.valid?'target':'invalid');const z=Math.max(-1,...g.s.objects.filter(o=>o.space==='board'&&o.x===q.x&&o.y===q.y).map(o=>o.z))+1;out.text=out.valid?`버린 돌 더미 ${g.s.queue.length}개 전량 → ${coord(q)} · z=${z}~${z+g.s.queue.length-1}`:'이전 턴부터 열린 기둥을 선택하세요.';}
 if(['A026','A027','A097'].includes(id)){out.valid=!g.at(q.x,q.y);add(q.x,q.y,out.valid?'target':'invalid');if(id==='A026')for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])add(q.x+dx,q.y+dy);}
 if(id==='A008'){const o=g.at(q.x,q.y);if(o?.kind==='bomb'&&o.owner===g.s.player)for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)add(q.x+x,q.y+y);}
 return out;
};
function locked(){return !!pendingBoardDialog||Date.now()<inputLockedUntil;}
const targetAbilityPreview=abilityPreview;
abilityPreview=function(g,id,q,target,anchor){if(g===game&&stagedAction?.ends&&stagedAction.id===id)return {cells:[],arrows:[],valid:true,text:''};if(g===game&&stagedAction?.id===id&&Number.isFinite(stagedAction.x))q={x:stagedAction.x,y:stagedAction.y};const out=targetAbilityPreview(g,id,q,target,anchor);if(g!==game)return out;if(id==='A016'&&target)return {cells:[],arrows:[],valid:true,text:'머리 옆의 방향 버튼을 선택하세요.'};const blind=g.s.blind[windowNet()?net.player:g.s.player],hidden=p=>blind&&(blind.side==='left'?p.x<=7:p.x>=8);if(blind){out.cells=out.cells.filter(p=>!hidden(p));out.arrows=out.arrows.filter(a=>!hidden(a.from)&&!hidden(a.to));}if(positionMode()){if(!['A010','A011','A014','A021','A004','A005','A009','A012'].includes(id)&&!(!id&&g.s.objects.some(o=>o.id===target&&o.role)))out.cells=out.cells.filter(c=>c.kind!=='legal'||q&&c.x===q.x&&c.y===q.y);if(id==='A097'){out.cells=[];out.arrows=[];out.text='원하는 경계의 진입할 쪽을 클릭하세요.';}}if(q&&positionMode()&&!(id==='A014'&&g.at(q.x,q.y)?.id===target)&&(id||!g.s.objects.some(o=>o.id===target&&o.role&&o.x===q.x&&o.y===q.y))){const status=positionStatus(q.x,q.y,id);out.valid=status.valid;if(status.unknown)out.text=status.reason;else if(!status.valid)out.text=status.reason;}return out;};
function lockForMotion(physical=false,plainPlacement=false){const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;if(reduced)return;const wait=physical?Math.max(180,Math.min(2400,(game.s.lastShot?.duration||.7)*1000+(game.s.motion?.length||0)*320)):plainPlacement?260:Math.max(750,motionDuration()*1000);inputLockedUntil=Math.max(inputLockedUntil,Date.now()+wait);$('board').setAttribute?.('aria-busy','true');const release=()=>{const remaining=inputLockedUntil-Date.now();if(remaining>0){setTimeout(release,Math.ceil(remaining)+1);return;}$('board').removeAttribute?.('aria-busy');};setTimeout(release,Math.ceil(wait)+1);}
function announce(t){message=t;render();}
function portalRoute(q){
 const exit=game.portalExit(q),x=40+exit.x*40,y=40+exit.y*40;
 const angle=Math.atan2(exit.dy,exit.dx)*180/Math.PI;
 return `<g data-portal-exit="${coord(exit)}" transform="translate(${x} ${y}) rotate(${angle})" pointer-events="none">
  <circle r="15" fill="#256fbe" fill-opacity=".08" stroke="#256fbe" stroke-dasharray="3 3" stroke-width="2"/>
  <path d="M-17 0H9M1 -7L9 0 1 7" fill="none" stroke="white" stroke-width="6"/>
  <path d="M-17 0H9M1 -7L9 0 1 7" fill="none" stroke="#256fbe" stroke-width="3"/>
 </g>`;
}
function snakeButtonPosition(o,dx,dy,scale,blind,placed){
 const size=Math.min(54,Math.max(38,40/scale));
 const originX=40+40*o.x,originY=40+40*o.y;
 let best,score=Infinity;
 // Prefer the closest empty intersection on the ray, then offset into a gap.
 for(const distance of [40,80,120,160,22]){
  for(const offset of [0,20,-20]){
   const x=originX+dx*distance+dy*offset,y=originY+dy*distance+dx*offset;
   if(x<18||x>622||y<18||y>622)continue;
   const conflict=placed.some(p=>Math.abs(p.x-x)<38&&Math.abs(p.y-y)<38);
   let cost=distance+Math.abs(offset)*5+(conflict?500:0)+(distance===22?150:0);
   for(const stone of game.s.objects){
    if(stone.space!=='board'&&stone.space!=='air')continue;
    for(const c of game.footprint(stone)){
     if(blind&&(blind.side==='left'?c.x<=7:c.x>=8))continue;
     if(Math.hypot(x-40-40*c.x,y-40-40*c.y)<29)cost+=300;
    }
   }
   if(cost<score){score=cost;best={x,y,size:distance===22?34:size};}
  }
 }
 placed.push(best);
 return best;
}
function focusMarks(){
 let out='';if(selected==='A016'&&target)return out;const marks=[...endpoints,...cells];const chosen=game.s.objects.find(o=>o.id===target);if(chosen)marks.push(...game.footprint(chosen));
 for(const q of marks)out+=`<circle data-target-state="selected" cx="${40+q.x*40}" cy="${40+q.y*40}" r="19" fill="#85bdff" fill-opacity=".15" stroke="#85bdff" stroke-width="2"/>`;
 if(stagedAction?.ends)return out;
 if(selected==='A097'&&!portalHover)return out;if(selected==='A097'&&portalHover){const q=portalHover,status=positionStatus(q.x,q.y,'A097'),color=status.unknown?'#d6b45f':status.valid?'#8ee7b5':'#ed8794',x=40+q.x*40+q.dx*20,y=40+q.y*40+q.dy*20;return out+`<g data-target-state="${status.valid?'valid':'invalid'}"><path d="M${x-17*Math.abs(q.dy)} ${y-17*Math.abs(q.dx)}l${34*Math.abs(q.dy)} ${34*Math.abs(q.dx)}" stroke="${color}" stroke-width="6"/><path d="M${x-q.dx*14} ${y-q.dy*14}l${q.dx*12} ${q.dy*12}" stroke="${color}" stroke-width="3"/></g>`;}
 const q=hoverPoint;if(!q||!Gomoku.inside(q.x,q.y))return out;if((selected==='A014'||!selected&&chosen?.role)&&chosen&&q.x===chosen.x&&q.y===chosen.y)return out;if(['A010','A011'].includes(selected)||abilityPreview(game,selected,q,target,center).cells.length)return out+'<g data-target-state="'+(positionStatus(q.x,q.y).valid?'valid':'invalid')+'"></g>';const status=positionStatus(q.x,q.y),color=status.unknown?'#d6b45f':status.valid?'#8ee7b5':'#ed8794',o=game.at(q.x,q.y);if(o&&status.valid&&!status.unknown)out+=raisedStone(o,stoneSvg({...o,id:'hover-'+o.id}));return out+`<circle data-target-state="${status.unknown?'unknown':status.valid?'valid':'invalid'}" cx="${40+q.x*40}" cy="${40+q.y*40}" r="18" fill="${color}" fill-opacity=".16" stroke="${color}" stroke-width="2"/>`;
}
function refreshFocusMarks(){const marks=$('focusMarks');if(positionMode()&&marks)marks.innerHTML=focusMarks();}
function rewardMarks(){
 const s=game.s,r=s.reward;
 if(!r||s.kingPending.length||!interruptionAcknowledged||interruptionGame!==game||interruptionKey!=='reward:'+s.turn+':'+r.object)return '';
 const stone=s.objects.find(o=>o.id===r.object);
 if(!stone||positionStatus(stone.x,stone.y).unknown)return '';
 const pulse=reducedEffects()?'':'<animate attributeName="stroke-width" values="2;4;2" dur="1.6s" repeatCount="indefinite"/>';
 let marks=`<circle data-reward="origin" cx="${40+40*stone.x}" cy="${40+40*stone.y}" r="19" fill="none" stroke="#2674d9" stroke-width="3">${pulse}</circle>`;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  for(let n=1;n<=r.max;n++){
   const x=stone.x+dx*n,y=stone.y+dy*n,status=positionStatus(x,y);
   if(status.unknown)break;
   if(status.valid)marks+=`<circle data-reward="destination" cx="${40+40*x}" cy="${40+40*y}" r="7" fill="#16855c" stroke="white" stroke-width="2"/>`;
  }
 }
 return marks;
}
function positionOverlay(){return '<g id="focusMarks">'+focusMarks()+'</g><g id="rewardMarks">'+rewardMarks()+'</g>';}

cardBlocked=function(id){if(!game.cardEnabled(id))return '현재 비활성화된 증강입니다';const s=game.s;if(s.result!==null)return '대국이 종료되었습니다';if(s.draft)return '증강 선택을 먼저 완료하세요';if(s.kingPending.length||s.choice||s.reward)return '진행 중인 선택을 완료하세요';if(!s.hands[s.player].includes(id))return '현재 플레이어의 카드가 아닙니다';if(windowNet()?s.usableCards?.[id]:game.canUse(id))return '';if((id==='A019'||id==='A096')&&s.forcedPlacement)return '무생물·드라이아이스 착수 효과가 남아 있습니다.';return ({A003:game.zeroGravity()?'무중력 중 방출 불가':'방출할 돌과 빈칸 필요',A005:'상대 중력 활성 필요',A008:'자기 손패 폭탄 또는 대기 폭탄 필요',A012:'자기 대규모 돌 필요',A016:'자기 색 일반 돌 필요',A024:'이전 턴부터 열린 기둥과 쌓을 수 있는 버린 돌 필요',A025:'이미 바둑이 활성화되어 있습니다',A033:'발사 가능한 자기 지상 돌 필요',A034:'직전 자기 차례까지 두 행동 기록 필요',A098:'강화되지 않은 손패 알까기 필요'})[id]||'대상 또는 빈칸 부족';};
resetInput=function(){cancelShotDrag();baseReset();targetNotice.hidden=true;stagedAction=null;rotation=0;endpoints=[];direction=[1,0];portalHover=null;};
function gravityWarning(id){
 if(id!=='A004'&&id!=='A005')return '';
 if(game.s.blind[windowNet()?net.player:game.s.player])return '시야 제한으로 이동 수를 알 수 없습니다.';
 const plan=abilityPreview(game,id,null,null,null);
 if(plan.arrows.length)return '';
 return plan.suppressed?'무중력 동안 이동 없이 회차가 소모됩니다.':'현재 이동할 돌이 없습니다. 발동 전 판이 바뀌면 이동할 수 있습니다.';
}
execute=function(a){if(locked())return;if(a.type==='card'&&!a.confirmed&&(confirmationCards.has(a.id)||gravityWarning(a.id))){if(windowNet()){stagedAction=Gomoku.clone(a);message='서버에서 실행 가능 여부를 확인합니다.';render();return;}const probe=new Game(1);probe.s=Gomoku.clone(game.s);probe.history=Gomoku.clone(game.history||[]);probe.undoPoints=new Set(game.undoPoints||[]);const result=probe.act(a);if(!result.ok)return rejectTarget(result.error);stagedAction=Gomoku.clone(a);message='변경 내용을 확인한 뒤 실행하세요.';render();return;}const action={...a};delete action.confirmed;const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;inputLockedUntil=Date.now()+(reduced?0:1);baseExecute(action);if(!windowNet()&&message){inputLockedUntil=0;$('board').removeAttribute?.('aria-busy');if(action.type==='place'&&message==='착수할 수 없는 위치입니다.'&&!game.s.blind[game.s.player]&&game.at(action.x,action.y))
  message=coord(action)+'에 이미 돌이 있어요. 빈칸을 고르세요.';
 return rejectTarget(message);}if(!reduced){
 const s=game.s;
 // Stationary chess pieces don't extend the 260 ms stone-enter animation.
 const plain=!windowNet()&&a.type==='place'&&!s.motion?.length&&!s.events.length&&!s.draft&&s.result===null&&
  s.objects.every(o=>o.kind==='normal'&&o.space==='board'&&o.z===0);
 lockForMotion(a.id==='A033',plain);
}};
function stagePoint(x,y){return execute({type:'card',id:selected,x,y,target:game.at(x,y)?.id,rotation});}
handle=function(x,y){if(locked()||suppressClick)return;if(windowNet()&&!netCanAct())return;if(game.s.choice||game.s.reward){if(game.s.reward){const status=positionStatus(x,y);if(!status.valid)return rejectTarget(status.reason);const r=windowNet()?sendNet({type:'reward',x,y}):game.rewardMove({x,y});if(r&&!r.ok)return rejectTarget(r.error);render();}return;}if(positionMode())hoverPoint={x,y};if((positionMode()||['A010','A011','A018'].includes(selected))&&selected!=='A097'){const status=positionStatus(x,y);if(!status.valid)return rejectTarget(status.reason);}targetNotice.hidden=true;if(stagedAction){stagedAction=null;}
 if(selected==='A097')return announce('교차점 사이의 경계에서 진입할 쪽을 클릭하세요. 판 바깥 테두리도 선택할 수 있습니다.');
 if(selected==='A033')return announce('자기 돌에서 원하는 발사 방향으로 드래그하세요.');
 if(newTargets.has(selected)){
  if(['A027','A097'].includes(selected)){const q=directionInputs[selected]?{x,y,dx:direction[0],dy:direction[1]}:{x,y};if(endpoints.length===2)endpoints=[];endpoints.push(q);center=q;if(endpoints.length===2)execute({type:'card',id:selected,ends:endpoints});else announce(directionInputs[selected]?'두 번째 출입구를 선택하세요. 진입면은 각 출입구 선택 전에 설정합니다.':'도착할 빈칸을 선택하세요.');return;}
  if(selected==='A016'){const o=game.at(x,y);if(!game.canRole(o,game.s.player))return announce('자기 색 일반 돌을 선택하세요.');target=o.id;message='머리 옆의 화살표로 진행 방향을 선택하세요.';render();return;}
  return stagePoint(x,y);
 }
 if(fields.has(selected))return;
 const blind=game.s.blind[game.s.player];if(blind&&(blind.side==='left'?x<=7:x>=8)&&selected===null)return execute({type:'place',x,y});
 baseHandle(x,y);
};
inspect=function(x,y){const b=game.s.blind?.[windowNet()?net.player:game.s.player];if(b&&(b.side==='left'?x<=7:x>=8)){$('inspect').textContent=coord({x,y})+' · 관측할 수 없는 구역';return;}return baseInspect(x,y);};
stoneSvg=(function(base){return function(o){if(o.cells)return puyoSvg(o);if(o.kind==='snake'||o.kind==='ice'&&o.snakeOrigin!==undefined){const dir=game.s.snakes.find(s=>s.head===o.id)?.direction||[1,0],face=dir[0]===1?'▶':dir[0]===-1?'◀':dir[1]===1?'▼':'▲';return `<g pointer-events="none"><rect x="${24+o.x*40}" y="${24+o.y*40}" width="32" height="32" rx="${o.snakeHead?12:5}" fill="${o.snakeHead?'#245a42':'#71a389'}"/><text x="${40+o.x*40}" y="${46+o.y*40}" text-anchor="middle" fill="white">${o.kind==='ice'?'❄':o.snakeHead?face:'·'}</text></g>`;}return base(o);};})(stoneSvg);
function ghostPlacementArea(){
 const legal=Array.from({length:15},(_,y)=>Array.from({length:15},(_,x)=>game.placementZ(x,y)!==null));
 let fill='',edge='';
 for(let y=0;y<15;y++)for(let x=0;x<15;x++){
  if(!legal[y][x])continue;
  const left=20+x*40,top=20+y*40;
  fill+=`M${left} ${top}h40v40h-40Z`;
  if(!legal[y-1]?.[x])edge+=`M${left} ${top}h40`;
  if(!legal[y+1]?.[x])edge+=`M${left} ${top+40}h40`;
  if(!legal[y][x-1])edge+=`M${left} ${top}v40`;
  if(!legal[y][x+1])edge+=`M${left+40} ${top}v40`;
 }
 return fill?`<g data-overlay="ghost-placement" pointer-events="none"><path d="${fill}" fill="#16a770" fill-opacity=".2"/><path d="${edge}" fill="none" stroke="#167044" stroke-width="2.5" stroke-linecap="round"/></g>`:'';
}
board=function(){syncPositionFocus();baseBoard();let svg=positionMode()&&selected!=='A016'?positionOverlay():'';
 if(!selected&&!target&&!game.s.draft&&!game.s.kingPending.length&&!game.s.reward&&game.s.ghost?.[game.s.player]&&!game.s.blind[game.s.player]&&(!windowNet()||netCanAct())&&game.s.objects.some(o=>o.space==='board')){
  if(game.placementKind()==='normal')svg+=ghostPlacementArea();
 }
 for(const l of game.s.links||[])for(let i=0;i<2;i++){const q=l.ends[i],x=40+q.x*40,y=40+q.y*40,c=i?'#a43e7c':'#256fbe';if(l.type==='teleport')svg+=`<rect x="${x-18}" y="${y-18}" width="36" height="36" rx="12" fill="none" stroke="${c}" stroke-width="4"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" stroke="white" stroke-width="3" paint-order="stroke" fill="${c}">${i?"도착":"출발"}</text>`;else{const exit=game.portalExit(q),cx=x+20*q.dx,cy=y+20*q.dy;svg+=`<path d="M${cx-17*Math.abs(q.dy)} ${cy-17*Math.abs(q.dx)}L${cx+17*Math.abs(q.dy)} ${cy+17*Math.abs(q.dx)}" stroke="${c}" stroke-width="5"/><circle cx="${cx}" cy="${cy}" r="8" fill="${c}"/><path transform="translate(${cx} ${cy}) rotate(${Math.atan2(exit.dy,exit.dx)*180/Math.PI})" d="M-2 -4L2 0 -2 4" stroke="white" stroke-width="2" fill="none"/>`;}}
 for(const m of game.s.mines||[])if(m.owner===(windowNet()?net.player:game.s.player))svg+=`<text x="${40+40*m.x}" y="${46+40*m.y}" text-anchor="middle" fill="#b63d3d" pointer-events="none">✹</text>`;
 const blind=game.s.blind?.[windowNet()?net.player:game.s.player];if(blind)svg+=`<rect x="${blind.side==='left'?20:340}" y="20" width="${blind.side==='left'?320:280}" height="600" fill="#373b40" pointer-events="none"/><text x="${blind.side==='left'?180:480}" y="320" fill="white" text-anchor="middle" pointer-events="none">관측 제한</text>`;
 if(endpoints.length)for(const q of endpoints){const x=40+40*q.x,y=40+40*q.y;svg+=selected==='A097'?`<path d="M${x+20*q.dx-17*Math.abs(q.dy)} ${y+20*q.dy-17*Math.abs(q.dx)}l${34*Math.abs(q.dy)} ${34*Math.abs(q.dx)}" stroke="#256fbe" stroke-width="7"/>`:`<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#256fbe" stroke-width="3"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" fill="#193d85">${q===endpoints[0]?"출발":"도착"}</text>`;}
 if(selected==='A097'&&endpoints.length===2)for(const q of endpoints)svg+=portalRoute(q);
 if(selected==='A016'&&!game.s.draft){const aimScale=($('board').getBoundingClientRect?.()?.width||640)/640;svg+=positionOverlay();const o=game.s.objects.find(o=>o.id===target);const placed=[];if(o)for(const [text,dx,dy]of [['→',1,0],['↓',0,1],['←',-1,0],['↑',0,-1]]){const {x,y,size}=snakeButtonPosition(o,dx,dy,aimScale,blind,placed);svg+=`<g class="snake-direction" data-snake-dx="${dx}" data-snake-dy="${dy}" role="button" tabindex="0" aria-label="스네이크 ${text} 방향으로 시작" pointer-events="all"><rect x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" fill="transparent"/><text x="${x}" y="${y+size*.2}" text-anchor="middle" fill="white" stroke="#171717" stroke-width="3" paint-order="stroke" font-size="${size*.6}" pointer-events="none">${text}</text></g>`;}}
 
 $('board').insertAdjacentHTML('beforeend','<g id="advancedOverlay" pointer-events="none">'+svg+'</g>');$('board').append?.($('abilityPreview'));
};
function stoneLabel(o){
 if(!o)return '없음';
 const type=o.king?'킹':({rook:'룩',knight:'나이트',bishop:'비숍'})[o.role]||({normal:'돌',ice:'드라이아이스',capy:'카피바라',giant:'큰 돌',bomb:'폭탄',inert:'무생물',chameleon:'변온동물',magnet:'자석'})[o.kind]||'특수 돌';
 return (['중립','흑','백','양면'][o.side]||'')+' '+type;
}
function bombTime(id){
 const e=game.s.events.find(e=>e.type==='bomb'&&e.object===id);
 return e?Math.max(0,e.due-game.s.turn)+'턴 뒤 폭발':'';
}
function nextBomb(){
 const s=game.s;
 if(s.result!==null||s.blind[windowNet()?net.player:s.player])return '';
 let next=null;
 for(const e of s.events){
  if(e.type!=='bomb'||(next&&next.due<=e.due))continue;
  const o=s.objects.find(o=>o.id===e.object&&o.kind==='bomb'&&o.space==='board');
  if(o)next={o,due:e.due};
 }
 return next?coord(next.o)+' '+(next.o.red?'적색거성':'폭탄')+' · '+bombTime(next.o.id):'';
}
function cardActionHint(id){
 if(stagedAction)return gravityWarning(id)||actionDescription(stagedAction);
 if(fields.has(id))return confirmationCards.has(id)||gravityWarning(id)?'효과 확인':'실행 버튼으로 사용';
 if(id==='A003')return '방출 중심 선택';
 if(id==='A033')return '내 돌을 당겨 발사';
 if(id==='A001')return '회전할 2×2 영역 선택 후 확인';
 if(confirmationCards.has(id))return '대상 선택 후 확인';
 if(id==='A016')return target?'진행 방향 선택 · 턴 종료':'내 일반 돌 선택 후 방향 지정';
 if(id==='A014')return target?'밀어낼 칸 선택 · 턴 종료':'밀 돌 선택 후 목적지 지정';
 if(id==='A007'){
  const p=windowNet()?net.player:game.s.player;
  const effect=game.s.fusedBombs?.[p]?'설치 즉시 폭발':redBombNext()?'3턴 뒤 3×3 폭발':'3턴 뒤 십자 1칸 폭발';
  return '칸 선택 시 설치 및 턴 종료 · '+effect;
 }
 const action={
  A002:'설치할 칸 선택',A009:'설치할 칸 선택',A012:'분열할 내 돌 선택',
  A020:'체공할 돌 선택',A021:'3×3 방출 중심 선택',A026:'빈칸 선택',
  A010:'2×2 중심 선택',A011:'블록 위치 선택',A018:'놓을 칸 선택',
  A036:'석화할 돌 선택',A039:'무생물이나 드라이아이스 선택',A049:'빈칸 선택',
  A050:'돌 선택',A053:'보험이 없는 돌 선택',A059:'폭탄 선택',A099:'빈칸 선택',
  A081:'내 일반 돌 선택',A082:'내 일반 돌 선택',A083:'내 일반 돌 선택'
 }[id];
 if(!action)return '판에서 대상 선택';
 return action+' · '+(game.isFreeCard(id)?'턴 무소모':'즉시 실행, 턴 종료');
}
function useGuide(id){
 if(id==='A017')return '기생수 실행을 누른 뒤 일반 돌을 놓으세요. 추가 돌의 위치는 무작위입니다.';
 const s=game.s;
 if(['A004','A005'].includes(id)){
  const direction=id==='A004'?'아래 ↓':'위 ↑';
  if(s.blind[windowNet()?net.player:s.player])return direction+' · 시야 제한 중 예측 생략';
  return direction+' · '+abilityPreview(game,id,null,null,null).text;
 }
 if(id==='A034'){
  const recent=windowNet()||s.blind[s.player]?[]:s.log.filter(l=>l.turn>=s.turn-2&&l.turn<s.turn).slice(-2);
  return '직전 두 행동 복원 · 상대 리롤권 +1'+(recent.length?' / '+recent.map(l=>displayLog(l.text)).join(' · '):'');
 }
 if(id==='A033'&&s.upgraded[s.player])return '원점 복귀로 취소 · 이동한 다른 돌 2~3개는 1칸, 4개 이상은 2칸까지 추가 이동';
 if(id==='A007'&&s.redHand[s.player]&&!s.fusedBombs?.[s.player])return '적색거성 · 3턴 뒤 3×3 폭발';
 if(id==='A036'&&s.permanentPetrify[s.player])return '선택한 돌을 영구 무생물로 변경';
 if(id==='A044'&&s.entangledHand[s.player])return target?'두 번째 돌 선택 · 이동과 상태 공유':'얽힘 · 이동과 상태를 공유할 첫 돌 선택';
 if(id==='A003')return '남은 방출량 '+game.whiteCount()+'개 · '+(center?Math.min(game.whiteCount(),game.whiteSites(center).length)+'개 무작위 방출 예정':'5×5 빈칸에 최대 '+Math.min(25,game.whiteCount())+'개 방출');
 if(id==='A019'||id==='A096')return '실행 후 양측 일반 착수 '+(id==='A019'?1:2)+'회씩 변경';
 if(id==='A021')return stoneLabel(s.queue[0])+' → 3×3 안 무작위 방출';
 if(id==='A024')return '아래부터 '+s.queue.map(stoneLabel).join(' → ');
 if(['A081','A082','A083'].includes(id))return '내 일반 돌 선택 · 부여 즉시 이동 가능 · 이동은 1턴';
 if(['A044','A046','A051'].includes(id))return target?({A044:'함께 움직일 두 번째 돌 선택',A046:'같은 행이나 열의 두 번째 돌 선택',A051:'인접한 두 번째 돌 선택'})[id]:'첫 돌 선택 · '+card(id).description;
 return ({
 A002:'매 턴 돌 1개 흡수 · 종료 시 상대에게 화이트홀 지급',A008:'보드 폭탄 선택 또는 손패 폭탄 강화',
 A012:'큰 돌 선택 · 버섯 돌 1개, 그 외 2개로 분열',A014:target?'초록 점선으로 밀기':'밀 돌을 선택하세요',A016:target?'화살표로 진행 방향 선택':'내 일반 돌을 머리로 선택',
 A022:'상대 시야 절반 제한 · 2차례',A025:'포위된 돌 포획 · 대국 종료까지',A013:'판 전체 수직 착수 · 대국 종료까지',A030:'평면 승리 6목 · 대국 종료까지',A031:'각자 다음 일반 돌은 기존 돌 옆에 상대 색으로 놓기',A033:'내 돌을 끌다 놓으면 발사 · 원점 복귀 또는 Esc로 취소',
 A095:'즉시·2턴 뒤 · 버린 돌 더미 끝에 무생물 1개씩',A098:'알까기 → 당구 · 충돌 후 추가 이동',A040:'석화 1장 → 영구 석화',A045:'공생 1장 → 얽힘',A058:'폭탄 1장 → 결합 폭탄 · 합성 무료, 설치 즉시 폭발',
 A059:'폭발 대기 중인 폭탄 → 무생물',A079:'성장 방향을 고른 뒤 일반 돌 선택',A055:'버린 돌 더미 번호 선택 후 방출 위치 지정',A097:'들어갈 면을 순서대로 두 곳 선택',A027:endpoints.length?'도착할 빈칸 선택':'출발할 빈칸 선택 → 도착지 선택'
 })[id]||card(id).description;
}
function actionDescription(a){
 const s=game.s,o=s.objects.find(o=>o.id===a.target),pos=Number.isFinite(a.x)?coord(a):'';
 if(a.ends)return a.ends.map(q=>coord(q)+(a.id==='A097'?(q.dx===1?'→':q.dx===-1?'←':q.dy===1?'↓':'↑'):'')).join(a.id==='A027'?' → ':' ↔ ');
 if(a.id==='A001')return pos+' 기준 2×2 · 지금과 2턴 뒤 시계 방향 회전';
 if(a.id==='A055'){const i=s.queue.findIndex(t=>t.id===a.queueId);return (i+1)+'번 '+stoneLabel(s.queue[i])+' → '+pos;}
 if(a.id==='A035')return pos+' · '+stoneLabel(o)+' → '+(a.side===1?'흑':'백');
 if(a.id==='A079')return pos+(a.dy<0?' ↑ 위':' ↓ 아래')+'로 성장 · 세로 2칸';
 if(o&&a.second)return coord(o)+' ↔ '+pos+({A044:s.entangledHand[s.player]?' · 이동·상태 공유':' · 동반 이동',A046:' · '+(o.y===a.y?'세로':'가로')+'축 대칭',A051:' · 위치 교환'}[a.id]||'');
 return (pos?pos+' · ':'')+useGuide(a.id);
}
render=function(){game.init();
 const required=(!windowNet()||net.player===game.s.player)&&game.requiredCard();
 if(required&&selected!==required){resetInput();selected=required;}
 if(!game.s.draft)revealed=false;baseRender();if(!lab||windowNet())$('stats').innerHTML='';const s=game.s,bar=$('actionbar');let html=bar.innerHTML;
 if(fields.has(selected))html='<button id="cancel">선택 취소</button><button id="prepareField" class="primary field-activate">'+(gravityWarning(selected)?'주의 사항 확인':confirmationCards.has(selected)?'효과 확인':esc(card(selected).name)+' 실행')+'</button>';
 if(selected==='A011'){const p=windowNet()?net.player:s.player,shape=s.shapes[p][0],cs=game.shapeCells(shape,rotation),w=(Math.max(...cs.map(c=>c[0]))+1)*40,h=(Math.max(...cs.map(c=>c[1]))+1)*40;html='<div class="shape-menu"><div class="shape-preview"><svg role="img" aria-label="'+esc(shape)+'형 블록 · '+rotation*90+'도" viewBox="'+(20+40*Math.min(...cs.map(c=>c[0])))+' '+(20+40*Math.min(...cs.map(c=>c[1])))+' '+(40*(Math.max(...cs.map(c=>c[0]))-Math.min(...cs.map(c=>c[0]))+1))+' '+(40*(Math.max(...cs.map(c=>c[1]))-Math.min(...cs.map(c=>c[1]))+1))+'">'+puyoSvg({id:'card-menu',x:0,y:0,cells:cs,side:p===0?1:2})+'<path d="M34 40h12m-6-6v12" stroke="#e99718" stroke-width="4"/></svg></div><div class="shape-controls"><button id="rotateShape">90° 회전 ↻</button><span class="shape-angle">'+esc(shape)+' · '+rotation*90+'°</span></div></div>'+html;}
 if(directionInputs[selected])html='<div class="direction-controls" role="group" aria-label="'+directionInputs[selected]+'">'+[['→',1,0],['↓',0,1],['←',-1,0],['↑',0,-1]].map(([name,dx,dy])=>`<button data-direction="${dx},${dy}" aria-pressed="${dx===direction[0]&&dy===direction[1]}">${name}</button>`).join('')+'</div>'+html;
 if(selected==='A008'&&game.plainBombCount()>0)html='<button id="upgradeHand">손패 폭탄 강화</button>'+html;
 if(stagedAction)html='<div class="confirmation">'+(fields.has(selected)?'':'<button id="changeTarget">다시 선택</button>')+'<button id="cancel">선택 취소</button><button id="commitEffect" class="primary field-activate">'+(gravityWarning(selected)?'그래도 실행':'효과 실행')+'</button></div>';
 if(s.reward)html='<strong>파란 테두리 돌 → 초록 점 선택 · 최대 '+s.reward.max+'칸</strong><button id="skipReward">현재 위치 유지</button>';
 if(s.choice)html='<strong>중앙에서 다음 천체를 선택하세요.</strong>';
 bar.innerHTML=html;
 if(required&&$('cancel'))$('cancel').textContent=stagedAction?'실행 취소':'선택 초기화';
 if(selected){$('notice').textContent='';let details=document.createElement('details');details.className='card-details';details.innerHTML='<summary>상세 규칙</summary><p>'+esc(card(selected).rules)+'</p><p>'+esc(card(selected).details)+'</p>';
 const guide=document.createElement('p');guide.className='use-guide';
 guide.textContent=(required?'이번 차례 필수 · ':'')+(stagedAction?gravityWarning(selected)||actionDescription(stagedAction):useGuide(selected));
 if(stagedAction)guide.className+=' action-summary';
 $('notice').append(guide);
 $('notice').append(details);}
 const blind=s.blind[windowNet()?net.player:s.player];
 if(game.blindLossState===s&&game.blindLossTurn===s.turn&&!selected&&!target){
  $('notice').textContent='외눈박이 · 착수 실패 3/3 — 돌을 놓지 못하고 차례가 끝났습니다.';
 }else if(blind&&(!windowNet()||net.player===s.player)){
  const n=blind.attempts;
  const hint=n?`착수 실패 ${n}/3 · ${n===2?'마지막 기회입니다. 다음 실패 시 차례가 끝납니다.':'2회 남았습니다.'} 다른 칸을 선택하세요.`:'가려진 칸에서 착수에 3번 실패하면 차례가 끝납니다.';
  $('notice').append(document.createTextNode(` 외눈박이 ${blind.remaining}차례 · ${hint}`));
 }
 renderDraftTools();
 labPanel.hidden=!lab||windowNet();if(lab&&!windowNet())renderLab();document.body.classList[selected==='A016'?'add':'remove']('snake-aiming');syncPositionFocus();aimCancel.hidden=true;updateSpecialEvents();renderCelestialChoice();
};
document.addEventListener('click',e=>{const reroll=e.target.closest?.('#rerollDraft'),id=reroll?'rerollDraft':e.target.id,dir=e.target.closest('[data-direction]'),evolve=e.target.closest('[data-evolve]');if(dir){direction=dir.dataset.direction.split(',').map(Number);stagedAction=null;render();return;}if(evolve){if(windowNet())sendNet({type:'evolve',kind:evolve.dataset.evolve});else{const r=game.chooseCelestial(evolve.dataset.evolve);if(!r.ok)message=r.error;}render();return;}if(id==='dismissSpecial'){if(eventTimer)clearTimeout(eventTimer);eventTimer=null;eventNotice.hidden=true;showSpecialEvent();return;}if(id==='prepareField')execute({type:'card',id:selected});if(id==='upgradeHand')execute({type:'card',id:'A008',hand:true});if(id==='rotateShape'){rotation=(rotation+1)%4;stagedAction=null;render();}if(id==='commitEffect'&&stagedAction){const a=stagedAction;stagedAction=null;execute({...a,confirmed:true});}if(id==='changeTarget'){message=selected==='A001'?'회전할 2×2 영역을 다시 선택하세요.':'';hoverPoint=null;touchPoint=null;if(selected==='A055')smuggleId=null;stagedAction=null;target=null;center=null;cells=[];endpoints=[];render();}if(id==='skipReward'){if(pendingBoardDialog)return;if(windowNet())sendNet({type:'reward'});else game.rewardMove();render();}if(id==='rerollDraft'&&!reroll.disabled){if(windowNet()){if(net.busy)return;reroll.disabled=true;sendNet({type:'reroll'});}else game.reroll(+reroll.dataset.player);render();}},false);
// Capture choice before the original delegated listener to carry the concealment decision.
document.addEventListener('click',e=>{const face=e.target.closest('[data-portal-x]');if(face&&selected==='A097'){e.stopImmediatePropagation();selectPortalEdge({x:+face.dataset.portalX,y:+face.dataset.portalY,dx:+face.dataset.portalDx,dy:+face.dataset.portalDy});return;}const choice=e.target.closest('[data-choice]');if(choice){e.stopImmediatePropagation();const hide=!card(choice.dataset.choice).instant&&!!$('hideDraft')?.checked;
 const id=choice.dataset.choice,p=+choice.dataset.player,round=game.s.draftRound,current=game;
 const choose=()=>{
  const d=game.s.draft;
  if(game!==current||game.s.draftRound!==round||!d||d.chosen[p]!==null||!d.offers[p].includes(id)||hide&&!game.s.poker[p])return;
  if(windowNet())sendNet({type:'choose',id,hide});else game.choose(p,id,hide);
  revealed=false;render();
 };
 if(hide)matchDialog('은닉권을 사용할까요?',card(id).name+' 증강을 사용할 때까지 상대에게 숨깁니다. 은닉권 1회를 사용합니다.','숨기고 선택',choose);
 else choose();
}},true);
function snakeBoardControl(e){if(inspectionMode)return false;const dir=e.target.closest?.('[data-snake-dx]'),cancel=e.target.closest?.('[data-snake-cancel]');if(selected!=='A016'||!dir&&!cancel)return false;if(locked())return true;if(cancel){resetInput();render();}else execute({type:'card',id:'A016',target,dx:+dir.dataset.snakeDx,dy:+dir.dataset.snakeDy});return true;}
document.addEventListener('click',e=>{if(snakeBoardControl(e))e.stopImmediatePropagation();},true);
document.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))return;if(snakeBoardControl(e)){e.preventDefault();return;}const face=e.target.closest?.('[data-portal-x]');if(face&&selected==='A097'){e.preventDefault();selectPortalEdge({x:+face.dataset.portalX,y:+face.dataset.portalY,dx:+face.dataset.portalDx,dy:+face.dataset.portalDy});}});
// A tap plants the bomb. Dragging only previews the footprint, even if a click follows.
const bombCursor=document.createElement('span');
bombCursor.className='bomb-cursor';
bombCursor.hidden=true;
document.body.append(bombCursor);
let bombTouch=null;
$('board').addEventListener('pointerdown',e=>{
 bombTouch=null;
 if(e.pointerType!=='touch'||!e.isPrimary||selected!=='A007'||inspectionMode||locked())return;
 bombTouch={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};
});
$('board').addEventListener('pointermove',e=>{
 if(!bombTouch||e.pointerId!==bombTouch.id||selected!=='A007'||inspectionMode)return;
 if(!bombTouch.dragged&&Math.hypot(e.clientX-bombTouch.x,e.clientY-bombTouch.y)<8)return;
 bombTouch.dragged=true;
 const raw=boardPoint(e),x=Math.round(raw.x),y=Math.round(raw.y);
 bombCursor.hidden=!Gomoku.inside(x,y);
 if(bombCursor.hidden)return;
 updatePreview(x,y);
 bombCursor.textContent=coord({x,y});
 bombCursor.style.left=Math.max(30,Math.min(innerWidth-30,e.clientX))+'px';
 bombCursor.style.top=(e.clientY>80?e.clientY-70:e.clientY+38)+'px';
});
$('board').addEventListener('pointerup',()=>{bombCursor.hidden=true;});
$('board').addEventListener('pointercancel',()=>{bombTouch=null;bombCursor.hidden=true;});
$('board').addEventListener('click',e=>{
 const preview=bombTouch?.dragged;
 bombTouch=null;
 if(preview&&e.detail){e.preventDefault();e.stopImmediatePropagation();}
},true);
function boardPoint(e){const hit=e.type==='click'&&e.detail===0&&e.target.closest?.('[data-x]');if(hit)return {x:+hit.dataset.x,y:+hit.dataset.y};const box=$('board').getBoundingClientRect();return {x:((e.clientX-box.left)/box.width*640-40)/40,y:((e.clientY-box.top)/box.height*640-40)/40};}
$('board').addEventListener('click',e=>{if(inspectionMode||!positionMode()||e.target.closest?.('[data-snake-dx],[data-snake-cancel]'))return;e.preventDefault();e.stopImmediatePropagation();if(locked()||suppressClick)return;const q=boardPoint(e);if(selected==='A097'){portalHover=portalFaceAt(q);selectPortalEdge(portalHover);}else handle(Math.round(q.x),Math.round(q.y));},true);
$('board').addEventListener('keydown',e=>{if(inspectionMode||selected!=='A097')return;const hit=e.target.closest?.('[data-x]');if(!hit)return;const dir={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(dir&&e.altKey){e.preventDefault();e.stopImmediatePropagation();portalHover={x:+hit.dataset.x,y:+hit.dataset.y,dx:dir[0],dy:dir[1]};refreshFocusMarks();}else if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();selectPortalEdge(portalHover||{x:+hit.dataset.x,y:+hit.dataset.y,dx:1,dy:0});}},true);
$('board').addEventListener('pointermove',e=>{if(!positionMode()||dragStart||stagedAction||selected==='A016'&&target)return;const q=boardPoint(e);if(selected==='A097')portalHover=portalFaceAt(q);else hoverPoint={x:Math.round(q.x),y:Math.round(q.y)};refreshFocusMarks();});
$('board').addEventListener('pointerleave',()=>{hoverPoint=null;portalHover=null;if(positionMode()){if(stagedAction)paintPreview();else $('abilityPreview').innerHTML='';refreshFocusMarks();}});
function shotPointer(e){return dragStart&&dragStart.pointerId===e.pointerId;}
function cancelShotDrag(e){if(!dragStart||e&&!shotPointer(e))return;const start=dragStart;dragStart=null;const board=$('board');board.classList.remove("shot-dragging");if(board.hasPointerCapture?.(start.pointerId))board.releasePointerCapture(start.pointerId);const overlay=$('advancedOverlay');if(overlay)overlay.innerHTML='';}
function abortAim(e){
 if(!dragStart)return;
 e.preventDefault();e.stopImmediatePropagation();
 cancelShotDrag();paintPreview();announce('발사를 취소했습니다. 다시 드래그하세요.');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')abortAim(e);},true);
$('board').addEventListener('contextmenu',abortAim,true);
$('board').addEventListener('pointerdown',e=>{if(dragStart||e.isPrimary===false||e.button!==undefined&&e.button!==0||inspectionMode||selected!=='A033'||locked())return;const q=boardPoint(e),o=game.at(Math.round(q.x),Math.round(q.y));if(!game.shotEligible(o))return;dragStart={point:q,object:o.id,pointerId:e.pointerId,game};$('board').classList.add('shot-dragging');e.preventDefault();$('board').setPointerCapture?.(e.pointerId);},true);
$('board').addEventListener('pointermove',e=>{if(!shotPointer(e))return;if(e.buttons&2)return abortAim(e);const q=boardPoint(e),a=dragStart.point,dx=q.x-a.x,dy=q.y-a.y;const g=$('advancedOverlay');if(g)g.innerHTML=positionOverlay()+`<path d="M${40+40*a.x} ${40+40*a.y}L${40+40*q.x} ${40+40*q.y}" stroke="#256fbe" stroke-width="4" marker-end="url(#previewArrow)"/><text x="320" y="28" class="board-guidance" fill="#342851" stroke="white" stroke-width="5" paint-order="stroke" text-anchor="middle">Esc·우클릭·원점 복귀 취소 · 세기 ${Math.round(Math.min(2,Math.hypot(dx,dy)/shotDragLimit())*100)}%</text>`;});
$('board').addEventListener('pointerup',e=>{if(!shotPointer(e))return;const q=boardPoint(e),start=dragStart;cancelShotDrag();suppressClick=true;if(Math.hypot(q.x-start.point.x,q.y-start.point.y)>=0.25&&start.game===game&&selected==='A033'&&!locked())execute({type:'card',id:'A033',target:start.object,dx:q.x-start.point.x,dy:q.y-start.point.y});setTimeout(()=>suppressClick=false,0);});
for(const type of ['pointercancel','lostpointercapture'])$('board').addEventListener(type,e=>{if(!shotPointer(e))return;cancelShotDrag(e);suppressClick=true;setTimeout(()=>suppressClick=false,0);paintPreview();});
// Separate, explicit sandbox entrance; never created for a network session.
const devButton=document.createElement('button');devButton.id='sandboxMode';devButton.textContent='개발자 테스트';devButton.className='sandbox-entry';$('home').append(devButton);
devButton.onclick=()=>{if(windowNet())return;document.body.classList.remove('at-home');game=new Game(20261114);lab=true;game.s.counts=[-100,-100];resetInput();render();};
const labPanel=document.createElement('section');labPanel.id='developerPanel';labPanel.className='panel developer-panel';labPanel.hidden=true;document.querySelector('main').append(labPanel);
function renderLab(){labPanel.hidden=false;const stateText=JSON.stringify({turn:game.s.turn,player:game.s.player,seed:game.s.seed,events:game.s.events},null,2);
 const stateView=labPanel.querySelector?.('pre');
 if(stateView){stateView.textContent=stateText;return;}
 labPanel.innerHTML='<h2>테스트 환경</h2><label>고정 시드 <input id="labSeed" type="number" value="20261114"></label><label>증강 <select id="labCard">'+CARDS.filter(c=>game.cardEnabled(c.id)).map(c=>'<option value="'+c.id+'">'+c.id+' '+esc(c.name)+'</option>').join('')+'</select></label><button id="labScene">증강별 테스트 장면</button><button id="labGrant">현재 진영에 지급</button><div class="lab-coords"><label>X (0–14)<input id="labX" type="number" min="0" max="14" value="7"></label><label>Y (0–14)<input id="labY" type="number" min="0" max="14" value="7"></label><label>Z<input id="labZ" type="number" min="0" value="0"></label></div><label>돌 <select id="labKind"><option value="normal">일반 흑</option><option value="white">일반 백</option><option value="capy">카피바라</option><option value="inert">무생물</option><option value="ice">드라이아이스</option><option value="giant">대왕 돌</option></select></label><label>공간 <select id="labSpace"><option value="board">보드 / z축</option><option value="air">체공</option><option value="queue">버린 돌 더미</option></select></label><button id="labPlace">돌 추가</button><button id="labTick">다음 턴 자동 효과</button><button id="labMotionScene">왕복 이동 장면</button><button id="labSnakeCrossScene">교차 스네이크 장면</button><button id="labNovaScene">초신성 선택 장면</button><button id="labSide">진영 전환</button><button id="labReset">같은 시드로 초기화</button><details><summary>상태 확인</summary><pre>'+esc(stateText)+'</pre></details>';
}
function setupScene(id,seed){inputLockedUntil=0;game=new Game(seed);lab=true;game.s.counts=[-100,-100];for(const [x,y,p] of [[5,5,0],[6,5,1],[5,6,1],[9,9,0]])game.stone(x,y,p);game.grant(id);if(id==='A003')game.s.whiteCredits=[3,0];if(['A021','A024'].includes(id)){for(let i=0;i<3;i++){const o=game.stone(i,0,i%2);game.absorb(o);}game.s.columns.push({x:7,y:7});}if(id==='A005')game.s.events.push({type:'gravity',owner:1,dy:-1,due:3,remaining:4});if(id==='A004')game.at(5,5).role='rook';if(id==='A012')game.stone(7,7,0,'giant');if(id==='A008')game.grant('A007');if(id==='A098')game.grant('A033');if(id==='A034'){game.act({type:'place',x:1,y:1});game.act({type:'place',x:2,y:2});game.grant(id);}if(id==='A023'){game.s.rerolls=[1,1];game.s.counts=[3,3];game.startDraft();}resetInput();selected=game.s.hands[game.s.player].includes(id)?id:null;render();message='테스트 장면 · 좌표 F6에 자기 돌 / H8은 빈 대상';render();}
document.addEventListener('click',e=>{if(!lab||windowNet())return;const id=e.target.id;if(!id.startsWith('lab'))return;const seed=Number($('labSeed')?.value)||20261114,cardId=$('labCard')?.value;if(id==='labScene'){setupScene(cardId,seed);return;}if(id==='labSnakeCrossScene'){game=new Game(seed);game.s.counts=[-100,-100];for(const [x,y,dx,dy]of [[4,5,1,0],[5,4,0,1]]){const h=game.stone(x,y,0,'snake');h.snakeHead=true;game.s.snakes.push({head:h.id,ids:[h.id],direction:[dx,dy]});game.s.events.push({type:'snake',object:h.id,due:2});}resetInput();render();return;}if(id==='labMotionScene'||id==='labNovaScene'){game=new Game(seed);game.s.counts=[-100,-100];if(id==='labMotionScene'){const o=game.stone(5,6);o.role='rook';game.s.events.push({type:'vortex',x:5,y:5,due:2,remaining:1},{type:'gravity',owner:0,dy:1,due:2,remaining:1});}else{const o=game.stone(7,7,0,'bomb');o.red=true;game.s.events.push({type:'bomb',object:o.id,due:2});}resetInput();render();return;}if(id==='labGrant')game.grant(cardId);if(id==='labReset'){game=new Game(seed);game.s.counts=[-100,-100];}if(id==='labTick'){game.s.turn++;game.s.player=1-game.s.player;game.begin();}if(id==='labSide')game.s.player=1-game.s.player;if(id==='labPlace'){const x=Number($('labX').value),y=Number($('labY').value),z=Number($('labZ').value),kind=$('labKind').value,space=$('labSpace').value;if(!insideLab(x,y,z)||game.at(x,y,z))return announce('좌표가 유효하지 않거나 이미 점유되었습니다.');const o=game.stone(x,y,kind==='white'?1:0,kind==='white'?'normal':kind,z);o.space=space;if(space==='queue'){game.s.objects=game.s.objects.filter(t=>t!==o);o.source='blackhole';game.s.queue.push(o);}if(space==='air')game.s.events.push({type:'air',object:o.id,due:game.s.turn+3});}resetInput();render();});
function insideLab(x,y,z){return Gomoku.inside(x,y)&&Number.isInteger(z)&&z>=0;}
// The base reveal handler only draws the dialog; include concealment/reroll controls.
$('reveal').onclick=()=>{revealed=true;render();};
const style=document.createElement('style');style.textContent='.developer-panel{grid-column:1/-1;display:flex;gap:12px;flex-wrap:wrap}.developer-panel[hidden]{display:none}.developer-panel h2{width:100%}.developer-panel label{display:flex;gap:8px;align-items:center}.developer-panel input{width:100px}.developer-panel select{max-width:260px}.lab-coords{display:flex;gap:12px}.developer-panel pre{max-height:240px;overflow:auto}.sandbox-entry{position:absolute;bottom:20px;left:32px}.confirmation{display:grid;gap:10px;flex:1 0 100%;width:100%}.field-activate{min-height:64px;font-size:18px;width:100%}.direction-controls{display:flex;gap:6px}.direction-controls [aria-pressed=true]{background:#171717;color:white}.card-details{font-size:13px;line-height:1.6}.card-details summary{cursor:pointer}.card-details p{max-height:160px;overflow:auto}.card.selected{outline:3px solid #256fbe}.card-unavailable{display:block}.shape-controls{display:flex;gap:12px;align-items:center}';document.head.append(style);
render();

// Give the last move time to settle before the draft covers the board.
const immediateDraft=draft;
let draftEntranceGame=null,draftEntranceKey='',draftEntranceReady=false,draftEntranceTimer=null;
const draftEntrance=document.createElement('div');draftEntrance.className='draft-entrance';draftEntrance.hidden=true;draftEntrance.setAttribute?.('role','status');document.body.append(draftEntrance);
draft=function(){const s=game.s,key=s.draft?(s.draftRound||0)+':'+s.turn:'';if(draftEntranceGame!==game||draftEntranceKey!==key){clearTimeout(draftEntranceTimer);draftEntranceGame=game;draftEntranceKey=key;draftEntranceReady=false;draftEntrance.hidden=true;if(key){draftEntrance.innerHTML='<span class="draft-entrance-mark" aria-hidden="true">✦</span>';draftEntrance.hidden=false;const current=game;draftEntranceTimer=setTimeout(()=>{if(game!==current||!game.s.draft)return;draftEntranceReady=true;draftEntrance.hidden=true;render();},Math.max(1100,inputLockedUntil-Date.now()));}}if(key&&(!draftEntranceReady||(!$('overlay').open&&waitForBoardDialog(draft)))){$('overlay').hidden=true;syncDraftModal();return;}immediateDraft();syncDraftModal();};
const interruptionDialog=document.createElement('dialog');interruptionDialog.className='choice-dialog';interruptionDialog.setAttribute?.('aria-label','추가 선택 안내');document.body.append(interruptionDialog);
let interruptionGame=null,interruptionKey='',interruptionAcknowledged=false;
function renderInterruption(){const s=game.s,key=s.result!==null||s.draft||s.choice?'':s.kingPending.length?'king:'+s.kingPending.join(','):s.reward?'reward:'+s.turn+':'+s.reward.object:'';if(interruptionGame!==game||key!==interruptionKey){interruptionGame=game;interruptionKey=key;interruptionAcknowledged=false;}if(!key||interruptionAcknowledged||s.kingPending.length&&windowNet()&&net.player!==s.kingPending[0]){if(interruptionDialog.open)interruptionDialog.close();return;}if(!interruptionDialog.open&&!interruptionAcknowledged&&waitForBoardDialog(renderInterruption))return;
 const king=key.startsWith('king:');interruptionDialog.innerHTML='<p class="eyebrow">추가 선택 발생</p><h2>'+(king?'지킬 킹을 선택하세요':'당구 보상 이동')+'</h2><p>'+(king?(s.kingLost[s.kingPending[0]]?'킹 소멸 후 재건 기물이 2개 모였습니다. ':'각 진영에 지상 체스 기물이 1개 이상씩 있어 킹 지정이 시작됩니다. ')+name(s.kingPending[0])+'의 일반 돌 하나를 목록이나 판에서 선택하세요. 킹을 지키세요! 잃으면 내 체스 기물 모두 이동 능력을 잃습니다. 선택은 무료입니다.':'강화 알까기로 다른 돌을 2개 이상 이동시켜 보상을 얻었습니다. 이동시킨 돌 '+s.lastShot.count+'개 · 최대 '+s.reward.max+'칸을 추가 이동할 수 있습니다. 파란 테두리의 발사 돌을 옮길 초록 점을 선택하세요. 이동 제한이 적용됩니다.')+'</p><button id="beginEventSelection">판에서 선택하기</button>';
 if(king){
  const choices=document.createElement('div');choices.className='king-options';
  for(const o of s.objects.filter(o=>game.canRole(o,s.kingPending[0])).sort((a,b)=>a.y-b.y||a.x-b.x)){
   const button=document.createElement('button');button.textContent='♚ '+String.fromCharCode(65+o.x)+(o.y+1);
   button.onclick=()=>{acknowledge();handle(o.x,o.y);};
   choices.append(button);
  }
  interruptionDialog.append(choices);
 }
 const acknowledge=()=>{
  interruptionAcknowledged=true;
  interruptionDialog.close();
  const marks=$('rewardMarks');
  if(marks&&s.reward)marks.innerHTML=rewardMarks();
 };
 $('beginEventSelection').onclick=acknowledge;
 syncBoardPeek(interruptionDialog,key,king?'킹 선택으로':'보상 선택으로');
 interruptionDialog.oncancel=e=>{e.preventDefault();acknowledge();};if(!interruptionDialog.open)interruptionDialog.showModal();}
const renderBeforeInterruptions=render;render=function(){renderBeforeInterruptions();renderInterruption();};

// Keep the existing controls and handlers alive while their card is rebuilt.
const renderBeforeCardBack=render;
let lastMenuCard=null,lastMenuGame=null;
render=function(){const scrollNodes=[$('hand'),document.querySelector('.inventory'),document.scrollingElement].filter(Boolean),scrollPositions=scrollNodes.map(n=>n.scrollTop),menuScroll=document.querySelector('#hand .card-back')?.scrollTop||0;const home=$('cardUseHome'),controls=[$('notice'),$('actionbar')];for(const node of controls)home.append(node);renderBeforeCardBack();const front=selected&&document.querySelector('#hand [data-card="'+selected+'"]');if(front?.replaceWith){const back=document.createElement('section');back.className='card card-back selected'+(card(selected).upgrade?' upgrade-card':'');back.setAttribute('aria-label',card(selected).name+' 사용 메뉴');back.innerHTML=(stagedAction||selected==='A033'||confirmationCards.has(selected)&&!fields.has(selected)?'':'<span class="use-mode">'+esc(cardActionHint(selected))+'</span>')+'<strong>'+esc(card(selected).name)+'</strong>';if(lastMenuCard!==selected||lastMenuGame!==game)back.classList.add('card-flipping');front.replaceWith(back);for(const node of controls)back.append(node);home.hidden=true;}else home.hidden=!!selected||!target&&!game.s.kingPending.length&&!game.s.reward&&!game.s.choice&&!game.s.blind[windowNet()?net.player:game.s.player]&&!(game.blindLossState===game.s&&game.blindLossTurn===game.s.turn);const restoredMenu=document.querySelector('#hand .card-back');if(restoredMenu&&lastMenuCard===selected)restoredMenu.scrollTop=menuScroll;scrollNodes.forEach((n,i)=>{n.scrollTop=scrollPositions[i];});lastMenuCard=selected;lastMenuGame=game;};

// Board presentation consumes coordinates and public column projections, never mutates rules.
let inspectionMode=false,autoInspect=false;
function syncInspectionTurn(){
 const s=game.s;
 const waiting=!!(windowNet()&&net.ready&&!s.draft&&s.result===null&&(s.kingPending[0]??s.choice?.owner??s.player)!==net.player);
 if(waiting===autoInspect)return;
 autoInspect=waiting;
 inspectionMode=waiting;
 inspectToggle.disabled=waiting;
 inspectToggle.setAttribute('aria-pressed',String(waiting));
 inspectPoint=null;hoverPoint=null;$('inspect').hidden=true;
}
const boardHud=document.createElement('div');boardHud.className='board-hud';
const inspectToggle=document.createElement('button');
inspectToggle.type='button';
inspectToggle.setAttribute?.('aria-label','돌 확인 모드');
inspectToggle.setAttribute?.('aria-pressed','false');
inspectToggle.innerHTML='<span data-mode="play">착수</span><span data-mode="inspect">돌 확인</span>';
inspectToggle.onclick=e=>{
 const mode=e?.target?.dataset?.mode;
 inspectionMode=mode?mode==='inspect':!inspectionMode;
 inspectToggle.setAttribute?.('aria-pressed',String(inspectionMode));
 if(!inspectionMode){inspectPoint=null;$('inspect').hidden=true;}
 updateBoardHud();
};
boardHud.append($('previewHint'),inspectToggle);document.querySelector('.arena').append(boardHud);
function placementPoint(q){const p=windowNet()?net.player:game.s.player;return game.placementGeometry(selected==='A010'?'giant':selected==='A011'?'tetromino':'normal',q,game.s.shapes[p][0],rotation);}
function updateBoardHud(){
 const playMode=inspectToggle.querySelector?.('[data-mode="play"]');
 if(playMode)playMode.textContent=stagedAction?'실행 확인':selected==='A033'?'드래그 발사':selected?(fields.has(selected)?'증강 사용':'대상 선택'):target?'기물 이동':'착수';
 let text=inspectionMode||game.s.result!==null||game.s.draft||stagedAction?'':message||'';
 const touch=window.matchMedia?.('(pointer: coarse)').matches;
 if(!text&&!inspectionMode&&!stagedAction)text=selected==='A007'&&touch?'드래그로 범위 확인 · 한 번 탭해 설치':selected==='A010'?'정사각형 중심 선택':selected==='A011'?(touch?'회전 버튼으로 방향 변경':'R 키로 회전'):selected==='A097'&&inputType==='keyboard'?'Alt + 방향키로 진입면 선택':'';
 if(!inspectionMode&&['A010','A011'].includes(selected)&&hoverPoint&&!positionStatus(hoverPoint.x,hoverPoint.y).valid)text='이 위치에는 전체 형상을 배치할 수 없습니다';
 if(!inspectionMode&&selected&&!game.s.draft&&game.s.result===null&&!stagedAction){
  const point=hoverPoint,blind=game.s.blind[windowNet()?net.player:game.s.player];
  if(['A044','A046','A051'].includes(selected))text=target?useGuide(selected):'첫 번째 돌을 선택하세요';
  if(point&&!blind){
   const stone=game.at(point.x,point.y);
   if(['A036','A039','A050','A053','A059','A012'].includes(selected)&&stone&&positionStatus(point.x,point.y).valid){
    const outcome={A036:game.s.permanentPetrify[game.s.player]?'영구 무생물':'무생물 · 2차례',A039:stone.dormantBomb?'폭탄 재활성화':'내 일반 돌',A050:'외부 이동 면역',A053:'삭제 1회 방어',A059:'무생물 · 기폭 중지',A012:game.isMushroomLarge(stone)?'일반 돌 1개':'일반 돌 2개'};
    text=coord(point)+' · '+stoneLabel(stone)+' → '+outcome[selected];
   }
  }
 }
 $('previewHint').textContent=text;
}
function positionInspector(){if(!inspectPoint||$('inspect').hidden)return;const box=$('board').getBoundingClientRect?.();if(!box)return;const el=$('inspect'),w=el.offsetWidth||240,vw=window.innerWidth,vh=window.innerHeight,ax=box.left+(40+inspectPoint.x*40)*box.width/640,ay=box.top+(40+inspectPoint.y*40)*box.height/640;
 const gap=Math.max(24,box.height/16*1.6);
 // Leave the hovered stone accessible when neither side fits the glossary.
 const stacked=el.querySelector?.('.term-notes')&&w+gap+8>Math.max(ax,vw-ax);
 el.style.maxHeight=stacked?'min(420px, calc(100dvh - 16px), '+Math.max(88,Math.floor(Math.max(ay,vh-ay)-gap-8))+'px)':'';
 const h=el.offsetHeight||100;
 const blind=game.s.blind[windowNet()?net.player:game.s.player],r=box.width/32;
 const options=[[ax-w/2,ay-gap-h],[ax-w/2,ay+gap],[ax+gap,ay-h/2],[ax-gap-w,ay-h/2]];
 let best=Infinity;
 for(const [x,y] of options){
  const left=Math.max(8,Math.min(x,vw-w-8)),top=Math.max(8,Math.min(y,vh-h-8));
  let score=0;
  for(const o of game.s.objects){
   if(o.space!=='board'&&o.space!=='air')continue;
   for(const q of game.footprint(o)){
    if(blind&&(blind.side==='left'?q.x<=7:q.x>=8))continue;
    const cx=box.left+(q.x+1)*box.width/16,cy=box.top+(q.y+1)*box.height/16;
    if(cx>left-r&&cx<left+w+r&&cy>top-r&&cy<top+h+r)score+=q.x===inspectPoint.x&&q.y===inspectPoint.y?1000:1;
   }
  }
  if(score<best){best=score;el.style.left=left+'px';el.style.top=top+'px';}
  if(!score)break;
 }
}
function inspectorMarkup(view){const title=o=>o.king?'킹':game.s.objects.find(t=>t.id===o.id)?.dormantBomb?'불발탄':game.isMushroomLarge(game.s.objects.find(t=>t.id===o.id))?'버섯 돌':o.role==='rook'?'룩':o.role==='knight'?'나이트':o.role==='bishop'?'비숍':o.shape?o.shape+' 테트리스':({normal:'일반 돌',giant:'대왕 돌',capy:'카피바라',inert:'무생물',bomb:'폭탄',hole:'블랙홀',neutron:'중성자별',ice:'드라이아이스',snake:'스네이크',chameleon:'변온동물',magnet:'자석'})[o.kind]||'돌';const tone=o=>o.side===1?'black':o.side===2?'white':o.side===3?'dual':'neutral';const side=o=>['중립','흑','백','양면'][o.side];
 const single=view.layers[0];
 if(!inspectionMode&&view.layers.length===1&&single.space==='board'&&single.z===0){
  const suffix=[single.red?'적색거성':'',single.kind==='bomb'?bombTime(single.id):'',single.remaining===undefined?'':single.remaining+'턴',single.occupiedCells.length>1?single.occupiedCells.length+'칸':''].filter(Boolean);
  return '<strong class="simple-stone" title="z=0">'+[coord(view),side(single)+' '+title(single),...suffix].join(' · ')+'</strong>';
 }
 const summary='<strong>'+coord(view)+' · '+(view.layers.length>1?'수직 측면도':title(view.layers[0]))+'</strong><div class="inspector-layers">'+[...view.layers].reverse().map(o=>'<div class="inspector-layer '+(view.winningZ.includes(o.z)&&o.space==='board'?'vertical-win':'')+'" data-object="'+o.id+'" data-z="'+o.z+'"><small>'+(o.space==='air'?'체공':'z='+o.z)+'</small><i class="section-stone '+tone(o)+'"></i><span>'+side(o)+' '+title(o)+(o===view.top?' · 최상단':'')+(o.red?' · 적색거성':'')+(o.kind==='bomb'&&bombTime(o.id)?' · '+bombTime(o.id):'')+(o.remaining===undefined?'':' · '+o.remaining+'턴')+(o.occupiedCells.length>1?' · '+o.occupiedCells.length+'칸 / 한 돌':'')+'</span>'+(inspectionMode&&selected==='A020'&&o.space==='board'&&game.eligibleStone(game.s.objects.find(t=>t.id===o.id))?'<button data-air="'+o.id+'">체공</button>':'')+'</div>').join('')+'</div>'+(view.winningZ.length?'<small>수직 5연결</small>':'');
 const notes=inspectionMode?inspectionNotes(view):'';
 return notes?'<div class="inspect-summary">'+summary+'</div>'+notes:summary;
}
inspect=function(x,y){const object=game.at(x,y);inspectPoint=object?game.representativePoint(object):{x,y};const view=game.columnView(x,y,windowNet()?net.player:game.s.player),el=$('inspect');el.hidden=view.hidden||!view.layers.length||!!dragStart||selected==='A016'&&!!target||!!game.s.draft;el.className='stone-inspector'+(inspectionMode?' interactive':'');const markup=el.hidden?'':inspectorMarkup(view);if(el.innerHTML!==markup){el.innerHTML=markup;el.scrollTop=0;}positionInspector();};
function inspectionNotes(view){
 const notes=new Set();
 for(const layer of view.layers){
  const o=game.s.objects.find(obj=>obj.id===layer.id);
  if(!o)continue;
  if(game.isMushroomLarge(o))notes.add('버섯 돌');
  else{
   const key=o.king?'킹':o.red?'적색거성':o.dormantBomb?'불발탄':o.shape?'테트리스':({rook:'룩',bishop:'비숍',knight:'나이트'})[o.role]||({bomb:'폭탄',giant:'대왕 돌',ice:'드라이아이스',hole:'블랙홀',neutron:'중성자별',snake:'스네이크',capy:'카피바라',inert:'무생물',magnet:'자석',chameleon:'변온동물'})[o.kind];
   if(key)notes.add(key);
  }
  if(o.insured)notes.add('보험');
  if(o.diamagnetic)notes.add('반자성체');
  if(o.space==='air')notes.add('체공');
  if(o.petrified)notes.add('석화');
 }
 return notes.size?globalThis.stoneTermNotes?.(notes)||'':'';
}
const paintBoardPresentation=paintPreview;
paintPreview=function(){paintBoardPresentation();updateBoardHud();};
updatePreview=function(x,y){if(inspectionMode)return;const q=placementPoint({x,y});hoverPoint={x:q.x,y:q.y};inspect(x,y);paintPreview();};
const renderBoardPresentation=render;
render=function(){syncInspectionTurn();renderBoardPresentation();updateBoardHud();if(inspectPoint)inspect(inspectPoint.x,inspectPoint.y);};
$('board').addEventListener('pointermove',e=>{if(dragStart)return;const raw=boardPoint(e);if(!inspectionMode&&['A010','A011'].includes(selected)){const q=placementPoint(raw);hoverPoint={x:q.x,y:q.y};paintPreview();}if(!inspectionMode||e.pointerType!=='touch'&&!(selected==='A020'&&inspectPoint&&!$('inspect').hidden))inspect(Math.round(raw.x),Math.round(raw.y));if(selected==='A016'&&target){const o=game.s.objects.find(o=>o.id===target);if(o){const dx=raw.x-o.x,dy=raw.y-o.y;direction=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];for(const node of $('board').querySelectorAll?.('[data-snake-dx]')||[])node.classList.toggle('aimed',+node.dataset.snakeDx===direction[0]&&+node.dataset.snakeDy===direction[1]);}}});
$('board').addEventListener('click',e=>{if(!inspectionMode&&!['A010','A011'].includes(selected))return;e.preventDefault();e.stopImmediatePropagation();const q=boardPoint(e);if(inspectionMode)inspect(Math.round(q.x),Math.round(q.y));else{const at=placementPoint(q);handle(at.x,at.y);}},true);
$('board').addEventListener('pointerleave',()=>{if(!inspectionMode){inspectPoint=null;$('inspect').hidden=true;}});
$('board').addEventListener('wheel',e=>{
 const el=$('inspect');
 if(el.hidden||e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 const remaining=el.scrollHeight-el.clientHeight-el.scrollTop;
 if(e.deltaY>0?remaining<=0:el.scrollTop<=0)return;
 const unit=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1;
 el.scrollTop+=e.deltaY*unit;
 e.preventDefault();
},{passive:false});
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r'&&selected==='A011'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.isContentEditable&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!document.querySelectorAll?.('dialog[open]').length&&!locked()){rotation=(rotation+1)%4;render();}});
window.addEventListener?.('resize',positionInspector);window.addEventListener?.('scroll',positionInspector,true);
updateBoardHud();
