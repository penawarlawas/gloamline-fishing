import { FISH, SPOTS, lightFor } from './state.mjs';

const W = 1280, H = 720, SURFACE = 352, TAU = Math.PI * 2;
const palettes = [
  ['#392c51', '#b36868', '#ffc487', '#566071', '#294654', '#133e47', '#22707a', '#061e2b'],
  ['#202848', '#786187', '#e9a093', '#4f5778', '#293b55', '#183b56', '#285c75', '#091d32'],
  ['#121e3c', '#36365e', '#a080a4', '#424c6e', '#233654', '#133752', '#205776', '#07172d'],
];

function ink(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function gradient(c, x, y, xx, yy, stops) {
  const g = c.createLinearGradient(x, y, xx, yy);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function glow(c, x, y, radius, core, edge) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, core); g.addColorStop(1, edge);
  c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function oval(c, x, y, rx, ry, color, stroke = false) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (stroke) { c.strokeStyle = color; c.stroke(); }
  else { c.fillStyle = color; c.fill(); }
}

function shape(c, color, points, stroke = false, width = 1) {
  c.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  if (stroke) { c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
  else { c.closePath(); c.fillStyle = color; c.fill(); }
}

function ridgeline(c, heights, base, color, seed) {
  const rand = ink(seed), points = [];
  for (let i = 0; i < heights.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      points.push([(i + j / 8) * W / (heights.length - 1), heights[i] +
        (heights[i + 1] - heights[i]) * j / 8 + (j ? (rand() - .5) * 13 : 0)]);
    }
  }
  points.push([W, heights.at(-1)], [W, base], [0, base]);
  shape(c, color, points);
}

function conifer(c, x, y, h, color) {
  const w = h * .26;
  shape(c, color, [[x,y-h],[x+w*.32,y-h*.73],[x+w*.2,y-h*.75],[x+w*.7,y-h*.4],
    [x+w*.45,y-h*.44],[x+w,y-3],[x+1,y-6],[x+1,y], [x-1,y],[x-1,y-6],
    [x-w,y-2],[x-w*.5,y-h*.44],[x-w*.75,y-h*.39],[x-w*.23,y-h*.73],[x-w*.34,y-h*.72]]);
}

function paintSky(c, palette, light, spot) {
  const rand = ink(2801);
  c.fillStyle = gradient(c, 0, 0, 0, 287, [[0,palette[0]],[.66,palette[1]],[1,palette[2]]]);
  c.fillRect(0, 0, W, SURFACE);
  const sunX = 869, sunY = 170 - light * 12;
  glow(c, sunX, sunY, 186, light === 2 ? '#aab2ff40' : '#ffb06a95', '#fbc68d00');
  oval(c, sunX, sunY, 42 - light * 5, 42 - light * 5, light === 2 ? '#d9d9f3' : '#ffdc9e');
  for (let i = 0; i < 140; i++) {
    const x = rand() * W, y = 23 + rand() * 190, a = rand(), width = rand() * 110;
    if (light === 2 && i < 62) oval(c,x,y,.4+a,.4+a,a > .65 ? '#f6e9dbaa' : '#f6e9db35');
    else if (i < 95) shape(c, i % 3 ? '#ffdad519' : '#381c4320', [[x,y],[x+width*.68,y-1-a*2],[x+width,y+a],[x+width*.48,y+1+a*2]]);
  }
  // Wind-cut clouds, each built from tapered ink strokes.
  for (let i = 0; i < 52; i++) {
    const x = 115 + rand()*975, y = 95 + Math.sin(x*.005)*38 + rand()*46;
    const w = 18 + rand()*156;
    shape(c, i%4 ? '#ffe3c424' : '#482a5528', [[x,y],[x+w*.22,y-1],[x+w*.73,y-2],[x+w,y],[x+w*.4,y+1.3]]);
  }
  ridgeline(c,[238,194,220,179,205,249,222,192,216,204,224,235],281,palette[3],12);
  ridgeline(c,[230,224,248,208,223,262,264,227,240,248,232,210],285,palette[4],24);
  ridgeline(c, spot===1 ? [249,254,271,270,283,286,266,262,252,232,217,201] :
    [213,232,247,260,272,284,283,270,271,251,230,240],288,palette[5],39);
  for (let i = 0; i < 155; i++) {
    const x = rand()*W;
    if (x>535 && x<770 || spot === 1 && x<290) continue;
    const y = 275 + rand()*13, h = 12 + rand()*62 * (1 - .71 * Math.sin(x/W*Math.PI));
    conifer(c,x,y,h, i%3 ? palette[5] : palette[4]);
  }
  paintTower(c, 958, 282, light);
  for (let i = 0; i < 7; i++) {
    const x = 640+i*27, y = 147 + Math.sin(i*.8)*13;
    shape(c,'#473c55',[[x-4,y],[x-1,y-1.5],[x+2,y+.3],[x+5,y-2]],true,1);
  }
}

