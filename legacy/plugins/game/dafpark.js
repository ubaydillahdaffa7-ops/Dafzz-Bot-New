import { createRequire } from "module"
const require = createRequire(import.meta.url)
const { AIRich } = require("../../lib/MessageBuilder.js")

export default {
  name: "dafpark",
  category: "game",
  desc: "DAF PARK — game ayam multiplayer",
  usage: "",
  run: async ({ sock, m }) => {
          const wsUrl = String(process.env.GAME_WS_URL || "")
          const html = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>DAF PARK</title><style>
*{box-sizing:border-box;touch-action:manipulation;-webkit-tap-highlight-color:transparent}body{margin:0;padding:9px;background:#090b13;color:#fff;font-family:Arial,sans-serif}.app{max-width:720px;margin:auto;background:#101522;border:1px solid #34384c;border-radius:18px;padding:9px}.top{display:flex;justify-content:space-between;padding:5px 4px 9px;font-weight:900;letter-spacing:2px}#arena{display:block;width:100%;height:auto;aspect-ratio:1.18;image-rendering:pixelated;border:3px solid #77758c;border-radius:12px;background:#f3b7d2}.emojis{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-top:8px}.row{display:flex;gap:8px;margin-top:8px}.btn{border:1px solid #62677d;border-radius:13px;background:linear-gradient(#303447,#121725);color:#fff;font-weight:900;min-height:50px;box-shadow:0 3px 0 #05060b;user-select:none}.emoji{font-size:21px;height:43px;min-height:43px}.move{width:50%;font-size:26px;height:68px;touch-action:none!important;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain}.items{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:8px}.item{font-size:25px;height:52px}.actions{display:grid;grid-template-columns:1.2fr 1fr;gap:8px;margin-top:8px}.action{height:76px;border:2px solid #a3a9d6;font-size:12px}.bomb{background:linear-gradient(#383347,#171522)}.jump{background:linear-gradient(#fa69a7,#b62c70);border-color:#ff9ac4;font-size:15px}.zoom{display:flex;gap:7px;margin-top:8px}.zoom button{min-width:48px;font-size:10px}.hint{text-align:center;font-size:10px;color:#bbc1d2;margin:9px 0 2px}.lobby{position:fixed;inset:0;background:#080a12ed;display:grid;place-items:center;padding:18px;z-index:5}.box{width:min(100%,390px);background:#171b2a;border:1px solid #555b78;border-radius:18px;padding:18px}.box h2{margin:0 0 8px}.box p{color:#b8bfd4;font-size:13px}.box input{width:100%;padding:13px;border-radius:10px;border:1px solid #555b70;background:#0b0e18;color:white;font-size:16px;margin:5px 0}.box button{width:100%;padding:13px;margin-top:8px;border:0;border-radius:10px;background:#e94c91;color:white;font-weight:900}.box .alt{background:#30364c}.hide{display:none!important}#status{font-size:11px;color:#bfc7de;margin-top:8px;min-height:20px}</style></head><body>
<main class="app"><header class="top"><span>DAF PARK</span><span id="score">0 KO</span></header><canvas id="arena" width="900" height="760"></canvas>
<div class="emojis"><button class="btn emoji" data-emoji="wave"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn emoji" data-emoji="heart"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn emoji" data-emoji="smile"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn emoji" data-emoji="anger"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn emoji" data-emoji="party"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn emoji" data-emoji="star"><canvas class="pixel-icon" width="16" height="16"></canvas></button></div>
<div class="row"><button class="btn move" data-move="-1">◀</button><button class="btn move" data-move="1">▶</button></div>
<div class="items"><button class="btn item" data-action="bomb"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn item" data-action="punch"><canvas class="pixel-icon" width="16" height="16"></canvas></button><button class="btn item" data-action="gun"><canvas class="pixel-icon" width="16" height="16"></canvas></button></div>
<div class="actions"><button class="btn action bomb" data-action="bomb"><canvas class="pixel-icon" width="16" height="16"></canvas><br>PAKAI BOM</button><button class="btn action jump" data-action="jump">⬆<br>LOMPAT</button></div>
<div class="zoom"><button class="btn" id="far">▲<br>JAUH</button><button class="btn" id="near">▼<br>DEKAT</button><span id="status">chat global • jarak lempar • balik nangkep</span></div></main>
<section class="lobby" id="lobby"><div class="box"><h2>DAF PARK</h2><p>Masukkan nama sebelum bermain.</p><input id="player" maxlength="16" placeholder="Nama pemain"><button id="solo">MAIN SAMA BOT</button><button class="alt" id="create">BUAT ROOM</button><input id="room" maxlength="3" inputmode="numeric" placeholder="Kode room (contoh 123)"><button class="alt" id="join">MASUK ROOM</button><p id="net">Pilih mode permainan.</p></div></section>
<script>
(function(){
const URL=${JSON.stringify(wsUrl)};
const wsUrl=URL==="PLACEHOLDER"?"":URL;
const c=document.getElementById("arena"),g=c.getContext("2d"),status=document.getElementById("status"),net=document.getElementById("net");
c.width=450;c.height=380;c.style.imageRendering="pixelated";
let x=75,y=310,vx=0,vy=0,ground=true,face=1,score=0,hp=3,invuln=0,dead=false,deadTimer=0,players={},bots=[],bombs=[],bullets=[],effects=[],emotes=[],ws=null,zoom=1,name="Pemain",last=0,worldTime=0;
const floor=324,keys={left:false,right:false};
const platforms=[{x:38,y:270,w:112,h:12},{x:170,y:224,w:112,h:12},{x:302,y:270,w:110,h:12},{x:166,y:158,w:118,h:12}];
function spawnBots(){bots=[{x:300,y:310,hp:3,maxHp:3,face:-1,ai:0,flash:0,stun:0,attackCooldown:100,kind:0},{x:400,y:310,hp:3,maxHp:3,face:-1,ai:1,flash:0,stun:0,attackCooldown:160,kind:1}];}
spawnBots();
function send(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))}
function connect(type){if(!wsUrl){net.textContent="Server multiplayer belum dikonfigurasi (GAME_WS_URL). Mode solo tersedia.";return}ws=new WebSocket(wsUrl);ws.onopen=()=>send({type,room:document.getElementById("room").value,name});ws.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.type==="joined"){window.__dafPlayer=d.playerId;net.textContent="ROOM "+d.room+" • bagikan kode ini";document.getElementById("room").value=d.room;status.textContent="Room "+d.room+" aktif"}if(d.type==="state")players=d.players||{};if(d.type==="error")net.textContent=d.message;if(d.type==="chat")status.textContent=d.name+": "+d.text;if(d.type==="emoji")emotes.push({x:225,y:100,e:d.emoji,t:65});if(d.type==="action"&&d.playerId!==window.__dafPlayer){const p=players[d.playerId];if(p)effects.push({x:p.x,y:p.y-10,t:22,e:"burst"})}}catch(err){}};ws.onerror=()=>net.textContent="Koneksi WSS gagal.";ws.onclose=()=>net.textContent="Koneksi room terputus."}
function start(mode){name=(document.getElementById("player").value||"Pemain").trim().slice(0,16);document.getElementById("lobby").classList.add("hide");if(mode!=="solo")connect(mode)}
document.getElementById("solo").onclick=()=>start("solo");document.getElementById("create").onclick=()=>start("create");document.getElementById("join").onclick=()=>start("join");
function setMove(d,on){if(dead){keys.left=keys.right=false;return}if(d<0)keys.left=on;else keys.right=on;if(on)face=d}
document.querySelectorAll("[data-move]").forEach(b=>{const d=+b.dataset.move;b.addEventListener("contextmenu",e=>e.preventDefault());b.addEventListener("touchstart",e=>{e.preventDefault();e.stopPropagation();setMove(d,true)},{passive:false});b.addEventListener("touchmove",e=>{e.preventDefault();e.stopPropagation()},{passive:false});["touchend","touchcancel"].forEach(v=>b.addEventListener(v,e=>{e.preventDefault();e.stopPropagation();setMove(d,false)},{passive:false}));b.addEventListener("pointerdown",e=>{if(e.pointerType==="touch")return;e.preventDefault();setMove(d,true)});["pointerup","pointercancel","lostpointercapture"].forEach(v=>b.addEventListener(v,e=>{if(e.pointerType==="touch")return;setMove(d,false)}))});
window.addEventListener("blur",()=>{keys.left=false;keys.right=false});
document.addEventListener("visibilitychange",()=>{if(document.hidden){keys.left=false;keys.right=false}});
function puff(px,py,e){effects.push({x:px,y:py,t:28,e:"burst"})}
function damagePlayer(amount,kb){if(invuln>0||dead)return;hp=Math.max(0,hp-amount);invuln=105;vx=kb;vy=-5;face=kb<0?1:-1;puff(x,y-15,"burst");status.textContent="TERKENA SERANGAN • NYAWA "+hp+"/3";if(hp===0){dead=true;deadTimer=0;keys.left=keys.right=false;vx=0;vy=0;status.textContent="KAMU TUMBANG • TEKAN LOMPAT UNTUK BANGKIT"}}
function respawnPlayer(){dead=false;hp=3;invuln=190;x=75;y=floor-14;vx=0;vy=0;ground=true;bombs=bombs.filter(b=>b.owner!=="me");bullets=bullets.filter(b=>b.owner!=="me");bots.forEach((b,i)=>{b.x=300+i*85;b.y=floor-14;b.hp=b.maxHp;b.stun=0;b.attackCooldown=130+i*45});status.textContent="KAMU BANGKIT • NYAWA 3/3 • LANJUTKAN!";puff(x,y-18,"burst")}
function hitBot(bot,damage,kb){if(bot.hp<=0)return;bot.hp=Math.max(0,bot.hp-damage);bot.vx=kb;bot.stun=24;bot.flash=12;puff(bot.x,bot.y-18,"burst");if(bot.hp===0){score++;document.getElementById("score").textContent=score+" KO";setTimeout(()=>{bot.x=350+Math.random()*70;bot.hp=bot.maxHp;bot.stun=35},800)}}
function action(a){if(dead){if(a==="jump")respawnPlayer();return}if(a==="jump"&&ground){vy=-10.5;ground=false}if(dead)return;if(a==="bomb")bombs.push({x:x+face*12,y:y-8,vx:face*2.8,vy:-4.8,t:75,owner:"me"});if(a==="gun")bullets.push({x:x+face*15,y:y-19,vx:face*8,t:48,owner:"me"});if(a==="punch"){bots.forEach(b=>{if(b.hp>0&&Math.abs(b.x-x)<48&&Math.abs(b.y-y)<35&&((b.x-x)*face)>-8)hitBot(b,1,face*7)})}send({type:"action",action:a});}
document.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>action(b.dataset.action));
document.querySelectorAll("[data-emoji]").forEach(b=>b.onclick=()=>{const e=b.dataset.emoji;emotes.push({x:x,y:y-45,type:e,t:60});send({type:"emoji",emoji:e})});
document.getElementById("far").onclick=()=>zoom=Math.max(.85,zoom-.1);document.getElementById("near").onclick=()=>zoom=Math.min(1.2,zoom+.1);
const PIXEL={
wave:["....#...","...##...","..###...","..####..","...###..","...###..","..##.##.","..#...##"],
heart:[".##..##.","########","########",".######.","..####..","...##...","....#...","........"],
smile:["........",".######.","##....##","##.#..###","##....##",".######.","..####..","........"],
anger:["##....##",".##..##..","..####...","...##....","..####...","##....##",".######.","........"],
party:["#...#...","...#...#","..#####.","...###..","..#####.","...#...#","#...#...","........"],
star:["...#....","..###...","########","..###...","..#..#...","##....##","........","........"],
bomb:["..####..",".######.","########","########","########",".######.","..####..","...##...."],
fist:["...####.","..######.","..#######","..######.","...#####..",".##.##....","##..##....","........"],
gun:["........","##.......","########.","..######.","....##....","....##....","....##....","........"],
bird:["....##....","...####...","..######..",".########.","##########","##.#######","########..",".########.","..##..##..",".##....##."],
burst:["...#....","..###...","########","..###...","...#....","..###...","########","........"]
};
function drawPixelIcon(canvas,type){const ctx=canvas.getContext("2d"),rows=PIXEL[type]||PIXEL.star;ctx.clearRect(0,0,16,16);ctx.imageSmoothingEnabled=false;const colors={heart:"#ff5477",smile:"#ffd15c",anger:"#ff624f",party:"#c58cff",star:"#ffe477",bomb:"#8a8fa6",gun:"#e5b95e",fist:"#df526b",wave:"#e6e9f5"};rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=="#")return;ctx.fillStyle=colors[type]||"#e6e9f5";ctx.fillRect(x*2,y*2,2,2)}))}
document.querySelectorAll(".pixel-icon").forEach(el=>{const type=el.closest("[data-emoji]")?.dataset.emoji||el.closest("[data-action]")?.dataset.action||"star";drawPixelIcon(el,type==="punch"?"fist":type)});
function drawPixelSprite(px,py,type,dir=1,flash=false,scale=3){const rows=PIXEL[type]||PIXEL.bird;g.save();g.translate(Math.round(px),Math.round(py));if(dir<0)g.scale(-1,1);rows.forEach((row,yy)=>[...row].forEach((ch,xx)=>{if(ch!=="#")return;g.fillStyle=flash?"#ffffff":(yy<3?"#ffd36a":yy>7?"#d46b29":"#f39a35");g.fillRect((xx-5)*scale,(yy-10)*scale,scale,scale)}));g.restore()}
function pixelEffect(px,py,type){drawPixelSprite(px,py,type,1,false,2)}
function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h)}
function pixelBird(px,py,palette,dir,flash,label,hpNow,maxHp){drawPixelSprite(px,py,"bird",dir,flash,3);g.fillStyle="#fff";g.font="8px monospace";g.textAlign="center";g.fillText(label,px,py-37);if(maxHp){rect(px-13,py-33,26,3,"#24202b");rect(px-13,py-33,26*(hpNow/maxHp),3,"#70e66f")}}
function draw(){g.clearRect(0,0,c.width,c.height);const bg=g.createLinearGradient(0,0,0,380);bg.addColorStop(0,"#f7b7d6");bg.addColorStop(.55,"#e7a5cb");bg.addColorStop(.56,"#b69acb");bg.addColorStop(1,"#b69acb");g.fillStyle=bg;g.fillRect(0,0,450,380);rect(0,278,450,102,"#a8d6a3");rect(0,324,450,8,"#3bbd61");rect(0,332,450,48,"#79513e");rect(0,332,450,3,"#a97852");rect(156,235,110,8,"#42c568");rect(156,243,110,25,"#92613e");
// Latar berlapis: awan pixel, bukit jauh, semak, dan tekstur tanah.
for(let i=0;i<6;i++){const cx=28+i*82,cy=48+(i%2)*22;rect(cx,cy,30,4,"#f8d8e9");rect(cx+7,cy-4,19,4,"#f8d8e9");rect(cx+12,cy+4,12,3,"#f8d8e9")}
rect(0,194,450,44,"#a98fbd");for(let i=0;i<9;i++){const bx=i*56-12;rect(bx,204,42,20,"#9a82b1");rect(bx+8,196,26,8,"#9a82b1")}
rect(0,278,450,46,"#9fce91");for(let i=0;i<18;i++){const gx=i*27+4;rect(gx,274,2,9,"#639b68");rect(gx+5,270,2,11,"#78aa70")}
platforms.forEach((p,i)=>{rect(p.x-3,p.y+3,p.w+6,p.h,"#4b382f");rect(p.x,p.y,p.w,p.h,"#875638");rect(p.x,p.y,p.w,4,"#4bca6a");rect(p.x,p.y+4,p.w,2,"#b5e27b");for(let tx=p.x+7;tx<p.x+p.w-4;tx+=16){rect(tx,p.y+7,2,p.h-7,"#68432f");rect(tx+4,p.y+7,8,2,"#a87552")}rect(p.x+5,p.y-5,8,3,"#d6b27b")});
for(let i=0;i<15;i++){const tx=(i*31+9)%450;rect(tx,344+(i%4)*8,12,2,"#684735");rect(tx+15,354+(i%3)*7,5,2,"#a97852")}
rect(0,0,450,24,"#151827");
for(let i=0;i<10;i++){const cx=(i*53+21)%450,cy=45+(i%3)*27;rect(cx,cy,18,3,"#f8d4e7");rect(cx+4,cy-3,11,3,"#f8d4e7")}
rect(0,0,450,24,"#151827");g.fillStyle="#fff";g.font="bold 11px monospace";g.textAlign="left";g.fillText("HP",12,16);for(let i=0;i<3;i++){g.fillStyle=i<hp?"#ff526f":"#493d52";g.fillRect(39+i*17,7,13,10);g.fillStyle="#fff";g.fillRect(42+i*17,4,7,3)}g.fillStyle="#fff";g.textAlign="right";g.fillText("PIXEL ARENA",438,16);if(!dead)pixelBird(x,y,["#f49b35","#ffc45d","#d46b29"],face,invuln>0&&Math.floor(worldTime/5)%2===0,name,hp,3);bots.forEach(b=>{if(b.hp>0)pixelBird(b.x,b.y,["#e88c3a","#ffd05b","#bd562f"],b.face,b.flash,"BOT",b.hp,b.maxHp)});Object.entries(players).forEach(([id,p])=>{if(id!==window.__dafPlayer)pixelBird(p.x||120,p.y||310,["#77c8ff","#b6edff","#4485c7"],p.face||1,0,p.name||"PLAYER",3,3)});bombs.forEach(b=>pixelEffect(b.x,b.y,"bomb"));bullets.forEach(b=>rect(b.x,b.y,9,3,"#fff08a"));effects.forEach(e=>pixelEffect(e.x,e.y,"burst"));emotes.forEach(e=>pixelEffect(e.x,e.y,e.type||"star"));
if(dead){g.fillStyle="rgba(8,10,18,.78)";g.fillRect(35,125,380,112);g.strokeStyle="#f06a9e";g.lineWidth=3;g.strokeRect(35,125,380,112);g.textAlign="center";g.fillStyle="#fff";g.font="bold 22px monospace";g.fillText("KAMU TUMBANG",225,165);g.font="bold 12px monospace";g.fillText("NYAWA HABIS • 0 / 3",225,190);g.fillStyle="#ffd0e4";g.fillText("TEKAN TOMBOL LOMPAT UNTUK BANGKIT",225,215)}}
function tick(t){const dt=Math.min((t-last)/16||1,2);last=t;worldTime+=dt;if(dead){keys.left=keys.right=false;vx=0;deadTimer+=dt}else if(keys.left){vx=-3.3;face=-1}else if(keys.right){vx=3.3;face=1}else vx*=.72;x=Math.max(14,Math.min(436,x+vx*dt));vy+=.48*dt;const oldY=y;y+=vy*dt;ground=false;
if(y>=floor-14){y=floor-14;vy=0;ground=true}
else if(vy>=0){for(const p of platforms){if(oldY<=p.y&&y>=p.y&&x>p.x-12&&x<p.x+p.w+12){y=p.y;vy=0;ground=true;break}}}
if(invuln>0)invuln-=dt;
bots.forEach(b=>{if(b.hp<=0||dead)return;if(b.stun>0){b.stun-=dt;b.x+=((b.vx||0)*dt);b.vx*=.88}else{const dx=x-b.x;b.face=dx<0?-1:1;b.ai+=dt;b.attackCooldown=Math.max(0,b.attackCooldown-dt);if(Math.abs(dx)>62)b.x+=Math.sign(dx)*(b.kind?0.78:.62)*dt;else if(b.attackCooldown<=0&&Math.abs(b.y-y)<28){damagePlayer(1,b.face*6);b.attackCooldown=145;b.ai=0}}b.x=Math.max(18,Math.min(432,b.x));if(b.flash>0)b.flash-=dt});
bombs=bombs.filter(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=.28*dt;b.t-=dt;if(b.y>=floor-8||b.t<=0){bots.forEach(z=>{if(z.hp>0&&Math.hypot(z.x-b.x,z.y-b.y)<72)hitBot(z,2,Math.sign(z.x-b.x||1)*8)});if(Math.hypot(x-b.x,y-b.y)<72)damagePlayer(1,Math.sign(x-b.x||1)*8);puff(b.x,b.y,"burst");return false}return true});
bullets=bullets.filter(b=>{b.x+=b.vx*dt;b.t-=dt;let hit=false;bots.forEach(z=>{if(z.hp>0&&Math.abs(z.x-b.x)<15&&Math.abs(z.y-b.y)<25){hitBot(z,1,Math.sign(z.x-b.x||1)*5);hit=true}});if(hit)puff(b.x,b.y,"burst");return b.t>0&&!hit&&b.x>0&&b.x<450});
effects=effects.filter(e=>{e.y-=.35*dt;e.t-=dt;return e.t>0});emotes=emotes.filter(e=>{e.y-=.35*dt;e.t-=dt;return e.t>0});if(t%120<18)send({type:"state",x,y,face});draw();requestAnimationFrame(tick)}
requestAnimationFrame(tick);
})();</script></body></html>`
          const rich = new AIRich(sock).addSection(AIRich.newLayout("Single", {
            __typename: "GenAIaeacdsnwHtmlPrimitive", payload: html, trusted_sources: []
          }))
          try { await rich.send(m.chat, { quoted: m }); return { handled: true } }
          catch (e) { console.error("[DAFPARK]", e); try { await m.react("✕") } catch {}; return m.reply("✕ Gagal membuka DAF PARK: " + e.message) }
        }
  }
