const test=require('node:test'),assert=require('node:assert/strict');
const {Game}=require('../engine.js');
function open(g){
 g.grant('A013');
 assert.equal(g.act({type:'card',id:'A013'}).ok,true);
}
test('3D only: all eight slopes, both colors, interior layers',()=>{
 for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]])for(const dz of [-1,1])for(const p of [0,1]){
  const g=new Game(42);open(g);g.s.six=true;
  for(let i=-2;i<=2;i++)g.stone(7+i*dx,7+i*dy,p,'normal',3+i*dz);
  assert.equal(g.winningLine(p).length,5);
  assert.equal(g.hasWinningLine(1-p),false);
  g.s.objects[2].space='air';assert.equal(g.hasWinningLine(p),false);
  g.s.objects[2].space='board';g.s.objects[2].z++;assert.equal(g.hasWinningLine(p),false);
 }
});
test('5-4-3-2-1 wins through actual placement',()=>{
 const g=new Game(4);open(g);const p=g.s.player;
 for(let x=0;x<5;x++)for(let z=0;z<5-x;z++)if(x||z<4)g.stone(x,3,z===4-x?p:1-p,'normal',z);
 assert.equal(g.hasWinningLine(p),false);
 assert.ok(g.act({type:'place',x:0,y:3}).ok);
 assert.equal(g.s.result,p);
 assert.deepEqual(g.winningLine(p).map(q=>q.z),[4,3,2,1,0]);
});
test('partial opening, elevated planes, six, vertical and simultaneous wins',()=>{
 const g=new Game(9);open(g);const last=g.s.columns.pop();
 for(let i=0;i<5;i++){g.stone(i,0,0,'normal',2);g.stone(i,1,1,'normal',i);}
 assert.ok(!g.victory());g.s.columns.push(last);g.s.six=true;
 assert.ok(!g.hasWinningLine(0));assert.ok(g.hasWinningLine(1));
 g.stone(5,0,0,'normal',2);assert.ok(g.victory());assert.equal(g.s.result,'draw');
 const h=new Game(3);h.s.six=true;
 for(let i=0;i<5;i++)h.stone(0,0,1,'normal',i);
 assert.ok(h.hasWinningLine(1));
});
