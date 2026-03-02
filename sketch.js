let rockets = [];       
let fwParticles = [];    
let starDust = [];      
let sndLaunch, sndBoom;  
let gravity = 0.15;

let isLighting = false;
let isExploding = false;
let fuseProgress = 0;
let startTime = 0;
let snapshotBtn;        
let isMobile = false; 

function preload() {
  sndLaunch = loadSound('explosion1.mp3'); 
  sndBoom = loadSound('explosion2.mp3');   
}

function setup() {
  createCanvas(windowWidth, windowHeight); 
  
  // 环境检测
  isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || windowWidth < 600;
  
  if (!isMobile) {
    snapshotBtn = { x: 50, y: 70, size: 40 };
  }
  
  noStroke();
}

function draw() {
  background(10, 10, 15, 60); 

  drawAdvancedLauncher(); 
  updateMouseTrail();

  if (isLighting) burnFuse();

  if (isExploding) {
    let timeLeft = 30 - (millis() - startTime) / 1000;
    if (timeLeft > 0) {
      if (frameCount % 45 === 0) launchRocket();
      fill(255, 180);
      textSize(isMobile ? 18 : 14);
      textAlign(LEFT, TOP);
      let textX = isMobile ? 20 : 100;
      text("✨ SHOW: " + ceil(timeLeft) + "s", textX, 30);
    } else {
      isExploding = false;
    }
  }

  updateRockets();
  updateFireworks();
  
  if (!isMobile && snapshotBtn) {
    drawSnapshotButton();
  }
}

// --- 终极交互方案：将所有逻辑统一到一个入口 ---
function handleAllInput(tx, ty) {
  // 1. 立即激活音频（移动端最关键一步）
  if (getAudioContext().state !== 'running') {
    getAudioContext().resume();
  }

  // 2. PC端拍照判定
  if (!isMobile && snapshotBtn) {
    let d = dist(tx, ty, snapshotBtn.x, snapshotBtn.y);
    if (d < snapshotBtn.size) {
      saveCanvas('My_Firework_Show', 'jpg');
      return;
    }
  }
  
  // 3. 点火判定
  // 如果还没开始点火且没在播放，则尝试启动
  if (!isLighting && !isExploding) {
    if (isMobile) {
      // 手机端：点击屏幕下半部分任何地方
      if (ty > height * 0.5) {
        startFuse();
      }
    } else {
      // PC端：点击发射器区域
      if (ty > height - 150 && tx > width/2 - 100 && tx < width/2 + 100) {
        startFuse();
      }
    }
  }
}

function startFuse() {
  isLighting = true;
  fuseProgress = 0;
}

// --- 强制区分事件，避免双重触发 ---
function mousePressed() {
  if (!isMobile) {
    handleAllInput(mouseX, mouseY);
  }
  // PC端通常不需要 return false
}

function touchStarted() {
  if (isMobile && touches.length > 0) {
    handleAllInput(touches[0].x, touches[0].y);
  }
  return false; // 阻止手机浏览器缩放和滚动，确保点击穿透到代码
}

// --- 视觉表现逻辑（保持稳定） ---
function updateMouseTrail() {
  let x = (touches.length > 0) ? touches[0].x : mouseX;
  let y = (touches.length > 0) ? touches[0].y : mouseY;
  if (abs(x - pmouseX) > 1 || abs(y - pmouseY) > 1) {
    starDust.push({x: x, y: y, size: random(3, 7), alpha: 200, vx: random(-1, 1), vy: random(-1, 1)});
  }
  for (let i = starDust.length - 1; i >= 0; i--) {
    let s = starDust[i];
    s.x += s.vx; s.y += s.vy; s.alpha -= 7;
    fill(255, 215, 100, s.alpha); 
    ellipse(s.x, s.y, s.size);
    if (s.alpha <= 0) starDust.splice(i, 1);
  }
}

function launchRocket() {
  if (sndLaunch.isLoaded()) sndLaunch.play();
  let typeChoice = floor(random(1, 4)); 
  rockets.push({
    x: random(width * 0.2, width * 0.8),
    y: height - 60,
    vy: random(-height * 0.018, -height * 0.024), 
    type: typeChoice
  });
}

