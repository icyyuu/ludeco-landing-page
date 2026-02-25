// ==========================
// LUDECO ANIMATIONS (HOME + ABOUT)
// ==========================

window.addEventListener("load", () => {

  // ==========================
  // HOME SECTION
  // ==========================
  const homeCanvas = document.getElementById("aboutCanvas");
  const hCtx = homeCanvas.getContext("2d");

  let hWidth, hHeight;
  function resizeHome() {
    hWidth = homeCanvas.offsetWidth;
    hHeight = homeCanvas.offsetHeight;
    homeCanvas.width = hWidth;
    homeCanvas.height = hHeight;
  }
  window.addEventListener("resize", resizeHome);
  resizeHome();

  const dotCount = 150;
  const cursorRadius = 50;
  const maxFollowers = 75;

  const tailConfigs = [
    { tail: 28, speed: 4 },
    { tail: 30, speed: 5 },
    { tail: 35, speed: 7 }
  ];

  let lastMouseX = -9999;
  let lastMouseY = -9999;
  let lastMoveTime = performance.now();
  let cursorMoving = false;
  let mouse = { x: -9999, y: -9999, active: false };

  homeCanvas.addEventListener("mousemove", (e) => {
    const rect = homeCanvas.getBoundingClientRect();
    const newX = e.clientX - rect.left;
    const newY = e.clientY - rect.top;

    const dx = newX - lastMouseX;
    const dy = newY - lastMouseY;
    const distMoved = Math.sqrt(dx * dx + dy * dy);

    if (distMoved > 2) lastMoveTime = performance.now();
    cursorMoving = (performance.now() - lastMoveTime) < 100;

    mouse.x = newX;
    mouse.y = newY;
    mouse.active = true;

    lastMouseX = newX;
    lastMouseY = newY;
  });

  homeCanvas.addEventListener("mouseleave", () => {
    mouse.active = false;
    cursorMoving = false;
  });

  let currentFollowers = new Set();

  class HomeDot {
    constructor() { this.reset(true); }

    reset(initial = false) {
      const cfg = tailConfigs[Math.floor(Math.random() * tailConfigs.length)];
      this.tail = cfg.tail;
      this.speed = cfg.speed;
      this.radius = 2;

      this.x = Math.random() * hWidth;
      const full = hHeight * 2;
      this.y = initial
        ? Math.random() * full - hHeight * 0.5
        : hHeight + Math.random() * hHeight * 0.5;

      const phase = Math.random() * Math.PI * 2;
      this.path = [];
      for (let i = 0; i < this.tail; i++) {
        const offsetY = i + Math.sin((i / this.tail) * Math.PI + phase) * 2;
        this.path.push({ x: this.x, y: this.y + offsetY });
      }

      this.dead = false;
      this.alpha = 0.17;
      this.targetAlpha = 0.17;
      this.respawnDelay = 0;
      this.magnetized = false;
      this.following = false;
      this.followStart = 0;
      this.returning = false;
    }

    update(deltaTime) {
      if (this.dead) {
        this.respawnDelay -= deltaTime;
        if (this.respawnDelay <= 0) this.reset();
        return;
      }

      if (!mouse.active) {
        this.magnetized = false;
        this.following = false;
        this.returning = true;
        currentFollowers.delete(this);
        this.targetAlpha = 0.17;
      }

      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (mouse.active && dist < cursorRadius && !this.dead) {
        if (!this.magnetized) {
          this.magnetized = true;
          this.returning = false;
          this.targetAlpha = 0.75;

          if (cursorMoving) {
            if (currentFollowers.size < maxFollowers && Math.random() < 0.5) {
              this.following = true;
              currentFollowers.add(this);
              this.followStart = performance.now();
            } else this.following = false;
          } else this.following = true;
        }
      }

      const smoothing = 0.08;

      if (this.magnetized && this.following) {
        this.x += (mouse.x - this.x) * smoothing;
        this.y += (mouse.y - this.y) * smoothing;

        if (cursorMoving && performance.now() - this.followStart > 3000) {
          this.magnetized = false;
          this.following = false;
          this.returning = true;
          this.targetAlpha = 0.17;
          currentFollowers.delete(this);
        }

        const tailTip = this.path[0];
        const tailDist = Math.hypot(tailTip.x - mouse.x, tailTip.y - mouse.y);
        if (tailDist < 2) {
          this.dead = true;
          this.respawnDelay = 500 + Math.random() * 1500;
          this.magnetized = false;
          this.following = false;
          this.returning = false;
          this.targetAlpha = 0.17;
          currentFollowers.delete(this);
          return;
        }
      } else if (this.magnetized && !this.following && dist < cursorRadius) {
        const curveFactor = 0.02;
        this.x += dx * curveFactor;
        this.y += dy * curveFactor - this.speed;
      } else {
        this.y -= this.speed;
        if (this.returning) {
          this.x += (this.path[this.path.length - 1].x - this.x) * 0.1;
          this.targetAlpha = 0.17;
        }
      }

      this.alpha += (this.targetAlpha - this.alpha) * 0.05;

      const topThreshold = hHeight / 3;
      if (this.y < topThreshold) {
        const progress = 1 - this.y / topThreshold;
        this.alpha = Math.max(this.alpha, 0.15 * Math.min(progress, 1));
      }

      this.path.push({ x: this.x, y: this.y });
      if (this.path.length > this.tail) this.path.shift();

      const tailTip = this.path[0];
      if (tailTip.y < 0) {
        this.dead = true;
        this.respawnDelay = 500 + Math.random() * 1500;
        this.magnetized = false;
        this.following = false;
        this.returning = false;
        this.targetAlpha = 0.17;
        currentFollowers.delete(this);
      }
    }

    draw(ctx) {
      ctx.strokeStyle = `rgba(255,255,255,${this.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < this.path.length - 1; i++) {
        const p0 = this.path[i];
        const p1 = this.path[i + 1];
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${this.alpha})`;
      ctx.fill();
    }
  }

  const homeDots = [];
  for (let i = 0; i < dotCount; i++) homeDots.push(new HomeDot(true));

  let lastTime = performance.now();
  function animateHome(now) {
    const deltaTime = now - lastTime;
    lastTime = now;

    hCtx.clearRect(0, 0, hWidth, hHeight);
    homeDots.forEach(dot => { dot.update(deltaTime); dot.draw(hCtx); });

    requestAnimationFrame(animateHome);
  }
  animateHome(lastTime);

});