function paintTower(c, x, y, light) {
  const gold = '#d0a576';
  shape(c,'#162f3c',[[x-25,y],[x-20,y-15],[x-12,y-17],[x-8,y-82],[x+8,y-82],[x+14,y-12],[x+28,y-6],[x+28,y]]);
  shape(c,'#81766c',[[x+2,y-80],[x+7,y-80],[x+13,y-15],[x+7,y-16]]);
  shape(c,'#142b37',[[x-13,y-80],[x-13,y-86],[x+13,y-86],[x+13,y-80]]);
  shape(c,gold,[[x-9,y-87],[x-9,y-101],[x+9,y-101],[x+9,y-87]]);
  shape(c,'#172b38',[[x-15,y-102],[x,y-115],[x+15,y-102],[x+13,y-99],[x-13,y-99]]);
  shape(c,'#172b38',[[x,y-112],[x,y-122]],true,1.5);
  shape(c,'#172b38',[[x-3,y-100],[x-3,y-87],[x+4,y-87],[x+4,y-101]],true,1.7);
  glow(c,x,y-94,light ? 64 : 30,'#ffd497c0','#ffb97000');
  oval(c,x,y-94,2.6,3.1,'#fff3c9');
}

function paintWater(c, palette, spot, time, light) {
  const rand = ink(1299);
  c.fillStyle=gradient(c,0,282,0,H,[[0,palette[2]],[.13,palette[6]],[.31,SPOTS[spot].tint],[1,palette[7]]]);
  c.fillRect(0,282,W,H-282);
  for(let i=0;i<164;i++) {
    const p=rand(), y=282+p*p*70, x=rand()*W, w=7+rand()*(16+p*145);
    const sun = Math.abs(x-870)<(19+170*p);
    shape(c,sun ? (light===2?'#dfd3f26a':'#ffdb947d') : i%3 ? '#102e4b43' : '#e8cbab32',
      [[x,y],[x+w*.7,y-.2],[x+w,y+.4],[x+w*.33,y+.9]]);
  }
  for(let i=0;i<22;i++) {
    const x=320+i*44, sway=Math.sin(time*.23+i*2)*16;
    shape(c,i%3?'#86e9d309':'#9defd717',[[x,346],[x+7,349],[x+sway-104,625],[x+sway-154,660]]);
  }
  for(let i=0;i<125;i++) {
    const y=357+rand()*334, x=(rand()*W+time*(8+i%9))%W, size=rand();
    oval(c,x,y,.5+size*1.6,.5+size*1.6,i%4 ? '#cee9ca24' : '#b6ffff46');
  }
  c.fillStyle=gradient(c,0,500,0,H,[[0,'#082b3880'],[1,'#081d27']]);
  ridgeline(c,spot===1?[604,596,618,634,648,682,698,657,640,621,614,598]:
    [587,622,657,664,639,668,683,649,658,625,605,551],H,c.fillStyle,37+spot);
  for(let i=0;i<41;i++) {
    const x=rand()*W,y=H-14-rand()*78,w=10+rand()*76;
    shape(c,i%4?'#0b293584':'#3b697163',[[x-w,y],[x-w*.46,y-w*.21],[x+w*.28,y-w*.28],[x+w,y+5],[x+w*.37,y+9]]);
  }
  for(const x of [38,72,111,180,219,1030,1105,1149,1225,1260]) {
    const y=H-48-rand()*20, h=29+rand()*(spot===2?151:94);
    paintReeds(c,x,y,h,time,'#29575f');
  }
  for (let i=0;i<8;i++) {
    const x=(i*157+time*(9+i%3)*1.7)%1340-30, y=440+Math.sin(i*4.4+time*.7)*49+(i%3)*44;
    paintFish(c,i%6,x,y,9+i%4*3,.05*Math.sin(time+i),i%2 ? -1:1,.22);
  }
  shape(c,'#b7f1d46e',[[0,SURFACE],[202,SURFACE+2],[421,SURFACE-1],[635,SURFACE],[869,SURFACE-2],[1080,SURFACE+1],[W,SURFACE]],true,1.3);
  shape(c,'#224854aa',[[0,SURFACE+4],[202,SURFACE+6],[421,SURFACE+3],[635,SURFACE+4],[869,SURFACE+2],[1080,SURFACE+5],[W,SURFACE+4]],true,2);
}

function paintReeds(c,x,y,height,time,color) {
  const rand=ink(x*29+20);
  for(let i=0;i<7;i++){
    const d=(rand()-.5)*58, h=height*(.36+rand()*.68), lean=Math.sin(time*.7+i)*10;
    c.beginPath(); c.moveTo(x+i*4-10,y); c.quadraticCurveTo(x+d*.2,y-h*.66,x+d+lean,y-h);
    c.strokeStyle=color; c.lineWidth=1+rand()*2.3; c.stroke();
    if(i%3===0) oval(c,x+d+lean,y-h,2.5,8,'#a884555d');
  }
}

function paintEel(c, x, y, size, angle, direction, alpha, wag) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(direction*size/42,size/42); c.globalAlpha=alpha;
  c.lineJoin='round';
  const tail = wag*.5;
  c.beginPath(); c.moveTo(-52,tail+9);
  c.bezierCurveTo(-34,-22,-24,-16,-9,-6); c.bezierCurveTo(9,7,20,-12,35,-9);
  c.quadraticCurveTo(48,-7,47,0); c.quadraticCurveTo(42,10,28,7);
  c.bezierCurveTo(13,6,7,21,-11,7); c.bezierCurveTo(-27,-6,-30,-15,-52,tail+9);
  c.fillStyle=gradient(c,0,-14,0,16,[[0,'#48395c'],[.47,'#bf8dc0'],[1,'#f6d6cb']]); c.fill();
  c.lineWidth=.85; c.strokeStyle='#f9d6e6'; c.stroke();
  const rand=ink(39);
  for(let i=0;i<13;i++) {
    const u=i/13, xx=-26+u*61;
    oval(c,xx,Math.sin(u*5.7-1.75)*5-1,1+rand(),.8+rand(),'#4834519e');
  }
  oval(c,37,-3,2.7,2.6,'#ffe6bc'); oval(c,37.6,-3,1.35,1.4,'#172336');
  shape(c,'#533c58',[[39,3],[46,2]],true,1);
  c.restore();
}

// Shared hand-painted silhouette, with anatomy and markings unique to each species.
export function paintFish(c, index, x, y, size, angle=0, direction=1, alpha=1, wag=0) {
  if(index===3) return paintEel(c,x,y,size,angle,direction,alpha,wag);
  const fish=FISH[index], pike=index===2, char=index===1;
  const body=pike?.43:index===4?.82:char?.54:.65;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(direction*size/42,size/42*body);c.globalAlpha=alpha;
  c.lineJoin='round';
  shape(c,fish.color, [[-31,0],[-53,-17+wag],[-49,0],[-55,20+wag],[-30,7]]);
  shape(c,'#183b46a8',[[-33,2],[-53,-17+wag],[-45,1],[-55,20+wag],[-29,5]]);
  shape(c,fish.color,[[-24,-14],[-15,-31],[4,-30],[13,-17],[21,-12]]);
  shape(c,'#193343a0',[[-21,-14],[-14,-28],[-4,-18],[14,-15]]);
  const skin=gradient(c,0,-22,0,24,[[0,'#163b47'],[.36,fish.color],[.73,fish.color],[1,'#e4e5b0']]);
  c.beginPath();c.moveTo(-36,1);c.bezierCurveTo(-23,-22,-7,-24,13,-20);
  c.bezierCurveTo(26,-18,34,-9,pike?51:39,-4);
  c.quadraticCurveTo(pike?56:43,2,pike?48:37,10);
  c.bezierCurveTo(19,27,-14,26,-36,1);c.fillStyle=skin;c.fill();
  c.strokeStyle='#dfefe061';c.lineWidth=1.2;c.stroke();
  c.save();c.clip();
  const rand=ink(87+index);
  for(let i=0;i<(index===5?80:54);i++){
    const xx=rand()*69-35, yy=rand()*43-21;
    if(index===0 || index===4) shape(c,'#233c4770',[[xx,yy-4],[xx+2,yy],[xx-1,yy+6],[xx-3,yy]]);
    else oval(c,xx,yy,1+rand()*2,1.2+rand()*2,index===5?'#fff4c9a8':'#2649577e');
  }
  c.restore();
  shape(c,'#203d4ab0',[[9,7],[0,19],[-10,25],[0,11]]);
  shape(c,'#233847ad',[[17,-12],[14,-3],[16,12]],true,1.5);
  oval(c,pike?32:24,-5,4.4,5.7,'#f2ecbe');oval(c,pike?33:25,-5,2.4,3.2,'#061c27');
  shape(c,'#1b3843',[[(pike?34:26),7],[(pike?48:38),3]],true,1.7);
  c.restore();
}

