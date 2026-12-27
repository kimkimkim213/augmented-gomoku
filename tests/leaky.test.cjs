const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../engine.js');
function opening(a,b,rule='leaky'){
 const g=new Game(42).configure(rule,true);
 g.startDraft({opening:true});
 g.s.draft.offers=[[a],[b]];
 assert.ok(g.choose(0,a).ok);
 assert.ok(g.choose(1,b).ok);
 return g;
}
const place=(g,x=7,y=7)=>g.act({type:'place',x,y});
const use=(g,id,opts={})=>g.act({type:'card',id,...opts});
test('인스턴트 증강 · 각자 직접 지정, 실패 시 유지, 무소모 사용 뒤 착수',()=>{
 const g=opening('A018','A019');
 assert.equal(place(g).ok,false);
 assert.equal(use(g,'A018',{x:-1,y:0}).ok,false);
 assert.equal(g.requiredCard(),'A018');
 assert.ok(use(g,'A018',{x:2,y:3}).ok);
 assert.equal(g.at(2,3).kind,'capy');
 assert.equal(g.requiredCard(),'A019');
 assert.equal(place(g).ok,false);
 assert.ok(use(g,'A019').ok);
 assert.equal(g.s.player,1);
 assert.ok(place(g).ok);
 assert.equal(g.requiredCard(),null);
 for(const x of [1,3,5,9])assert.ok(place(g,x).ok);
 assert.ok(g.s.draft);
});
test('먼저 적용된 육목으로 상대의 같은 카드만 소멸',()=>{
 const g=opening('A030','A030');
 assert.ok(use(g,'A030').ok);
 assert.equal(g.s.player,1);
 assert.deepEqual(g.s.hands[1],[]);
 assert.ok(place(g).ok);
});
test('인스턴트 증강 기생수는 획득 즉시 준비된다',()=>{
 const g=opening('A017','A017');
 assert.equal(g.requiredCard(),null);
 assert.equal(g.s.parasite[0],1);
 assert.ok(place(g).ok);
 assert.equal(g.s.objects.length,2);
 assert.equal(g.s.stats.A017.used,1);
});
test('화이트홀 보상과 겹치면 드래프트 카드부터 사용한다',()=>{
 const g=opening('A019','A017');
 g.s.whiteCredits=[1,0];
 g.grant('A003',0);
 assert.equal(g.requiredCard(),'A019');
 assert.equal(use(g,'A003',{x:7,y:7}).ok,false);
 assert.ok(use(g,'A019').ok);
 assert.equal(g.requiredCard(),'A003');
 assert.ok(use(g,'A003',{x:7,y:7}).ok);
 assert.equal(g.whiteCount(0),0);
});
test('은닉 기생수는 카드 사용 전까지 숨기며 시한부 만료 시 발동하지 않는다',()=>{
 const g=opening('A017','A017','timed');
 g.s.hidden[0].push('A017');
 assert.deepEqual(g.visibleHand(0),[null]);
 assert.ok(use(g,'A017').ok);
 assert.deepEqual(g.s.hidden[0],[]);
 assert.equal(g.visibleParasite(0,1),1);
 g.s.life[1].A017=1;
 assert.ok(place(g).ok);
 assert.ok(place(g,1,1).ok);
 assert.deepEqual(g.s.hands[1],[]);
 assert.equal(g.s.parasite[1],0);
});
for(const rule of ['classic','timed','rebellion'])test(rule+' 기생수는 직접 사용해야 발동하며 무소모 한도를 공유한다',()=>{
 const g=opening('A017','A017',rule);
 assert.ok(place(g).ok);
 assert.equal(g.s.objects.length,1);
 assert.equal(g.available('A017',0),false);
 if(rule==='timed')assert.equal(g.s.life[0].A017,3);
 g.grant('A019',1);
 assert.ok(use(g,'A017').ok);
 assert.equal(g.s.player,1);
 assert.equal(use(g,'A019').ok,false);
 assert.ok(place(g,3).ok);
 assert.equal(g.s.objects.length,3);
 assert.equal(g.s.stats.A017.used,1);
 assert.equal(g.s.parasite[1],0);
});
