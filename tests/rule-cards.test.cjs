const test=require('node:test'),assert=require('node:assert/strict');
const {Game,CARDS}=require('../engine.js');
function use(g,id){
 g.grant(id);
 const result=g.act({type:'card',id});
 assert.ok(result.ok,result.error);
}
test('바둑은 사용 즉시 포획하고 양측 두 차례 이후에도 유지된다',()=>{
 const g=new Game(5);g.s.counts=[-30,-30];
 assert.ok(CARDS.find(c=>c.id==='A025').tags.includes('룰 카드'));
 const first=g.stone(0,0,1);g.stone(1,0,0);g.stone(0,1,0);
 use(g,'A025');
 assert.ok(g.s.queue.some(o=>o.id===first.id));
 for(let i=0;i<6;i++)assert.ok(g.act({type:'place',x:i+3,y:6}).ok);
 assert.equal(g.canUse('A025'),false);
 const last=g.stone(14,14,0);g.stone(13,14,1);
 assert.ok(g.act({type:'place',x:14,y:13}).ok);
 assert.ok(g.s.queue.some(o=>o.id===last.id));
 assert.equal(g.act({type:'place',x:14,y:14}).ok,false);
 assert.ok(!new Game(6).s.go);
});

test('3차원 오목은 판 전체를 열고 육목과 함께 써도 수직 승리는 5목이다',()=>{
 const g=new Game(1);
 g.s.columns.push({x:0,y:0,openedTurn:0});
 use(g,'A013');
 assert.equal(g.s.turn,1);
 assert.equal(new Set(g.s.columns.map(q=>15*q.y+q.x)).size,225);
 assert.equal(g.canUse('A013'),false);
 use(g,'A030');
 for(let z=0;z<5;z++){
  assert.equal(g.placementZ(14,14),z);
  g.stone(14,14,0,'normal',z);
 }
 assert.ok(g.hasWinningLine(0));
});
test('육목은 양쪽이 세 차례를 넘겨도 유지되고 대왕 돌은 한 개로 센다',()=>{
 const g=new Game(2);g.s.counts=[-30,-30];
 use(g,'A030');
 for(let i=0;i<8;i++)assert.ok(g.act({type:'place',x:i,y:0}).ok);
 assert.equal(g.canUse('A030'),false);
 g.stone(3,5,0,'giant');
 for(const x of [1,2,5,6])g.stone(x,5,0);
 assert.equal(g.hasWinningLine(0),false);
 g.stone(7,5,0);assert.ok(g.hasWinningLine(0));
});
test('대형 돌이 낀 줄과 떨어진 삼은 쌍삼이 아니며 실제 교차 쌍삼은 금지된다',()=>{
 const g=new Game(3);
 g.stone(4,4,0,'giant');g.stone(3,4);g.stone(6,4);
 assert.equal(g.forcingLines(g.s.objects,0).size,0);
 g.stone(10,8);g.stone(10,9);
 const r=g.stone(12,10);r.role='rook';
 assert.ok(g.legalMove(r,10,10));
 g.stone(8,10);g.stone(9,10);
 assert.equal(g.legalMove(r,10,10),false);
 assert.match(g.act({type:'move',target:r.id,x:10,y:10}).error,/33/);
});
test('밑장빼기는 두 수를 되돌리고 사용자가 다시 두며 상대에게 리롤권을 준다',()=>{
 const g=new Game(4);
 assert.equal(CARDS.find(c=>c.id==='A034').name,'밑장빼기');
 g.act({type:'place',x:3,y:4});g.act({type:'place',x:4,y:5});
 use(g,'A034');
 assert.equal(g.s.player,0);assert.equal(g.s.objects.length,0);
 assert.deepEqual(g.s.rerolls,[0,1]);
});