function paintBoat(c,x,y,bend) {
  c.save();c.translate(x,y);
  oval(c,0,12,104,13,'#061e3273');
  for(let i=0;i<6;i++) shape(c,'#e1b58436',[[-128+i*9,7+i*3],[122-i*9,6+i*3]],true,.8);
  shape(c,'#0a2834',[[-91,0],[-66,23],[48,23],[85,9],[103,-7]]);
  shape(c,gradient(c,0,-11,0,21,[[0,'#e3a971'],[.37,'#88543d'],[1,'#472d38']]),
    [[-101,-9],[-73,13],[-53,20],[49,20],[87,7],[103,-9],[67,-5],[-59,-5]]);
  shape(c,'#ffce93',[[-101,-9],[-61,-5],[65,-5],[103,-9]],true,2);
  shape(c,'#db977056',[[-72,9],[51,13],[84,5]],true,1.8);
  shape(c,'#382f38',[[-49,-8],[-48,-28],[-25,-28],[-21,-7]]);
  shape(c,'#af8c60',[[-48,-28],[-25,-28],[-20,-23],[-46,-22]]);
  shape(c,'#173439',[[7,-8],[2,-35],[15,-58],[39,-56],[45,-32],[32,-7]]);
  shape(c,'#b76546',[[7,-27],[3,-49],[14,-58],[31,-55],[39,-40],[24,-29]]);
  shape(c,'#e99462',[[12,-54],[38,-42],[49,-45],[55,-37],[43,-32],[17,-41]]);
  oval(c,24,-66,12,13,'#bd885f');
  shape(c,'#14323b',[[12,-65],[12,-75],[20,-83],[34,-81],[36,-71],[49,-67],[34,-65]]);
  shape(c,'#e6ac72',[[12,-69],[32,-70],[47,-67]],true,1.5);
  shape(c,'#17333c',[[34,-15],[60,-14],[65,-5],[35,-6]]);
  glow(c,-57,-21,35,'#ffcf82b0','#f0a25b00');
  shape(c,'#e9b65d',[[-63,-13],[-63,-29],[-51,-29],[-51,-13]],true,1.3);
  shape(c,'#f7de9c',[[-61,-15],[-61,-27],[-53,-27],[-53,-15]]);
  c.beginPath();c.moveTo(47,-39);c.quadraticCurveTo(78,-115+bend*.2,175,-127+bend);
  c.strokeStyle='#3d333b';c.lineWidth=5;c.stroke();c.strokeStyle='#efc794';c.lineWidth=1.8;c.stroke();
  c.restore();
}

