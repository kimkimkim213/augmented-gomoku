'use strict';

function showMatch(){
 window.scrollTo(0,0);
 $('new').disabled=false;
 $('resultNew').disabled=false;
 $('resultNew').textContent=net?'재대결 요청':'새 대국 시작';
 document.body.classList.remove('at-home');document.querySelector('.top-actions .badge').textContent=net?'온라인 2인 대전':'로컬 2인 대전';if($('helpDialog').open)closeHelp();}
function setStatus(text){$('networkStatus').textContent=text;}

function acceptState(data){if(data.revision<net.revision)return;const changed=net.revision!==data.revision;Object.assign(net,{player:data.player,code:data.code,ready:data.ready,revision:data.revision,connected:true});if(changed){const physical=data.state.stats.A033.used>game.s.stats.A033.used,moving=data.state.motionId!==game.s.motionId;game.s=data.state;if(data.blindTurnLost){game.blindLossState=game.s;game.blindLossTurn=game.s.turn;}resetInput();render();if(moving&&typeof lockForMotion==='function')lockForMotion(physical);}
 if(!game.s.draft||game.s.draft.chosen[net.player]!==null)net.choiceError='';
 const s=game.s,requested=data.rematch.includes(net.player);
 const phase=!net.ready?'상대 입장 대기':requested?'재대결 동의 대기':data.rematch.length?'상대가 재대결 요청':s.result!==null?'대국 종료':s.draft?(s.draft.chosen[net.player]===null?'증강 선택':'상대방 선택 대기'):(s.kingPending[0]??s.player)===net.player?'내 차례':'상대 차례';
 setStatus(`방 ${net.code} · ${Gomoku.rulesets[s.ruleset]||"기본"} · 나: ${name(net.player)} · ${phase}`);
 $('new').disabled=s.result===null||requested;
 $('resultNew').disabled=requested;
 $('new').textContent=requested?'동의 대기':'재대결';
 $('resultNew').textContent=requested?'상대 동의 대기 중':data.rematch.length?'재대결 수락':'재대결 요청';
 $('lab').hidden=true;}
let link=null;
function leavePeer(reason){
 const old=link;
 link=null;net=null;
 clearTimeout(old?.timer);
 old?.socket?.close();
 setConnecting(false);
 $('createRoom').textContent='방 만들기';
 $('lobbyStatus').textContent=reason||lobbyHint;
}
function endPeer(reason){
 if(net){net.connected=false;$('homeButton').click();}
 leavePeer(reason);
 $('lobby').hidden=false;
 $('lobby').scrollIntoView({block:'nearest'});
}
function publish(l,ack=false,lost=-1){
 const state=p=>({...matchRules.view(l.room,p),blindTurnLost:lost===p});
 l.conn.send({...state(1),ack});
 acceptState(state(0));
 if(lost===0)showBlindFailure(true);
}
function applyPeer(l,p,{revision,action}){
 const r=l.room;
 let result;
 if(revision!==r.revision&&!((action?.type==='choose'||action?.type==='reroll')&&revision===r.revision-1&&r.game.s.draft?.chosen[p]===null&&r.game.s.draft.chosen[1-p]!==null))
  result={error:'상태가 바뀌었습니다. 다시 시도하세요.'};
 else if(action?.type==='rematch'&&r.game.s.result!==null){
  if(!r.rematch.includes(p))r.rematch.push(p);
  if(r.rematch.length===2){
   r.game=new Game().configure(l.ruleset,false);r.game.startDraft({opening:true});r.rematch=[];
  }
  result={ok:true};
 }else result=matchRules.dispatch(r.game,p,action);
 if(!result.ok){
  if(p===1)l.conn.send({...matchRules.view(r,1),error:result.error,ack:true});
  else peerError(result.error);
  return;
 }
 r.revision++;
 publish(l,p===1,result.blindTurnLost?p:-1);
}
function peerError(text){
 if(game.s.draft)net.choiceError=text;
 message=text;
 if(typeof rejectTarget==='function')rejectTarget(text);
 render();setStatus(text);
}
async function sendNet(action){
 if(!net||net.busy||!link?.conn?.open)return;
 const packet={action,revision:net.revision};
 if(link.host)applyPeer(link,0,packet);
 else{
  net.busy=true;
  link.conn.send(packet);
  link.timer=setTimeout(()=>endPeer('응답 시간이 초과되었습니다. 새 방을 만들어 주세요.'),20000);
 }
}
function startPeer(){
 net={revision:-1,busy:false,connected:true};
 game=new Game();lab=false;showMatch();$('networkStatus').hidden=false;
}
function enterRoom(join,retries=0){
 if(link){if(!join)leavePeer();return;}
 const code=join?$('roomCode').value.trim():String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
 if(!/^[1-9]\d{5}$/.test(code)){
  $('lobbyStatus').textContent='6자리 방 코드를 확인하세요.';return;
 }
 const l=link={ruleset:selectedRule,host:!join,code};
 setConnecting(true);
 $('createRoom').disabled=false;$('createRoom').textContent='취소';
 $('lobbyStatus').textContent='대전 서버 연결 중…';
 let ws;
 try{
  ws=new WebSocket('wss://augmented-gomoku-relay.isug0521.workers.dev/v1/'+(join?'join/':'create/')+code);
 }catch(error){
  console.error(error);endPeer('대전 서버에 연결할 수 없습니다.');return;
 }
 l.socket=ws;
 l.conn={get open(){return ws.readyState===WebSocket.OPEN;},send(data){ws.send(JSON.stringify(data));}};
 function timeout(delay,text){
  clearTimeout(l.timer);
  l.timer=setTimeout(()=>{if(link===l)endPeer(text);},delay);
 }
 timeout(20000,'대전 서버 연결 시간 초과 · 네트워크를 확인하세요.');
 ws.onclose=e=>{
  if(link!==l)return;
  if(e.code===4001&&l.host&&retries<3){leavePeer();enterRoom(false,retries+1);return;}
  endPeer(e.code===4002?'방이 없거나 이미 대전 중입니다. 코드를 확인하세요.':
   e.code===4003?'상대가 나갔거나 연결이 끊겼습니다. 새 방을 만들어 주세요.':
   '대전 서버 연결이 끊겼습니다. 네트워크를 확인하고 다시 시도하세요.');
 };
 ws.onmessage=({data})=>{
  if(link!==l)return;
  try{
   if(data==='waiting'&&l.host&&!net){
    $('lobbyStatus').textContent='방 코드 '+code+' · 상대방 입장 대기 중';
    timeout(300000,'대기 시간이 만료됐습니다. 방을 다시 만들어 주세요.');
    return;
   }
   if(data==='ready'&&!net){
    clearTimeout(l.timer);
    if(l.host){
     startPeer();
     l.room={game:new Game().configure(l.ruleset,false),code,revision:0,rematch:[]};
     l.room.game.startDraft({opening:true});publish(l);
    }else{
     $('lobbyStatus').textContent='대국 준비 중…';
     timeout(20000,'방장 응답 시간이 초과되었습니다.');
    }
    return;
   }
   const d=JSON.parse(data);
   if(l.host){applyPeer(l,1,d);return;}
   if(!net){clearTimeout(l.timer);startPeer();}
   if(d.ack){clearTimeout(l.timer);net.busy=false;}
   acceptState(d);
   if(d.error)peerError(d.error);
   if(d.blindTurnLost)showBlindFailure(true);
   if(d.ack)render();
  }catch(error){
   console.error(error);endPeer('대국 정보를 처리하지 못했습니다. 새 방을 만들어 주세요.');
  }
 };
}

