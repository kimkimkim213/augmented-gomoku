'use strict';

function showMatch(){
 window.scrollTo(0,0);
 $('new').disabled=false;
 $('resultNew').disabled=false;
 $('resultNew').textContent=net?'재대결 요청':'새 대국 시작';
 document.body.classList.remove('at-home');document.querySelector('.top-actions .badge').textContent=net?'P2P 2인 대전':'로컬 2인 대전';if($('helpDialog').open)closeHelp();}
function setStatus(text){$('networkStatus').textContent=text;}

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
let link=null;
function leavePeer(reason){
 const old=link;
 link=null;net=null;
 clearTimeout(old?.timer);
 old?.peer.destroy();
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
   r.game=new Game();r.game.startDraft({opening:true});r.rematch=[];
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
function privateIPv4(value){
 const parts=value.split('.');
 if(parts.length!==4||parts.some(x=>!/^(0|[1-9][0-9]{0,2})$/.test(x)||Number(x)>255))return false;
 const [a,b]=parts.map(Number);
 return a===10||a===172&&b>=16&&b<=31||a===192&&b===168;
}
function useLanAddress(l,c){
 // Duplicate only the remote mDNS candidate locally. Never signal the typed IP.
 const pc=c.peerConnection;
 const handle=c.handleMessage.bind(c);
 const pending=[];
 async function flush(){
  while(pc.remoteDescription&&pending.length&&link===l&&!net){
   try{await pc.addIceCandidate(pending.shift());}
   catch(error){if(link===l&&!net)console.warn('LAN candidate rejected',error.name);}
  }
 }
 pc.addEventListener('signalingstatechange',flush);
 c.handleMessage=async msg=>{
  const ice=msg.payload?.candidate;
  if(msg.type==='CANDIDATE'&&ice?.candidate){
   const fields=ice.candidate.split(' ');
   if(fields[2]?.toLowerCase()==='udp'&&fields[4]?.endsWith('.local')&&fields[7]==='host'){
    fields[4]=l.address;
    pending.push({...ice,candidate:fields.join(' ')});
    await flush();
   }
  }
  return handle(msg);
 };
}
function connectionHint(l){
 if(!l.host&&!l.conn?.peerConnection?.remoteDescription)return '방장 응답 없음 · 두 기기에서 새로고침한 뒤 새 방을 만들어 주세요.';
 return l.address?'기기 간 연결 실패 · 입력한 주소와 공유기의 기기 간 통신 허용 여부를 확인하세요.':'기기 간 연결 실패 · 같은 Wi-Fi라면 새 방을 만들고 참가자가 방장 PC의 내부 IP를 입력하세요.';
}
function bindPeer(l,c){
 if(link!==l||l.conn){c.on('open',()=>c.close());return;}
 l.conn=c;
 clearTimeout(l.timer);
 $('lobbyStatus').textContent=l.host?'참가 요청 확인 · 기기 연결 중…':'방장 응답 대기 중…';
 if(l.address)useLanAddress(l,c);
 c.peerConnection.addEventListener('signalingstatechange',()=>{
  if(link===l&&!net&&c.peerConnection?.remoteDescription)$('lobbyStatus').textContent='방 확인 완료 · 기기 연결 중…';
 });
 l.timer=setTimeout(()=>{if(link===l&&!net)endPeer(connectionHint(l));},30000);
 const fail=()=>{if(link===l)endPeer(net?'연결이 종료되었습니다. 새 방을 만들어 주세요.':connectionHint(l));};
 c.on('close',fail);c.on('error',fail);
 c.on('open',()=>{
  if(link!==l)return;
  clearTimeout(l.timer);
  l.peer.disconnect();
  startPeer();
  if(l.host){
   l.room={game:new Game(),code:l.code,revision:0,rematch:[]};
   l.room.game.startDraft({opening:true});publish(l);
  }
 });
 c.on('data',d=>{
  if(link!==l||!net)return;
  try{
   if(l.host)applyPeer(l,1,d);
   else{
    if(d.ack){clearTimeout(l.timer);net.busy=false;}
    acceptState(d);
    if(d.error)peerError(d.error);
    if(d.blindTurnLost)showBlindFailure(true);
    if(d.ack)render();
   }
  }catch(e){console.error(e);fail();}
 });
}
function enterRoom(join){
 if(link){if(!join)leavePeer();return;}
 if(typeof Peer==='undefined'||!window.RTCPeerConnection){
  $('lobbyStatus').textContent='WebRTC를 지원하는 최신 브라우저에서 열어 주세요.';return;
 }
 const code=join?$('roomCode').value.trim():String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
 const id='agomoku-v1-'+code;
 const address=join?$('lanAddress').value.trim():'';
 if(address&&!privateIPv4(address)){
  $('lanHelp').open=true;
  $('lobbyStatus').textContent='방장 PC의 내부 IPv4 주소를 확인하세요. 예: 192.168.0.10';
  $('lanAddress').focus();return;
 }
 const peer=new Peer(join?crypto.randomUUID():id,{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]}});
 const l=link={host:!join,code,peer,address};
 setConnecting(true);
 $('createRoom').disabled=false;$('createRoom').textContent='취소';
 $('lobbyStatus').textContent='방 중개 서버 접속 중…';
 l.timer=setTimeout(()=>endPeer('방 중개 서버 접속 시간 초과 · 인터넷 연결을 확인하세요.'),25000);
 peer.on('error',e=>{
  if(link===l&&!net)endPeer(e.type==='peer-unavailable'?'방을 찾지 못했습니다. 코드를 확인하세요.':e.type==='unavailable-id'?'코드가 중복됐습니다. 방을 다시 만들어 주세요.':l.conn?connectionHint(l):'방 중개 서버 연결 실패 · 인터넷 연결을 확인하세요.');
 });
 peer.on('connection',c=>{if(!join)bindPeer(l,c);else c.close();});
 peer.on('open',()=>{
  if(link!==l)return;
  if(join)bindPeer(l,peer.connect(id,{reliable:true,serialization:'json'}));
  else{
   clearTimeout(l.timer);
   $('lobbyStatus').textContent='방 코드 '+code+' · 상대방 입장 대기 중';
   l.timer=setTimeout(()=>endPeer('대기 시간이 만료됐습니다. 방을 다시 만들어 주세요.'),300000);
  }
 });
}


