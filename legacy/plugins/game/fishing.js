/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : CREATOR : DAFZZ BOT
 * © : CHANNEL : https://whatsapp.com/channel/0029VbE7ZOaBKfiAt0K1qB0b
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = fileURLToPath(new URL('.', import.meta.url));
let module = { exports: {} };
let exports = module.exports;


let handler = async (m, {
  alip,
  dinomd,
  Reply,
  isRegistered,
  isCreator,
  isPremium,
  checkLimit,
  addLimit
}) => {
  alip = alip || dinomd;

  if (!isRegistered(m.sender) && !isCreator)
    return Reply(global.mess.verifikasi);

  if (!isPremium && !isCreator)
    return Reply("✕ Fitur Fishing khusus user Premium!");

  if (checkLimit(m.sender, isPremium, isCreator))
    return Reply(global.mess.limit);

  addLimit(m.sender, isPremium, isCreator);

  try {
    await alip.sendMessage(m.chat, {
      react: {
        text: "",
        key: m.key
      }
    });
  } catch {}

  const html = String.raw`<!DOCTYPE html>

<style>

*{
  box-sizing:border-box;
  -webkit-tap-highlight-color:transparent;
  user-select:none;
}

html,
body{
  margin:0;
  padding:0;
  width:100%;
  background:transparent;
  overflow-x:hidden;
}

body{
  padding:5px;
  color:#fff;
  font-family:Arial,sans-serif;
  touch-action:manipulation;
}

/* =====================================================
   RGB BORDER
===================================================== */

.game-wrap{
  width:100%;
  max-width:600px;
  margin:auto;
  padding:2px;

  border-radius:22px;

  background:
    linear-gradient(
      120deg,
      #00eaff,
      #7a5cff,
      #ff2b91,
      #ffe66b,
      #00ffae,
      #00eaff
    );

  background-size:400% 400%;

  animation:
    rgbFlow 7s linear infinite;

  box-shadow:
    0 0 18px rgba(0,234,255,.15),
    0 15px 40px rgba(0,0,0,.65);
}

@keyframes rgbFlow{

  0%{
    background-position:0% 50%;
  }

  50%{
    background-position:100% 50%;
  }

  100%{
    background-position:0% 50%;
  }

}

/* =====================================================
   GAME CARD
===================================================== */

.game-card{
  width:100%;
  overflow:hidden;

  border-radius:20px;

  background:
    linear-gradient(
      145deg,
      #020711,
      #071526 48%,
      #020711
    );
}

/* =====================================================
   HEADER
===================================================== */

.header{
  width:100%;
  padding:11px 13px;

  display:flex;
  align-items:center;
  justify-content:space-between;

  background:
    linear-gradient(
      135deg,
      #030813,
      #0a192b
    );

  border-bottom:
    1px solid rgba(0,234,255,.13);
}

.brand{
  min-width:0;
}

.brand-small{
  font-size:8px;
  font-weight:900;
  letter-spacing:2px;
  color:#00eaff;
  text-shadow:0 0 9px rgba(0,234,255,.8);
}

.title{
  margin-top:1px;
  font-size:23px;
  line-height:25px;
  font-weight:900;
}

.subtitle{
  font-size:7px;
  color:rgba(255,255,255,.38);
  letter-spacing:1px;
  margin-top:2px;
}

.stats{
  display:flex;
  gap:8px;
  text-align:center;
  flex-shrink:0;
}

.stat b{
  display:block;
  font-size:17px;
  line-height:19px;
  color:#00eaff;
  text-shadow:0 0 9px rgba(0,234,255,.65);
}

.stat span{
  display:block;
  margin-top:2px;
  font-size:7px;
  font-weight:bold;
  color:rgba(255,255,255,.35);
}

/* =====================================================
   CONTENT
===================================================== */

.content{
  padding:9px;
}

.arena{
  width:100%;
  padding:2px;

  border-radius:17px;

  background:
    linear-gradient(
      120deg,
      #00eaff,
      #7a5cff,
      #ff2b91,
      #ffe66b,
      #00ffae,
      #00eaff
    );

  background-size:400% 400%;

  animation:
    rgbFlow 8s linear infinite;
}

.canvas-box{
  width:100%;
  aspect-ratio:1/1;
  border-radius:15px;
  overflow:hidden;
  background:#020b14;
}

#game{
  display:block;
  width:100%;
  height:100%;

  background:#020b14;

  touch-action:none;
}

.status{
  min-height:19px;
  margin:5px 0 4px;

  text-align:center;

  font-size:11px;
  line-height:19px;
  font-weight:bold;

  color:rgba(255,255,255,.9);

  text-shadow:
    0 0 8px rgba(0,234,255,.25);
}

/* =====================================================
   CONTROLS
===================================================== */

.controls{
  width:100%;
  max-width:390px;
  margin:auto;

  display:grid;

  grid-template-columns:
    repeat(3,1fr);

  gap:6px;
}

.btn{
  min-width:0;
  height:39px;

  border:
    1px solid rgba(0,234,255,.18);

  border-radius:10px;

  background:
    linear-gradient(
      145deg,
      #101e32,
      #071221
    );

  color:#fff;

  font-size:14px;
  font-weight:900;

  outline:none;

  touch-action:manipulation;

  box-shadow:
    inset 0 1px rgba(255,255,255,.04),
    0 0 8px rgba(0,234,255,.04);
}

.btn:active{
  transform:scale(.94);

  background:#122b46;

  border-color:
    rgba(0,234,255,.55);

  box-shadow:
    0 0 15px rgba(0,234,255,.25);
}

.cast{
  grid-column:1;
}

.left{
  grid-column:2;
}

.right{
  grid-column:3;
}

.action{
  grid-column:1/4;

  display:grid;
  grid-template-columns:1fr 1fr;
  gap:6px;
}

.action button{
  height:35px;

  border:
    1px solid rgba(0,234,255,.13);

  border-radius:9px;

  background:#081423;

  color:rgba(255,255,255,.86);

  font-size:10px;
  font-weight:900;
}

.tip{
  margin-top:7px;

  text-align:center;

  font-size:8px;

  color:rgba(255,255,255,.35);
}

/* =====================================================
   SMALL SCREEN
===================================================== */

@media(max-width:360px){

  .header{
    padding:9px 10px;
  }

  .title{
    font-size:20px;
  }

  .stats{
    gap:5px;
  }

  .stat b{
    font-size:15px;
  }

  .content{
    padding:7px;
  }

}

</style>

<div class="game-wrap">

<div class="game-card">

<!-- ===================================================
     HEADER
=================================================== -->

<div class="header">

  <div class="brand">

    <div class="brand-small">
      SYLPHA AI GAME
    </div>

    <div class="title">
       Fishing
    </div>

    <div class="subtitle">
      PREMIUM FISHING • CATCH THE RARE
    </div>

  </div>

  <div class="stats">

    <div class="stat">
      <b id="score">0</b>
      <span>SCORE</span>
    </div>

    <div class="stat">
      <b id="level">1</b>
      <span>LEVEL</span>
    </div>

    <div class="stat">
      <b id="best">0</b>
      <span>BEST</span>
    </div>

  </div>

</div>

<!-- ===================================================
     GAME
=================================================== -->

<div class="content">

  <div class="arena">

    <div class="canvas-box">

      <canvas
        id="game"
        width="360"
        height="360">
      </canvas>

    </div>

  </div>

  <div
    class="status"
    id="status">

    Tekan START untuk mulai!

  </div>

  <div class="controls">

    <button
      class="btn cast"
      id="cast">
       CAST
    </button>

    <button
      class="btn left"
      id="left">
      ◀
    </button>

    <button
      class="btn right"
      id="right">
      ▶
    </button>

    <div class="action">

      <button id="start">
        ▶ START / RESTART
      </button>

      <button id="sound">
         SOUND ON
      </button>

    </div>

  </div>

  <div class="tip">
    ◀ ▶ Gerakkan kail • CAST untuk memancing ikan
  </div>

</div>

</div>

</div>

<script>

/* =====================================================
   CANVAS
===================================================== */

const canvas =
  document.getElementById("game");

const ctx =
  canvas.getContext("2d");

const W=360;
const H=360;

/* =====================================================
   UI
===================================================== */

const scoreEl =
  document.getElementById("score");

const levelEl =
  document.getElementById("level");

const bestEl =
  document.getElementById("best");

const statusEl =
  document.getElementById("status");

/* =====================================================
   STATE
===================================================== */

let state="idle";

let score=0;
let level=1;
let best=0;

let hp=3;
let timeLeft=60;

let fish=[];
let particles=[];
let bubbles=[];

let lastTime=0;

let spawnTimer=0;
let secondTimer=0;

let waterTime=0;
let rgbTime=0;

let soundEnabled=true;
let audioCtx=null;

/* =====================================================
   BEST
===================================================== */

try{

  best =
    Number(
      localStorage.getItem(
        "sylpha_fishing_best_v3"
      ) || 0
    );

}catch(e){

  best=0;

}

bestEl.textContent=best;

/* =====================================================
   PREMIUM HOOK
===================================================== */

let hook={

  x:180,
  y:90,

  top:90,
  bottom:306,

  targetX:180,

  speed:4.5,

  state:"idle",

  swing:0,
  swingSpeed:0,

  caught:null

};

/* =====================================================
   AUDIO
===================================================== */

function initAudio(){

  if(!soundEnabled)
    return;

  try{

    if(!audioCtx){

      audioCtx =
        new(
          window.AudioContext ||
          window.webkitAudioContext
        )();

    }

    if(audioCtx.state==="suspended")
      audioCtx.resume();

  }catch(e){}

}

function tone(
  freq,
  duration,
  type,
  volume,
  endFreq
){

  if(!soundEnabled)
    return;

  try{

    initAudio();

    if(!audioCtx)
      return;

    const osc =
      audioCtx.createOscillator();

    const gain =
      audioCtx.createGain();

    const now =
      audioCtx.currentTime;

    osc.type =
      type || "sine";

    osc.frequency.setValueAtTime(
      freq,
      now
    );

    if(endFreq){

      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20,endFreq),
        now+duration
      );

    }

    gain.gain.setValueAtTime(
      volume || .05,
      now
    );

    gain.gain.exponentialRampToValueAtTime(
      .001,
      now+duration
    );

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);

    osc.stop(
      now+duration+.02
    );

  }catch(e){}

}

/* =====================================================
   RESET
===================================================== */

function resetGame(){

  state="idle";

  score=0;
  level=1;

  hp=3;
  timeLeft=60;

  fish=[];
  particles=[];
  bubbles=[];

  spawnTimer=0;
  secondTimer=0;

  waterTime=0;
  rgbTime=0;

  hook.x=180;
  hook.y=90;

  hook.targetX=180;

  hook.state="idle";

  hook.swing=0;
  hook.swingSpeed=0;

  hook.caught=null;

  for(
    let i=0;
    i<30;
    i++
  ){

    bubbles.push({

      x:Math.random()*W,

      y:
        145+
        Math.random()*200,

      r:
        1+
        Math.random()*3,

      speed:
        .15+
        Math.random()*.45,

      alpha:
        .08+
        Math.random()*.2

    });

  }

  updateUI();

  statusEl.textContent =
    "Tekan START untuk mulai!";

}

/* =====================================================
   START
===================================================== */

function startGame(){

  initAudio();

  resetGame();

  state="play";

  statusEl.textContent =
    " Pilih posisi kail lalu CAST!";

  tone(
    480,
    .08,
    "sine",
    .06,
    800
  );

}

/* =====================================================
   UI
===================================================== */

function updateUI(){

  scoreEl.textContent =
    Math.floor(score);

  levelEl.textContent =
    level;

  bestEl.textContent =
    best;

}

/* =====================================================
   FISH DATABASE
===================================================== */

const fishTypes=[

  {
    name:"MINNOW",
    value:8,
    size:9,
    speed:1.65,
    color:"#45ddff",
    shape:"minnow",
    rarity:"COMMON"
  },

  {
    name:"CLOWNFISH",
    value:15,
    size:13,
    speed:1.5,
    color:"#ff713d",
    shape:"clown",
    rarity:"COMMON"
  },

  {
    name:"BASS",
    value:25,
    size:17,
    speed:1.35,
    color:"#43e58a",
    shape:"bass",
    rarity:"UNCOMMON"
  },

  {
    name:"KOI",
    value:40,
    size:17,
    speed:1.3,
    color:"#ff9a3d",
    shape:"koi",
    rarity:"RARE"
  },

  {
    name:"TUNA",
    value:55,
    size:21,
    speed:2.0,
    color:"#4e9cff",
    shape:"tuna",
    rarity:"RARE"
  },

  {
    name:"PUFFER",
    value:65,
    size:16,
    speed:1.0,
    color:"#f3d84a",
    shape:"puffer",
    rarity:"EPIC"
  },

  {
    name:"SHARK",
    value:85,
    size:25,
    speed:2.15,
    color:"#8c9fff",
    shape:"shark",
    rarity:"EPIC"
  },

  {
    name:"ANGLER",
    value:105,
    size:21,
    speed:.95,
    color:"#62ffb1",
    shape:"angler",
    rarity:"EPIC"
  },

  {
    name:"JELLYFISH",
    value:120,
    size:19,
    speed:.8,
    color:"#e77cff",
    shape:"jelly",
    rarity:"LEGEND"
  },

  {
    name:"SWORDFISH",
    value:150,
    size:22,
    speed:2.45,
    color:"#78d8ff",
    shape:"sword",
    rarity:"LEGEND"
  },

  {
    name:"GOLDEN FISH",
    value:180,
    size:20,
    speed:1.6,
    color:"#ffe05c",
    shape:"gold",
    rarity:"LEGEND"
  },

  {
    name:"RAINBOW FISH",
    value:300,
    size:23,
    speed:2.1,
    color:"rgb",
    shape:"rainbow",
    rarity:"SPECIAL",
    special:true
  }

];

/* =====================================================
   RANDOM TYPE
===================================================== */

function randomFishType(){

  const r=Math.random();

  if(r<.02)
    return fishTypes[11];

  if(r<.055)
    return fishTypes[10];

  if(r<.10)
    return fishTypes[9];

  if(r<.15)
    return fishTypes[8];

  if(r<.21)
    return fishTypes[7];

  if(r<.29)
    return fishTypes[6];

  if(r<.40)
    return fishTypes[5];

  if(r<.53)
    return fishTypes[4];

  if(r<.67)
    return fishTypes[3];

  if(r<.80)
    return fishTypes[2];

  if(r<.91)
    return fishTypes[1];

  return fishTypes[0];

}

/* =====================================================
   SPAWN
===================================================== */

function spawnFish(){

  const type =
    randomFishType();

  const fromLeft =
    Math.random()>.5;

  fish.push({

    x:
      fromLeft
        ? -45
        : W+45,

    y:
      168+
      Math.random()*122,

    dir:
      fromLeft
        ? 1
        : -1,

    size:type.size,

    speed:
      type.speed+
      level*.035,

    name:type.name,

    value:type.value,

    color:type.color,

    shape:type.shape,

    rarity:type.rarity,

    special:!!type.special,

    phase:
      Math.random()*Math.PI*2,

    wiggle:
      .4+
      Math.random()*.8

  });

}

/* =====================================================
   MOVE
===================================================== */

function moveLeft(){

  if(state!=="play")
    return;

  if(
    hook.state==="down" ||
    hook.state==="up"
  )
    return;

  hook.targetX-=25;

  if(hook.targetX<30)
    hook.targetX=30;

  hook.swingSpeed=-.1;

  tone(190,.03,"square",.02);

}

function moveRight(){

  if(state!=="play")
    return;

  if(
    hook.state==="down" ||
    hook.state==="up"
  )
    return;

  hook.targetX+=25;

  if(hook.targetX>330)
    hook.targetX=330;

  hook.swingSpeed=.1;

  tone(210,.03,"square",.02);

}

/* =====================================================
   CAST
===================================================== */

function cast(){

  if(state!=="play")
    return;

  if(
    hook.state==="down" ||
    hook.state==="up"
  )
    return;

  hook.state="down";

  hook.swingSpeed=0;

  statusEl.textContent =
    " Kail turun... cari ikan!";

  tone(
    420,
    .08,
    "square",
    .05,
    700
  );

}

/* =====================================================
   CATCH
===================================================== */

function catchFish(f){

  hook.caught=f;

  hook.state="up";

  score+=f.value;

  if(score>best){

    best=Math.floor(score);

    try{

      localStorage.setItem(
        "sylpha_fishing_best_v3",
        best
      );

    }catch(e){}

  }

  level=
    Math.floor(score/150)+1;

  if(f.special){

    statusEl.textContent =
      " RAINBOW FISH! +"+
      f.value;

    for(
      let i=0;
      i<45;
      i++
    ){

      spawnParticle(
        f.x,
        f.y,
        true
      );

    }

    tone(
      520,
      .12,
      "triangle",
      .08,
      900
    );

    setTimeout(()=>{

      tone(
        800,
        .13,
        "triangle",
        .08,
        1400
      );

    },100);

  }else{

    statusEl.textContent =
      "✦ "+
      f.name+
      " • +"+
      f.value;

    for(
      let i=0;
      i<15;
      i++
    ){

      spawnParticle(
        f.x,
        f.y,
        false
      );

    }

    tone(
      680,
      .08,
      "triangle",
      .06,
      1050
    );

  }

  updateUI();

}

/* =====================================================
   FINISH
===================================================== */

function finishCast(){

  if(hook.caught){

    hook.caught=null;

    hook.state="idle";

    hook.y=hook.top;

    statusEl.textContent =
      " Mantap! CAST lagi!";

    return;

  }

  hook.state="idle";

  hook.y=hook.top;

  hp--;

  statusEl.textContent =
    " Yah, ikannya kabur!";

  tone(
    230,
    .09,
    "sawtooth",
    .04,
    120
  );

  if(hp<=0)
    gameOver();

}

/* =====================================================
   GAME OVER
===================================================== */

function gameOver(){

  state="dead";

  hook.state="idle";

  hook.y=hook.top;

  statusEl.textContent =
    " GAME OVER • START lagi!";

  tone(
    260,
    .15,
    "square",
    .06,
    140
  );

}

/* =====================================================
   COLLISION
===================================================== */

function checkFishCollision(){

  if(hook.state!=="down")
    return;

  for(
    let i=fish.length-1;
    i>=0;
    i--
  ){

    const f=fish[i];

    const dx=
      Math.abs(f.x-hook.x);

    const dy=
      Math.abs(f.y-hook.y);

    if(
      dx<f.size+9 &&
      dy<f.size+13
    ){

      fish.splice(i,1);

      catchFish(f);

      return;

    }

  }

}

/* =====================================================
   UPDATE
===================================================== */

function update(dt){

  const factor=
    Math.min(
      dt/16.67,
      2
    );

  waterTime+=dt*.001;
  rgbTime+=dt*.001;

  secondTimer+=dt;

  if(secondTimer>=1000){

    secondTimer-=1000;

    timeLeft--;

    if(timeLeft<=0){

      gameOver();

      return;

    }

  }

  level=
    Math.floor(score/150)+1;

  /* SPAWN */

  spawnTimer-=dt;

  if(spawnTimer<=0){

    spawnFish();

    spawnTimer=
      Math.max(
        350,
        820-level*22
      )+
      Math.random()*450;

  }

  /* FISH */

  fish.forEach(f=>{

    f.x+=
      f.speed*
      f.dir*
      factor;

    f.phase+=
      .045*
      factor;

    f.y+=
      Math.sin(f.phase)*
      .4*
      f.wiggle;

  });

  fish=
    fish.filter(
      f =>
        f.x>-70 &&
        f.x<W+70
    );

  /* HOOK */

  if(hook.state==="idle"){

    hook.x+=
      (
        hook.targetX-
        hook.x
      )*
      .14*
      factor;

    hook.swing+=
      hook.swingSpeed*
      factor;

    hook.swingSpeed*=.94;

  }

  if(hook.state==="down"){

    hook.y+=
      hook.speed*
      factor;

    hook.swing+=
      .05*
      factor;

    checkFishCollision();

    if(hook.y>=hook.bottom){

      hook.y=hook.bottom;

      hook.state="up";

      statusEl.textContent =
        "⇧ Tarik kail...";

    }

  }

  if(hook.state==="up"){

    hook.y-=
      hook.speed*
      .95*
      factor;

    hook.swing+=
      .055*
      factor;

    if(hook.y<=hook.top){

      hook.y=hook.top;

      finishCast();

    }

  }

  if(hook.caught){

    hook.caught.x=
      hook.x+
      Math.sin(hook.swing)*3;

    hook.caught.y=
      hook.y+20;

  }

  /* BUBBLES */

  bubbles.forEach(b=>{

    b.y-=
      b.speed*
      factor;

    b.x+=
      Math.sin(
        waterTime+
        b.y*.01
      )*.08;

    if(b.y<145){

      b.y=
        335+
        Math.random()*20;

      b.x=
        Math.random()*W;

    }

  });

  /* PARTICLES */

  particles.forEach(p=>{

    p.x+=p.vx*factor;
    p.y+=p.vy*factor;

    p.vy+=.045*factor;

    p.life-=factor;

  });

  particles=
    particles.filter(
      p=>p.life>0
    );

  updateUI();

}

/* =====================================================
   PARTICLES
===================================================== */

function spawnParticle(
  x,
  y,
  rgb
){

  particles.push({

    x:x,
    y:y,

    vx:
      (Math.random()-.5)*
      (rgb?5:3),

    vy:
      (Math.random()-.5)*
      (rgb?5:3),

    life:
      25+
      Math.random()*25,

    size:
      1.5+
      Math.random()*3,

    hue:
      Math.random()*360,

    rgb:!!rgb

  });

  if(particles.length>220)
    particles.shift();

}

/* =====================================================
   RGB COLOR
===================================================== */

function rgbColor(){

  const hue=
    (rgbTime*130)%360;

  return {

    main:
      "hsl("+hue+",100%,58%)",

    light:
      "hsl("+hue+",100%,78%)",

    dark:
      "hsl("+hue+",100%,30%)"

  };

}

/* =====================================================
   SKY
===================================================== */

function drawSky(){

  const grad=
    ctx.createLinearGradient(
      0,0,0,115
    );

  grad.addColorStop(
    0,
    "#01040b"
  );

  grad.addColorStop(
    .55,
    "#061321"
  );

  grad.addColorStop(
    1,
    "#0b2636"
  );

  ctx.fillStyle=grad;

  ctx.fillRect(
    0,
    0,
    W,
    115
  );

  /* STARS */

  for(
    let i=0;
    i<35;
    i++
  ){

    const x=
      (i*73)%W;

    const y=
      8+
      (i*31)%70;

    ctx.globalAlpha=
      .2+
      .16*
      Math.sin(
        waterTime*2+i
      );

    ctx.fillStyle="#bcefff";

    ctx.fillRect(
      x,
      y,
      1.5,
      1.5
    );

  }

  ctx.globalAlpha=1;

  /* MOON */

  ctx.globalAlpha=.16;

  ctx.fillStyle="#b9efff";

  ctx.beginPath();

  ctx.arc(
    286,
    38,
    22,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.globalAlpha=.06;

  ctx.beginPath();

  ctx.arc(
    286,
    38,
    34,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.globalAlpha=1;

  /* BOAT */

  ctx.fillStyle="#211a20";

  ctx.beginPath();

  ctx.moveTo(90,70);

  ctx.quadraticCurveTo(
    180,84,
    270,70
  );

  ctx.lineTo(247,96);

  ctx.quadraticCurveTo(
    180,106,
    113,96
  );

  ctx.closePath();

  ctx.fill();

  ctx.strokeStyle="#76564b";

  ctx.lineWidth=2;

  ctx.stroke();

  ctx.strokeStyle=
    "rgba(255,190,140,.28)";

  ctx.beginPath();

  ctx.moveTo(107,72);

  ctx.quadraticCurveTo(
    180,84,
    254,72
  );

  ctx.stroke();

  drawPerson();

}

/* =====================================================
   PERSON
===================================================== */

function drawPerson(){

  /* LEGS */

  ctx.strokeStyle="#111827";

  ctx.lineWidth=8;

  ctx.lineCap="round";

  ctx.beginPath();

  ctx.moveTo(166,79);

  ctx.lineTo(158,92);

  ctx.stroke();

  ctx.beginPath();

  ctx.moveTo(190,79);

  ctx.lineTo(202,92);

  ctx.stroke();

  /* SHOES */

  ctx.fillStyle="#04070c";

  ctx.beginPath();

  ctx.ellipse(
    154,93,
    10,4,
    -.15,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.beginPath();

  ctx.ellipse(
    205,93,
    10,4,
    .15,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* BODY */

  const bodyGrad=
    ctx.createLinearGradient(
      158,45,
      198,85
    );

  bodyGrad.addColorStop(
    0,
    "#19e8ff"
  );

  bodyGrad.addColorStop(
    .5,
    "#176cff"
  );

  bodyGrad.addColorStop(
    1,
    "#4927d8"
  );

  ctx.fillStyle=bodyGrad;

  ctx.beginPath();

  ctx.roundRect(
    158,48,
    39,36,
    10
  );

  ctx.fill();

  /* HEAD */

  ctx.fillStyle="#efbd91";

  ctx.beginPath();

  ctx.arc(
    178,
    38,
    14,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* HAIR */

  ctx.fillStyle="#111722";

  ctx.beginPath();

  ctx.arc(
    178,
    34,
    14,
    Math.PI,
    Math.PI*2
  );

  ctx.fill();

  /* CAP */

  ctx.fillStyle="#071b2f";

  ctx.beginPath();

  ctx.arc(
    178,
    29,
    13,
    Math.PI,
    Math.PI*2
  );

  ctx.fill();

  ctx.fillStyle="#00eaff";

  ctx.fillRect(
    164,
    28,
    29,
    3
  );

  /* EYES */

  ctx.fillStyle="#11151d";

  ctx.beginPath();

  ctx.arc(
    173,
    39,
    1.5,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.beginPath();

  ctx.arc(
    183,
    39,
    1.5,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* ARMS */

  const dx=
    hook.x-178;

  const armX=
    Math.max(
      -18,
      Math.min(
        18,
        dx*.18
      )
    );

  ctx.strokeStyle="#176cff";

  ctx.lineWidth=8;

  ctx.beginPath();

  ctx.moveTo(163,57);

  ctx.quadraticCurveTo(
    169+armX*.25,
    65,
    177+armX*.55,
    67
  );

  ctx.stroke();

  ctx.beginPath();

  ctx.moveTo(193,57);

  ctx.quadraticCurveTo(
    187+armX*.25,
    65,
    179+armX*.55,
    67
  );

  ctx.stroke();

  ctx.fillStyle="#efbd91";

  ctx.beginPath();

  ctx.arc(
    177+armX*.55,
    67,
    4,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.beginPath();

  ctx.arc(
    179+armX*.55,
    67,
    4,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.lineCap="butt";

}

/* =====================================================
   WATER
===================================================== */

function drawWater(){

  const grad=
    ctx.createLinearGradient(
      0,
      100,
      0,
      H
    );

  grad.addColorStop(
    0,
    "#0b465d"
  );

  grad.addColorStop(
    .35,
    "#07344d"
  );

  grad.addColorStop(
    1,
    "#020b16"
  );

  ctx.fillStyle=grad;

  ctx.fillRect(
    0,
    100,
    W,
    H-100
  );

  /* DEPTH LIGHT */

  const glow=
    ctx.createRadialGradient(
      180,
      112,
      10,
      180,
      150,
      230
    );

  glow.addColorStop(
    0,
    "rgba(0,234,255,.14)"
  );

  glow.addColorStop(
    1,
    "rgba(0,234,255,0)"
  );

  ctx.fillStyle=glow;

  ctx.fillRect(
    0,
    100,
    W,
    H-100
  );

  /* WATER LINES */

  for(
    let y=112;
    y<345;
    y+=24
  ){

    ctx.strokeStyle=
      "rgba(75,210,240,"+
      (.07+
      (y<180?.08:0))+
      ")";

    ctx.lineWidth=1;

    ctx.beginPath();

    for(
      let x=-30;
      x<W+30;
      x+=36
    ){

      const wave=
        Math.sin(
          waterTime*2+
          x*.025+
          y*.03
        )*3;

      if(x===-30)
        ctx.moveTo(
          x,
          y+wave
        );
      else
        ctx.lineTo(
          x,
          y+wave
        );

    }

    ctx.stroke();

  }

  /* SURFACE */

  ctx.strokeStyle=
    "rgba(150,240,255,.35)";

  ctx.lineWidth=1.5;

  for(
    let x=-30;
    x<W+30;
    x+=43
  ){

    const off=
      Math.sin(
        waterTime*2+
        x*.02
      )*3;

    ctx.beginPath();

    ctx.moveTo(
      x,
      102+off
    );

    ctx.quadraticCurveTo(
      x+10,
      97+off,
      x+21,
      102+off
    );

    ctx.quadraticCurveTo(
      x+32,
      107+off,
      x+43,
      102+off
    );

    ctx.stroke();

  }

  /* BUBBLES */

  bubbles.forEach(b=>{

    ctx.globalAlpha=b.alpha;

    ctx.strokeStyle="#a7efff";

    ctx.lineWidth=1;

    ctx.beginPath();

    ctx.arc(
      b.x,
      b.y,
      b.r,
      0,
      Math.PI*2
    );

    ctx.stroke();

  });

  ctx.globalAlpha=1;

}

/* =====================================================
   FISH DRAW
===================================================== */

function drawFish(f){

  ctx.save();

  ctx.translate(
    f.x,
    f.y
  );

  if(f.dir<0)
    ctx.scale(-1,1);

  let color=f.color;

  if(f.special){

    const rgb=rgbColor();

    color=rgb.main;

    ctx.globalAlpha=.13;

    ctx.fillStyle=rgb.main;

    ctx.beginPath();

    ctx.arc(
      0,
      0,
      f.size*1.8,
      0,
      Math.PI*2
    );

    ctx.fill();

    ctx.globalAlpha=1;

  }

  /* =================================================
     MINNOW
  ================================================= */

  if(f.shape==="minnow"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.ellipse(
      0,0,
      f.size,
      f.size*.48,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     CLOWNFISH
  ================================================= */

  else if(f.shape==="clown"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.ellipse(
      0,0,
      f.size,
      f.size*.62,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#fff";

    ctx.fillRect(
      -4,
      -f.size*.58,
      4,
      f.size*1.16
    );

    ctx.fillStyle="#ffb24b";

    ctx.fillRect(
      3,
      -f.size*.58,
      3,
      f.size*1.16
    );

    drawTail(f.size);

  }

  /* =================================================
     BASS
  ================================================= */

  else if(f.shape==="bass"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.moveTo(
      f.size,
      0
    );

    ctx.quadraticCurveTo(
      3,
      -f.size*.9,
      -f.size,
      -f.size*.35
    );

    ctx.quadraticCurveTo(
      -f.size*.6,
      0,
      -f.size,
      f.size*.35
    );

    ctx.quadraticCurveTo(
      3,
      f.size*.9,
      f.size,
      0
    );

    ctx.fill();

    drawTail(f.size);

    ctx.fillStyle="#baffd4";

    ctx.beginPath();

    ctx.moveTo(
      -2,
      -4
    );

    ctx.lineTo(
      5,
      -f.size
    );

    ctx.lineTo(
      10,
      -3
    );

    ctx.closePath();

    ctx.fill();

  }

  /* =================================================
     KOI
  ================================================= */

  else if(f.shape==="koi"){

    ctx.fillStyle="#fff4dc";

    ctx.beginPath();

    ctx.ellipse(
      0,0,
      f.size,
      f.size*.62,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#ef7040";

    ctx.beginPath();

    ctx.arc(
      -4,
      0,
      f.size*.48,
      0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#ffbd46";

    ctx.beginPath();

    ctx.arc(
      5,
      -3,
      f.size*.35,
      0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     TUNA
  ================================================= */

  else if(f.shape==="tuna"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.ellipse(
      0,0,
      f.size*1.15,
      f.size*.5,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#bce7ff";

    ctx.beginPath();

    ctx.ellipse(
      3,
      4,
      f.size*.8,
      f.size*.2,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     PUFFER
  ================================================= */

  else if(f.shape==="puffer"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.arc(
      0,
      0,
      f.size,
      0,
      Math.PI*2
    );

    ctx.fill();

    ctx.strokeStyle=
      "rgba(255,245,150,.8)";

    ctx.lineWidth=1;

    for(
      let a=0;
      a<Math.PI*2;
      a+=Math.PI/6
    ){

      ctx.beginPath();

      ctx.moveTo(
        Math.cos(a)*f.size*.8,
        Math.sin(a)*f.size*.8
      );

      ctx.lineTo(
        Math.cos(a)*f.size*1.25,
        Math.sin(a)*f.size*1.25
      );

      ctx.stroke();

    }

  }

  /* =================================================
     SHARK
  ================================================= */

  else if(f.shape==="shark"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.moveTo(
      f.size*1.2,
      0
    );

    ctx.quadraticCurveTo(
      4,
      -f.size*.75,
      -f.size*.75,
      -f.size*.3
    );

    ctx.quadraticCurveTo(
      -f.size,
      0,
      -f.size*.75,
      f.size*.3
    );

    ctx.quadraticCurveTo(
      4,
      f.size*.75,
      f.size*1.2,
      0
    );

    ctx.fill();

    /* dorsal fin */

    ctx.beginPath();

    ctx.moveTo(
      -2,
      -4
    );

    ctx.lineTo(
      5,
      -f.size*1.1
    );

    ctx.lineTo(
      12,
      -4
    );

    ctx.closePath();

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     ANGLER
  ================================================= */

  else if(f.shape==="angler"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      f.size,
      f.size*.72,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    /* mouth */

    ctx.strokeStyle="#061015";

    ctx.lineWidth=2;

    ctx.beginPath();

    ctx.arc(
      f.size*.7,
      2,
      6,
      0,
      Math.PI
    );

    ctx.stroke();

    /* lure */

    ctx.strokeStyle="#8bffbc";

    ctx.beginPath();

    ctx.moveTo(
      5,
      -10
    );

    ctx.quadraticCurveTo(
      12,
      -20,
      16,
      -15
    );

    ctx.stroke();

    ctx.fillStyle="#baffd5";

    ctx.beginPath();

    ctx.arc(
      16,
      -15,
      3,
      0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     JELLYFISH
  ================================================= */

  else if(f.shape==="jelly"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.arc(
      0,
      0,
      f.size,
      Math.PI,
      Math.PI*2
    );

    ctx.lineTo(
      f.size,
      5
    );

    ctx.quadraticCurveTo(
      8,
      10,
      0,
      6
    );

    ctx.quadraticCurveTo(
      -8,
      10,
      -f.size,
      5
    );

    ctx.closePath();

    ctx.fill();

    ctx.strokeStyle=color;

    ctx.lineWidth=2;

    for(
      let i=-10;
      i<=10;
      i+=7
    ){

      ctx.beginPath();

      ctx.moveTo(
        i,
        6
      );

      ctx.quadraticCurveTo(
        i-4,
        14,
        i,
        21
      );

      ctx.stroke();

    }

  }

  /* =================================================
     SWORDFISH
  ================================================= */

  else if(f.shape==="sword"){

    ctx.fillStyle=color;

    ctx.beginPath();

    ctx.ellipse(
      -2,
      0,
      f.size,
      f.size*.5,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#b9f1ff";

    ctx.beginPath();

    ctx.moveTo(
      f.size*.5,
      -3
    );

    ctx.lineTo(
      f.size+18,
      -1
    );

    ctx.lineTo(
      f.size*.5,
      3
    );

    ctx.closePath();

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     GOLD
  ================================================= */

  else if(f.shape==="gold"){

    const g=
      ctx.createLinearGradient(
        0,
        -f.size,
        0,
        f.size
      );

    g.addColorStop(
      0,
      "#fff7a0"
    );

    g.addColorStop(
      .4,
      "#ffd83d"
    );

    g.addColorStop(
      1,
      "#d88418"
    );

    ctx.fillStyle=g;

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      f.size,
      f.size*.62,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

  }

  /* =================================================
     RAINBOW
  ================================================= */

  else if(f.shape==="rainbow"){

    const rgb=rgbColor();

    const g=
      ctx.createLinearGradient(
        0,
        -f.size,
        0,
        f.size
      );

    g.addColorStop(
      0,
      rgb.light
    );

    g.addColorStop(
      .35,
      rgb.main
    );

    g.addColorStop(
      1,
      rgb.dark
    );

    ctx.fillStyle=g;

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      f.size*1.1,
      f.size*.66,
      0,0,
      Math.PI*2
    );

    ctx.fill();

    drawTail(f.size);

    ctx.strokeStyle=
      rgb.light;

    ctx.lineWidth=1.5;

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      f.size+5,
      f.size*.76,
      0,0,
      Math.PI*2
    );

    ctx.stroke();

  }

  /* =================================================
     EYE
  ================================================= */

  if(
    f.shape!=="jelly"
  ){

    ctx.fillStyle="#02060b";

    ctx.beginPath();

    ctx.arc(
      f.size*.52,
      -f.size*.18,
      2.2,
      0,
      Math.PI*2
    );

    ctx.fill();

    ctx.fillStyle="#fff";

    ctx.beginPath();

    ctx.arc(
      f.size*.62,
      -f.size*.27,
      .8,
      0,
      Math.PI*2
    );

    ctx.fill();

  }

  ctx.restore();

}

/* =====================================================
   FISH TAIL
===================================================== */

function drawTail(size){

  ctx.beginPath();

  ctx.moveTo(
    -size*.65,
    0
  );

  ctx.lineTo(
    -size-11,
    -size*.7
  );

  ctx.lineTo(
    -size-11,
    size*.7
  );

  ctx.closePath();

  ctx.fill();

}

/* =====================================================
   LABEL
===================================================== */

function drawFishLabel(f){

  if(
    f.rarity==="COMMON" ||
    f.rarity==="UNCOMMON"
  )
    return;

  ctx.save();

  ctx.font=
    "bold 7px Arial";

  ctx.textAlign="center";

  let color="#bcefff";

  if(f.special){

    color=
      rgbColor().light;

  }else if(
    f.rarity==="LEGEND"
  ){

    color="#ffe45b";

  }else{

    color="#c9bcff";

  }

  ctx.fillStyle=color;

  ctx.globalAlpha=.9;

  ctx.fillText(
    f.name,
    f.x,
    f.y-f.size-6
  );

  ctx.restore();

}

/* =====================================================
   PREMIUM ROD + HOOK
===================================================== */

function drawHook(){

  const sway=
    Math.sin(
      hook.swing
    )*
    (
      hook.state==="idle"
        ? 3
        : 7
    );

  const midX=
    (178+hook.x)/2+
    sway;

  /* =================================================
     PREMIUM ROD
  ================================================= */

  ctx.save();

  ctx.lineCap="round";

  /* rod glow */

  ctx.strokeStyle=
    "rgba(0,234,255,.15)";

  ctx.lineWidth=6;

  ctx.beginPath();

  ctx.moveTo(
    178,
    69
  );

  ctx.quadraticCurveTo(
    170,
    47,
    153,
    24
  );

  ctx.stroke();

  /* carbon rod */

  const rodGrad=
    ctx.createLinearGradient(
      178,
      70,
      153,
      24
    );

  rodGrad.addColorStop(
    0,
    "#eafaff"
  );

  rodGrad.addColorStop(
    .35,
    "#7f9bab"
  );

  rodGrad.addColorStop(
    .7,
    "#d7eaff"
  );

  rodGrad.addColorStop(
    1,
    "#00eaff"
  );

  ctx.strokeStyle=rodGrad;

  ctx.lineWidth=3;

  ctx.beginPath();

  ctx.moveTo(
    178,
    69
  );

  ctx.quadraticCurveTo(
    170,
    47,
    153,
    24
  );

  ctx.stroke();

  /* ROD TIP */

  ctx.fillStyle="#00eaff";

  ctx.beginPath();

  ctx.arc(
    153,
    24,
    3,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* =================================================
     REEL
  ================================================= */

  ctx.fillStyle="#07101c";

  ctx.strokeStyle="#8ca9bd";

  ctx.lineWidth=2;

  ctx.beginPath();

  ctx.arc(
    174,
    67,
    8,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.stroke();

  ctx.strokeStyle="#00eaff";

  ctx.lineWidth=2;

  ctx.beginPath();

  ctx.arc(
    174,
    67,
    4,
    0,
    Math.PI*2
  );

  ctx.stroke();

  /* reel handle */

  ctx.strokeStyle="#cdefff";

  ctx.lineWidth=2;

  ctx.beginPath();

  ctx.moveTo(
    169,
    71
  );

  ctx.lineTo(
    163,
    76
  );

  ctx.stroke();

  ctx.fillStyle="#00eaff";

  ctx.beginPath();

  ctx.arc(
    162,
    77,
    2.5,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* =================================================
     PREMIUM ROPE
  ================================================= */

  ctx.strokeStyle=
    "rgba(0,234,255,.13)";

  ctx.lineWidth=4;

  ctx.beginPath();

  ctx.moveTo(
    174,
    69
  );

  ctx.quadraticCurveTo(
    midX,
    hook.y*.45,
    hook.x,
    hook.y
  );

  ctx.stroke();

  ctx.strokeStyle=
    "rgba(235,250,255,.9)";

  ctx.lineWidth=1.25;

  ctx.beginPath();

  ctx.moveTo(
    174,
    69
  );

  ctx.quadraticCurveTo(
    midX,
    hook.y*.45,
    hook.x,
    hook.y
  );

  ctx.stroke();

  /* =================================================
     PREMIUM HOOK
  ================================================= */

  ctx.strokeStyle="#ffffff";

  ctx.lineWidth=2.3;

  ctx.beginPath();

  ctx.moveTo(
    hook.x,
    hook.y
  );

  ctx.lineTo(
    hook.x,
    hook.y+9
  );

  ctx.quadraticCurveTo(
    hook.x,
    hook.y+18,
    hook.x-7,
    hook.y+16
  );

  ctx.quadraticCurveTo(
    hook.x-10,
    hook.y+15,
    hook.x-8,
    hook.y+11
  );

  ctx.stroke();

  /* hook tip */

  ctx.fillStyle="#00eaff";

  ctx.beginPath();

  ctx.arc(
    hook.x-8,
    hook.y+11,
    2,
    0,
    Math.PI*2
  );

  ctx.fill();

  /* hook glow */

  ctx.globalAlpha=.16;

  ctx.fillStyle="#00eaff";

  ctx.beginPath();

  ctx.arc(
    hook.x,
    hook.y+10,
    8,
    0,
    Math.PI*2
  );

  ctx.fill();

  ctx.globalAlpha=1;

  ctx.restore();

  /* CAUGHT */

  if(hook.caught){

    drawFish({

      x:
        hook.x+
        Math.sin(hook.swing)*3,

      y:
        hook.y+21,

      size:
        hook.caught.size,

      color:
        hook.caught.color,

      dir:
        hook.caught.dir,

      shape:
        hook.caught.shape,

      special:
        hook.caught.special,

      rarity:
        hook.caught.rarity,

      name:
        hook.caught.name

    });

  }

}

/* =====================================================
   PARTICLES
===================================================== */

function drawParticles(){

  particles.forEach(p=>{

    const alpha=
      Math.max(
        0,
        p.life/50
      );

    if(p.rgb){

      ctx.fillStyle=
        "hsl("+
        (
          p.hue+
          rgbTime*180
        )+
        ",100%,65%)";

    }else{

      ctx.fillStyle="#8eefff";

    }

    ctx.globalAlpha=alpha;

    ctx.beginPath();

    ctx.arc(
      p.x,
      p.y,
      p.size,
      0,
      Math.PI*2
    );

    ctx.fill();

  });

  ctx.globalAlpha=1;

}

/* =====================================================
   HUD
===================================================== */

function drawHUD(){

  ctx.font=
    "bold 10px Arial";

  ctx.textAlign="left";

  ctx.fillStyle=
    "rgba(220,245,255,.85)";

  ctx.fillText(
    "⏱ "+timeLeft+"s",
    10,
    18
  );

  ctx.textAlign="right";

  ctx.fillStyle="#ff5577";

  ctx.fillText(
    "♡".repeat(hp)+
    "♡".repeat(3-hp),
    350,
    18
  );

  ctx.textAlign="left";

}

/* =====================================================
   DRAW
===================================================== */

function draw(){

  ctx.clearRect(
    0,
    0,
    W,
    H
  );

  drawSky();

  drawWater();

  fish.forEach(f=>{

    drawFish(f);

    drawFishLabel(f);

  });

  drawHook();

  drawParticles();

  drawHUD();

  /* IDLE */

  if(state==="idle"){

    ctx.fillStyle=
      "rgba(0,5,12,.42)";

    ctx.fillRect(
      0,
      0,
      W,
      H
    );

    ctx.textAlign="center";

    ctx.fillStyle="#e8fbff";

    ctx.font=
      "bold 20px Arial";

    ctx.fillText(
      " FISHING",
      W/2,
      170
    );

    ctx.font=
      "bold 10px Arial";

    ctx.fillStyle=
      "rgba(255,255,255,.6)";

    ctx.fillText(
      "PREMIUM FISHING",
      W/2,
      191
    );

    ctx.textAlign="left";

  }

  /* DEAD */

  if(state==="dead"){

    ctx.fillStyle=
      "rgba(0,3,8,.62)";

    ctx.fillRect(
      0,
      0,
      W,
      H
    );

    ctx.textAlign="center";

    ctx.fillStyle="#fff";

    ctx.font=
      "bold 24px Arial";

    ctx.fillText(
      "GAME OVER",
      W/2,
      170
    );

    ctx.font=
      "bold 12px Arial";

    ctx.fillStyle=
      "rgba(255,255,255,.7)";

    ctx.fillText(
      "Score: "+
      Math.floor(score),
      W/2,
      195
    );

    ctx.textAlign="left";

  }

}

/* =====================================================
   BUTTON
===================================================== */

function bindButton(
  id,
  fn
){

  document
    .getElementById(id)
    .addEventListener(
      "pointerdown",
      function(e){

        e.preventDefault();

        initAudio();

        fn();

      }
    );

}

bindButton(
  "start",
  startGame
);

bindButton(
  "cast",
  cast
);

bindButton(
  "left",
  moveLeft
);

bindButton(
  "right",
  moveRight
);

/* =====================================================
   SOUND
===================================================== */

document
  .getElementById("sound")
  .addEventListener(
    "pointerdown",
    function(e){

      e.preventDefault();

      soundEnabled=
        !soundEnabled;

      if(soundEnabled){

        this.textContent=
          " SOUND ON";

        initAudio();

        tone(
          700,
          .1,
          "sine",
          .05,
          1000
        );

      }else{

        this.textContent=
          " SOUND OFF";

      }

    }
  );

/* =====================================================
   KEYBOARD
===================================================== */

document.addEventListener(
  "keydown",
  function(e){

    if(e.key==="ArrowLeft"){

      e.preventDefault();

      moveLeft();

    }

    if(e.key==="ArrowRight"){

      e.preventDefault();

      moveRight();

    }

    if(
      e.key===" " ||
      e.key==="Enter"
    ){

      e.preventDefault();

      if(
        state==="idle" ||
        state==="dead"
      ){

        startGame();

      }else{

        cast();

      }

    }

  }
);

/* =====================================================
   LOOP
===================================================== */

function loop(time){

  if(!lastTime)
    lastTime=time;

  let dt=
    time-lastTime;

  dt=
    Math.min(
      35,
      Math.max(
        0,
        dt
      )
    );

  lastTime=time;

  if(state==="play")
    update(dt);

  draw();

  requestAnimationFrame(
    loop
  );

}

/* =====================================================
   INIT
===================================================== */

resetGame();

lastTime=
  performance.now();

requestAnimationFrame(
  loop
);

</script>`;

  await alip.relayMessage(
    m.chat,
    {
      messageContextInfo: {
        deviceListMetadata: {},
        deviceListMetadataVersion: 2,
        botMetadata: {}
      },

      botForwardedMessage: {
        message: {
          richResponseMessage: {

            messageType: 1,

            submessages: [
              {
                messageType: 2,
                messageText: " Fishing Premium RGB"
              }
            ],

            unifiedResponse: {

              data: Buffer.from(
                JSON.stringify({

                  response_id:
                    "fishing-premium-" +
                    Date.now(),

                  sections: [
                    {
                      view_model: {

                        primitive: {

                          __typename:
                            "GenAIaeacdsnwHtmlPrimitive",

                          payload:
                            html,

                          trusted_sources:
                            []

                        },

                        __typename:
                          "GenAISingleLayoutViewModel"

                      }
                    }
                  ]

                })
              ).toString("base64")

            },

            contextInfo: {

              forwardingScore: 1,

              isForwarded: true,

              forwardedAiBotMessageInfo: {

                botJid:
                  "867051314767696@bot"

              },

              forwardOrigin: 4

            }

          }

        }

      }

    },
    {}
  );

};

handler.command = ['mancing'];

handler.help = [
  "fishing"
];

handler.tags = [
  "game"
];

module.exports = handler;

export default (typeof handler !== 'undefined' ? handler : (module.exports && Object.keys(module.exports).length ? module.exports : null));