function updateRockets() {
  for (let i = rockets.length - 1; i >= 0; i--) {
    let r = rockets[i];
    r.y += r.vy; r.vy += 0.25; 
    stroke(255, 150, 50, 200); strokeWeight(2);
    line(r.x, r.y, r.x, r.y + 10);
    if (r.vy >= -1) { explode(r.x, r.y, r.type); rockets.splice(i, 1); }
  }
}

function explode(x, y, type) {
  if (sndBoom.isLoaded()) sndBoom.play();
  let count = (type === 2) ? 150 : 100;
  let colorsType1 = [color('#FF595E'), color('#FFCA3A'), color('#8AC926'), color('#1982C4'), color('#6A4C93')];
  for (let i = 0; i < count; i++) {
    let angle = random(TWO_PI);
    let speed = (type === 1) ? random(4, 12) : random(2, 6);
    let p = {
      x: x, y: y, vx: cos(angle) * speed, vy: sin(angle) * speed,
      alpha: 255, type: type, history: [],
      c: (type === 1) ? random(colorsType1) : (type === 2 ? color(255, 215, 100) : color(255))
    };
    p.decay = random(1.5, 4); p.friction = (type === 2) ? 0.96 : 0.95;
    fwParticles.push(p);
  }
}

function updateFireworks() {
  strokeCap(ROUND);
  for (let i = fwParticles.length - 1; i >= 0; i--) {
    let p = fwParticles[i];
    p.vx *= p.friction; p.vy *= p.friction; p.vy += (p.type === 2) ? 0.06 : 0.15;
    p.x += p.vx; p.y += p.vy; p.alpha -= p.decay;
    p.history.push({x: p.x, y: p.y});
    if (p.history.length > 6) p.history.shift();

    if (p.type === 1) {
      stroke(red(p.c), green(p.c), blue(p.c), p.alpha); strokeWeight(random(1, 3));
      line(p.x, p.y, p.x - p.vx * 1.5, p.y - p.vy * 1.5);
    } else if (p.type === 2) {
      stroke(255, 215, 100, p.alpha); strokeWeight(1.2); noFill();
      beginShape(); for(let pos of p.history) vertex(pos.x, pos.y); endShape();
    } else {
      if (frameCount % 2 === 0) { noStroke(); fill(255, p.alpha); ellipse(p.x, p.y, random(1, 4)); }
    }
    if (p.alpha <= 0) fwParticles.splice(i, 1);
  }
}

function drawSnapshotButton() {
  push();
  fill(40, 200); stroke(255, 50); strokeWeight(1);
  ellipse(snapshotBtn.x, snapshotBtn.y, snapshotBtn.size);
  noStroke(); fill(255); textAlign(CENTER, CENTER); textSize(20);
  text("📷", snapshotBtn.x, snapshotBtn.y); 
  pop();
}

function drawAdvancedLauncher() {
  let cx = width / 2; let cy = height - 10;
  push(); rectMode(CENTER); fill(40); rect(cx, cy, 100, 20, 5);
  for(let i = 0; i < 40; i++) {
    let inter = map(i, 0, 40, 0, 1);
    let c = lerpColor(color(20, 50, 20), color(50, 100, 50), inter);
    stroke(c); line(cx - 20 + i, cy - 10, cx - 20 + i, cy - 60);
  }
  noStroke(); fill(255, 200, 0); rect(cx, cy - 25, 41, 5); rect(cx, cy - 45, 41, 5);
  fill(10); ellipse(cx, cy - 60, 40, 10); pop();

  stroke(120, 90, 60); strokeWeight(2); noFill();
  bezier(cx + 20, cy - 35, cx + 50, cy - 40, cx + 70, cy - 100, cx + 80, cy - 80);
  
  if (!isLighting && !isExploding) {
    noStroke(); fill(255, 255, 0, sin(frameCount * 0.1) * 150 + 100);
    ellipse(cx + 80, cy - 80, 20);
    fill(255); textAlign(CENTER); textSize(isMobile ? 20 : 16);
    text(isMobile ? "⭐ TAP TO START ⭐" : "CLICK READY", cx + 80, cy - 110);
  }
}

function burnFuse() {
  fuseProgress += 0.012;
  let cx = width / 2; let cy = height - 10;
  let fx = lerp(cx + 80, cx, fuseProgress);
  let fy = lerp(cy - 80, cy - 35, fuseProgress);
  fill(255, 200, 0); noStroke(); ellipse(fx, fy, 12);
  if (fuseProgress >= 1) { isLighting = false; isExploding = true; startTime = millis(); }
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }