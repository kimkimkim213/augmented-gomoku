const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../engine.js');
const paused=['A035','A044','A045','A046','A051','A097'];
test('비활성 증강은 선택·사용할 수 없고 얽힘은 공생을 보유해도 등장하지 않는다',()=>{
 const g=new Game(17);
 g.stone(3,3);g.stone(4,4);g.grant('A044');
 for(const id of paused){
  assert.equal(g.cardEnabled(id),false);
  assert.equal(g.available(id),false);
  assert.equal(g.canUse(id),false);
 }
 assert.equal(g.cardEnabled('A027'),true);
 assert.equal(g.cardEnabled('A050'),true);
 assert.equal(g.cardEnabled('A095'),true);
 for(let seed=1;seed<=60;seed++){
  const game=new Game(seed);game.startDraft({opening:true});
  for(const cards of game.s.draft.offers){
   assert.equal(cards.length,3);
   assert.ok(!cards.some(id=>paused.includes(id)));
  }
 }
});
