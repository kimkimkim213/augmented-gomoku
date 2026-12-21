(function(){
'use strict';
// 공통 용어는 도움말에만 두고 카드에는 본문에 적힌 전용 용어만 표시합니다.
const terms=[
 ['버린 돌 더미','두 사람이 함께 쓰는 보관 장소입니다. 흡수되거나 잡힌 돌 등이 순서대로 쌓입니다.'],
 ['일반 돌','기물이나 특수 돌로 바뀌지 않은 기본 흑돌 또는 백돌입니다.'],
 ['착수','판에 돌을 새로 놓는 행동입니다. 기물을 옮기는 행동과 구분합니다.'],
 ['턴','한 사람이 행동을 마칠 때마다 1턴이 지납니다. 두 사람이 한 번씩 두면 2턴입니다.'],
 ['차례','특정 플레이어가 행동할 기회입니다. 내 2차례는 내가 두 번 행동할 때까지입니다.'],
 ['손패','내가 획득해 아직 사용하지 않은 카드입니다.'],
 ['강화','이미 가진 카드 한 장에 추가 효과가 붙습니다. 강화 자체는 차례를 쓰지 않습니다.'],
 ['은닉권','다음 증강 선택부터 쓸 수 있습니다. 고른 카드의 이름을 사용할 때까지 상대에게 숨깁니다.'],
 ['진영','승리 판정에서 어느 색으로 세는지를 뜻합니다. 돌을 놓은 사람과 다를 수 있습니다.'],
 ['소유자','돌의 주인입니다. 돌 색이 바뀌어도 주인은 그대로일 수 있습니다.'],
 ['지상','판에 직접 닿는 맨 아래층입니다. 위에 쌓이거나 떠 있는 돌은 제외합니다.'],
 ['체공','돌이 떠 있는 동안 아래 칸은 비어 있습니다. 시간이 끝나면 원래 자리로 내려옵니다.'],
 ['평면','같은 높이에서 가로, 세로, 대각선으로 이어지는 방향입니다.'],
 ['수직','한 교차점에서 아래부터 위로 돌을 쌓는 방향입니다.'],
 ['대규모 돌','여러 칸을 차지하지만 한 덩어리로 움직이는 돌입니다.'],
 ['라인 클리어','테트리스 블록이 포함된 가로 한 줄을 같은 높이에서 모두 채우면 색과 관계없이 그 줄을 지웁니다.'],
 ['상하좌우','대각선을 뺀 위, 아래, 왼쪽, 오른쪽 네 방향입니다.'],
 ['주변 여덟 칸','중심을 빼고 상하좌우와 대각선으로 바로 붙어 있는 칸입니다.'],
 ['2×2','가로 두 칸과 세로 두 칸을 묶은 네 자리입니다.'],
 ['3×3','중심 한 칸과 그 주위를 둘러싼 여덟 칸입니다.'],
 ['5×5 테두리','중심에서 두 칸 떨어진 사각형의 가장자리 16칸입니다.'],
 ['기물','나이트, 룩, 비숍처럼 정해진 길로 직접 옮길 수 있는 돌입니다.'],
 ['킹','지켜야 하는 내 돌입니다. 잃으면 내 체스 기물이 이동 능력을 잃습니다.'],
 ['대칭','두 돌의 가운데를 거울로 봅니다. 좌우로 마주 보면 한 돌이 왼쪽으로 갈 때 다른 돌은 오른쪽으로 갑니다.'],
 ['돌 연결','공생이나 거울로 짝지은 돌은 하나가 움직일 때 다른 하나도 함께 움직입니다.'],
 ['카피바라','흑과 백 모두 자기 돌로 셉니다. 놓은 사람만 상하좌우로 한 칸씩 옮길 수 있습니다.'],
 ['스네이크','정한 방향으로 한 칸씩 움직이며 흑백 일반 돌과 카피바라를 먹고 자랍니다.'],
 ['무중력','중력과 반중력이 겹친 상태입니다. 화이트홀로 돌을 꺼낼 수 없습니다.'],
 ['기생수','일반 돌을 직접 놓으면 빈자리에 내 색 돌을 하나 더 놓는 효과입니다.'],
 ['요로결석','버린 돌 더미에 무생물 돌을 두 번 추가하는 증강입니다.'],
 ['드라이아이스','양쪽 모두 오목에 쓸 수 없는 임시 장애물입니다. 5턴 뒤에 사라집니다.'],
 ['석화','돌을 일정 시간 오목에 쓸 수 없는 무생물로 바꾸는 효과입니다.'],
 ['공생','두 돌이 같은 방향으로 같은 거리만큼 움직입니다. 상대 돌과 연결하면 다음 내 턴부터 함께 움직입니다.'],
 ['불발탄','폭발을 막아 무생물로 바꾼 폭탄입니다.'],
 ['이동 저항','다른 효과가 돌을 밀거나 당기기 위해 필요한 최소 힘입니다.'],
 ['무생물','자리를 차지해 다른 돌을 막지만 흑과 백 어느 쪽의 오목에도 세지 않습니다.'],
 ['방출','버린 돌 더미의 돌을 다시 판에 놓는 효과입니다.'],
 ['흡수','블랙홀이 돌 하나를 삭제합니다. 상대의 화이트홀 방출 수량이 1개 늘어납니다.'],
 ['무작위','정해진 후보 중 게임이 하나를 고릅니다. 직접 고를 수 없습니다.'],
 ['포획','바둑 효과로 같은 색 돌 무리의 상하좌우 빈칸이 모두 막히면 그 무리를 잡습니다.',['빈틈','돌 무리']],
 ['전송','입구를 통해 다른 위치로 이동합니다. 텔레포트는 단방향이고 포탈은 양방향입니다.',['출발지','출구']],
 ['충돌','알까기로 움직이는 돌이 다른 돌에 부딪혀 힘을 전달하는 일입니다.',['튕겨']],
 ['제거','판에서 돌이 사라지는 일입니다. 보험이 있으면 한 번 막을 수 있습니다.'],
 ['행동','한 차례에 하는 착수, 증강 사용, 기물 이동 등을 뜻합니다.'],
 ['설치','효과를 낼 위치를 판에 정하는 일입니다. 실제 발동은 나중일 수도 있습니다.'],
 ['일반 착수','증강을 쓰지 않고 기본 돌 한 개를 직접 놓는 행동입니다.'],
 ['수명','효과가 사라지거나 돌이 원래 상태로 돌아갈 때까지 남은 시간입니다.'],
 ['직접 이동','자기 차례에 돌과 목적지를 골라 옮기는 행동입니다.'],
 ['빈칸','해당 높이에 다른 돌이 차지하고 있지 않은 자리입니다.'],
 ['대왕 돌','2×2를 차지하지만 오목을 셀 때는 한 돌입니다.'],
 ['버섯 돌','위나 아래로 자라 두 칸을 차지합니다. 오목을 셀 때는 한 돌입니다.'],
 ['변온동물','주변 여덟 칸에서 가장 많은 색을 따릅니다. 놓은 사람만 직접 한 칸씩 움직일 수 있습니다.'],
 ['화이트홀','상대가 블랙홀을 설치하면 받습니다. 흡수한 수만큼 5×5 빈칸에 무생물·드라이아이스·카피바라·불발탄·변온동물을 무작위로 놓습니다. 빈칸이 부족하면 카드와 남은 수량을 보존합니다.'],
 ['거울','같은 행 또는 열의 두 돌이 대칭으로 움직입니다. 상대 돌과 연결하면 다음 내 턴부터 함께 움직입니다.'],
 ['이동 제한','돌을 옮겨 평면에 새로운 쌍삼(33), 34, 쌍사(44), 열린 4 또는 승리 줄을 만들 수 없습니다. 일반 착수와 당구 발사는 예외입니다. 당구 정밀 이동에는 적용됩니다.'],
 ['블랙홀','설치 즉시, 이후 매 턴 주변 3×3에서 돌 하나를 삭제합니다. 대상이 없으면 사라집니다.'],
 ['중성자별','5×5 테두리에서 돌을 하나씩 안쪽 3×3으로 당깁니다. 설치 즉시, 2턴 뒤, 3턴 뒤에 한 번씩 시도합니다.'],
 ['테트리스','네 칸짜리 블록입니다. 네 칸을 모두 합쳐 한 돌로 취급합니다.'],
 ['나이트','가로로 2칸, 세로로 1칸 또는 그 반대로 움직입니다. 다른 돌을 뛰어넘을 수 있고 빈칸에만 도착합니다. 이동은 1턴을 씁니다.'],
 ['룩','상하좌우 한 방향으로 최대 8칸 이동합니다. 다른 돌을 넘지 못하며 빈칸에만 도착합니다. 이동은 1턴을 씁니다.'],
 ['비숍','대각선 한 방향으로 최대 8칸 이동합니다. 다른 돌을 넘지 못하며 빈칸에만 도착합니다. 이동은 1턴을 씁니다.'],
 ['리롤권','증강을 고르기 전에 ‘다시 뽑기’를 누르면 내 후보를 한 번 새로 뽑습니다. 새 후보가 부족하면 기존 후보 일부가 남습니다.'],
 ['폭탄','설치 3턴 뒤에 터져 중심과 상하좌우 한 칸씩에 피해를 줍니다.'],
 ['결합 폭탄','설치하는 즉시 터져 중심과 상하좌우 한 칸씩에 피해를 줍니다.'],
 ['적색거성','중심을 포함한 3×3이 폭발합니다. 폭발 후 블랙홀이나 중성자별 중 하나를 고릅니다.'],
 ['자석','설치 즉시, 이후 매 턴 상하좌우 두 칸 안에서 움직일 수 있는 가장 가까운 돌 하나를 한 칸 당깁니다.'],
 ['지뢰','돌이 닿으면 즉시 터져 그 돌과 상하좌우 한 칸씩에 피해를 줍니다.'],
 ['반자성체','다른 효과로 밀거나 당길 수 없는 돌입니다. 직접 움직이는 능력은 유지합니다.'],
 ['보험','돌이 제거되는 것을 한 번 막고 사라집니다.'],
 ['얽힘','공생처럼 함께 움직이고 돌의 종류, 색, 상태, 남은 수명도 공유합니다. 상대 돌과 연결하면 이동만 다음 내 턴부터 연동됩니다. 제거 여부는 각 돌마다 따로 판정합니다.'],
 ['텔레포트','출발지에 놓거나 옮긴 돌을 도착지로 보냅니다. 한 방향으로만 작동하며 전송에 성공하면 사라집니다.'],
 ['포탈','정해진 방향으로 경계를 통과한 돌이 반대편 출구로 나옵니다. 6턴 동안 양방향으로 쓸 수 있습니다.'],
 ['알까기','내 돌을 끌었다 놓아 다른 돌을 밀어냅니다. 판 밖으로 나간 돌은 사라집니다.'],
 ['당구','강화된 알까기입니다. 다른 돌을 2~3개 옮기거나 떨어뜨리면 쏜 돌을 최대 1칸, 4개 이상이면 최대 2칸 더 움직일 수 있습니다. 발사로 승리할 수 있습니다. 정밀 이동에는 이동 제한이 적용됩니다.'],
];
const inlineNames=new Set(['버린 돌 더미','은닉권','체공','라인 클리어','카피바라','스네이크','무중력','기생수','요로결석','드라이아이스','석화','공생','불발탄','이동 저항','무생물','대왕 돌','버섯 돌','변온동물','블랙홀','화이트홀','거울','이동 제한','중성자별','테트리스','기물','킹','나이트','룩','비숍','리롤권','폭탄','결합 폭탄','적색거성','자석','지뢰','반자성체','보험','얽힘','텔레포트','포탈','알까기','당구']);
const inlineTerms=new Map(terms.filter(([name])=>inlineNames.has(name)).map(row=>[row[0],row]));
const pattern=new RegExp([...inlineTerms.keys()].sort((a,b)=>b.length-a.length).join('|'),'g');
function highlight(text,escapeHTML){
 return escapeHTML(text).replace(pattern,'<b class="card-term">$&</b>');
}
function matches(c){
 return [...new Set((c.description||'').match(pattern))].map(name=>inlineTerms.get(name));
}
if(typeof module!=='undefined'){module.exports={terms,matches,highlight};return;}
const meaningOf=key=>terms.find(([name])=>name===key)?.[1];
globalThis.stoneTerm=key=>{
 const meaning=meaningOf(key);
 return meaning?key+' · '+meaning:null;
};
const stoneDetails=new Map([
 ['버섯 돌','세로 두 칸을 차지하는 한 돌입니다. 분열하면 일반 돌 1개가 남습니다.'],
 ['불발탄','생명 부여로 다시 작동시키면 3턴 뒤 폭발합니다.']
]);
globalThis.cardTermHTML=text=>highlight(text,esc);
const rows=list=>list.map(([term,meaning])=>'<dt>'+esc(term)+'</dt><dd>'+esc(meaning)+'</dd>').join('');
function termNotes(title,list){
 return list.length?'<div class="term-notes"><strong class="term-title">'+esc(title)+'</strong><dl>'+rows(list)+'</dl></div>':'';
}
globalThis.stoneTermNotes=keys=>{
 const list=[];
 for(const key of keys){
  const meaning=stoneDetails.get(key)||meaningOf(key);
  if(meaning)list.push([key,meaning]);
 }
 return termNotes('용어 해설',list);
};
document.querySelector('#termBook dl').innerHTML=rows([...terms].sort(([a],[b])=>a.localeCompare(b,'ko')));
const panel=document.createElement('aside');
panel.id='termTip';panel.setAttribute('role','tooltip');panel.setAttribute('popover','manual');
const selector='[data-card],[data-choice],[data-glossary-card]';
let active=null;
function hide(){
 if(!active)return;
 active.removeAttribute('aria-describedby');
 active=null;panel.remove();
}
function show(e){
 const el=e.target.closest?.(selector);
 if(!el||e.pointerType==='touch')return;
 if(el.dataset.choice&&window.matchMedia?.('(max-width:540px)').matches){
  if(e.type==='pointerover'||e.type==='focusin'&&!el.matches(':focus-visible'))return;
  if(e.type==='pointermove'&&!e.target.closest('.card-term')){
   if(active===el&&!el.matches(':focus-visible'))hide();
   return;
  }
 }
 if(active===el)return;
 hide();
 const id=el.dataset.card||el.dataset.choice||el.dataset.glossaryCard;
 const opponent=!!el.dataset.glossaryCard;
 const c=opponent?originalCard(id):card(id);if(!c?.name)return;
 const list=matches(c);
 if(!opponent&&!list.length)return;
 active=el;
 const explanation=termNotes(c.name+' · 용어 해설',list);
 panel.className=opponent?'opponent-preview':'';
 panel.innerHTML=(opponent?opponentCardFace(id,c):'')+explanation;
 (el.closest('dialog')||document.body).append(panel);
 panel.showPopover?.();
 el.setAttribute('aria-describedby',panel.id);
 const r=el.getBoundingClientRect(),gap=10,w=innerWidth,h=innerHeight;
 const left=r.left-gap*2,right=w-r.right-gap*2,room=Math.max(left,right);
 const beside=room>=210;
 const available=beside?room:w-2*gap;
 const wide=opponent&&list.length&&available>=460;
 if(wide)panel.className+=' side-by-side';
 panel.style.width=Math.min(wide?530:opponent&&!list.length?220:290,available)+'px';
 const x=beside?(right>=left?r.right+gap:r.left-gap-panel.offsetWidth):r.left;
 const y=beside?r.top:(h-r.bottom>=r.top?r.bottom+gap:r.top-gap-panel.offsetHeight);
 panel.style.left=Math.max(gap,Math.min(x,w-panel.offsetWidth-gap))+'px';
 panel.style.top=Math.max(gap,Math.min(y,h-panel.offsetHeight-gap))+'px';
}
document.addEventListener('pointerover',show,true);
document.addEventListener('pointermove',e=>{
 if(e.target.closest?.('[data-choice]')&&window.matchMedia?.('(max-width:540px)').matches)show(e);
},true);
document.addEventListener('focusin',show,true);
for(const type of ['pointerout','focusout'])document.addEventListener(type,e=>{
 if(active?.contains(e.target)&&!active.contains(e.relatedTarget))hide();
},true);
for(const type of ['scroll','pointerdown','close'])document.addEventListener(type,hide,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();},true);
window.addEventListener('resize',hide);
window.addEventListener('blur',hide);
new MutationObserver(()=>{if(active&&!active.isConnected)hide();}).observe(document.body,{childList:true,subtree:true});
})();
