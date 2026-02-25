// ==========================
// LUDECO ANIMATIONS (HOME + ABOUT)
// ==========================

// Reusable fiber animation function
function createFiberAnimation(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  let width, height;

  function resize() {
    width = canvas.offsetWidth;
    height = canvas.offsetHeight;
    canvas.width = width;
    canvas.height = height;
  }

  window.addEventListener("resize", resize);
  resize();

  const dotCount = 250;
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

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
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

  canvas.addEventListener("mouseleave", () => {
    mouse.active = false;
    cursorMoving = false;
  });

  let currentFollowers = new Set();

  class Dot {
    constructor() { this.reset(true); }

    reset(initial = false) {
      const cfg = tailConfigs[Math.floor(Math.random() * tailConfigs.length)];
      this.tail = cfg.tail;
      this.speed = cfg.speed;
      this.radius = 2;

      this.x = Math.random() * width;
      const full = height * 2;
      this.y = initial
        ? Math.random() * full - height * 0.5
        : height + Math.random() * height * 0.5;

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

      const topThreshold = height / 15;
      if (this.y < topThreshold) {
        const progress = 1 - this.y / topThreshold;
        this.alpha = Math.max(this.alpha, 0.15 + 0.30 * Math.min(progress, 1));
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

  const dots = [];
  for (let i = 0; i < dotCount; i++) dots.push(new Dot(true));

  let lastTime = performance.now();
  function animate(now) {
    const deltaTime = now - lastTime;
    lastTime = now;

    ctx.clearRect(0, 0, width, height);
    dots.forEach(dot => { dot.update(deltaTime); dot.draw(ctx); });

    requestAnimationFrame(animate);
  }
  animate(lastTime);
}

window.addEventListener("load", () => {
  // Initialize both fiber animations
  createFiberAnimation("dotsCanvas");      // Home section
  createFiberAnimation("checkerCanvas");   // Area checker section
});

window.addEventListener("scroll", () => {
  const navbar = document.querySelector(".navbar");
  if (window.scrollY > 0) {
    navbar.style.height = "50px"; // shrink by 30px
  } else {
    navbar.style.height = "80px"; // original height
  }
});


// Navbar fade-in logo effect
window.addEventListener("scroll", () => {
  const navbar = document.querySelector(".navbar");
  if (window.scrollY > 10) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
});


// Floating logo scroll effect
const floatingLogo = document.querySelector('.home-floating-logo');
const homeHeading = document.querySelector('.home-content h1');
const fiberDiv = document.querySelector('.fiber');
let lastScrollTop = 0;

window.addEventListener('scroll', () => {
  if (!floatingLogo || !homeHeading) return;

  const rect = homeHeading.getBoundingClientRect();
  const windowHeight = window.innerHeight;

  // When the heading reaches halfway up the viewport, start fading out the logo
  const fadeStart = windowHeight * 0.5;
  const fadeEnd = windowHeight * 0.3;

  if (rect.top < fadeStart && rect.top > fadeEnd) {
    const progress = 1 - (rect.top - fadeEnd) / (fadeStart - fadeEnd);
    floatingLogo.style.opacity = 1 - progress;
  } else if (rect.top <= fadeEnd) {
    floatingLogo.style.opacity = 0;
  } else {
    floatingLogo.style.opacity = 1;
  }

  // Hide fiber section when scrolling downwards
  const currentScrollTop = window.scrollY;
  if (fiberDiv) {
    if (currentScrollTop > lastScrollTop && currentScrollTop > 50) {
      // Scrolling downwards
      fiberDiv.style.opacity = '0';
      fiberDiv.style.pointerEvents = 'none';
    } else if (currentScrollTop === 0 || currentScrollTop < lastScrollTop) {
      // Scrolling upwards or at top
      fiberDiv.style.opacity = '1';
      fiberDiv.style.pointerEvents = 'auto';
    }
  }
  lastScrollTop = currentScrollTop <= 0 ? 0 : currentScrollTop;
});

// ==========================
// CAROUSEL - OUR PARTNERS
// ==========================
document.addEventListener('DOMContentLoaded', function() {
  const carouselTrack = document.querySelector('.carousel-track');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const dotsContainer = document.getElementById('carouselDots');
  let currentIndex = 0;
  let touchStartX = 0;
  let touchEndX = 0;

  const cards = document.querySelectorAll('.our-partners-card');
  const totalCards = cards.length;
  
  // Determine cards per view based on screen size
  function getCardsPerView() {
    if (window.innerWidth <= 480) {
      return 1;
    } else if (window.innerWidth <= 768) {
      return 2;
    } else {
      return 3;
    }
  }
  
  let cardsPerView = getCardsPerView();
  let totalSlides = Math.ceil(totalCards / cardsPerView);

  // Create dots
  function createDots() {
    dotsContainer.innerHTML = '';
    totalSlides = Math.ceil(totalCards / cardsPerView);
    for (let i = 0; i < totalSlides; i++) {
      const dot = document.createElement('div');
      dot.className = `carousel-dot ${i === 0 ? 'active' : ''}`;
      dot.addEventListener('click', () => goToSlide(i));
      dotsContainer.appendChild(dot);
    }
  }
  
  createDots();

  function updateCarousel() {
    const translateValue = -currentIndex * (100 / cardsPerView);
    carouselTrack.style.transform = `translateX(${translateValue}%)`;
    
    // Update dots
    document.querySelectorAll('.carousel-dot').forEach((dot, index) => {
      dot.classList.toggle('active', index === currentIndex);
    });
  }

  function nextSlide() {
    currentIndex = (currentIndex + 1) % totalSlides;
    updateCarousel();
  }

  function prevSlide() {
    currentIndex = (currentIndex - 1 + totalSlides) % totalSlides;
    updateCarousel();
  }

  function goToSlide(index) {
    currentIndex = index;
    updateCarousel();
  }

  // Button clicks
  if (nextBtn) nextBtn.addEventListener('click', nextSlide);
  if (prevBtn) prevBtn.addEventListener('click', prevSlide);
  
  // Touch/swipe functionality for mobile
  const carouselContainer = document.querySelector('.carousel-container');
  let touchStartY = 0;
  let touchEndY = 0;
  let isSwiping = false;

  function handleTouchStart(e) {
    isSwiping = true;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }

  function handleTouchMove(e) {
    if (!isSwiping) return;
    touchEndX = e.touches[0].clientX;
    touchEndY = e.touches[0].clientY;
  }

  function handleTouchEnd(e) {
    if (!isSwiping) return;
    isSwiping = false;
    if (e.changedTouches.length > 0) {
      touchEndX = e.changedTouches[0].clientX;
      touchEndY = e.changedTouches[0].clientY;
    }
    handleSwipe();
  }
  
  function handleSwipe() {
    const swipeDistance = touchStartX - touchEndX;
    const verticalDistance = Math.abs(touchStartY - touchEndY);
    const horizontalDistance = Math.abs(touchStartX - touchEndX);
    
    if (horizontalDistance > verticalDistance && horizontalDistance > 50) {
      if (swipeDistance > 50) {
        nextSlide();
      } else if (swipeDistance < -50) {
        prevSlide();
      }
    }
  }
  
  // Add touch events to carousel container
  if (carouselContainer) {
    carouselContainer.addEventListener('touchstart', handleTouchStart, false);
    carouselContainer.addEventListener('touchmove', handleTouchMove, false);
    carouselContainer.addEventListener('touchend', handleTouchEnd, false);
  }
  
  // Handle window resize
  window.addEventListener('resize', function() {
    const newCardsPerView = getCardsPerView();
    if (newCardsPerView !== cardsPerView) {
      cardsPerView = newCardsPerView;
      currentIndex = 0; // Reset to first slide
      createDots();
      updateCarousel();
    }
  });
});

// ==========================
// BUTTON STATE MANAGEMENT
// ==========================
document.addEventListener('DOMContentLoaded', function() {
  // Reset button states when clicking buttons
  const buttons = document.querySelectorAll('.btn-fill');
  buttons.forEach(button => {
    button.addEventListener('mousedown', function() {
      this.style.background = '#003087';
      this.style.borderColor = '#003087';
    });
    
    button.addEventListener('mouseup', function() {
      this.style.background = '#003087';
      this.style.borderColor = '#003087';
    });

    button.addEventListener('touchstart', function() {
      this.style.background = '#003087';
      this.style.borderColor = '#003087';
    });

    button.addEventListener('touchend', function() {
      this.style.background = '#003087';
      this.style.borderColor = '#003087';
    });
  });
});

// Mobile navigation toggle (sidebar + overlay)
document.addEventListener('DOMContentLoaded', function() {
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelectorAll('.navbar nav a');
  let overlay = document.querySelector('.nav-overlay');

  if (!navToggle) return;

  // Ensure overlay exists
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'nav-overlay';
    document.body.appendChild(overlay);
  }

  function closeNav() {
    document.body.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
    overlay.classList.remove('visible');
  }

  function openNav() {
    document.body.classList.add('nav-open');
    navToggle.setAttribute('aria-expanded', 'true');
    overlay.classList.add('visible');
  }

  navToggle.addEventListener('click', function(e) {
    e.stopPropagation();
    const isOpen = document.body.classList.contains('nav-open');
    if (isOpen) closeNav(); else openNav();
  });

  // Close when clicking a link
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      closeNav();
    });
  });

  // Close when clicking overlay (only if on mobile)
  overlay.addEventListener('click', function(e) {
    if (window.innerWidth <= 768) {
      closeNav();
    }
  });

  // Close on resize to desktop
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) closeNav();
  });
});


//FAQs section transition behaviour
document.addEventListener('DOMContentLoaded', function() {
  const detailsElements = document.querySelectorAll('details');
  
  detailsElements.forEach(details => {
    details.addEventListener('toggle', function() {
      if (this.open) {
        // Close all other details
        detailsElements.forEach(otherDetails => {
          if (otherDetails !== this) {
            otherDetails.open = false;
          }
        });
      }
    });
  });
});