function paintLine(c,s,time,originX,originY) {
  const power=s.castPower, baseX=633+power*315;
  const fighting=s.phase==='fight', biting=s.phase==='bite', casting=s.phase==='cast', landed=s.phase==='landed';
  const tired=1-Math.max(0,s.stamina)/100;
  const splashX=baseX + (fighting ? Math.sin(time*(s.surge?10:4))*17-tired*121 : Math.sin(time*2)*4);
  const splashY=SURFACE+Math.sin(time*4)*1.3;
  const fishX=landed?650:splashX+(fighting? Math.sin(time*3.2)*18+36:0);
  const fishY=landed?457:splashY+(fighting ? 105-tired*48+Math.sin(time*4)*15 : 0);
  const fishSize=fighting ? 54+FISH[s.fish].fight*9 : 0;
  const angle=Math.sin(time*6)*.16-.22;
  const mouthOffset=fishSize*(s.fish===2?1.15:s.fish===3?1.11:.91);
  const mouthX=fishX+17-Math.cos(angle)*mouthOffset, mouthY=fishY-Math.sin(angle)*mouthOffset;
  const flight=casting?Math.max(0,1-s.wait/.48):1;
  const endX=casting?originX+(baseX-originX)*flight:fishX;
  const endY=casting?originY+(splashY-originY)*flight-Math.sin(flight*Math.PI)*103:fishY;
  c.beginPath(); c.moveTo(originX,originY);
  if (fighting) {
    c.quadraticCurveTo(splashX-57,splashY-43,splashX,splashY);
    c.quadraticCurveTo(splashX+4,splashY+27,mouthX,mouthY);
  } else c.quadraticCurveTo((originX+endX)/2,(originY+endY)/2-(landed?0:38),endX,endY);
  c.strokeStyle=s.tension>82&&fighting?'#ff9c73':'#ffeed2';c.lineWidth=fighting?2.6:1.45;c.stroke();
  if (!casting && !landed) {
    for(let i=0;i<(biting||fighting?6:3);i++) {
      const pulse=(time*(biting?3:1.58)+i*.39)%2.4;
      c.lineWidth=1.1;
      oval(c,splashX,splashY,pulse*31+5,pulse*5+1,`rgba(231,255,221,${(1-pulse/2.4)*(biting?.85:.48)})`,true);
    }
  }
  if (casting || !fighting && !landed) {
    const x=casting?endX:splashX, y=casting?endY:splashY-(biting?0:6);
    glow(c,x,y,19,'#ffce78ae','#ffc46b00');
    oval(c,x,y,3.2,7,'#ff8967');oval(c,x,y+3,2.8,3,'#fff0ce');
    if(biting) {
      c.fillStyle='#ffe5a1';c.font='bold 27px Georgia';c.textAlign='center';c.fillText('!',x,y-22);
      splash(c,x,splashY,time,12);
    }
  }
  if (fighting) {
    glow(c,fishX,fishY,116,'#b6f0c23a','#9bffdd00');
    paintFish(c,s.fish,fishX+17,fishY,fishSize,angle,-1,1,Math.sin(time*15)*9);
    oval(c,mouthX,mouthY,2,2,'#fff6cb');
    splash(c,splashX,splashY,time,s.surge?28:12);
    for(let i=0;i<9;i++) oval(c,fishX+38+i*7,fishY-((time*32+i*9)%71),1.5+i%3*.9,1.5+i%3*.9,'#c3fff950',true);
  }
  if (landed) {
    const elapsed=Math.min(1, (s.time-s.landedAt)*1.9), lift=Math.sin(elapsed*Math.PI)*31;
    glow(c,fishX,fishY,160,'#f9d68565','#ffdb7400');
    for(let i=0;i<4;i++) oval(c,fishX,fishY,85+i*12,40+i*13,'#efce8951',true);
    paintFish(c,s.fish,fishX,fishY-lift,105, -.13,1,1,Math.sin(time*8)*3);
    splash(c,fishX,fishY+45,time,23);
  }
}

function splash(c,x,y,time,count) {
  const rand=ink(871);
  for(let i=0;i<count;i++){
    const age=(time*2.4+rand())%1, angle=(rand()-.5)*2.8, reach=15+rand()*53;
    const dx=Math.sin(angle)*reach*age,dy=-Math.sin(age*Math.PI)*reach*(.3+rand()*.68);
    oval(c,x+dx,y+dy,1+rand()*1.8,1+rand()*1.8,`rgba(220,253,236,${(1-age)*.85})`);
  }
}

export function createPainter(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H;
  const cached=backdrop.getContext('2d', {alpha:false});
  let backdropKey='';
  return (s, motionTime) => {
    const light=s.phase==='title'?0:lightFor(Math.max(0,s.casts-(['ready','aim'].includes(s.phase)?0:1))).sky;
    const palette=palettes[light],key=`${light}/${s.spot}`;
    if (backdropKey !== key) {
      paintSky(cached, palette, light, s.spot);
      paintWater(cached, palette, s.spot, 0, light);
      backdropKey = key;
    }
    c.drawImage(backdrop,0,0);
    const time=motionTime;
    for (let i=0; i<21; i++) {
      const x=(i*191+time*(i%4+2)*9)%W, y=290+(i*13)%60;
      shape(c,i%3?'#fbd9b02b':'#aad9d92e',[[x,y],[x+12+(i%5)*10,y]],true,1);
    }
    const x=s.phase==='title'?750:476, y=338+Math.sin(time*2.3)*2, bend=s.phase==='fight'?s.tension*.47:0;
    paintBoat(c,x,y,bend);
    if(['cast','wait','bite','fight','landed'].includes(s.phase)) paintLine(c,s,time,x+175,y-127+bend);
    for(const x of [2,20,45,71,116,1168,1198,1232,1269]) paintReeds(c,x,410,42+(x*7)%89,time,'#092c36');
    const vignette=c.createRadialGradient(684,333,170,660,340,750);
    vignette.addColorStop(0,'#061b2300');vignette.addColorStop(1,'#03141d87');
    c.fillStyle=vignette;c.fillRect(0,0,W,H);
  };
}