function netDraft(){const d=game.s.draft;$('overlay').hidden=!d;if(!d)return;const p=net.player,chosen=d.chosen[p]!==null;$('dialogTitle').textContent=chosen?'상대방 선택 대기':`${name(p)}의 증강 선택`;
 if(!chosen&&net.choiceError)$('dialogTitle').textContent+=' · '+net.choiceError;
 revealed=!chosen;
 $('reveal').hidden=true;$('dialogCards').innerHTML=chosen?'':d.offers[p].map(id=>draftCard(id,p)).join('');}
const lobbyHint=$('lobbyStatus').textContent;
function setConnecting(active){
 $('createRoom').disabled=$('joinForm').querySelector('button').disabled=active;
 $('lanAddress').readOnly=$('roomCode').readOnly=active;
}
$('version').onclick=()=>$('patchNotes').showModal();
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
$('localMode').onclick=()=>{leavePeer();game=new Game();game.startDraft({opening:true});revealed=false;lab=false;resetInput();$('networkStatus').hidden=true;$('lab').hidden=false;$('new').textContent='새 대국';showMatch();
 if(!helpSeen){
  const current=game;
  $('helpDialog').addEventListener('close',()=>{
   if(game===current&&!document.body.classList.contains('at-home'))render();
  },{once:true});
  openHelp();
 }else render();};
$('homeButton').onclick=()=>{leavePeer();document.body.classList.add('at-home');$('overlay').hidden=true;for(const id of ['overlay','helpDialog','resultDialog'])if($(id).open)$(id).close();};
