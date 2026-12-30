'use strict';
const {Game,CARDS}=Gomoku,$=id=>document.getElementById(id),name=p=>p===0?'흑':'백';
let game=new Game(),selected=null,target=null,center=null,cells=[],revealed=false,message='',inspectPoint=null,lab=false;
let hoverPoint=null,touchPoint=null,inputType="mouse";
let keyboardPoint={x:7,y:7};
const coord=q=>`${String.fromCharCode(65+q.x)}${q.y+1}`;
function displayLog(text){
 return text.replaceAll("드래프트","증강 선택").replace(/(착수 · )(\d+),(\d+)/g,(full,label,x,y)=>x>=1&&x<=15&&y>=1&&y<=15?label+coord({x:x-1,y:y-1}):full);
}
let card=id=>CARDS.find(c=>c.id===id);
let originalCard=card;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cardDescriptionHTML=text=>globalThis.cardTermHTML?globalThis.cardTermHTML(text):esc(text);
function handTurnLabel(id){
 const label=game.isFreeCard(id)?'턴 무소모':id==='A034'?'복원 후 재행동':'턴 소모';
 return ' <span class="hand-turn-label">'+label+'</span>';
}
function tierLabel(id,p){
 const c=CARDS.find(x=>x.id===id),s=game.s;
 const immediate=c.instant||['A023','A008','A040','A045','A058','A098'].includes(id);
 const life=s.life?(immediate?' · 즉시':(' · '+(p==null?c.life:s.life[p][id])+'차례')):'';
 return '<span class="tier" data-tier="'+c.tier+'">'+c.tier+life+'</span>';
}
const cardVisuals={
 A100:['내 손패','즉시','<circle cx="18" cy="18" r="14"/><path d="M10 18h16M18 10v16"/>'],
 A101:['상대 손패','즉시','<circle cx="18" cy="18" r="14"/><path d="M10 18h16"/>'],
 A004:['행마 돌 · 아래로','2턴마다 · 총 4회','<path d="M8 4v24l-5-5m5 5 5-5M24 4v24l-5-5m5 5 5-5"/>'],
 A005:['중력 반대 방향','2턴마다 · 총 4회','<path d="M8 32V8l-5 5m5-5 5 5M24 32V8l-5 5m5-5 5 5"/>'],
 A009:['5×5 → 3×3','즉시 · 총 3회','<circle cx="18" cy="18" r="5"/><path d="M3 3l9 9m-6 0h6V6m21 27-9-9m6 0h-6v6M3 33l9-9m-6 0h6v6M33 3l-9 9m6 0h-6V6"/>'],
 A010:['2×2 · 한 객체','즉시','<circle cx="18" cy="18" r="14"/><path d="M10 13q3-5 8-5"/>'],
 A012:['자기 대왕 돌','무작위 2칸','<path d="m16 3-4 10 9 7-5 13"/><circle cx="5" cy="23" r="4"/><circle cx="30" cy="10" r="4"/>'],
 A013:['판 전체 개방','대국 종료까지','<ellipse cx="18" cy="27" rx="11" ry="5"/><ellipse cx="18" cy="18" rx="11" ry="5"/><ellipse cx="18" cy="9" rx="11" ry="5"/>'],
 A021:['버린 돌 더미 맨 앞 1개','3×3 무작위 방출','<circle cx="18" cy="8" r="5"/><path d="M18 15v14m-5-5 5 5 5-5M4 30v3h28v-3"/>'],
 A031:['일반 착수 색 반전','양측 다음 1회','<path d="M6 31V15a12 12 0 0 1 24 0v16l-6-4-6 4-6-4Z"/><circle cx="14" cy="15" r="1"/><circle cx="23" cy="15" r="1"/>'],
 A095:['버린 돌 더미 뒤에 무생물','즉시·2턴 뒤 각 1개','<path d="M4 10h22m-5-5 5 5-5 5M4 22h22m-5-5 5 5-5 5"/><rect x="29" y="5" width="4" height="25"/>'],
 A096:['양측 착수 2회씩','5턴 뒤 휘발','<path d="m18 3 12 8v14l-12 8-12-8V11Zm0 0v30M6 11l12 8 12-8M6 25l12-6 12 6"/>'],
 A001:['2×2 회전','즉시 · 총 2회','<path d="M8 13a10 10 0 1 1 1 12M8 5v8h8"/>'],
 A002:['3×3 흡수','매 턴 1개 · 대상 소진 시 종료','<circle cx="18" cy="18" r="6"/><ellipse cx="18" cy="18" rx="16" ry="9" transform="rotate(-25 18 18)"/>'],
 A003:['5×5 빈칸','무작위 배치','<circle cx="18" cy="18" r="6"/><path d="M18 2v8m0 16v8M2 18h8m16 0h8M6 6l6 6m12 12l6 6M6 30l6-6m12-12l6-6"/>'],
 A007:['십자 + 연쇄','3턴 뒤','<circle cx="17" cy="22" r="10"/><path d="M17 12V7h7V3m3 4 4-3m-3 8h5"/>'],
 A014:['돌 1개 밀기','즉시','<path d="M3 10h9v16H3m9-8h12m-5-5 5 5-5 5"/><circle cx="30" cy="18" r="4"/>'],
 A018:['특수 돌 설치','즉시','<circle cx="18" cy="18" r="13"/><path d="M18 5v26M10 13h2m12 0h2M12 23h12"/>'],
 A019:['영구 장애물','양측 착수 1회씩','<path d="m7 11 15-6 8 8v14l-16 5-7-8Zm0 0 7 9 16-7M14 20v12"/>'],
 A020:['돌 1개 체공','3턴 뒤 착지','<ellipse cx="18" cy="29" rx="12" ry="4" stroke-dasharray="3 3"/><circle cx="18" cy="12" r="8"/><path d="M5 23v-6m26 6v-6"/>'],
 A017:['추가 무작위 착수','다음 일반 착수','<circle cx="12" cy="20" r="9"/><circle cx="25" cy="13" r="7"/><path d="M12 16v8m-4-4h8M25 10v6m-3-3h6"/>'],
 A030:['평면 승리 조건','대국 종료까지','<path d="M4 8h28M4 18h28M4 28h28M8 4v28M18 4v28M28 4v28"/><circle cx="18" cy="18" r="5" fill="currentColor"/>'],
 A081:['일반 돌 → 나이트','이동은 1턴','<path d="M8 31h22l-3-8 1-10-9-9-2 6-9 8 5 5 6-4-5 8m4-15h2"/>'],
 A083:['일반 돌 → 룩','이동은 1턴','<path d="M8 5v9l4 4-2 9H7v5h24v-5h-3l-2-9 4-4V5h-6v5h-4V5h-5v5h-2V5Zm4 13h14M10 27h18"/>']
};
for(const c of CARDS)if(!cardVisuals[c.id])cardVisuals[c.id]=['대상 선택','1회 사용','<circle cx="18" cy="18" r="12"/><path d="M18 8v20M8 18h20"/>'];
function cardArt(id,c=card(id)){const v=cardVisuals[id];return '<span class="card-icon" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+v[2]+'</svg></span><span class="tag">'+esc(c.tags.includes('시한부')?'시한부 전용':c.tags.join(' · '))+'</span>'+(c.upgrade?'<span class="tier">강화</span>':'');}
function cardMeta(id){
 const [effect,timing]=cardVisuals[id],cost={A023:'행동 비용 없음',A034:'복원 후 재행동'}[id];
 const tags=id==='A001'?['2×2',timing]:id==='A096'?[effect]:['A019','A030'].includes(id)?[timing]:effect==='대상 선택'&&timing==='1회 사용'?[]:[effect,timing];
 if(!tags.length&&!cost)return '';
 return '<span class="card-meta">'+tags.map(t=>'<span>'+esc(t)+'</span>').join('')+(cost?'<span class="cost">'+cost+'</span>':'')+'</span>';
}
function cardFace(c,art,meta){
 return `${art}<strong>${esc(c.name)}</strong><small>${cardDescriptionHTML(c.description)}</small>${meta}`;
}
function draftCard(id,p){const c=card(id);return `<div class="draft-option"><button class="card ${c.upgrade?'upgrade-card':''}" data-choice="${id}" data-player="${p}">${cardFace(c,cardArt(id)+tierLabel(id),cardMeta(id))}</button><details class="card-details"><summary aria-label="상세 규칙 · ${esc(c.name)}">상세 규칙</summary><p>${esc(c.rules)}</p><p>${esc(c.details)}</p></details></div>`;}
function cardBlocked(id){
 const s=game.s;
 if(s.result!==null)return '대국이 종료되었습니다';
 if(s.draft)return '증강 선택을 먼저 완료하세요';
 if(s.kingPending.length)return '킹을 먼저 지정하세요';
 if(!s.hands[s.player].includes(id))return '보유하지 않은 카드입니다';
 if(id==='A003')return game.canUse(id)?'':'방출할 돌과 빈칸이 필요합니다.';
 if(['A004','A005','A009','A010','A012','A013','A021','A031','A095','A096'].includes(id))return game.canUse(id)?'':({A004:'행마 돌이 없습니다',A005:'상대 중력이 활성화되어야 합니다',A010:'2×2 배치 공간이 없습니다',A012:'분열할 자기 대왕 돌이 없습니다',A013:'모든 좌표가 이미 개방되었습니다',A021:s.queue.length?'버린 돌 더미 맨 앞 돌의 방출 공간이 없습니다':'버린 돌 더미가 비어 있습니다',A031:'색 반전이 이미 활성화되어 있습니다'})[id]||'설치할 빈칸이 없습니다';
 if(id==='A030')return s.six?'육목이 이미 활성화되어 있습니다':'';
 if(id==='A020')return s.objects.some(o=>o.space==='board'&&game.eligibleStone(o))?'':'체공할 돌이 없습니다';
 if(['A081','A083'].includes(id))return s.objects.some(o=>game.canRole(o,s.player))?'':'부여할 자기 일반 돌이 없습니다';
 if(id==='A001')return game.hasVortexSpace()?'':'설치 가능한 2×2 영역이 없습니다';
 if(id==='A014')return game.canUse(id)?'':'밀어낼 수 있는 돌이 없습니다';
 return game.empty().length?'':'설치할 빈칸이 없습니다';
}
function resetInput(){selected=null;target=null;center=null;cells=[];message='';hoverPoint=null;touchPoint=null;}
function execute(a){if(windowNet()){sendNet(a);return;}const r=game.act(a);if(r.blindTurnLost){game.blindLossState=game.s;game.blindLossTurn=game.s.turn;}if(r.ok){resetInput();revealed=false;}else message=r.error;render();if(r.ok&&a.type==='place'&&typeof showBlindFailure==='function')showBlindFailure(r.blindTurnLost);}
function label(o){return o.king?'♚':o.role==='knight'?'♘':o.role==='rook'?'♜':({capy:'◉',inert:'■',bomb:'✦',hole:'◎',neutron:'✳',ice:'❄',giant:'大',snake:'스네이크'})[o.kind]||'';}
function discDefs(){
 return '<defs><clipPath id="disc-board"><rect x="20" y="20" width="600" height="600"/></clipPath>'+[['in','#101010','#606060'],['out','#ffffff','#dddddd']].map(([id,core,edge])=>
  `<radialGradient id="disc-${id}"><stop stop-color="${core}"/><stop offset=".32" stop-color="${core}" stop-opacity=".88"/><stop offset=".45" stop-color="${edge}" stop-opacity=".72"/><stop offset="1" stop-color="${edge}" stop-opacity="0"/></radialGradient>`
 ).join('')+'</defs>';
}
function accretionDisc(q,out=false,burst=false){
 const x=40+40*q.x,y=40+40*q.y,radius=out?100:60,left=Math.max(20,x-radius),top=Math.max(20,y-radius);
 const w=Math.min(620,x+radius)-left,h=Math.min(620,y+radius)-top;
 const edge=out?'#343434':'#181818',light='#ffffff',ink=out?'#ffffff':'#333333';
 const moving=!reducedEffects()&&(out||!game.zeroGravity());
 const flow=moving?`<animate attributeName="stroke-dashoffset" from="0" to="${out?54:-54}" dur="${burst?'.58':'2.8'}s" repeatCount="${burst?'1':'indefinite'}"/>`:'';
 const streams=[0,120,240].map(angle=>`<g transform="rotate(${angle})">
  <path d="M53 0C53 42 -27 56 -32 9S26 -21 16 0" stroke="${ink}" stroke-width="5" opacity=".28"/>
  <path d="M53 0C53 42 -27 56 -32 9S26 -21 16 0" stroke="${edge}" stroke-width="${out?4:1.3}" opacity=".65"/>
  <path d="M53 0C53 42 -27 56 -32 9S26 -21 16 0" stroke="${light}" stroke-width="2.6" stroke-dasharray="12 7 2 33">${flow}</path></g>`).join('');
 return `<g data-fx="${out?'whitehole-disc':'blackhole-disc'}" clip-path="url(#disc-board)" pointer-events="none">
  <rect x="${left+1}" y="${top+1}" width="${w-2}" height="${h-2}" rx="13" fill="${ink}" fill-opacity=".06" stroke="${edge}" stroke-opacity=".55" stroke-dasharray="6 4"/>
  <g transform="translate(${x} ${y})" fill="none" stroke-linecap="round">
   <circle r="59" fill="url(#disc-${out?'out':'in'})"/>
   ${streams}
   <g transform="rotate(-22)">
    ${out?'<ellipse rx="48" ry="15" stroke="#333333" stroke-width="7" opacity=".8"/>':''}
    <ellipse rx="48" ry="15" stroke="${ink}" stroke-width="5" opacity=".62"/>
    <ellipse rx="49" ry="14" stroke="${light}" stroke-width="1.8"/>
    <ellipse rx="41" ry="11" stroke="${edge}" stroke-width="1"/></g>
   ${out?'<circle r="12" fill="#fff" stroke="#252525" stroke-width="2"/>':''}
   ${burst?'<circle r="10" stroke="#333333" stroke-width="5"><animate attributeName="r" from="10" to="58" dur=".6s" fill="freeze"/></circle><circle r="10" stroke="#ffffff" stroke-width="3"><animate attributeName="r" from="10" to="58" dur=".6s" fill="freeze"/></circle>':''}
  </g>
  ${burst?'<animate attributeName="opacity" values=".95;.8;0" dur=".65s" fill="freeze"/>':''}
 </g>`;
}
function stoneSvg(o){
 const x=40+o.x*40,y=40+o.y*40;
 const fill=o.kind==='capy'?'url(#capy)':o.side===1?'url(#blackStone)':o.side===2?'url(#whiteStone)':o.kind==='hole'?'#171717':'#bcbcbc';
 const ink=o.side===1||o.kind==='hole'?'#fff':'#171717';
 if(o.kind==='hole')return `<g transform="translate(${x} ${y}) rotate(-22)" pointer-events="none">
  <circle r="16" fill="#101010" stroke="#333333" stroke-width="1.5"/>
  <circle r="14" fill="#000000" stroke="#ffffff" stroke-width="1.8"/>
  <path d="M-20 3Q0 14 20 3" fill="none" stroke="#888888" stroke-width="3"/>
  <path d="M-20 3Q0 13 20 3" fill="none" stroke="#ffffff" stroke-width="1.3"/></g>`;
 if(o.kind==='giant')return `<g pointer-events="none" data-stone="giant"><circle cx="${x+20}" cy="${y+20}" r="37" fill="${fill}" stroke="#171717" stroke-width="1.5"/><text x="${x+20}" y="${y+29}" text-anchor="middle" font-size="28" fill="${ink}">大</text></g>`;
 return `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="16" fill="${fill}" stroke="#171717" stroke-width="1.5"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="21" paint-order="stroke" stroke="${o.kind==='capy'?'#fff':'none'}" stroke-width="2" fill="${ink}">${label(o)}</text>${o.expires!==undefined?`<text x="${x+13}" y="${y-10}" fill="#171717" stroke="#fff" stroke-width="3" paint-order="stroke" font-size="11">${Math.max(0,o.expires-game.s.turn)}</text>`:''}</g>`;
}
function queueStone(o,i,interactive=false){
 const side=o.side===3?'양면':o.side===0?'중립':name(o.side===1?0:1);
 const type=o.king?'킹':o.role==='knight'?'나이트':o.role==='rook'?'룩':({capy:'카피바라',inert:'무생물',bomb:'폭탄',hole:'블랙홀',ice:'드라이아이스',giant:'대왕 돌'})[o.kind]||'일반 돌';
 const title=`${i+1}번째 · ${side} ${type}${i===0?' · 다음 방출':''}`;
 return `<span class="queue-stone"${interactive?'':' tabindex="0"'} role="img" aria-label="${esc(title)}" title="${esc(title)}"><svg viewBox="${o.kind==='giant'?'16 16 88 88':'18 18 44 46'}" aria-hidden="true">${stoneSvg({...o,x:0,y:0})}</svg><span class="queue-order" aria-hidden="true">${i+1}</span></span>`;
}
function paintPreview(){
 const p=abilityPreview(game,selected,hoverPoint,target,center);
 const discPreview=selected==='A002'||selected==='A003';
 const validTone=discPreview?'#595959':'#36a777',invalidTone=discPreview?'#111111':'#d15369';
 const tone=p.valid?validTone:invalidTone;
 let svg='<defs><marker id="previewArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+tone+'"/></marker></defs>';
 if(selected==='A030'&&game.s.result===null&&!game.s.draft)svg+='<rect x="22" y="22" width="596" height="596" rx="8" fill="#aeaeae20" stroke="#8e8e8e" stroke-width="3" stroke-dasharray="8 5"/>';
 if(p.cells.length&&hoverPoint&&(selected==='A002'||selected==='A003'&&!center)){
  svg+=accretionDisc(hoverPoint,selected==='A003');
 }
 for(const c of p.cells){const x=40+c.x*40,y=40+c.y*40;
 if(c.kind==='area')svg+=`<rect x="${x-18}" y="${y-18}" width="36" height="36" rx="5" fill="${tone}" fill-opacity=".18" stroke="${tone}" stroke-dasharray="4 3"/>`;
 else if(c.kind==='legal')svg+=`<circle cx="${x}" cy="${y}" class="legal-destination"${discPreview?' style="stroke:#595959;fill-opacity:.08"':''} r="18" fill="${validTone}" fill-opacity=".15" stroke="${validTone}" stroke-width="2" stroke-dasharray="3 3"/>`;
 else {const bad=c.kind==='invalid'||c.kind==='blocked';svg+=`<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="${bad?invalidTone:tone}" stroke-width="3"/>`;if(bad)svg+=`<path d="M${x-7} ${y-7}l14 14m0-14l-14 14" stroke="${invalidTone}" stroke-width="3"/>`;}
 }
 for(const a of p.arrows){
  if(selected==='A049'){svg+=magnetPath(a.from,a.to);continue;}
  if(['A004','A005','A009','A049'].includes(selected)){
   const fill=a.from.side===1?'#171717':a.from.side===2?'white':'#aaa';
   svg+=`<circle cx="${40+a.to.x*40}" cy="${40+a.to.y*40}" r="15" fill="${fill}" stroke="#171717" opacity=".4"/>`;
  }
  svg+=`<path d="M${40+a.from.x*40} ${40+a.from.y*40}L${40+a.to.x*40} ${40+a.to.y*40}" stroke="${tone}" stroke-width="2.5" marker-end="url(#previewArrow)"/>`;
 }
 $('abilityPreview').innerHTML=svg;$('board').classList[svg.includes('<circle')||svg.includes('<rect')||p.arrows.length?'add':'remove']('has-application-preview');
 $('previewHint').textContent=p.text?(touchPoint?'미리보기 · 같은 칸을 다시 누르면 선택합니다. ':'')+p.text:'';
}
function updatePreview(x,y){hoverPoint={x,y};inspect(x,y);paintPreview();}
let effectGame=null,effectState=null,boardGame=null,boardStateKey='';
function impactBurst(x,y,r){
 return '<g data-fx="impact">'+Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);return `<path d="M${x+dx*17} ${y+dy*17}l${dx*6} ${dy*6}" stroke="#171717" stroke-width="2" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" from="0 0" to="${dx*r*.6} ${dy*r*.6}" dur=".6s" fill="freeze"/><animate attributeName="opacity" values="0;.7;0" keyTimes="0;.1;1" dur=".6s" fill="freeze"/></path>`;}).join('')+'</g>';
}
function splitParent(o,previous,now){
 if(!previous||now.stats.A012.used<=previous.stats.A012.used||o.kind!=='normal')return null;
 return previous.objects.find(t=>t.kind==='giant'&&t.owner===previous.player&&!now.objects.some(n=>n.id===t.id)&&
  game.footprint(t).some(q=>q.x===o.x&&q.y===o.y));
}
function contactSparks(hit,trace,x,y,begin){
 const frame=trace?.find(f=>f.some(p=>p.t>=hit.t&&p.id===hit.ids?.[0]));
 const a=frame?.find(p=>p.id===hit.ids[0]),b=frame?.find(p=>p.id===hit.ids[1]);
 if(!a||!b)return '';
 const angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 return `<g data-fx="contact-sparks" transform="translate(${x} ${y}) rotate(${angle})" opacity="0">
  <animate attributeName="opacity" values="0;1;1;0" begin="${begin}s" dur=".32s" fill="freeze"/>
  ${[-55,-26,0,26,55].map(deg=>`<g transform="rotate(${deg})"><path d="M0 0l-8 -2v4Z" fill="#ffdf82" stroke="#ac5015">
   <animateTransform attributeName="transform" type="translate" from="4 0" to="${deg?27:35} 0" begin="${begin}s" dur=".32s" fill="freeze"/></path></g>`).join('')}</g>`;
}
function pistonHead(m,duration){
 const angle=Math.atan2(m.to.y-m.from.y,m.to.x-m.from.x)*180/Math.PI;
 return `<g data-fx="piston-head" transform="translate(${40+40*m.from.x} ${40+40*m.from.y}) rotate(${angle})" pointer-events="none">
  <animate attributeName="opacity" values="1;1;0" keyTimes="0;.83;1" dur="${duration}s" fill="freeze"/>
  <rect x="-20" y="-8" width="11" height="16" rx="2" fill="#535963" stroke="#171717"/>
  <rect x="-15" y="-3" width="1" height="6" fill="#bec6d0" stroke="#171717">
   <animate attributeName="width" values="1;28;1" keyTimes="0;.78;1" dur="${duration}s"/></rect>
  <rect x="-18" y="-12" width="6" height="24" rx="2" stroke="#171717" stroke-width="2" fill="#f1ad44">
   <animateTransform attributeName="transform" type="translate" values="0 0;28 0;0 0" keyTimes="0;.78;1" dur="${duration}s"/></rect></g>`;
}
function gameEffects(){
 const now=game.s,previous=effectGame===game?effectState:null;
 effectGame=game;effectState=JSON.parse(JSON.stringify(now));
 if(!previous||JSON.stringify(previous)===JSON.stringify(now))return '';
 if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return '';
 const old=new Map(previous.objects.map(o=>[o.id,o]));let h='';
 const release=now.motionId!==previous.motionId?now.motion?.find(f=>f.type==='release'):null;
 if(release?.moves.length)h+=accretionDisc(release.moves[0].from,true,true);
 if(now.stats.A033.used>previous.stats.A033.used)for(const [contactIndex,hit] of (now.lastShot?.impacts||[]).entries()){const x=40+hit.x*40,y=40+hit.y*40,begin=hit.t/1.65;if(now.lastShot.boosted)h+=contactSparks(hit,now.trace,x,y,begin);h+=`<g data-fx="shot-contact" opacity="0"><set attributeName="opacity" to="1" begin="${begin}s"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#ffbd59" stroke-width="5"><animate attributeName="r" from="8" to="${now.lastShot.boosted?20:36}" begin="${begin}s" dur=".35s" fill="freeze"/></circle><animate attributeName="opacity" from="1" to="0" begin="${begin+.12}s" dur=".3s" fill="freeze"/></g>`;if(now.lastShot.boosted)h+=`<g data-fx="billiard-contact-count" opacity="0"><set attributeName="opacity" to="1" begin="${begin}s"/><text x="${x}" y="${y-26}" text-anchor="middle" fill="#b45208" stroke="white" stroke-width="3" paint-order="stroke" font-size="18" font-weight="bold">접촉 ${contactIndex+1}</text><animate attributeName="opacity" from="1" to="0" begin="${begin+1.2}s" dur=".5s" fill="freeze"/></g>`;}
 const xy=o=>{const p=game.representativePoint(o);return [40+p.x*40,40+p.y*40];};
 const ring=(o,r=32)=>{const [x,y]=xy(o);return impactBurst(x,y,r)+`<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#171717" stroke-width="2"><animate attributeName="r" from="8" to="${r}" dur=".6s" fill="freeze"/><animate attributeName="opacity" from=".8" to="0" dur=".6s" fill="freeze"/></circle>`;};
 if(now.stats.A033.used>previous.stats.A033.used){const trace=now.trace||[];for(let i=1;i<trace.length;i++)for(const p of trace[i]){const a=trace[i-1].find(t=>t.id===p.id);if(!a)continue;if(p.jump){continue;}h+=`<path data-fx="physical-route" d="M${xy(a).join(' ')}L${xy(p).join(' ')}" stroke="#256fbe" stroke-width="1.5" fill="none"><animate attributeName="opacity" from=".5" to="0" dur="1s" fill="freeze"/></path>`;}}
 if(now.motionId!==previous.motionId)for(const f of now.motion||[])for(const m of f.moves){const a=xy(m.from),b=xy(m.to);if(m.jump||f.type==='release'||m.from.space!==m.to.space)continue;
 if(now.stats.A014.used>previous.stats.A014.used&&f===now.motion[0]&&['linked','action'].includes(f.type)){
  if(m===f.moves[0])h+=pistonHead(m,motionDuration()/now.motion.length);
  continue;
 }
 h+=`<path data-fx="motion-route" d="M${a.join(' ')}${f.type==='vortex'&&f.center?'A'+(Math.hypot(m.from.x-f.center.x,m.from.y-f.center.y)*40)+' '+(Math.hypot(m.from.x-f.center.x,m.from.y-f.center.y)*40)+' 0 0 1 ':'L'}${b.join(' ')}" fill="none" stroke="${f.type==='release'?'#555555':'#256fbe'}" stroke-width="2" stroke-dasharray="4 4"><animate attributeName="opacity" from=".7" to="0" dur="${motionDuration()}s" fill="freeze"/></path>`;}
 for(const o of now.objects){
  const before=old.get(o.id);const [x,y]=xy(o);
  if(!before&&o.space==='board'){if(o.kind==='hole'||release?.moves.some(m=>m.id===o.id)||splitParent(o,previous,now))continue;
   const cs=game.footprint(o);if(cs.length>1){const xs=cs.map(q=>q.x),ys=cs.map(q=>q.y);h+=ring(game.representativePoint(o),Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*20+26);}else h+=ring(o);continue;}
  if(!before)continue;
  if((!before.insured&&o.insured)||(!before.diamagnetic&&o.diamagnetic))h+=ring(o,28);
  if((before.x!==o.x||before.y!==o.y)&&now.stats.A033.used===previous.stats.A033.used&&!(now.motion||[]).some(f=>f.moves.some(m=>m.id===o.id))){h+=`<path d="M${xy(before).join(' ')}L${x} ${y}" fill="none" stroke="#555" stroke-width="2" stroke-dasharray="3 4"><animate attributeName="opacity" from=".8" to="0" dur=".7s" fill="freeze"/></path>`;}
  if(before.space!==o.space||before.kind!==o.kind&&game.isMushroomLarge(o))continue;
  if(before.z!==o.z||before.role!==o.role||before.king!==o.king||before.side!==o.side)h+=ring(o,26);
  if(before.kind!==o.kind&&o.kind==='giant')h+=ring(o,48);
  if(before.kind!==o.kind||before.side!==o.side)h+=`<g data-fx="conversion">${stoneSvg(before)}<animate attributeName="opacity" from="1" to="0" dur=".55s" fill="freeze"/></g>`;
  if(before.insured&&!o.insured)h+=`<g data-fx="insurance">${ring(o,44)}<text x="${x}" y="${y-26}" text-anchor="middle" fill="#75609c">방어<animate attributeName="opacity" from="1" to="0" dur=".8s" fill="freeze"/></text></g>`;

 }
 for(const o of previous.objects){if(now.objects.some(n=>n.id===o.id))continue;
  const queued=now.queue.some(n=>n.id===o.id);const hole=now.motion?.find(f=>f.type==='absorb'&&f.target===o.id);
  if(!queued&&now.stats.A033.used>previous.stats.A033.used){const points=(now.trace||[]).map(f=>f.find(p=>p.id===o.id)).filter(Boolean);if(points.length>1){const last=points.at(-1),ghost={...o,x:last.x,y:last.y},duration=Math.min(2.4,(now.lastShot?.duration||.7)+(now.motion?.length||0)*.32);h+=`<g data-fx="physical-removed">${routeAnimation(ghost,true)}<animate attributeName="opacity" values="1;1;0" keyTimes="0;.9;1" dur="${duration}s" fill="freeze"/></g>`;continue;}}
  const [x,y]=xy(o),dest=hole?xy(hole):[x,y];
  if(hole){h+=blackHoleEffect(o,x,y,...dest);continue;}
  if(o.kind==='ice'&&!queued&&o.expires<=now.turn){h+=iceMist(x,y);continue;}
  if(o.kind==='giant'&&now.stats.A012.used>previous.stats.A012.used&&o.owner===previous.player){
   h+=`<g data-fx="split-shell">${stoneSvg(o)}${fracture(x,y,false,1,o.cells?1.25:2.15)}<animate attributeName="opacity" values="1;1;0" dur=".32s" fill="freeze"/></g>`;
   continue;
  }
  h+=`<g opacity="1"><g transform="translate(${x} ${y})"><g><g transform="translate(${-x} ${-y})">${stoneSvg(o)}</g><animateTransform attributeName="transform" type="scale" from="1" to="${queued?0:0.45}" dur=".4s" fill="freeze"/></g></g><animateTransform attributeName="transform" type="translate" from="0 0" to="${dest[0]-x} ${dest[1]-y}" dur=".4s" fill="freeze"/><animate attributeName="opacity" from="1" to="0" dur=".4s" fill="freeze"/></g>`;if(!queued)h+=ring(o,35);
 }
 for(const e of now.events){const prior=previous.events.find(t=>t.type===e.type&&t.object===e.object),o=now.objects.find(o=>o.id===e.object);if(e.type==='bomb'&&prior&&e.due>prior.due&&o)h+=`<g data-fx="bomb-delay">${ring(o,30)}<text x="${40+o.x*40}" y="${16+o.y*40}" text-anchor="middle">+${e.due-prior.due}<animate attributeName="opacity" from="1" to="0" dur=".8s" fill="freeze"/></text></g>`;}
 for(const o of (now.explosions||[]).filter(e=>e.id>(previous.explosionSequence||0))){const [x,y]=xy(o);h+=`<path data-fx="explosion" d="M${x-40} ${y}h80M${x} ${y-40}v80" stroke="#171717" stroke-width="18" stroke-linecap="round"><animate attributeName="stroke-width" from="22" to="0" dur=".7s" fill="freeze"/><animate attributeName="opacity" from=".7" to="0" dur=".7s" fill="freeze"/></path>`;}
 for(const e of previous.events.filter(e=>e.due<=now.turn&&e.due>previous.turn)){
  const o=previous.objects.find(o=>o.id===e.object);

  if(e.type==='vortex')h+=`<g><path d="M${40+e.x*40} ${40+e.y*40}h40v40h-40Z" fill="none" stroke="#171717" stroke-width="3"><animateTransform attributeName="transform" type="rotate" from="0 ${60+e.x*40} ${60+e.y*40}" to="90 ${60+e.x*40} ${60+e.y*40}" dur=".4s" fill="freeze"/><animate attributeName="opacity" from=".7" to="0" dur=".5s" fill="freeze"/></path></g>`;
 }
 if(now.six&&!previous.six||now.result!==null&&previous.result===null)h+='<rect x="22" y="22" width="596" height="596" rx="8" fill="none" stroke="#171717" stroke-width="5"><animate attributeName="opacity" values="0;1;0" dur=".8s" fill="freeze"/></rect>';
 return '<g pointer-events="none" aria-hidden="true">'+h+'</g>';
}
function motionDuration(){return Math.min(2.4,Math.max(.6,(game.s.motion?.length||0)*.32));}
function orderedMotionPath(o){
 const frames=game.s.motion||[];let path='',last=null;
 const point=p=>`${(p.x-o.x)*40} ${(p.y-o.y)*40}`;
 for(const f of frames){const m=f.moves.find(m=>m.id===o.id);if(!m)continue;if(!last){path='M'+point(m.from);last=m.from;}else if(last.x!==m.from.x||last.y!==m.from.y)path+=' M'+point(m.from);
 if(m.jump)path+=' M'+point(m.to);else if(f.type==='vortex'&&f.center){const r=Math.hypot(m.from.x-f.center.x,m.from.y-f.center.y)*40;path+=` A${r} ${r} 0 0 1 ${point(m.to)}`;}else path+=' L'+point(m.to);last=m.to;
 }return path;
}
function reducedEffects(){
 return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function airEffect(o){
 const x=40+40*o.x,y=40+40*o.y;
 const animate=!reducedEffects();
 const takeoff=animate&&effectGame===game&&effectState?.objects.some(t=>t.id===o.id&&t.space==='board');
 const lift=takeoff?'<animateTransform attributeName="transform" type="translate" from="0 0" to="10 -12" dur=".4s"/>':'';
 const shrink=takeoff?'<animateTransform attributeName="transform" type="scale" from="1" to=".63" dur=".4s"/>':'';
 const bob=animate?'<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="2.2s" repeatCount="indefinite"/>':'';
 return `<g data-fx="airborne" pointer-events="none" transform="translate(${x} ${y})">
 <ellipse cy="5" rx="12" ry="4" fill="#182039" opacity=".28"/>
 <path d="M0 3L9 -12" stroke="#63869b" stroke-dasharray="2 2" stroke-width="2"/>
 <g transform="translate(10 -12)">${lift}<g transform="scale(.63)">${shrink}<g>${bob}<g transform="translate(${-x} ${-y})">${stoneSvg(o)}</g></g></g></g></g>`;
}
function landingEffect(o,body){
 const x=40+40*o.x,y=40+40*o.y;
 return `<g data-fx="landing" transform="translate(${x} ${y})">
  <ellipse cy="5" rx="8" ry="4" opacity="0">
   <animate attributeName="rx" values="8;17;13" dur=".45s"/>
   <animate attributeName="opacity" values=".22;.45;0" dur=".45s"/></ellipse>
  <g><animateTransform attributeName="transform" type="translate" values="10 -12;0 2;0 -4;0 0" keyTimes="0;.55;.76;1" dur=".52s"/>
  <g><animateTransform attributeName="transform" type="scale" values=".63 .63;1.08 .9;.98 1.03;1 1" keyTimes="0;.55;.76;1" dur=".52s"/>
  <g transform="translate(${-x} ${-y})">${body}</g></g></g></g>`;
}
function fracture(x,y,ice=false,remaining=1,scale=.8){
 const fade=ice?'':'<animate attributeName="opacity" values="1;1;0" dur=".35s" fill="freeze"/>';
 return `<g data-fx="fracture" transform="translate(${x} ${y}) scale(${scale})" pointer-events="none">
 <path d="M-3 -15L3 -5L-3 1${remaining<=2?'L4 7L1 15M-3 1L-11 -2':''}${remaining<=1?'M4 7L11 3M3 -5L10 -9':''}" fill="none" stroke="${ice?'#e4fbff':'#ee9d42'}" stroke-width="2"/>${fade}</g>`;
}
function iceMist(x,y){
 return `<g data-fx="ice-mist" transform="translate(${x} ${y})">
 ${[-42,0,42].map(a=>`<path transform="rotate(${a})" d="M0 0Q-7 -7 0 -13T0 -28" fill="none" stroke="#649eb7" stroke-width="2" stroke-dasharray="15 40"><animate attributeName="stroke-dashoffset" from="15" to="-35" dur=".65s" fill="freeze"/></path>`).join('')}
 ${[-1,0,1].map(i=>`<circle cx="${i*7}" r="5" fill="#a2e2f5" fill-opacity=".64" stroke="#6099aa" stroke-width=".8">
 <animate attributeName="r" from="5" to="11" dur=".65s" fill="freeze"/>
 <animateTransform attributeName="transform" type="translate" from="0 0" to="${i*9} ${i?-18:-30}" dur=".65s" fill="freeze"/></circle>`).join('')}
 <animate attributeName="opacity" from=".85" to="0" dur=".65s" fill="freeze"/></g>`;
}
function spiralTrail(dx,dy){
 const path=Array.from({length:33},(_,i)=>{
  const t=i/32,a=t*Math.PI*1.5,c=Math.cos(a),s=Math.sin(a);
  return (i?'L':'M')+((dx*c-dy*s)*(1-t)).toFixed(2)+' '+((dx*s+dy*c)*(1-t)).toFixed(2);
 }).join('');
 return `<g data-fx="spiral-trail" stroke-linecap="round" fill="none">
  <animate attributeName="opacity" values="0;1;.8;0" dur=".62s" fill="freeze"/>
  ${[4,2].map(w=>`<path d="${path}" pathLength="100" stroke="${w===4?'#222':'#fff'}" stroke-width="${w}" stroke-dasharray="24 120">
  <animate attributeName="stroke-dashoffset" values="24;-20;-51;-76" dur=".62s" fill="freeze"/></path>`).join('')}</g>`;
}
function blackHoleEffect(o,x,y,hx,hy){
 return `<g data-fx="blackhole-in" transform="translate(${hx} ${hy})">${spiralTrail(x-hx,y-hy)}<g>
 <animateTransform attributeName="transform" type="rotate" from="0" to="270" dur=".62s" fill="freeze"/>
 <g><animateTransform attributeName="transform" type="scale" from="1" to="0" dur=".62s" fill="freeze"/>
 <g transform="translate(${-hx} ${-hy})">${stoneSvg(o)}<path d="M${x-9} ${y-6}q6 -7 13 -4" stroke="#ffffff" stroke-width="2" fill="none"/></g></g></g></g>`;
}
function transferRing(p,exit,mid,half){
 const start=exit?mid:mid-half;
 return `<g data-fx="transfer-ring" transform="translate(${40+p.x*40} ${40+p.y*40})" opacity="0">
  <animate attributeName="opacity" values="0;1;0" begin="${start}s" dur="${half*1.5}s" fill="freeze"/>
  <circle fill="none" stroke="${exit?'#9d408a':'#2666b4'}" stroke-width="3" stroke-dasharray="6 3">
   <animate attributeName="r" values="${exit?'3;22':'22;3'}" begin="${start}s" dur="${half*1.5}s" fill="freeze"/></circle>
  <circle r="14" fill="${exit?'#9d408a':'#2666b4'}" opacity=".22"/></g>`;
}
function routeBody(o,frames,duration,physical,totalTime){
 let body=stoneSvg(o);
 let gates='';
 const p=game.representativePoint(o),x=40+p.x*40,y=40+p.y*40;
 function pulse(name,values,start,length){
  body=`<g data-fx="${name}" transform="translate(${x} ${y})"><g>
   <animateTransform attributeName="transform" type="scale" values="${values}" begin="${start}s" dur="${length}s"/>
   <g transform="translate(${-x} ${-y})">${body}</g></g></g>`;
 }
 frames.forEach((f,i)=>{
  const m=f.moves.find(t=>t.id===o.id);
  if(!m)return;
  const step=duration/frames.length;
  if(m.jump){
   const mid=physical?duration*f.end/totalTime:(i+.5)*step;
   const half=Math.min(.16,mid,physical?.09:step/2);
   if(half>0){
    pulse('teleport','1;.08;1',mid-half,2*half);
    gates+=transferRing(m.from,false,mid,half)+transferRing(m.to,true,mid,half);
   }
  }else if(f.type==='release')pulse('whitehole-out','.08;.72;1.12;1',i*step,step);
  else if(!physical&&i===0&&['linked','action'].includes(f.type)&&game.s.stats.A014.used>effectState?.stats.A014?.used){
   pulse('piston',m.from.x!==m.to.x?'1 1;.72 1.18;1.13 .91;1 1':'1 1;1.18 .72;.91 1.13;1 1',0,step);
  }
 });
 return {body,gates};
}
function routeAnimation(o,physical=false){
 let frames=game.s.motion||[],totalTime=frames.length||1;
 if(physical){const pts=(game.s.trace||[]).map(f=>f.find(p=>p.id===o.id)).filter(Boolean),prefix=[],elapsed=game.s.lastShot?.elapsed??pts.at(-1)?.t??.85*1.65,time=(p,i)=>Number.isFinite(p.t)?p.t/1.65:i/Math.max(1,pts.length-1)*.85;for(let i=1;i<pts.length;i++)prefix.push({type:'physical',start:time(pts[i-1],i-1),end:time(pts[i],i),moves:[{id:o.id,from:pts[i-1],to:pts[i],jump:!!pts[i].jump}]});const first=frames.flatMap(f=>f.moves).find(m=>m.id===o.id),settleStart=elapsed/1.65,settleEnd=settleStart+.1;if(pts.length)prefix.push({type:'settle',start:settleStart,end:settleEnd,moves:[{id:o.id,from:pts.at(-1),to:first?.from||o}]});frames=frames.map((f,i)=>({...f,start:settleEnd+i*.32,end:settleEnd+(i+1)*.32}));totalTime=settleEnd+frames.length*.32;frames=[...prefix,...frames];}
 const first=frames.flatMap(f=>f.moves).find(m=>m.id===o.id);if(!first)return '';
 const point=p=>`${(p.x-o.x)*40} ${(p.y-o.y)*40}`;let path='M'+point(first.from),distance=0;const stops=[{d:0,t:0}];
 frames.forEach((f,i)=>{const m=f.moves.find(m=>m.id===o.id),end=physical?f.end/totalTime:(i+1)/frames.length,jumpTime=physical?end:(i+.5)/frames.length;if(!m){stops.push({d:distance,t:end});return;}const length=f.type==='vortex'&&f.center?Math.hypot(m.from.x-f.center.x,m.from.y-f.center.y)*40*Math.PI/2:Math.hypot(m.to.x-m.from.x,m.to.y-m.from.y)*40;if(m.jump)stops.push({d:distance,t:jumpTime});if(f.type==='vortex'&&f.center){const r=length*2/Math.PI;path+=` A${r} ${r} 0 0 1 ${point(m.to)}`;}else path+=' L'+point(m.to);distance+=length;if(m.jump)stops.push({d:distance,t:jumpTime});stops.push({d:distance,t:end});});
 const duration=physical?Math.min(2.4,Math.max(.18,totalTime)):motionDuration();const {body,gates}=routeBody(o,frames,duration,physical,totalTime);
 if(!distance)return first.from.space==='air'&&first.to.space==='board'
  ? landingEffect(o,body)
  : body;
 return gates+`<g data-fx="${physical?'physical-path':'ordered-motion'}">${body}<animateMotion path="${path}" keyPoints="${stops.map(p=>(p.d/distance).toFixed(6)).join(';')}" keyTimes="${stops.map(p=>p.t.toFixed(6)).join(';')}" dur="${duration}s" fill="freeze" calcMode="linear"/></g>`;
}
function mushroomGrowth(o){
 const p=game.representativePoint(o),x=40+p.x*40,y=40+p.y*40;
 // Keep the end opposite the growth direction fixed throughout the blink.
 const pivot=(o.y-p.y)*72;
 return `<g data-fx="large-morph" transform="translate(${x} ${y})"><g transform="translate(0 ${pivot})">
  <g data-fx="mushroom-growth">
   <animateTransform attributeName="transform" type="scale" calcMode="discrete" values="1 .444;1 .72;1 .444;1 .86;1 .65;1 1;1 .84;1 1" dur=".72s" fill="freeze"/>
   <animate attributeName="opacity" values="1;.28;1;.32;1;.42;1;1" dur=".72s" fill="freeze"/>
   <g transform="translate(${-x} ${-y-pivot})">${stoneSvg(o)}</g>
  </g></g></g>`;
}
function bombEffect(o,body,x,y,period,remaining){
 const color=o.red?'#ffbd45':'#ff603e',fraction=Math.min(1,Math.max(0,remaining/3));
 const still=reducedEffects();
 const corona=o.red?`<g data-fx="corona" transform="translate(${x} ${y})">
  <circle r="16" fill="none" stroke="#d34621" stroke-width="3"/>
  <g>${still?'':'<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="9s" repeatCount="indefinite"/>'}
  ${Array.from({length:10},(_,i)=>`<path transform="rotate(${36*i})" d="M-4 -15Q-1 -19 3 -21Q1 -17 4 -15Z" fill="${i%2?'#f56127':'#ffad35'}">
   ${still?'':`<animate attributeName="opacity" values=".38;1;.38" dur="${i%2?.72:1.1}s" repeatCount="indefinite"/>`}</path>`).join('')}</g></g>`:'';
 const shake=!still&&remaining<=1?'<animateTransform attributeName="transform" type="translate" values="0 0;-.8 .4;.8 -.4;0 0;0 0" dur=".38s" repeatCount="indefinite"/>':'';
 return `<g pointer-events="none">${shake}${body}${corona}
  <circle data-fx="${still?'bomb-fuse':'bomb-pulse'}" cx="${x}" cy="${y}" r="13" fill="none" stroke="${color}" stroke-width="3" pathLength="100" stroke-dasharray="${100*fraction} 100" transform="rotate(-90 ${x} ${y})">
   ${still?'':`<animate attributeName="opacity" values=".45;1;.45" dur="${period}s" repeatCount="indefinite"/>`}</circle></g>`;
}
function animatedStone(o){
 const body=stoneMotion(o);
 const x=40+40*o.x,y=40+40*o.y;
 if(o.kind==='ice'&&o.expires-game.s.turn<=3)return body+fracture(x,y,true,o.expires-game.s.turn);
 if(o.kind!=='bomb')return body;
 const fuse=game.s.events.find(e=>e.type==='bomb'&&e.object===o.id);
 if(!fuse)return body;
 const period=fuse.due-game.s.turn<=1?.52:fuse.due-game.s.turn===2?.9:1.35;
 return bombEffect(o,body,x,y,period,fuse.due-game.s.turn);
}
function stoneMotion(o){
 const before=effectGame===game&&effectState?.objects.find(n=>n.id===o.id);
 if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return stoneSvg(o);
 if(before&&before.kind!=='giant'&&game.isMushroomLarge(o))return mushroomGrowth(o);
 if(before&&before.kind!==o.kind&&o.kind==='giant'){const p=game.representativePoint(o),x=40+p.x*40,y=40+p.y*40,from=game.representativePoint(before);return '<g data-fx="large-morph"><g><g transform="translate('+x+' '+y+')"><g><g transform="translate('+(-x)+' '+(-y)+')">'+stoneSvg(o)+'</g><animateTransform attributeName="transform" type="scale" from="'+(o.cells?'1 .45':16/37)+'" to="1 1" dur=".55s" fill="freeze"/></g></g><animateTransform attributeName="transform" type="translate" from="'+((from.x-p.x)*40)+' '+((from.y-p.y)*40)+'" to="0 0" dur=".55s" fill="freeze"/></g></g>';}
 if(game.s.stats.A033?.used>effectState?.stats.A033?.used){
  const points=(game.s.trace||[]).map(frame=>frame.find(p=>p.id===o.id)).filter(Boolean);
  if(points.length>1)return routeAnimation(o,true);
 }
 if(game.s.motionId!==effectState?.motionId){const route=routeAnimation(o);if(route)return route;}
 if(!before&&o.space==='board'){
  const donor=effectGame===game&&splitParent(o,effectState,game.s);
  if(donor){const pivot=game.representativePoint(donor),dx=(pivot.x-o.x)*40,dy=(pivot.y-o.y)*40;return `<g data-fx="split-stone">${stoneSvg(o)}<animateTransform attributeName="transform" type="translate" values="${dx} ${dy};${dx} ${dy};${-.16*dx} ${-.16*dy};0 0" dur=".65s" keyTimes="0;.32;.78;1" fill="freeze"/><animate attributeName="opacity" values="0;0;1" dur=".34s" fill="freeze"/></g>`;}
 }
 if(before?.space==='air')return landingEffect(o,stoneSvg(o));
 if(!before||before.space!=='board'){if(o.shape){const p=game.representativePoint(o),x=40+p.x*40,y=40+p.y*40;return '<g data-fx="pivot-arrival" transform="translate('+x+' '+y+')"><g><g transform="translate('+(-x)+' '+(-y)+')">'+stoneSvg(o)+'</g><animateTransform attributeName="transform" type="scale" values=".8;1" dur=".26s" fill="freeze"/></g></g>';}return '<g class="stone-enter">'+stoneSvg(o)+'</g>';}
 const dx=(before.x-o.x)*40,dy=(before.y-o.y)*40;
 const vortex=(effectState?.events||[]).find(e=>e.type==='vortex'&&e.due<=game.s.turn&&e.due>effectState.turn&&before.x>=e.x&&before.x<=e.x+1&&before.y>=e.y&&before.y<=e.y+1&&o.x===e.x+1-(before.y-e.y)&&o.y===e.y+before.x-e.x);
 if((dx||dy)&&vortex){const cx=60+vortex.x*40,cy=60+vortex.y*40;return `<g data-fx="vortex-stone">${stoneSvg(o)}<animateTransform attributeName="transform" type="rotate" from="-90 ${cx} ${cy}" to="0 ${cx} ${cy}" dur=".7s" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .3 1" fill="freeze"/></g>`;}
 if((dx||dy)&&game.s.stats.A014.used>effectState.stats.A014.used){const angle=Math.atan2(-dy,-dx)*180/Math.PI;return `<g data-fx="piston"><g transform="translate(${40+before.x*40} ${40+before.y*40}) rotate(${angle})"><g><path d="M-32 -9v18M-30 0h22M-8 -12v24" stroke="#171717" stroke-width="4" fill="none"/><animateTransform attributeName="transform" type="translate" values="0 0;36 0;0 0" keyTimes="0;.7;1" dur=".65s" fill="freeze"/><animate attributeName="opacity" values="1;1;0" keyTimes="0;.7;1" dur=".65s" fill="freeze"/></g></g><g>${stoneSvg(o)}<animateTransform attributeName="transform" type="translate" from="${dx} ${dy}" to="0 0" dur=".6s" fill="freeze"/></g></g>`;}
 if(dx||dy)return `<g>${stoneSvg(o)}<animateTransform attributeName="transform" type="translate" from="${dx} ${dy}" to="0 0" dur=".6s" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1" fill="freeze"/></g>`;
 return stoneSvg(o);
}
function stackIndicators(s){
 const columns=new Map();
 for(const o of s.objects){
  if(o.space!=='board'||!o.z)continue;
  for(const q of game.footprint(o))columns.set(q.y*15+q.x,q);
 }
 let svg='';
 for(const {x,y} of columns.values()){
  const layers=s.objects.filter(o=>o.space==='board'&&game.footprint(o).some(q=>q.x===x&&q.y===y)).sort((a,b)=>b.z-a.z);
  if(layers.length<2)continue;
  const shown=layers.slice(0,6),step=Math.min(5,20/shown.length);
  svg+=`<g data-stack-height="${layers.length}" transform="translate(${40+40*x} ${40+40*y})" pointer-events="none">
   <rect x="10" y="${3-step*shown.length}" width="9" height="${step*shown.length+1}" rx="2" fill="#777"/>
   ${shown.map((o,i)=>`<rect x="11" y="${4-step*(shown.length-i)}" width="7" height="${step-1}" fill="${o.side===1?'#101010':o.side===2?'white':o.side===3?'url(#capy)':'#bcbcbc'}"/>`).join('')}
   <rect x="5" y="5" width="14" height="14" rx="5" fill="#30343c" stroke="white"/>
   <text x="12" y="16" text-anchor="middle" font-size="${layers.length>9?9:12}" font-weight="bold" fill="white">${layers.length}</text></g>`;
 }
 return svg;
}
function raisedStone(o, markup) {
 if (!(o.z > 0)) return markup;
 const cells = game.footprint(o);
 let highest = o.z;
 for (const other of game.s.objects) {
  if (other.space !== 'board' || other.z <= highest) continue;
  if (game.footprint(other).some(p => cells.some(q => q.x === p.x && q.y === p.y))) highest = other.z;
 }
 // Leave a visible gap between a raised stone and the row above.
 const lift = o.z * Math.min(5, 6 / highest);
 return '<g class="raised-stone" transform="translate(0 -'+lift+')" pointer-events="none">'+markup+'</g>';
}
let boardMotionMarkup=null,boardEffectMarkup='';
function board(){const s=game.s,key=JSON.stringify(s),sameState=boardGame===game&&boardStateKey===key;
 const timeline=sameState&&typeof $('board').getCurrentTime==='function'?$('board').getCurrentTime():0;
 boardGame=game;boardStateKey=key;
 let h='<defs><linearGradient id="blackStone"><stop stop-color="#171717"/><stop offset="1" stop-color="#171717"/></linearGradient><linearGradient id="whiteStone"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#ffffff"/></linearGradient><linearGradient id="capy"><stop offset="50%" stop-color="#171717"/><stop offset="50%" stop-color="#ffffff"/></linearGradient></defs>';
 for(let i=0;i<15;i++){h+=`<path d="M40 ${40+i*40}H600 M${40+i*40} 40V600" stroke="#737373" stroke-width="1"/><text x="${40+i*40}" y="22" text-anchor="middle" font-size="11" fill="#5f5f5f">${String.fromCharCode(65+i)}</text><text x="18" y="${44+i*40}" text-anchor="middle" font-size="11" fill="#5f5f5f">${i+1}</text>`;}for(const x of [3,7,11])for(const y of [3,7,11])h+=`<circle cx="${40+x*40}" cy="${40+y*40}" r="3" fill="#606060"/>`;
 if(s.columns.length<225)for(const q of s.columns)h+=`<rect x="${22+q.x*40}" y="${22+q.y*40}" width="36" height="36" rx="9" fill="#171717" fill-opacity=".08" stroke="#171717" stroke-width="2" stroke-dasharray="2 4"/>`;
 h+=discDefs();
 for(const e of s.events){
  if(e.type!=='hole')continue;
  const hole=s.objects.find(o=>o.id===e.object&&o.kind==='hole'&&o.space==='board');
  if(hole)h+=accretionDisc(hole);
 }
 for(const e of s.events){if(e.type==='neutron'&&e.to){const o=s.objects.find(o=>o.id===e.target);if(o)h+=`<path d="M${40+o.x*40} ${40+o.y*40}L${40+e.to.x*40} ${40+e.to.y*40}" stroke="#171717" stroke-width="3" stroke-dasharray="4 3"/><circle cx="${40+e.to.x*40}" cy="${40+e.to.y*40}" r="18" fill="none" stroke="#171717" stroke-dasharray="4 3"/>`;}
 if(['gravity','anti'].includes(e.type)&&!game.zeroGravity())for(const m of game.gravityPlan(e))h+=`<path d="M${40+m.o.x*40} ${40+m.o.y*40}v${e.dy*30}" stroke="#171717" stroke-width="2" stroke-dasharray="3 4"/>`;
 if(e.type==='vortex')h+=`<rect x="${22+e.x*40}" y="${22+e.y*40}" width="76" height="76" rx="10" fill="#818181" fill-opacity=".32" stroke="#666666" stroke-width="2"/><text x="${60+e.x*40}" y="${64+e.y*40}" text-anchor="middle" fill="#4d4d4d" font-size="20">↻</text>`;if(e.type==='hole'){const o=s.objects.find(o=>o.id===e.target);if(o)h+=`<circle cx="${40+o.x*40}" cy="${40+o.y*40}" r="20" fill="none" stroke="#5b5b5b" stroke-width="3" stroke-dasharray="5 3"/>`;}}
 if(center&&selected==='A003')h+=accretionDisc(center,true);
 if(!sameState||!boardMotionMarkup)boardMotionMarkup=s.objects.filter(o=>o.space==='board'&&o.z===0).map(animatedStone).join('');
 if(typeof positionMode==="function"&&positionMode()){const eligible=o=>{const status=positionStatus(o.x,o.y);return status.valid&&!status.unknown;};h+=s.objects.filter(o=>o.space==='board'&&o.z===0&&!eligible(o)).map(animatedStone).join('');h+='<rect id="boardSelectionShade" x="20" y="20" width="600" height="600" fill="var(--accent, #7866c8)" opacity=".08" pointer-events="none"/>';const candidates=s.objects.filter(o=>o.space==='board'&&o.z===0&&eligible(o));
 h+=candidates.map(animatedStone).join('');
 if(!stagedAction&&!(target&&['A016','A014'].includes(selected))&&(s.kingPending.length||['A008','A012','A014','A016','A020','A033','A035','A036','A039','A044','A046','A050','A051','A053','A059','A081','A082','A083','A079'].includes(selected))){
  for(const o of candidates)h+=`<circle class="eligible-stone" cx="${40+o.x*40}" cy="${40+o.y*40}" r="19" fill="none" stroke="#16855c" stroke-width="2" pointer-events="none"/>`;
 }}else h+=boardMotionMarkup;
 for(const o of s.objects.filter(o=>o.space==='air'))h+=airEffect(o);
 for(const o of s.objects.filter(o=>o.space==='board'&&o.z>0).sort((a,b)=>a.z-b.z))h+=raisedStone(o,animatedStone(o));
 h+=stackIndicators(s);
 if(target){const o=s.objects.find(o=>o.id===target);if(o)h+=`<circle cx="${40+game.representativePoint(o).x*40}" cy="${40+game.representativePoint(o).y*40}" r="20" fill="none" stroke="#7b7b7b" stroke-width="3"/>`;}
 cells.forEach(q=>h+=`<g data-whitehole-selection="true" transform="translate(${40+q.x*40} ${40+q.y*40})" pointer-events="none"><circle r="13" fill="#eeeeee" fill-opacity=".9" stroke="#555555" stroke-width="2" stroke-dasharray="3 2"/><path d="M-5 0l3 4 7-8" fill="none" stroke="#555555" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`);
 if(!sameState)boardEffectMarkup=gameEffects();
 h+=boardEffectMarkup;
 const last=s.objects.find(o=>o.id===s.lastPlacementId&&o.space==='board'&&o.kind==='normal'&&!o.role&&!o.king);
 if(last&&game.columnView(last.x,last.y,windowNet()?net.player:s.player).top?.id===last.id){
  h+=`<circle class="last-placement" cx="${40+last.x*40}" cy="${40+last.y*40}" r="5" fill="#ffad42" stroke="#442400" stroke-width="1.5" pointer-events="none"><title>마지막 착수</title></circle>`;
 }
 h+='<g id="abilityPreview" pointer-events="none" aria-hidden="true"></g>';
 for(let y=0;y<15;y++)for(let x=0;x<15;x++)h+=`<rect class="hit" data-x="${x}" data-y="${y}" x="${20+x*40}" y="${20+y*40}" width="40" height="40" rx="0" fill="transparent" tabindex="${x===keyboardPoint.x&&y===keyboardPoint.y?0:-1}" role="button" aria-label="${String.fromCharCode(65+x)}${y+1}"/>`;
 if(sameState)h=h.replaceAll('class="stone-enter"','class="stone-enter" style="animation-delay:-'+Math.max(.26,timeline)+'s"');
 $('board').innerHTML=h.replace(/<(animate(?:Transform|Motion)?|set)\b([^>]*)>/g,(tag,kind,attrs)=>/\bbegin=/.test(attrs)?tag:'<'+kind+attrs.replace(/\/?$/,end=>' begin="0s"'+end)+'>');
 if(typeof $('board').setCurrentTime==='function')$('board').setCurrentTime(timeline);
}
function inspect(x,y){inspectPoint={x,y};const os=game.s.objects.filter(o=>game.footprint(o).some(q=>q.x===x&&q.y===y)).sort((a,b)=>b.z-a.z);$('inspect').innerHTML=`<strong>${coord({x,y})}</strong> · `+(os.length?os.map(o=>`${o.space==='air'?'체공':'z='+o.z} ${o.side===3?'양면':o.side===0?'중립':name(o.side===1?0:1)} ${label(o)||'일반 돌'} <small>(소유 ${name(o.owner)})</small>${o.expires!==undefined?' · '+Math.max(0,o.expires-game.s.turn)+'턴 남음':''}${selected==='A020'&&o.space==='board'&&game.eligibleStone(o)?` <button data-air="${o.id}">이 돌 체공</button>`:''}${selected==='A012'&&o.space==='board'&&o.kind==='giant'&&o.owner===game.s.player?` <button data-split="${o.id}">이 돌 분열</button>`:''}`).join('<br>'):'빈칸')+(game.columnOpen(x,y)?'<p>수직 개방 · 양측 착수 가능</p>':'');}
function handle(x,y){if(windowNet()&&!netCanAct())return;if(game.s.draft||game.s.result!==null)return;const o=game.at(x,y);inspect(x,y);if(game.s.kingPending.length){const p=game.s.kingPending[0];if(windowNet()){sendNet({type:"king",target:o?.id});return;}const r=game.setKing(p,o?.id);message=r.ok?'':r.error;render();return;}
 if(selected==='A003'){center={x,y};message='선택한 5×5의 빈칸에 무작위로 방출합니다.';render();return;}
 if(selected==='A014'){if(!target){if(game.pushable(o)){target=o.id;message='강조된 목적지를 선택하세요. 대왕 돌은 왼쪽 위 기준점이 이동합니다.';}}else{execute({type:'card',id:selected,target,x,y});return;}render();return;}
 if(['A004','A005','A031','A095','A030'].includes(selected))return;
 if(selected){execute({type:'card',id:selected,x,y,target:o?.id});return;}
 if(target){execute({type:'move',target,x,y});return;}
 if(o?.role&&o.owner===game.s.player){target=o.id;message='행마할 목적지를 선택하세요.';render();return;}
 execute({type:'place',x,y});
}
let resultGame=null,resultAnnounced=null;
// Use the SVG clock so delayed impacts and chained moves finish before a dialog opens.
let pendingBoardDialog=null;
function waitForBoardDialog(show){
 const svg=$('board');
 if(reducedEffects()||!svg.getCurrentTime||!svg.querySelectorAll)return false;
 let end=0;
 for(const fx of svg.querySelectorAll('animate,animateTransform,animateMotion')){
  if(fx.getAttribute('repeatCount')==='indefinite')continue;
  const start=parseFloat(fx.getAttribute('begin')||'0');
  const duration=parseFloat(fx.getAttribute('dur'));
  if(Number.isFinite(start+duration))end=Math.max(end,start+duration);
 }
 if(end<=svg.getCurrentTime())return false;
 const request={game,state:game.s};
 pendingBoardDialog=request;
 function check(){
  if(pendingBoardDialog!==request)return;
  if(game!==request.game||game.s!==request.state){pendingBoardDialog=null;return;}
  if(svg.getCurrentTime()<end&&!reducedEffects()){requestAnimationFrame(check);return;}
  pendingBoardDialog=null;
  show();
 }
 requestAnimationFrame(check);
 return true;
}
function resultModal(){
 const s=game.s,dialog=$('resultDialog');
 if(resultGame!==game){if(dialog.open&&typeof dialog.close==='function')dialog.close();resultGame=game;resultAnnounced=null;}
 if(s.result===null){resultAnnounced=null;if(dialog.open&&typeof dialog.close==='function')dialog.close();return;}
 if(resultAnnounced===s.result)return;
 if(waitForBoardDialog(resultModal))return;
 resultAnnounced=s.result;
 const draw=s.result==='draw';
 $('resultTitle').textContent=draw?'무승부':`${name(s.result)} 승리!`;
 $('resultDescription').textContent=draw?'승부가 나지 않아 대국을 종료합니다.':`${s.result+1}P · ${name(s.result)}이 승리했습니다.`;
 $('resultMark').textContent=draw?'◐':s.result===0?'●':'○';
 $('resultSides').innerHTML=[0,1].map(p=>`<div class="result-side ${!draw&&s.result===p?'winner':''}"><span class="stone-token ${p===1?'white':''}" aria-hidden="true"></span><span>${p+1}P · ${name(p)}</span><strong>${draw?'무승부':s.result===p?'승리':'패배'}</strong></div>`).join('');
 if($('helpDialog').open&&typeof $('helpDialog').close==='function')$('helpDialog').close();
 if(typeof dialog.showModal==='function'&&!dialog.open){
  dialog.showModal();
  if(dialog.scrollTop>0){
   const title=$('resultTitle');
   title.tabIndex=-1;
   title.focus?.({preventScroll:true});
   dialog.scrollTop=0;
  }
 }
}
function render(){const s=game.s;pendingBoardDialog=null;board();
 const rebellion=s.ruleset==='rebellion';
 const progress=p=>rebellion?'반란 오목 · 상대의 유효 공격 시 선택':lab&&s.counts[p]<0?'증강 선택 대기':`다음 증강 선택 · ${s.counts[p]} / 3`;
 $('players').innerHTML=[0,1].map(p=>`<div class="player ${s.result===null&&s.player===p?'active':''}" title="${progress(p)}" aria-current="${s.result===null&&s.player===p}"><span class="stone-token ${p===1?'white':''}" aria-hidden="true"></span><div><strong>${p+1}P · ${name(p)}</strong><span class="draft-meter" role="img" aria-label="${progress(p)}">${rebellion?'반란':[1,2,3].map(n=>`<i class="${s.counts[p]>=n?'filled':''}"></i>`).join('')}</span></div></div>`).join('');$('turn').textContent=s.result!==null?(s.result==='draw'?'무승부':`${name(s.result)} 승리`):s.kingPending.length?name(s.kingPending[0])+' · 킹 선택':`${windowNet()?(net.player===s.player?'내 차례 · ':'상대 차례 · '):''}${name(s.player)}의 차례 · ${s.turn}턴${lab?'\n테스트':''}`;$('goal').textContent=s.six?'6목':'5목';$('draftProgress').textContent=rebellion?progress(0):`다음 증강 선택 · 흑 ${s.counts[0]}/3 · 백 ${s.counts[1]}/3`;
 $('notice').textContent=s.result!==null?'대국이 끝났습니다. 기록을 저장하거나 새 대국을 시작하세요.':s.kingPending.length?`${name(s.kingPending[0])}: 킹으로 지정할 자기 일반 돌을 선택하세요. 킹을 잃으면 내 체스 기물이 모두 이동 능력을 잃습니다.`:message||(!selected&&!target&&s.ghost?.[s.player]?'기존 돌 옆(대각선 포함)에 상대 색으로 놓으세요. 인접 칸이 없으면 자유롭게 놓으세요.':selected?`${card(selected).name} · ${card(selected).description}`:'');
 $('ruleStrip').innerHTML=`<span class="rule-pill ${s.six?'changed':''}">평면 ${s.six?'6':'5'}목 승리</span><span class="rule-pill">수직${s.columns.length===225?"·입체 사선":""} 5목 승리</span>`;
 if(s.forcedPlacement){const {kind,left}=s.forcedPlacement;$('ruleStrip').innerHTML+='<span class="rule-pill changed">'+(kind==='ice'?'드라이아이스':'무생물')+' 착수 · 흑 '+left[0]+'회 / 백 '+left[1]+'회 남음</span>';}
 const handPlayer=windowNet()?net.player:s.player;$('handOwner').textContent=(s.ruleset==='leaky'?'인스턴트 증강 · ':s.life?'시한부 · ':'')+name(handPlayer)+' · '+s.hands[handPlayer].length+'장';const ids=[...new Set(s.hands[handPlayer])];$('hand').innerHTML=ids.length?ids.map(id=>`<button class="card ${card(id).upgrade?'upgrade-card':''} ${selected===id?'selected':''}" data-card="${id}" aria-pressed="${selected===id}" ${cardBlocked(id)?`disabled aria-disabled="true" title="${esc(cardBlocked(id))}"`: ''}>${cardArt(id)}${tierLabel(id,handPlayer)}<strong>${s.hidden?.[handPlayer]?.includes(id)?`<span class="private-mark">은닉 ×${s.hidden[handPlayer].filter(t=>t===id).length}</span>`:""}${card(id).name}${s.hands[handPlayer].filter(x=>x===id).length>1?' ×'+s.hands[handPlayer].filter(x=>x===id).length:''}${handTurnLabel(id)}</strong><small>${cardDescriptionHTML(card(id).description)}</small>${cardMeta(id,true)}${cardBlocked(id)?`<span class="card-unavailable">${esc(cardBlocked(id))}</span>`:''}</button>`).join(''):'';
 const opponent=1-handPlayer,publicHand=windowNet()?(s.publicHands?.[opponent]||[]):game.visibleHand(opponent),publicIds=[...new Set(publicHand.filter(Boolean))],hiddenCount=publicHand.filter(id=>id===null).length;
 $('opponentHandCount').textContent=name(opponent)+' · '+publicHand.length+'장';
 const copies=n=>n>1?'<b>×'+n+'</b>':'';
 $('opponentHand').innerHTML=publicIds.map(id=>'<div class="opponent-card" data-glossary-card="'+id+'" tabindex="0"><span>'+esc(originalCard(id).name)+'</span>'+tierLabel(id,opponent)+copies(publicHand.filter(c=>c===id).length)+'</div>').join('')+(hiddenCount?'<div class="opponent-card concealed"><span>비공개 증강</span>'+copies(hiddenCount)+'</div>':'')||(windowNet()&&!s.publicHands?'<p class="muted">서버 업데이트 후 표시됩니다.</p>':'');
 const ongoing=[];
 const title=s.six?'증강 육목':'증강 오목';
 $('homeButton').querySelector('strong').textContent=title;
 $('homeButton').setAttribute('aria-label',title+' 홈으로 가기');
 if(s.six)ongoing.push('육목 · 대국 종료까지');
 if(s.columns.length===225)ongoing.push('3차원 오목 · 판 전체');
 if(s.go)ongoing.push('바둑 · 대국 종료까지');
 if(s.ghost)ongoing.push('색 반전 · 흑 '+s.ghost[0]+' / 백 '+s.ghost[1]);
 if(s.blind?.[handPlayer])ongoing.push('시야 제한 '+s.blind[handPlayer].remaining+'차례');
 const parasites=[0,1].map(i=>game.visibleParasite(i,handPlayer));
 if(parasites.some(Boolean))ongoing.push('기생수 · 흑 '+parasites[0]+' / 백 '+parasites[1]);
 const privateParasites=s.hidden?.[handPlayer]?.filter(id=>id==='A017').length;if(s.ruleset==='leaky'&&privateParasites)ongoing.push('내 은닉 · 기생수 ×'+privateParasites);
 $('passive').innerHTML=ongoing.map(t=>'<span class="effect-pill">'+esc(t)+'</span>').join('');
 $('events').innerHTML=(game.zeroGravity()?'<div class="event"><strong>무중력</strong>'+ (s.zeroGravityUntil!==undefined?' · '+Math.max(0,s.zeroGravityUntil-s.turn)+'턴 남음':'')+'<br>인력·흡수·화이트홀 중단 · 회차는 진행</div>':'')+s.events.map(e=>{const o=s.objects.find(o=>o.id===e.object),t=s.objects.find(o=>o.id===e.target);const title={vortex:'↻ 회오리',hole:'◎ 블랙홀',bomb:'✦ 폭탄',air:'◌ 착지',neutron:'✳ 중성자별',gravity:'↓ 중력',anti:'↑ 반중력',kidney:'▣ 요로결석',snake:'➜ 스네이크',magnet:'∩ 자석'}[e.type]||e.type;let detail=e.remaining!==undefined?e.remaining+'회 남음':'';if(e.type==='vortex')detail+='<br>'+game.rotationPlan(e).map(m=>coord(m.o)+' → '+coord(m)+(m.allowed?'':' 막힘')).join('<br>');else if(e.type==='neutron'||e.type==='magnet')detail+='<br>'+(t&&e.to?coord(t)+' → '+coord(e.to):'예고 대상 없음');else if(e.type==='hole')detail+='<br>'+(t?coord(t):'예고 대상 없음');else if(e.type==='air')detail+='<br>'+(o?coord(o):'');else if(['gravity','anti'].includes(e.type))detail+='<br>'+(e.type==='gravity'?'아래':'위')+' 방향 · 행마 돌만 이동'+(e.reapplied?'<br>재적용 · 새 유효 돌은 끝까지 이동':'');return '<div class="event"><strong>'+(e.type==='bomb'&&o&&!s.blind[windowNet()?net.player:s.player]?coord(o)+' · ':'')+title+'</strong> <span class="event-time">'+Math.max(0,e.due-s.turn)+'턴 뒤</span><br>'+detail+'</div>';}).join('')+[...s.objects,...s.queue].filter(o=>o.expires!==undefined).map(o=>'<div class="event">❄ 드라이아이스 · '+(o.space==='queue'?'버린 돌 더미':coord(o))+' · '+Math.max(0,o.expires-s.turn)+'턴 남음</div>').join('')+(s.ghost?'<div class="event">유체이탈 · 다음 착수 반전 '+[0,1].filter(p=>s.ghost[p]).map(name).join(' · ')+'</div>':'');if(s.gravityEntry&&s.turn<s.gravityEntry.until)$('events').innerHTML+='<div class="event"><strong>'+(s.gravityEntry.type==='gravity'?'신규 돌 추락':'신규 돌 부상')+'</strong> · '+(s.gravityEntry.until-s.turn)+'턴 남음'+(game.zeroGravity()?' · 무중력으로 정지':'')+'</div>';
 $('queueCount').textContent=`${s.queue.length}개`;$('queue').innerHTML=s.queue.length?s.queue.map((o,i)=>queueStone(o,i)).join(''):'';
 $('log').innerHTML=s.log.slice(-35).reverse().map(l=>`<div><span class="muted">T${l.turn}</span> ${esc(displayLog(l.text))}</div>`).join('');
 $('actionbar').innerHTML=s.result!==null?'':(selected||target?'<button id="cancel">선택 취소</button>':'')+(['A030','A004','A005','A031','A095'].includes(selected)?'<div class="field-action"><button id="activate" class="primary field-activate">'+esc(card(selected).name)+' 실행</button></div>':'')+(selected==='A003'&&center?`<button id="release" class="primary" ${game.whiteSites(center).length?'':'disabled'}>${Math.min(game.whiteCount(),game.whiteSites(center).length)}개 방출</button>`:'');
 $('stats').innerHTML='<table><thead><tr><th>카드</th><th>후보 등장</th><th>선택</th><th>사용 / 발동</th></tr></thead><tbody>'+CARDS.map(c=>`<tr><td>${c.name}</td><td>${s.stats[c.id].offered}</td><td>${s.stats[c.id].selected}</td><td>${s.stats[c.id].used}</td></tr>`).join('')+'</tbody></table>';
 if(inspectPoint)inspect(inspectPoint.x,inspectPoint.y);paintPreview();draft();resultModal();
}
function draft(){if(windowNet()){netDraft();return;}const d=game.s.draft;$('overlay').hidden=!d;if(!d)return;const p=d.chosen[0]===null?0:1;$('dialogTitle').textContent=`${game.s.life?"시한부 · ":""}${name(p)}의 증강 선택`;$('reveal').hidden=revealed;$('dialogCards').innerHTML=revealed?d.offers[p].map(id=>draftCard(id,p)).join(''):'';}
document.addEventListener('click',e=>{const hit=e.target.closest('[data-x]');if(hit){const x=+hit.dataset.x,y=+hit.dataset.y;if(inputType==='touch'&&!['A010','A011','A018'].includes(selected)&&(selected||target)&&(!touchPoint||touchPoint.x!==x||touchPoint.y!==y)){touchPoint={x,y};updatePreview(x,y);return;}touchPoint=null;return handle(x,y);}const c=e.target.closest('[data-card]');if(c){if(cardBlocked(c.dataset.card))return;resetInput();selected=c.dataset.card;render();return;}const choice=e.target.closest('[data-choice]');if(choice){if(windowNet()){sendNet({type:"choose",id:choice.dataset.choice});return;}game.choose(+choice.dataset.player,choice.dataset.choice);revealed=false;render();return;}const split=e.target.closest('[data-split]');if(split)return execute({type:'card',id:'A012',target:+split.dataset.split});const air=e.target.closest('[data-air]');if(air)return execute({type:'card',id:'A020',target:+air.dataset.air});if(e.target.id==='cancel')cancelSelection();if(e.target.id==='activate'&&selected)execute({type:'card',id:selected});if(e.target.id==='release')execute({type:'card',id:'A003',...center});});
 $('board').addEventListener('pointerover',e=>{if(e.target.dataset.x!==undefined)updatePreview(+e.target.dataset.x,+e.target.dataset.y);});$('board').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.x!==undefined){e.preventDefault();touchPoint=null;inputType='keyboard';const raw={x:+e.target.dataset.x,y:+e.target.dataset.y};if(typeof inspectionMode!=='undefined'&&inspectionMode)inspect(raw.x,raw.y);else{const q=typeof placementPoint==='function'?placementPoint(raw):raw;handle(q.x,q.y);}}});
 $('board').addEventListener('pointerdown',e=>{inputType=e.pointerType||'mouse';});
 $('board').addEventListener('pointerleave',()=>{if(inputType!=='touch'){hoverPoint=null;paintPreview();}});
 function rememberBoardCell(x,y){keyboardPoint={x,y};for(const cell of $('board').querySelectorAll?.('.hit')||[])cell.setAttribute('tabindex',+cell.dataset.x===x&&+cell.dataset.y===y?'0':'-1');}
 $('board').addEventListener('focusin',e=>{if(e.target.dataset.x!==undefined){rememberBoardCell(+e.target.dataset.x,+e.target.dataset.y);updatePreview(+e.target.dataset.x,+e.target.dataset.y);}});
 $('board').addEventListener('keydown',e=>{const hit=e.target.closest?.('.hit');if(!hit)return;let x=+hit.dataset.x,y=+hit.dataset.y;const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta){x+=delta[0];y+=delta[1];}else if(e.key==='Home'){x=0;if(e.ctrlKey)y=0;}else if(e.key==='End'){x=14;if(e.ctrlKey)y=14;}else return;e.preventDefault();x=Math.max(0,Math.min(14,x));y=Math.max(0,Math.min(14,y));inputType='keyboard';rememberBoardCell(x,y);$('board').querySelector?.('.hit[data-x="'+x+'"][data-y="'+y+'"]')?.focus({preventScroll:true});});
 function cancelSelection(){
  const id=selected;
  resetInput();render();
  if(id)document.querySelector?.(`#hand [data-card="${id}"]`)?.focus?.({preventScroll:true});
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('helpDialog').open&&!game.s.draft){cancelSelection();}});
 $('reveal').onclick=()=>{revealed=true;draft();};$('new').onclick=()=>{if(windowNet()){sendNet({type:'rematch'});return;}game=new Game().configure(game.s.ruleset||"classic",true);game.startDraft({opening:true});revealed=false;lab=false;resetInput();render();};
 $('export').onclick=()=>{const blob=new Blob([JSON.stringify({mode:lab?'sandbox':'match',exportedAt:new Date().toISOString(),state:game.s},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='augmented-gomoku-match.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 $('lab').onclick=()=>{if(windowNet())return;if($('helpDialog').open)closeHelp();game=new Game(20261111);lab=true;for(const [x,y,p] of [[5,5,0],[6,5,1],[5,6,1],[6,6,0],[8,7,0],[9,7,1],[7,9,0],[8,9,1]])game.stone(x,y,p);for(let p=0;p<2;p++)for(const c of CARDS)game.grant(c.id,p);game.log('테스트 배치 · 모든 카드 지급 (정규 획득 통계 제외)');resetInput();render();};
$('resultNew').onclick=()=>{if(game.s.result!==null)$('new').onclick();};
$('resultBoard').onclick=()=>{if($('resultDialog').open)$('resultDialog').close();};
$('resultExport').onclick=()=>$('export').onclick();
render();

// Native modal dialog provides focus trapping and restores focus when closed.
function openHelp(){
 const dialog=$('helpDialog');
 if(dialog.open)return;
 const mode=game.s.ruleset;
 $('draftInterval').hidden=mode==='rebellion';
 for(const rule of dialog.querySelectorAll('[data-rule]'))rule.open=rule.dataset.rule===mode;
 $('helpTitle').textContent=(Gomoku.rulesets[mode]||'기본')+' · 대국 안내';
 dialog.showModal();
 dialog.scrollTop=0;
}
function rememberHelp(){helpSeen=true;try{localStorage.setItem('gomoku-help-seen-v1','1');}catch{}}
function closeHelp(){rememberHelp();$('helpDialog').close();}
$('help').onclick=openHelp;$('helpClose').onclick=closeHelp;$('helpStart').onclick=closeHelp;
$('helpDialog').addEventListener('cancel',rememberHelp);
let helpSeen=false;try{helpSeen=localStorage.getItem('gomoku-help-seen-v1')==='1';}catch{}
if(!helpSeen&&typeof window==='undefined'&&typeof $('helpDialog').showModal==='function')openHelp();

var net=null;
function windowNet(){return !!net;}
function netCanAct(){return net&&net.ready&&!net.busy&&net.connected&&(game.s.kingPending.length?game.s.kingPending[0]===net.player:game.s.player===net.player);}

