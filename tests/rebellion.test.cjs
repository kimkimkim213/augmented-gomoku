const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../engine.js');
const game=()=>new Game(73).configure('rebellion',true);
function place(g,x,y=7){
 assert.ok(g.act({type:'place',x,y}).ok);
}
function pick(g,p){
 assert.ok(g.choose(p,g.s.draft.offers[p][0]).ok);
}
test('시작은 공동 선택, 이후 열린 3과 4마다 상대만 선택하고 승리하면 종료',()=>{
 const g=game();
 g.startDraft({opening:true});
 pick(g,0);pick(g,1);
 for(const [x,y] of [[5,7],[1,1],[6,7],[1,2],[7,7]])place(g,x,y);
 assert.deepEqual(g.s.draft.offers[0],[]);
 assert.equal(g.choose(0,g.s.draft.offers[1][0]).ok,false);
 pick(g,1);
 assert.equal(g.s.player,1);
 place(g,12,12);
 assert.equal(g.s.draft,null);
 place(g,0,0);
 assert.equal(g.s.draft,null);
 place(g,10,10);
 place(g,8);
 pick(g,1);
 place(g,13,12);
 place(g,9);
 assert.equal(g.s.result,0);
 assert.equal(g.s.draft,null);
});
test('막힌 3은 제외하고 끊어진 열린 3은 인정',()=>{
 for(const blocked of [true,false]){
  const g=game();
  place(g,blocked?4:0);place(g,5);place(g,0,1);place(g,6);place(g,0,3);place(g,8);
  if(blocked)assert.equal(g.s.draft,null);
  else pick(g,0);
 }
});
test('두 방향 동시 공격도 한 번만 선택',()=>{
 const g=game();
 for(const [x,y] of [[6,7],[8,7],[7,6],[7,8]])g.stone(x,y,0);
 place(g,7);pick(g,1);
 assert.equal(g.s.draft,null);
 assert.equal(g.s.turn,2);
});
