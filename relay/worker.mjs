// Each six-digit code maps to one SQLite-backed Durable Object. No game storage.
const origin='https://kimkimkim213.github.io';
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/health')return Response.json({service:'gomoku-relay',protocol:1});
  if(request.headers.get('Origin')!==origin)return new Response('Forbidden',{status:403});
  const match=/^\/v1\/(create|join)\/([1-9]\d{5})$/.exec(path);
  if(!match||request.method!=='GET')return new Response('Invalid room',{status:400});
  if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:426});
  return env.ROOMS.get(env.ROOMS.idFromName(match[2])).fetch(request);
 }
};
export class Room {
 constructor(state){this.state=state;}
 fetch(request){
  const host=new URL(request.url).pathname.startsWith('/v1/create/');
  const peers=this.state.getWebSockets();
  const [client,socket]=Object.values(new WebSocketPair());
  const owner=this.state.getWebSockets('host')[0];
  if(host?peers.length:!owner||owner.readyState!==1||peers.length!==1||owner.deserializeAttachment().started){
   socket.accept();
   socket.close(host?4001:4002,host?'busy':'unavailable');
  }else{
   this.state.acceptWebSocket(socket,[host?'host':'guest']);
   if(host){
    socket.serializeAttachment({started:false});
    socket.send('waiting');
   }else{
    owner.serializeAttachment({started:true});
    socket.send('ready');
    owner.send('ready');
   }
  }
  return new Response(null,{status:101,webSocket:client});
 }
 webSocketMessage(socket,data){
  const host=this.state.getTags(socket).includes('host');
  const other=this.state.getWebSockets(host?'guest':'host')[0];
  if(!other||other.readyState!==1||typeof data!=='string'||data[0]!=='{'||data.length>(host?524288:8192)){
   this.finish(socket);return;
  }
  other.send(data);
 }
 finish(socket){
  for(const ws of new Set([socket,...this.state.getWebSockets()])){
   if(ws.readyState<2)ws.close(4003,'ended');
  }
 }
 webSocketClose(socket){this.finish(socket);}
 webSocketError(socket){this.finish(socket);}
}
