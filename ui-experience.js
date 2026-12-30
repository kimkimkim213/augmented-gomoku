'use strict';
function matchDialog(title,body,action,accept){
 const box=document.createElement('dialog'),heading=document.createElement('h2'),info=document.createElement('p'),row=document.createElement('div');
 box.className='choice-dialog match-dialog';
 box.setAttribute('aria-label',title);
 heading.textContent=title;info.textContent=body;
 const button=(label,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{box.close();fn?.();};
  row.append(b);return b;
 };
 if(accept)button('취소');
 button(action,accept).className='primary';
 box.append(heading,info,row);document.body.append(box);
 box.addEventListener('close',()=>box.remove(),{once:true});
 box.showModal();
}
// Keep Escape inside the top confirmation, preserving any selection underneath.
window.addEventListener?.('keydown',e=>{
 if(e.key==='Escape'&&e.target.closest?.('.match-dialog'))e.stopImmediatePropagation();
},true);
(function(){
 // Move the existing controls instead of duplicating action IDs or event handlers.
 const dock=document.createElement('section');dock.id='mobileActionDock';dock.className='mobile-action-dock';dock.hidden=true;
 dock.setAttribute('aria-label','현재 행동 조작');
 const heading=document.createElement('strong');heading.className='mobile-action-title';
 const actions=document.createElement('div');actions.className='mobile-action-controls';
 dock.append(heading,actions);document.body.append(dock);
 const strip=document.createElement('div'),turnLabel=document.createElement('strong'),handLink=document.createElement('button');
 strip.className='compact-turn';
 handLink.onclick=()=>{
  const hand=$('hand');
  hand.scrollTop=0;
  (hand.firstElementChild||hand).scrollIntoView({block:'nearest'});
 };
 strip.append(turnLabel,handLink);
 const arena=document.querySelector('.arena'),rail=document.createElement('div');
 rail.className='landscape-controls';
 arena.prepend(strip);
 let actionParent=null,lastBoardCard=null,lastDockAction=null;
 function syncControls(resizing=false){
  const bar=$('actionbar'),s=game.s;
  turnLabel.textContent=[$('turn').textContent,nextBomb()].filter(Boolean).join('\n');
  const count=s.hands[windowNet()?net.player:s.player].length;
  handLink.textContent='보유 증강 '+count+'장 ↓';
  handLink.disabled=!count;
  if(bar.parentNode&&bar.parentNode!==actions)actionParent=bar.parentNode;
  const modal=!!document.querySelectorAll?.('dialog[open]').length;
  const landscape=shortLandscape.matches;
  if(landscape&&!rail.isConnected){
   rail.append(strip,boardHud,dock);
   arena.append(rail);
  }else if(!landscape&&rail.isConnected){
   arena.prepend(strip);
   arena.append(boardHud);
   document.body.append(dock);
   rail.remove();
  }
  const active=(window.innerWidth<=760||landscape)&&!document.body.classList.contains?.('at-home')&&!modal&&s.result===null&&!!(selected||target||s.reward||s.kingPending.length);
  dock.hidden=!active;document.body.classList[active?'add':'remove']('mobile-actions-open');
  const action=selected??s.reward??s.kingPending[0]??target;
  if(active){
   if(action!==lastDockAction){dock.scrollTop=0;rail.scrollTop=0;}
   const label=selected?card(selected).name:s.reward?'당구 보상 이동':s.kingPending.length?'킹 지정':'기물 이동';
   heading.textContent=[name(s.player)+' 차례',label,selected?cardActionHint(selected):''].filter(Boolean).join(' · ');
   if(bar.parentNode!==actions)actions.append(bar);
   document.body.style.setProperty?.('--mobile-action-height',Math.ceil(dock.getBoundingClientRect().height)+'px');
   if((selected!==lastBoardCard||resizing===true)&&positionCards.has(selected)){
    const bounds=$('board').getBoundingClientRect(),limit=landscape?window.innerHeight:dock.getBoundingClientRect().top;
    const top=landscape?arena.getBoundingClientRect().top:strip.getBoundingClientRect().top;
    const start=bounds.bottom-top+8<=limit?top:bounds.top;
    if(start<0||bounds.bottom>limit-8||landscape)window.scrollBy({top:start-4,behavior:'instant'});
   }
  }else if(bar.parentNode===actions&&actionParent)actionParent.append(bar);
  lastDockAction=active?action:null;
  lastBoardCard=active?selected:null;
 }
 const desktop=window.matchMedia?.('(min-width:960px) and (min-height:600px)');
 function groupHands(){
  const panel=document.querySelector?.('.opponent-panel');
  if(!panel)return;
  if(desktop.matches)document.querySelector('.inventory').append(panel);
  else document.querySelector('.match-status').after(panel);
 }
 if(desktop){groupHands();desktop.addEventListener?.('change',groupHands);}
 let observedGame,previousCounts=[],lastTurn=0,pendingWhite=null;
 function whiteReceipt(){
  const s=game.s,counts=s.hands.map(hand=>hand.filter(id=>id==='A003').length);
  if(observedGame!==game){observedGame=game;pendingWhite=null;}
  else if(s.turn>=lastTurn){
   const p=counts.findIndex((n,i)=>n>previousCounts[i]&&(!windowNet()||net.player===i));
   if(p>=0)pendingWhite=p;
  }else pendingWhite=null;
  previousCounts=counts;lastTurn=s.turn;
  if(pendingWhite===null||s.draft&&!$('overlay').open||s.choice||s.result!==null||document.querySelector?.('.match-dialog[open]'))return;
  const p=pendingWhite;pendingWhite=null;
  matchDialog((windowNet()?'':name(p)+' · ')+'화이트홀 획득',
   '상대 블랙홀이 사라졌습니다. 선택한 5×5의 빈칸에 방출할 수 있는 돌은 '+game.whiteCount(p)+'개입니다.','확인');
 }
 const previousRender=render;render=function(){
  const active=document.activeElement,boardFocus=active?.dataset?.x!==undefined&&$('board').contains?.(active),controlId=$('actionbar').contains?.(active)?active?.id:null;
  const touchCard=active?.dataset?.card&&!active.matches?.(':focus-visible')&&window.matchMedia?.('(pointer: coarse)').matches;
  previousRender();syncControls();whiteReceipt();
  if(game.s.draft||game.s.result!==null||document.querySelectorAll?.('dialog[open]').length)return;
  const entering=selected&&(active?.dataset?.card===selected||controlId==='changeTarget');
  if(entering&&touchCard)return;
  if(entering&&selected==='A055')$('actionbar').querySelector?.('[data-smuggle]')?.focus({preventScroll:true});
  else if(entering&&fields.has(selected))$('actionbar').querySelector?.('button:not(#cancel):not(:disabled)')?.focus({preventScroll:true});
  else if(boardFocus||entering||selected==='A055'&&active?.dataset?.smuggle)$('board').querySelector?.(`.hit[data-x="${keyboardPoint.x}"][data-y="${keyboardPoint.y}"]`)?.focus({preventScroll:true});
  else if(controlId)$(controlId)?.focus?.({preventScroll:true});
 };
 window.addEventListener?.('resize',()=>syncControls(true));
 document.addEventListener('click',syncControls);
 // Native dialogs can close without rebuilding the game UI.
 document.addEventListener('close',syncControls,true);
 document.addEventListener('close',()=>{
  if(pendingWhite!==null&&!document.body.classList.contains('at-home'))whiteReceipt();
 },true);
 window.addEventListener?.('beforeunload',e=>{
  if(!windowNet()&&game.s.result===null&&!document.body.classList.contains('at-home')){
   e.preventDefault();e.returnValue=true;
  }
 });
 const returnHome=$('homeButton').onclick;
 if(returnHome)$('homeButton').onclick=()=>{
  returnHome();if(!document.body.classList.contains('at-home'))return;
  resetInput();inspectionMode=false;inspectToggle.setAttribute('aria-pressed','false');
  inspectPoint=null;$('inspect').hidden=true;revealed=false;
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  syncControls();
 };
 for(const [id,title,action] of [
  ['homeButton','홈으로 돌아갈까요?','홈으로'],
  ['new','새 대국을 시작할까요?','새 대국 시작'],
  ['lab','효과 테스트 배치를 열까요?','테스트 열기']
 ]){
  const original=$(id).onclick;
  if(!original)continue;
  $(id).onclick=()=>{
   if(id==='homeButton'&&net?.connected===false||game.s.result!==null||id==='new'&&windowNet())return original();
   const current=game;
   matchDialog(title,windowNet()?'두 사람의 연결이 끊기며 현재 대국을 복구할 수 없습니다.':'진행 중인 대국이 종료되며 현재 판을 복구할 수 없습니다.',action,()=>{
    if(game===current)original();
   });
  };
 }
 // Only the active input method paints a cell highlight. Pointer clicks retain
 // DOM focus so keyboard navigation can resume from the same intersection.
 const board=$('board');
 board.addEventListener('pointerover',e=>{
  const cell=e.target.closest?.('.hit');
  if(!cell||selected!=='A033'||inspectionMode||locked())return;
  const status=positionStatus(+cell.dataset.x,+cell.dataset.y,'A033');
  if(status.valid&&!status.unknown)cell.classList.add('shot-ready');
 });
 board.addEventListener('pointerout',e=>e.target.classList?.remove('shot-ready'));
 const usePointer=()=>board.classList.remove('keyboard-navigation');
 for(const event of ['pointerover','pointermove','pointerdown'])board.addEventListener(event,usePointer);
 document.addEventListener('keydown',e=>{
  if(e.key==='Tab'||board.contains?.(e.target))board.classList.add('keyboard-navigation');
 },true);
 // Keep portal location navigation separate from entry-face selection.
 $('board').addEventListener('focusin',e=>{
  if(selected!=='A097'||e.target.dataset.x===undefined)return;
  portalHover={x:+e.target.dataset.x,y:+e.target.dataset.y,dx:portalHover?.dx??1,dy:portalHover?.dy??0};refreshFocusMarks();
 });
 syncControls();
})();
