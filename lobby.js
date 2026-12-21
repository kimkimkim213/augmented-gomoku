'use strict';
let pollTimer=null,pollBusy=false,sessionEpoch=0;
function showMatch(){
 window.scrollTo(0,0);
 $('new').disabled=false;
 $('resultNew').disabled=false;
 $('resultNew').textContent=net?'재대결 요청':'새 대국 시작';
 document.body.classList.remove('at-home');document.querySelector('.top-actions .badge').textContent=net?'Wi-Fi 2인 대전':'로컬 2인 대전';if($('helpDialog').open)closeHelp();}
function setStatus(text){$('networkStatus').textContent=text;}
async function api(route,body,session=net){const response=await fetch('/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(5000)});const data=await response.json();if(!response.ok)throw Error(data.error||'서버 연결에 실패했습니다.');return data;}
function acceptState(data){if(data.revision<net.revision)return;const changed=net.revision!==data.revision;Object.assign(net,{player:data.player,code:data.code,ready:data.ready,revision:data.revision,connected:true});if(changed){const physical=data.state.stats.A033.used>game.s.stats.A033.used,moving=data.state.motionId!==game.s.motionId;game.s=data.state;if(data.blindTurnLost){game.blindLossState=game.s;game.blindLossTurn=game.s.turn;}resetInput();render();if(moving&&typeof lockForMotion==='function')lockForMotion(physical);}
 if(!game.s.draft||game.s.draft.chosen[net.player]!==null)net.choiceError='';
 const s=game.s,requested=data.rematch.includes(net.player);
 const phase=!net.ready?'상대 입장 대기':requested?'재대결 동의 대기':data.rematch.length?'상대가 재대결 요청':s.result!==null?'대국 종료':s.draft?(s.draft.chosen[net.player]===null?'증강 선택':'상대방 선택 대기'):(s.kingPending[0]??s.player)===net.player?'내 차례':'상대 차례';
 setStatus(`방 ${net.code} · 나: ${name(net.player)} · ${phase}`);
 $('new').disabled=s.result===null||requested;
 $('resultNew').disabled=requested;
 $('new').textContent=requested?'동의 대기':'재대결';
 $('resultNew').textContent=requested?'상대 동의 대기 중':data.rematch.length?'재대결 수락':'재대결 요청';
 $('lab').hidden=true;}
async function pollState(){if(!net||pollBusy)return;pollBusy=true;const active=net;try{const d=await api('state?code='+net.code);if(net===active)acceptState(d);}catch(e){if(net===active){net.connected=false;setStatus('연결 끊김 · 재연결 중');}}finally{pollBusy=false;}}
async function sendNet(action){if(!net||net.busy)return;net.busy=true;const active=net;try{const d=await api('action',{code:net.code,revision:net.revision,action});if(net===active){acceptState(d);if(action.type==='place')showBlindFailure(d.blindTurnLost);}}catch(e){if(net===active){if(action.type==='choose'&&game.s.draft){net.choiceError=e.message;await pollState();if(net!==active)return;}message=e.message;if(typeof rejectTarget==='function')rejectTarget(e.message);else render();setStatus(e.message);}}finally{if(net===active){net.busy=false;render();}}}
function netDraft(){const d=game.s.draft;$('overlay').hidden=!d;if(!d)return;const p=net.player,chosen=d.chosen[p]!==null;$('dialogTitle').textContent=chosen?'상대방 선택 대기':`${name(p)}의 증강 선택`;
 if(!chosen&&net.choiceError)$('dialogTitle').textContent+=' · '+net.choiceError;
 revealed=!chosen;
 $('reveal').hidden=true;$('dialogCards').innerHTML=chosen?'':d.offers[p].map(id=>draftCard(id,p)).join('');}
const lobbyHint=$('lobbyStatus').textContent;
function setConnecting(active){
 $('createRoom').disabled=$('joinForm').querySelector('button').disabled=active;
 $('roomCode').readOnly=active;
}
async function enterRoom(join){
 if($('createRoom').disabled)return;
 const epoch=++sessionEpoch;
 setConnecting(true);
 $('lobbyStatus').textContent='연결 중…';
 let d;
 try{
  d=await api(join?'join':'create',join?{code:$('roomCode').value.trim()}:{});
 }catch(e){
  if(epoch!==sessionEpoch)return;
  $('lobbyStatus').textContent=e.name==='TimeoutError'?'연결 시간이 초과됐습니다. 다시 시도하세요.':
   e instanceof TypeError||e instanceof SyntaxError?'서버에 연결할 수 없습니다. 접속 주소와 Wi-Fi를 확인하세요.':e.message;
  if(join&&document.body.classList.contains('at-home'))$('roomCode').select();
  return;
 }finally{
  setConnecting(false);
  if(epoch!==sessionEpoch||d)$('lobbyStatus').textContent=lobbyHint;
 }
 if(epoch!==sessionEpoch)return;
 net={token:d.token,revision:-1,busy:false,connected:true};
 try{sessionStorage.setItem('gomoku-room',JSON.stringify({token:net.token,code:d.code}));}catch{}
 game=new Game();showMatch();$('networkStatus').hidden=false;acceptState(d);pollTimer=setInterval(pollState,650);
}
$('wifiMode').setAttribute('aria-controls','lobby');
$('wifiMode').setAttribute('aria-expanded','false');
$('wifiMode').onclick=()=>{
 $('lobby').hidden=false;
 $('wifiMode').setAttribute('aria-expanded','true');
 $('roomCode').focus();
 $('lobby').scrollIntoView({block:'nearest'});
};
$('createRoom').onclick=()=>enterRoom(false);
$('joinForm').onsubmit=e=>{e.preventDefault();if(!net)enterRoom(true);};
$('localMode').onclick=()=>{sessionEpoch++;net=null;clearInterval(pollTimer);game=new Game();game.startDraft({opening:true});revealed=false;lab=false;resetInput();$('networkStatus').hidden=true;$('lab').hidden=false;$('new').textContent='새 대국';showMatch();
 if(!helpSeen){
  const current=game;
  $('helpDialog').addEventListener('close',()=>{
   if(game===current&&!document.body.classList.contains('at-home'))render();
  },{once:true});
  openHelp();
 }else render();};
$('homeButton').onclick=()=>{sessionEpoch++;clearInterval(pollTimer);net=null;document.body.classList.add('at-home');$('overlay').hidden=true;for(const id of ['overlay','helpDialog','resultDialog'])if($(id).open)$(id).close();};
