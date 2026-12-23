const matchRules=(()=>{
'use strict';
// Both browser clients and agents go through this authority check.
function dispatch(game, player, action) {
 const s=game.s,a=action;
 if(!a||typeof a!=='object'||Array.isArray(a))return {ok:false,error:'행동 객체가 필요합니다.'};
 if(s.result!==null)return {ok:false,error:'종료된 대전입니다.'};
 if(a.type==='choose')return game.choose(player,a.id,a.hide===true);
 if(a.type==='reroll')return game.reroll(player);
 if(s.draft)return {ok:false,error:'증강 선택을 먼저 마치세요.'};
 if(a.type==='evolve')return s.choice?.owner===player?game.chooseCelestial(a.kind):{ok:false,error:'천체 선택 권한이 없습니다.'};
 if(a.type==='king')return s.kingPending[0]===player?game.setKing(player,a.target):{ok:false,error:'킹 선택 권한이 없습니다.'};
 if(s.player!==player)return {ok:false,error:'자신의 차례에 조작해 주세요.'};
 if(a.type==='reward')return game.rewardMove(a.x===undefined?null:{x:a.x,y:a.y});
 if(!['place','move','card'].includes(a.type))return {ok:false,error:'지원하지 않는 행동입니다.'};
 // z is derived by the engine, never chosen by a client.
 if(a.type==='place'&&a.z!==undefined&&a.z!==game.placementZ(a.x,a.y))return {ok:false,error:'착수 높이는 엔진이 결정합니다.'};
 return game.act(a);
}
function projectView(r,p){r.game.init();const state=structuredClone(r.game.s);state.seed=1;state.usableCards=Object.fromEntries(state.hands[p].map(id=>[id,r.game.canUse(id,p)]));state.handCounts=state.hands.map(a=>a.length);state.publicHands=[0,1].map(side=>r.game.visibleHand(side));for(const entry of Object.values(state.stats)){entry.offered=0;entry.selected=0;}state.tags={};state.parasite[1-p]=r.game.visibleParasite(1-p,p);state.poker[1-p]=0;if(state.life)state.life[1-p]=Object.fromEntries(state.publicHands[1-p].filter(Boolean).map(id=>[id,state.life[1-p][id]]));state.hands[1-p]=[];state.hidden[1-p]=[];state.shapes[1-p]=[];state.fusedBombs[1-p]=0;state.permanentPetrify[1-p]=0;state.entangledHand[1-p]=0;for(const bond of state.bonds)delete bond.shared;state.mines=state.mines.filter(m=>m.owner===p);if(state.blind[1-p])state.blind[1-p]={remaining:state.blind[1-p].remaining,attempts:0};const blind=state.blind[p];if(blind){const hidden=o=>blind.side==='left'?o.x<=7:o.x>=8;state.objects=state.objects.filter(o=>!hidden(o));state.explosions=(state.explosions||[]).filter(o=>!hidden(o));state.trace=[];state.motion=[];state.defenses=[];if(state.lastShot)state.lastShot.impacts=[];state.log=[];}if(state.draft){state.draft.offers[1-p]=[];state.draft.chosen[1-p]=state.draft.chosen[1-p]===null?null:'hidden';if(state.draft.hide)state.draft.hide[1-p]=false;}return {state,player:p,code:r.code,ready:true,revision:r.revision,rematch:r.rematch};}
function view(r,p){const v=projectView(r,p),s=v.state;for(const k of ['redHand','upgraded'])if(s[k])s[k][1-p]=0;if(s.blind[p]){s.events=s.events.map(e=>({type:e.type,due:e.due,remaining:e.remaining}));s.links=[];s.snakes=[];s.bonds=[];s.usableCards=Object.fromEntries(s.hands[p].map(id=>[id,null]));}return v;}
return {dispatch,view};
})();
