const test=require('node:test'),assert=require('node:assert/strict');
const {Game,CARDS}=require('../engine.js');
const timed=()=>new Game(73).configure('timed',true);
function draft(g,a,b){
 g.startDraft({opening:true});
 g.s.draft.offers=[[a],[b]];
 assert.ok(g.choose(1,b).ok);
 assert.ok(g.choose(0,a).ok);
}
test('모드별 후보와 등급',()=>{
 const g=timed(),peer=new Game().configure('classic',false);
 assert.ok(CARDS.every(c=>c.weight>0&&c.life>=3));
 for(const id of ['A022','A023']){
  assert.equal(g.available(id),false);
  assert.equal(peer.available(id),true);
 }
 peer.grant('A010',0);g.grant('A010',0);
 assert.equal(peer.available('A100',0),false);
 assert.equal(g.available('A100',0),true);
 assert.equal(g.available('A101',1),true);
 assert.equal(g.available('A101',0),false);
});
test('자기 차례에만 감소, 세 번째 차례 뒤 만료 후 새 손패 지급',()=>{
 const g=timed();g.grant('A011');g.grant('A010',1);
 for(let x=0;x<6;x++){
  assert.ok(g.act({type:'place',x,y:7}).ok);
  if(!x)assert.deepEqual(g.s.life,[{A011:2},{A010:3}]);
 }
 assert.deepEqual(g.s.hands,[[],[]]);assert.deepEqual(g.s.shapes[0],[]);
 for(const p of [0,1])assert.ok(g.choose(p,g.s.draft.offers[p][0]).ok);
 for(const p of [0,1])for(const id of g.s.hands[p])assert.equal(g.s.life[p][id],CARDS.find(c=>c.id===id).life);
});
test('동시 수명 변경과 강화 만료',()=>{
 const g=timed();g.grant('A007');g.grant('A096');
 draft(g,'A100','A101');
 assert.equal(g.s.life[0].A007,5);
 g.s.life[0].A007=2;
 draft(g,'A008','A101');
 assert.deepEqual(g.s.hands[0],['A096']);
 assert.equal(g.s.redHand[0],0);
 assert.equal(g.s.life[0].A096,6);
});
test('은닉 손패의 수명과 이름을 상대에게 보내지 않음',()=>{
 const g=new Game(7).configure('timed',false);
 g.grant('A010');g.s.hidden[0].push('A010');
 assert.equal(g.available('A101',1),false);
 const view=require('node:vm').runInNewContext(require('fs').readFileSync(require.resolve('../peer-game.js'),'utf8')+';matchRules.view',{structuredClone});
 const s=view({game:g,rematch:[]},1).state;
 assert.equal(Object.keys(s.life[0]).length,0);
 assert.equal(s.publicHands[0][0],null);
});
test('무소모 카드는 다른 손패의 수명을 줄이지 않음',()=>{
 const g=timed();g.grant('A010');g.grant('A096');
 assert.ok(g.act({type:'card',id:'A096'}).ok);
 assert.equal(g.s.turn,1);
 assert.deepEqual(g.s.life[0],{A010:3});
});
test('태그는 분류로만 유지하고 기존 태그 누적값도 추첨에 반영하지 않음',()=>{
 for(const mode of ['classic','timed']){
  const g=new Game(7).configure(mode,false);
  g.grant('A002',1);
  g.grant('A023',1);
  assert.deepEqual(g.s.tags,{});
  assert.ok(CARDS.find(c=>c.id==='A002').tags.includes('천체'));
  g.s.tags={'천체':5};
  g.available=id=>id==='A002'||id==='A010';
  g.random=()=>0.55;
  assert.deepEqual(g.choices(0),['A010','A002']);
 }
});
test('등급별 추첨 가중치와 기존 수명 유지',()=>{
 const tiers={일반:[100,6],희귀:[75,5],영웅:[55,4],전설:[35,3]};
 for(const c of CARDS)assert.deepEqual([c.weight,c.life],tiers[c.tier],c.id);
});
test('모든 증강의 분류와 회오리 전설 등급',()=>{
 for(const c of CARDS){
  assert.ok(c.tags.length>=1&&c.tags.length<=3,c.id);
  assert.equal(new Set(c.tags).size,c.tags.length);
  assert.ok(c.tags.every(t=>t.trim()&&!['강화','태그 없음'].includes(t)),c.id);
 }
 const vortex=CARDS.find(c=>c.id==='A001');
 assert.deepEqual([vortex.tier,vortex.weight,vortex.life],['전설',35,3]);
 assert.deepEqual(vortex.tags,['물리','이세계']);
 for(const id of ['A002','A003'])assert.deepEqual(CARDS.find(c=>c.id===id).tags,['천체','차원','재활용']);
});