function netDraft(){const d=game.s.draft;$('overlay').hidden=!d;if(!d)return;const p=net.player,chosen=d.chosen[p]!==null;$('dialogTitle').textContent=chosen?'상대방 선택 대기':`${name(p)}의 증강 선택`;
 if(!chosen&&net.choiceError)$('dialogTitle').textContent+=' · '+net.choiceError;
 revealed=!chosen;
 $('reveal').hidden=true;$('dialogCards').innerHTML=chosen?'':d.offers[p].map(id=>draftCard(id,p)).join('');}
const lobbyHint=$('lobbyStatus').textContent;
function setConnecting(active){
 $('createRoom').disabled=$('joinForm').querySelector('button').disabled=active;
 $('roomCode').readOnly=active;
}
$('version').onclick=()=>$('patchNotes').showModal();
let selectedRule='classic',networkMode=false;
const modeDialog=$('modeDialog');
const modeDescriptions={
 classic:'손패에 시간 제한이 없습니다. 원하는 순간까지 증강을 아껴 두세요.',
 rebellion:'시작 후 정기 드래프트가 없습니다. 상대가 열린 3이나 4를 새로 만들면 나만 증강을 1장 고릅니다. 한 턴에 최대 1회입니다.',
 timed:'내 차례가 끝날 때마다 손패 수명이 1씩 줄어듭니다. 일반 6 · 희귀 5 · 영웅 4 · 전설 3차례 후 만료됩니다.'
};
function openModes(network){
 networkMode=network;
 $('modeTitle').textContent=network?'기기 간 대전':'한 화면 대전';
 $('modePrompt').textContent=network?'모드를 골라 방을 만들거나, 받은 코드로 참가하세요.':'플레이할 모드를 선택하세요.';
 $('joinByCode').hidden=!network;
 modeDialog.showModal();
 $('modeOptions').firstElementChild.focus({preventScroll:true});
}
function showRoomControls(){
 $('lobby').hidden=false;
 $('lobby').scrollIntoView({block:'nearest'});
}
for(const [value,label] of Object.entries(Gomoku.rulesets)){
 const button=document.createElement('button');
 button.className='mode-card'+(value==='timed'?' dark':'');
 button.dataset.mode=value;
 button.innerHTML='<strong>'+label+' 모드 <b aria-hidden="true">↗</b></strong><span>'+modeDescriptions[value]+'</span>';
 button.onclick=()=>{
  selectedRule=value;
  modeDialog.close();
  if(!networkMode)return startLocal();
  showRoomControls();
  enterRoom(false);
 };
 $('modeOptions').append(button);
}
$('modeClose').onclick=()=>modeDialog.close();
$('joinByCode').onclick=()=>{
 modeDialog.close();
 showRoomControls();
 $('roomCode').focus();
};
for(const id of ['wifiMode','localMode','createRoom'])$(id).setAttribute('aria-haspopup','dialog');
$('localMode').onclick=()=>openModes(false);
$('wifiMode').onclick=()=>link?showRoomControls():openModes(true);
$('createRoom').onclick=()=>link?leavePeer():openModes(true);
$('joinForm').onsubmit=e=>{e.preventDefault();if(!net)enterRoom(true);};
function startLocal(){leavePeer();game=new Game().configure(selectedRule,true);game.startDraft({opening:true});revealed=false;lab=false;resetInput();$('networkStatus').hidden=true;$('lab').hidden=false;$('new').textContent='새 대국';showMatch();
 if(!helpSeen){
  const current=game;
  $('helpDialog').addEventListener('close',()=>{
   if(game===current&&!document.body.classList.contains('at-home'))render();
  },{once:true});
  openHelp();
 }else render();};
$('homeButton').onclick=()=>{leavePeer();$('lobby').hidden=true;document.body.classList.add('at-home');$('overlay').hidden=true;for(const id of ['overlay','helpDialog','resultDialog'])if($(id).open)$(id).close();};
