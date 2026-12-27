(function(root,install){
 if(typeof module!=='undefined')module.exports=install;
 else install(root.Gomoku);
})(globalThis,function(api){
 const {Game,CARDS}=api,P=Game.prototype;
 api.rulesets={classic:'기본',timed:'시한부',rebellion:'반란 오목',leaky:'인스턴트 증강'};
 // Draft cards take precedence over a white hole awarded by a board event.
 P.requiredCard=function(){
  const s=this.s;
  if(s.ruleset!=='leaky'||s.result!==null||s.draft||s.choice||s.reward||s.kingPending.length)return null;
  const hand=s.hands[s.player];
  return hand.find(id=>id!=='A003')||hand[0]||null;
 };
 const pass=P.autoPass;
 P.autoPass=function(){
  const s=this.s,p=s.player;
  for(let id=this.requiredCard();id&&!this.canUse(id,p);id=this.requiredCard()){
   // A card may lose its last target while the other player acts.
   expire(this,p,id);
   if(id==='A003'&&s.whiteCredits)s.whiteCredits[p]=0;
  }
  return pass.call(this);
 };
 const act=P.act;
 P.act=function(action){
  const s=this.s;
  const required=this.requiredCard();
  if(required&&(action?.type!=='card'||action.id!==required))return this.fail('인스턴트 증강에서는 이번 증강을 먼저 사용하세요.');
  if(s.ruleset==='rebellion'&&this.attackTurn!==s.turn){
   this.attackTurn=s.turn;
   this.priorAttacks=this.forcingLines(s.objects,s.player,true);
  }
  return act.call(this,action);
 };
 P.finishRebellion=function(){
  const s=this.s;
  if(this.attackTurn===s.turn){
   const attacks=this.forcingLines(s.objects,s.player,true);
   for(const key of attacks)if(!this.priorAttacks.has(key))return this.startDraft({recipient:1-s.player});
  }
  this.advance();
 };
 const tiers=[
  ['전설',35,3,'A002 A010 A011 A016 A026'],
  ['영웅',55,4,'A007 A008 A009 A017 A025 A034 A055 A058 A079 A098'],
  ['희귀',75,5,'A001 A004 A005 A012 A014 A018 A022 A027 A030 A031 A033 A036 A040 A049 A081 A082 A083 A101'],
  ['일반',100,6,'A003 A013 A019 A020 A021 A023 A024 A035 A039 A044 A045 A046 A050 A051 A053 A059 A095 A096 A097 A099 A100']
 ];
 const effects={A100:3,A101:-2};
 for(const [id,name,description] of [
  ['A100','연명치료','내 손패 중 수명이 가장 짧은 1장을 3차례 연장합니다.'],
  ['A101','안락사','상대 공개 손패 중 수명이 가장 짧은 1장을 2차례 단축합니다.']
 ])CARDS.push({id,name,description,rules:description,details:'두 사람의 선택 확정 시 기존 손패에 적용합니다. 동률이면 먼저 받은 카드가 대상입니다. 수명이 0 이하면 사라집니다.',instant:true,tags:['시한부']});
 const byId=new Map(CARDS.map(c=>[c.id,c]));
 for(const [tier,weight,life,ids] of tiers)for(const id of ids.split(' '))Object.assign(byId.get(id),{tier,weight,life});
 P.configure=function(ruleset,local){
  if(!Object.hasOwn(api.rulesets,ruleset))throw Error('Unknown ruleset');
  Object.assign(this.s,{ruleset,local});
  if(ruleset==='timed')this.s.life=[{},{}];
  return this;
 };
 const enabled=P.cardEnabled,grant=P.grant,canUse=P.canUse,resolve=P.resolveDraft,acquire=P.acquire;
 P.cardEnabled=function(id){
  if(this.s.local&&(id==='A022'||id==='A023'))return false;
  return enabled.call(this,id)&&(!Object.hasOwn(effects,id)||this.s.ruleset==='timed');
 };
 function shortest(s,p,visible){
  const hand=visible?s.publicHands?.[p]||s.hands[p].filter(id=>!s.hidden[p].includes(id)):s.hands[p];
  return hand.filter(Boolean).reduce((best,id)=>!best||s.life[p][id]<s.life[p][best]?id:best,null);
 }
 P.canUse=function(id,p=this.s.player){
  if(Object.hasOwn(effects,id))return this.cardEnabled(id)&&!!shortest(this.s,id==='A100'?p:1-p,id==='A101');
  return canUse.call(this,id,p);
 };
 P.grant=function(id,p=this.s.player){
  if(Object.hasOwn(effects,id)||this.s.local&&(id==='A022'||id==='A023'))return;
  grant.call(this,id,p);
  if(this.s.life&&this.s.hands[p].includes(id))this.s.life[p][id]=byId.get(id).life;
 };
 function expire(g,p,id){
  const s=g.s,i=s.hands[p].indexOf(id);
  if(i<0)return;
  s.hands[p].splice(i,1);
  if(s.life)delete s.life[p][id];
  const h=s.hidden[p].indexOf(id);
  if(h>=0)s.hidden[p].splice(h,1);
  if(id==='A011')s.shapes[p].shift();
  for(const field of api.upgradeFields[id]||[])s[field][p]=0;
  g.log((p?'백':'흑')+' · '+(h>=0?'비공개 증강':byId.get(id).name)+(s.ruleset==='leaky'?' 사용 불가로 소멸 · 차례 유지':' 만료'));
 }
 P.ageHand=function(){
  const s=this.s,p=s.player;
  if(!s.life)return;
  for(const id of Object.keys(s.life[p])){
   if(!s.hands[p].includes(id))delete s.life[p][id];
   else if(--s.life[p][id]<=0)expire(this,p,id);
  }
 };
 P.acquire=function(id,p=this.s.player){
  if(!Object.hasOwn(effects,id)){
   acquire.call(this,id,p);
   if(this.s.life&&!this.s.hands[p].includes(id))delete this.s.life[p][id];
   return;
  }
  this.s.stats[id].used++;
  this.log((p?'백':'흑')+' · '+byId.get(id).name+' 발동');
 };
 P.resolveDraft=function(){
  const s=this.s,d=s.draft;
  if(!d||d.chosen.includes(null))return resolve.call(this);
  if(!s.life){
   resolve.call(this);
   if(d.opening&&s.ruleset==='leaky')this.autoPass();
   return;
  }
  const changes=[{},{}];
  d.chosen.forEach((id,p)=>{
   if(!Object.hasOwn(effects,id))return;
   if(d.hide)d.hide[p]=false;
   const enemy=id==='A101',side=enemy?1-p:p,key=shortest(s,side,enemy);
   if(key)changes[side][key]=(changes[side][key]||0)+effects[id];
  });
  // Apply after both upgrades, before the next player's turn begins.
  d.lifeChanges=changes;
  return resolve.call(this);
 };
 P.applyLifeChanges=function(d){
  d.lifeChanges?.forEach((changes,p)=>{
   for(const [id,delta] of Object.entries(changes))if((this.s.life[p][id]+=delta)<=0)expire(this,p,id);
  });
 };
});
