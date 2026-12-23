// game/zonic — GALAGA arcade shooter HTML mandiri, dikirim melalui AIRich.
const __vx = require("../../lib/adapter/e4.js")
const __vdir = require("path").join(__dirname, "../../lib/ext/plugins/game").split("\\\\").join("/")
const __meta = {
  "name": "zonic",
  "command": ["zonic", "sonicdinomd"],
  "category": "game",
  "desc": "GALAGA Arcade Shooter HTML",
  "display": [".zonic — GALAGA ✈️"],
  "usage": ".zonic",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
module.exports = __vx.plugin("game/zonic", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + "/zonic.js"
  const __vxExports = {};
  const { AIRich } = require("../../lib/MessageBuilder.js");
  const pluginConfig = {
    name: "zonic",
    alias: ["sonicdinomd"],
    category: "game",
    description: "GALAGA Arcade Shooter HTML",
    usage: ".zonic",
    example: ".zonic",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isAdmin: false,
    isBotAdmin: false,
    skipRegistration: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true
  };

  const htmlCode = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;min-height:100%;background:#050817;color:#eef5ff;font-family:Arial,sans-serif}
body{padding:8px;touch-action:manipulation}
.wrap{width:100%;max-width:520px;margin:auto}
.panel{overflow:hidden;border:1px solid #263b70;border-radius:17px;background:linear-gradient(160deg,#101b3b,#070b1c);box-shadow:0 8px 24px #0008}
.top{display:flex;justify-content:space-between;align-items:center;padding:10px 13px;background:#0c1530;border-bottom:1px solid #26365e}
.brand{font-size:17px;font-weight:900;letter-spacing:2px;color:#8cecff}
.hud{display:flex;gap:10px;font-size:10px;text-align:center;color:#9eafd7}
.hud b{display:block;font-size:17px;color:#fff;margin-top:2px}
.stage{padding:8px 8px 0}
canvas{display:block;width:100%;height:auto;aspect-ratio:480/540;background:#050817;border:1px solid #1d315d;border-radius:10px}
.help{text-align:center;padding:8px 5px 3px;color:#91a5d0;font-size:10px}
.controls{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:8px;padding:10px}
.ctrl{height:54px;border:1px solid #3b65a8;border-radius:13px;background:linear-gradient(160deg,#1b3567,#101d3c);color:#e9f8ff;font-size:13px;font-weight:900;touch-action:none;user-select:none}
.ctrl.fire{background:linear-gradient(160deg,#a52c58,#541d4a);border-color:#f06b9c;color:#fff}
.ctrl:active{filter:brightness(1.35);transform:scale(.98)}
.note{text-align:center;padding:0 10px 11px;color:#7186b6;font-size:10px}
</style>
</head>
<body><div class="wrap"><section class="panel">
<header class="top"><div class="brand">✦ GALAGA</div><div class="hud"><div>SCORE<b id="score">0</b></div><div>NYAWA<b id="lives">3</b></div><div>LEVEL<b id="level">1</b></div></div></header>
<div class="stage"><canvas id="game" width="480" height="540"></canvas></div>
<div class="help" id="help">TAP MULAI • Gerakkan pesawat dan tembak formasi alien</div>
<div class="controls">
<button class="ctrl" id="left" type="button">◀ KIRI</button>
<button class="ctrl fire" id="fire" type="button">✦ TEMBAK</button>
<button class="ctrl" id="right" type="button">KANAN ▶</button>
</div>
<div class="note">Tahan tombol untuk bergerak / menembak • Keyboard: ← → dan Spasi</div>
</section></div>
<script>
(function(){
"use strict";
var canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var scoreEl=document.getElementById("score"),livesEl=document.getElementById("lives"),levelEl=document.getElementById("level"),help=document.getElementById("help");
var W=480,H=540,ship={x:240,y:480,w:30,h:27,speed:5.2};
var aliens=[],shots=[],enemyShots=[],particles=[];
var score=0,lives=3,level=1,playing=false,over=false,frame=0,moveL=false,moveR=false,firing=false,fireWait=0,enemyWait=70,formationDir=1,formationX=0,formationY=0,hitFlash=0,last=0,raf=0;
function reset(){
 score=0;lives=3;level=1;ship.x=W/2;shots=[];enemyShots=[];particles=[];frame=0;fireWait=0;enemyWait=70;formationDir=1;formationX=0;formationY=0;hitFlash=0;over=false;playing=false;
 scoreEl.textContent=score;livesEl.textContent=lives;levelEl.textContent=level;help.textContent="TAP MULAI • Gerakkan pesawat dan tembak formasi alien";makeWave();
}
function makeWave(){
 aliens=[];
 for(var row=0;row<4;row++)for(var col=0;col<8;col++)aliens.push({x:75+col*47,y:72+row*39,hp:row===0?2:1,row:row,phase:Math.random()*6.28});
 formationX=0;formationY=0;enemyWait=65;
}
function start(){if(over)reset();playing=true;over=false;help.textContent="Hancurkan semua alien! Jangan sampai pesawat terkena tembakan.";last=0;}
function burst(x,y,color,n){for(var i=0;i<n;i++){var a=Math.random()*6.283,s=1+Math.random()*3;particles.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:25+Math.random()*15,color:color});}}
function rectHit(a,b){return Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;}
function shoot(){if(!playing){start();return;}if(fireWait<=0){shots.push({x:ship.x,y:ship.y-20,w:5,h:15,vy:-8.5});fireWait=10;}}
function update(dt){
 if(!playing)return;
 frame+=dt;fireWait=Math.max(0,fireWait-dt);enemyWait-=dt;hitFlash=Math.max(0,hitFlash-dt);
 if(moveL)ship.x-=ship.speed*dt;if(moveR)ship.x+=ship.speed*dt;ship.x=Math.max(22,Math.min(W-22,ship.x));
 if(firing&&fireWait<=0)shoot();
 for(var i=shots.length-1;i>=0;i--){shots[i].y+=shots[i].vy*dt;if(shots[i].y<0)shots.splice(i,1);}
 formationX+=formationDir*(.72+level*.08)*dt;
 if(formationX>42||formationX< -42){formationDir*=-1;formationY+=8;}
 for(var a=0;a<aliens.length;a++){var al=aliens[a];al.x=75+(a%8)*47+formationX;al.y=72+Math.floor(a/8)*39+formationY+Math.sin(frame*.035+al.phase)*3;}
 if(enemyWait<=0&&aliens.length){var shooter=aliens[Math.floor(Math.random()*aliens.length)];enemyShots.push({x:shooter.x,y:shooter.y+12,w:7,h:13,vy:3.2+level*.25});enemyWait=Math.max(24,72-level*5);}
 for(var j=enemyShots.length-1;j>=0;j--){var es=enemyShots[j];es.y+=es.vy*dt;if(es.y>H){enemyShots.splice(j,1);continue;}if(rectHit({x:es.x,y:es.y,w:es.w,h:es.h},ship)){enemyShots.splice(j,1);lives--;livesEl.textContent=lives;hitFlash=12;burst(ship.x,ship.y,"#ff668d",15);if(lives<=0){endGame();return;}}}
 for(var s=shots.length-1;s>=0;s--){var sh=shots[s],hit=-1;for(var k=0;k<aliens.length;k++){var en=aliens[k];if(Math.abs(sh.x-en.x)<15&&Math.abs(sh.y-en.y)<13){hit=k;break;}}if(hit>=0){var target=aliens[hit];target.hp--;shots.splice(s,1);if(target.hp<=0){burst(target.x,target.y,"#70eaff",8);aliens.splice(hit,1);score+=10;scoreEl.textContent=score;}else burst(target.x,target.y,"#ffe57a",4);}}
 if(aliens.some(function(v){return v.y>ship.y-55;})){endGame();return;}
 if(!aliens.length){level++;levelEl.textContent=level;makeWave();help.textContent="LEVEL "+level+" • Formasi baru datang!";}
 for(var p=particles.length-1;p>=0;p--){var pt=particles[p];pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.life-=dt;if(pt.life<=0)particles.splice(p,1);}
}
function endGame(){playing=false;over=true;help.textContent="GAME OVER • Skor "+score+" • TAP ARENA UNTUK COBA LAGI";}
function draw(){
 ctx.fillStyle="#050817";ctx.fillRect(0,0,W,H);
 for(var i=0;i<65;i++){var sx=(i*83)%W,sy=(i*137+frame*.35)%(H);ctx.fillStyle=i%4===0?"#8cecff":"#52658f";ctx.globalAlpha=.35+(i%5)*.1;ctx.fillRect(sx,sy,2,2);}ctx.globalAlpha=1;
 ctx.strokeStyle="rgba(70,130,220,.12)";ctx.lineWidth=1;for(var gx=0;gx<W;gx+=40){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke();}
 aliens.forEach(function(al){ctx.save();ctx.translate(al.x,al.y);ctx.fillStyle=al.row===0?"#ff668d":al.row===1?"#ffd66e":"#71e8ff";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.beginPath();ctx.moveTo(-15,-5);ctx.quadraticCurveTo(-12,-17,0,-13);ctx.quadraticCurveTo(12,-17,15,-5);ctx.lineTo(10,7);ctx.lineTo(4,4);ctx.lineTo(0,12);ctx.lineTo(-4,4);ctx.lineTo(-10,7);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#071022";ctx.fillRect(-7,-4,4,5);ctx.fillRect(3,-4,4,5);ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(-24,8+Math.sin(frame*.15)*3);ctx.moveTo(18,0);ctx.lineTo(24,8-Math.sin(frame*.15)*3);ctx.stroke();if(al.hp>1){ctx.fillStyle="#fff";ctx.fillRect(-3,-18,6,2);}ctx.restore();});
 shots.forEach(function(sh){ctx.fillStyle="#a8f8ff";ctx.shadowColor="#57eaff";ctx.shadowBlur=12;ctx.fillRect(sh.x-2,sh.y-8,4,16);ctx.shadowBlur=0;});
 enemyShots.forEach(function(es){ctx.fillStyle="#ff668d";ctx.shadowColor="#ff335e";ctx.shadowBlur=10;ctx.beginPath();ctx.arc(es.x,es.y,4,0,6.283);ctx.fill();ctx.shadowBlur=0;});
 ctx.save();ctx.translate(ship.x,ship.y);ctx.fillStyle="#53dfff";ctx.shadowColor="#35cfff";ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(18,15);ctx.lineTo(6,10);ctx.lineTo(0,15);ctx.lineTo(-6,10);ctx.lineTo(-18,15);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#e9fbff";ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(5,5);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.fillStyle="#ffb84d";ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(0,22+Math.sin(frame*.5)*3);ctx.lineTo(5,13);ctx.fill();ctx.restore();
 particles.forEach(function(pt){ctx.globalAlpha=Math.max(0,pt.life/35);ctx.fillStyle=pt.color;ctx.fillRect(pt.x,pt.y,3,3);});ctx.globalAlpha=1;
 if(hitFlash>0){ctx.fillStyle="rgba(255,60,100,"+(hitFlash/40)+")";ctx.fillRect(0,0,W,H);}
 if(!playing){ctx.fillStyle="rgba(2,5,18,.72)";ctx.fillRect(0,0,W,H);ctx.textAlign="center";ctx.fillStyle="#8cecff";ctx.font="900 32px Arial";ctx.fillText(over?"GAME OVER":"GALAGA",W/2,H/2-20);ctx.fillStyle="#fff";ctx.font="bold 14px Arial";ctx.fillText(over?"TAP UNTUK MAIN LAGI":"TAP UNTUK MULAI",W/2,H/2+18);ctx.font="11px Arial";ctx.fillStyle="#a9badb";ctx.fillText("KIRI / KANAN • TAHAN TEMBAK",W/2,H/2+42);}
}
function loop(t){var dt=last?Math.min((t-last)/16.67,2):1;last=t;update(dt);draw();raf=requestAnimationFrame(loop);}
function bindHold(id,onDown,onUp){var el=document.getElementById(id);el.addEventListener("pointerdown",function(e){e.preventDefault();onDown();});["pointerup","pointercancel","pointerleave"].forEach(function(ev){el.addEventListener(ev,function(e){e.preventDefault();onUp();});});}
bindHold("left",function(){moveL=true;},function(){moveL=false;});
bindHold("right",function(){moveR=true;},function(){moveR=false;});
bindHold("fire",function(){firing=true;shoot();},function(){firing=false;});
canvas.addEventListener("pointerdown",function(){if(!playing)start();});
window.addEventListener("keydown",function(e){if(e.code==="ArrowLeft")moveL=true;if(e.code==="ArrowRight")moveR=true;if(e.code==="Space"){e.preventDefault();firing=true;shoot();}});
window.addEventListener("keyup",function(e){if(e.code==="ArrowLeft")moveL=false;if(e.code==="ArrowRight")moveR=false;if(e.code==="Space")firing=false;});
document.addEventListener("visibilitychange",function(){if(document.hidden){moveL=false;moveR=false;firing=false;}});
reset();raf=requestAnimationFrame(loop);
})();
</script>
</body></html>`;

  async function handler(m, { sock }) {
    if (!m?.chat || !sock) return;
    try {
      const aiRich = new AIRich(sock).addSection(
        AIRich.newLayout("Single", {
          __typename: "GenAIaeacdsnwHtmlPrimitive",
          payload: htmlCode,
          trusted_sources: []
        })
      );
      await aiRich.send(m.chat, { quoted: m });
      try { await m.react("[game]"); } catch {}
      return { handled: true };
    } catch (error) {
      console.error("[GALAGA] Error:", error);
      try { await m.react("✕"); } catch {}
      return m.reply("✕ *Gagal menjalankan GALAGA melalui .zonic*\n\n> " + error.message);
    }
  }
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports;
})
