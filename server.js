// OUTPOST Multiplayer Server — Node.js + WebSocket
// Prototype server for up to 4 players per private FFA room.
const WebSocket = require('ws');
const http = require('http');
const server = http.createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/plain'});
  res.end('OUTPOST multiplayer server is running.');
});
const wss = new WebSocket.Server({server});
const rooms = new Map();
const sockets = new Map();
const MAX_PLAYERS = 4;
const ARENA_LIMIT = 31;
function code(){return Math.random().toString(36).slice(2,8).toUpperCase();}
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj));}
function snapshot(room){return [...room.players.values()].map(p=>({id:p.id,name:p.name,x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,health:p.health,kills:p.kills,deaths:p.deaths}));}
function broadcast(room,obj,except=null){for(const p of room.players.values())if(p.ws!==except)send(p.ws,obj);}
function leave(ws){
  const s=sockets.get(ws); if(!s)return;
  const room=rooms.get(s.code); if(room){room.players.delete(s.id);broadcast(room,{type:'state',players:snapshot(room)});if(room.players.size===0)rooms.delete(s.code);}
  sockets.delete(ws);
}
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw);}catch{return;}
    if(!m||typeof m.type!=='string')return;
    if(m.type==='create'||m.type==='join'){
      if(sockets.has(ws))return;
      let room,roomCode;
      if(m.type==='create'){
        do{roomCode=code();}while(rooms.has(roomCode));
        room={players:new Map()};rooms.set(roomCode,room);
      }else{
        roomCode=String(m.code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);room=rooms.get(roomCode);
        if(!room){send(ws,{type:'error',message:'Room not found. Check the code.'});return;}
      }
      if(room.players.size>=MAX_PLAYERS){send(ws,{type:'error',message:'That room is full (4/4).'});return;}
      const id=Math.random().toString(36).slice(2,10);
      const p={id,name:String(m.name||'Player').slice(0,16),ws,x:0,z:19,yaw:0,pitch:0,health:100,kills:0,deaths:0,respawnAt:0};
      room.players.set(id,p);sockets.set(ws,{code:roomCode,id});
      send(ws,{type:'joined',id,code:roomCode,players:snapshot(room)});
      broadcast(room,{type:'state',players:snapshot(room)},ws);return;
    }
    const s=sockets.get(ws);if(!s)return;const room=rooms.get(s.code);if(!room)return;const p=room.players.get(s.id);if(!p)return;
    if(m.type==='move'){
      p.x=Math.max(-ARENA_LIMIT,Math.min(ARENA_LIMIT,Number(m.x)||0));p.z=Math.max(-ARENA_LIMIT,Math.min(ARENA_LIMIT,Number(m.z)||0));
      p.yaw=Number(m.yaw)||0;p.pitch=Number(m.pitch)||0;
      p.health=Math.max(0,Math.min(100,Number(m.health)||0));p.kills=Math.max(0,Number(m.kills)||p.kills);
      broadcast(room,{type:'playerMoved',player:{id:p.id,name:p.name,x:p.x,z:p.z,yaw:p.yaw,health:p.health,kills:p.kills,deaths:p.deaths}},ws);return;
    }
    if(m.type==='fire'){
      if(p.health<=0)return;
      const o=m.origin||{},d=m.direction||{};
      const ox=Number(o.x),oy=Number(o.y),oz=Number(o.z),dx=Number(d.x),dy=Number(d.y),dz=Number(d.z);
      if(![ox,oy,oz,dx,dy,dz].every(Number.isFinite))return;
      const len=Math.hypot(dx,dy,dz)||1, dir={x:dx/len,y:dy/len,z:dz/len};
      let best=null,bestT=70;
      for(const target of room.players.values()){
        if(target.id===p.id||target.health<=0)continue;
        const cx=target.x-ox,cy=1.05-oy,cz=target.z-oz;
        const t=cx*dir.x+cy*dir.y+cz*dir.z;if(t<0||t>bestT)continue;
        const qx=cx-t*dir.x,qy=cy-t*dir.y,qz=cz-t*dir.z;
        if(qx*qx+qy*qy+qz*qz<.72*.72){best=target;bestT=t;}
      }
      if(best){
        const damage=Math.max(1,Math.min(100,Number(m.damage)||25));best.health=Math.max(0,best.health-damage);
        let killer=null;
        if(best.health<=0){p.kills++;best.deaths++;killer=p.id;best.respawnAt=Date.now()+2500;}
        broadcast(room,{type:'health',target:best.id,health:best.health,killer,players:snapshot(room)});
        if(best.health<=0){setTimeout(()=>{const current=rooms.get(s.code);const victim=current?.players.get(best.id);if(!victim)return;victim.health=100;victim.x=(Math.random()-.5)*44;victim.z=(Math.random()-.5)*44;send(victim.ws,{type:'respawn',id:victim.id,x:victim.x,z:victim.z});broadcast(current,{type:'state',players:snapshot(current)});},2500);}
      }
    }
  });
  ws.on('close',()=>leave(ws));ws.on('error',()=>leave(ws));
});
const PORT=process.env.PORT||8080;
server.listen(PORT,'0.0.0.0',()=>console.log(`OUTPOST server listening on port ${PORT}`));
