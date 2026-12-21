const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../engine.js');
function setup(n){
 const g=new Game(2);g.s.counts=[-100,-100];
 for(let i=0;i<n;i++)g.stone(6,6+i,1);
 return g;
}
function place(g){
 g.grant('A002');assert.ok(g.act({type:'card',id:'A002',x:7,y:7}).ok);
}
for(const evolve of [false,true])test(evolve?'적색거성에서 생성':'일반 설치',()=>{
 const g=setup(3);
 if(evolve){g.s.choice={owner:0,x:7,y:7};assert.ok(g.chooseCelestial('hole').ok)}else place(g);
 assert.ok(g.at(7,7));assert.equal(g.whiteCount(1),0);assert.deepEqual(g.s.hands[1],[]);
 for(let i=0;i<3&&g.at(7,7);i++){g.s.turn++;g.begin()}
 assert.equal(g.whiteCount(1),3);assert.deepEqual(g.s.hands[1],['A003']);
});
test('흡수 없이 종료',()=>{const g=setup(0);place(g);assert.deepEqual(g.s.hands[1],[]);assert.equal(g.whiteCount(1),0)});
test('기존 화이트홀에 종료 시 한 번만 합산',()=>{
 const g=setup(3);g.grant('A003',1);g.s.whiteCredits=[0,2];place(g);
 assert.equal(g.whiteCount(1),2);
 const o=g.at(7,7),n=o.absorbed;g.remove(o);g.remove(o);
 assert.equal(g.whiteCount(1),2+n);assert.deepEqual(g.s.hands[1],['A003']);
});
