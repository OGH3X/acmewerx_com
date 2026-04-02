(function() {
  'use strict';

  let clientSwiper = null;
  let contentSwiper = null;
  let particleAnimations = [];
  let highlighters = [];

  class ParticleAnimation {
    constructor(el, { quantity = 30, staticity = 50, ease = 50 } = {}) {
      this.canvas = el;
      this.canvasContainer = this.canvas.parentElement;
      this.context = this.canvas.getContext('2d');
      this.dpr = window.devicePixelRatio || 1;
      this.settings = { quantity: Number(quantity) || 30, staticity: Number(staticity) || 50, ease: Number(ease) || 50 };
      this.circles = [];
      this.mouse = { x: 0, y: 0 };
      this.canvasSize = { w: 0, h: 0 };
      this.frameId = null;
      this.onMouseMove = this.onMouseMove.bind(this);
      this.initCanvas = this.initCanvas.bind(this);
      this.animate = this.animate.bind(this);
      this.init();
    }

    init() {
      this.initCanvas();
      this.frameId = window.requestAnimationFrame(this.animate);
      window.addEventListener('resize', this.initCanvas);
      window.addEventListener('mousemove', this.onMouseMove);
    }

    destroy() {
      window.removeEventListener('resize', this.initCanvas);
      window.removeEventListener('mousemove', this.onMouseMove);
      if (this.frameId) {
        window.cancelAnimationFrame(this.frameId);
      }
    }

    initCanvas() {
      this.circles.length = 0;
      this.canvasSize.w = this.canvasContainer.offsetWidth;
      this.canvasSize.h = this.canvasContainer.offsetHeight;
      this.canvas.width = this.canvasSize.w * this.dpr;
      this.canvas.height = this.canvasSize.h * this.dpr;
      this.canvas.style.width = `${this.canvasSize.w}px`;
      this.canvas.style.height = `${this.canvasSize.h}px`;
      this.context.setTransform(1, 0, 0, 1, 0, 0);
      this.context.scale(this.dpr, this.dpr);
      this.drawParticles();
    }

    onMouseMove(event) {
      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left - (this.canvasSize.w / 2);
      const y = event.clientY - rect.top - (this.canvasSize.h / 2);
      const inside = x < (this.canvasSize.w / 2) && x > -(this.canvasSize.w / 2) && y < (this.canvasSize.h / 2) && y > -(this.canvasSize.h / 2);
      if (inside) {
        this.mouse.x = x;
        this.mouse.y = y;
      }
    }

    circleParams() {
      return {
        x: Math.floor(Math.random() * this.canvasSize.w),
        y: Math.floor(Math.random() * this.canvasSize.h),
        translateX: 0,
        translateY: 0,
        size: Math.floor(Math.random() * 2) + 1,
        alpha: 0,
        targetAlpha: parseFloat((Math.random() * 0.6 + 0.1).toFixed(1)),
        dx: (Math.random() - 0.5) * 0.2,
        dy: (Math.random() - 0.5) * 0.2,
        magnetism: 0.1 + Math.random() * 4
      };
    }

    clearContext() {
      this.context.clearRect(0, 0, this.canvasSize.w, this.canvasSize.h);
    }

    drawCircle(circle, update = false) {
      this.context.translate(circle.translateX, circle.translateY);
      this.context.beginPath();
      this.context.arc(circle.x, circle.y, circle.size, 0, 2 * Math.PI);
      this.context.fillStyle = `rgba(255, 255, 255, ${circle.alpha})`;
      this.context.fill();
      this.context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!update) {
        this.circles.push(circle);
      }
    }

    drawParticles() {
      this.clearContext();
      for (let i = 0; i < this.settings.quantity; i += 1) {
        this.drawCircle(this.circleParams());
      }
    }

    remapValue(value, start1, end1, start2, end2) {
      const remapped = ((value - start1) * (end2 - start2)) / (end1 - start1) + start2;
      return remapped > 0 ? remapped : 0;
    }

    animate() {
      this.clearContext();
      this.circles.forEach((circle, index) => {
        const edge = [
          circle.x + circle.translateX - circle.size,
          this.canvasSize.w - circle.x - circle.translateX - circle.size,
          circle.y + circle.translateY - circle.size,
          this.canvasSize.h - circle.y - circle.translateY - circle.size
        ];
        const closestEdge = edge.reduce((a, b) => Math.min(a, b));
        const remapClosestEdge = this.remapValue(closestEdge, 0, 20, 0, 1).toFixed(2);

        if (remapClosestEdge > 1) {
          circle.alpha += 0.02;
          if (circle.alpha > circle.targetAlpha) circle.alpha = circle.targetAlpha;
        } else {
          circle.alpha = circle.targetAlpha * remapClosestEdge;
        }

        circle.x += circle.dx;
        circle.y += circle.dy;
        circle.translateX += ((this.mouse.x / (this.settings.staticity / circle.magnetism)) - circle.translateX) / this.settings.ease;
        circle.translateY += ((this.mouse.y / (this.settings.staticity / circle.magnetism)) - circle.translateY) / this.settings.ease;

        if (circle.x < -circle.size || circle.x > this.canvasSize.w + circle.size || circle.y < -circle.size || circle.y > this.canvasSize.h + circle.size) {
          this.circles.splice(index, 1);
          this.drawCircle(this.circleParams());
        } else {
          this.drawCircle(circle, true);
        }
      });

      this.frameId = window.requestAnimationFrame(this.animate);
    }
  }

  class Highlighter {
    constructor(containerElement) {
      this.container = containerElement;
      this.boxes = Array.from(this.container.children);
      this.mouse = { x: 0, y: 0 };
      this.containerSize = { w: 0, h: 0 };
      this.initContainer = this.initContainer.bind(this);
      this.onMouseMove = this.onMouseMove.bind(this);
      this.init();
    }

    init() {
      this.initContainer();
      window.addEventListener('resize', this.initContainer);
      window.addEventListener('mousemove', this.onMouseMove);
    }

    destroy() {
      window.removeEventListener('resize', this.initContainer);
      window.removeEventListener('mousemove', this.onMouseMove);
    }

    initContainer() {
      this.containerSize.w = this.container.offsetWidth;
      this.containerSize.h = this.container.offsetHeight;
    }

    onMouseMove(event) {
      const rect = this.container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const inside = x < this.containerSize.w && x > 0 && y < this.containerSize.h && y > 0;

      if (!inside) return;

      this.mouse.x = x;
      this.mouse.y = y;
      this.boxes.forEach((box) => {
        const boxX = -(box.getBoundingClientRect().left - rect.left) + this.mouse.x;
        const boxY = -(box.getBoundingClientRect().top - rect.top) + this.mouse.y;
        box.style.setProperty('--mouse-x', `${boxX}px`);
        box.style.setProperty('--mouse-y', `${boxY}px`);
      });
    }
  }

  const destroyInstances = () => {
    if (clientSwiper) {
      clientSwiper.destroy(true, true);
      clientSwiper = null;
    }

    if (contentSwiper) {
      contentSwiper.destroy(true, true);
      contentSwiper = null;
    }

    particleAnimations.forEach((instance) => instance.destroy());
    particleAnimations = [];

    highlighters.forEach((instance) => instance.destroy());
    highlighters = [];
  };

  const initAOS = () => {
    if (!window.AOS) return;

    if (!window.__acmewerxAOSInitialized) {
      window.AOS.init({
        once: true,
        disable: 'phone',
        duration: 1000,
        easing: 'ease-out-cubic'
      });
      window.__acmewerxAOSInitialized = true;
      return;
    }

    window.AOS.refreshHard();
  };

  const initSwipers = () => {
    if (!window.Swiper) return;

    if (document.querySelector('.clients-carousel')) {
      clientSwiper = new window.Swiper('.clients-carousel', {
        slidesPerView: 'auto',
        spaceBetween: 64,
        centeredSlides: true,
        loop: true,
        speed: 5000,
        noSwiping: true,
        noSwipingClass: 'swiper-slide',
        autoplay: {
          delay: 0,
          disableOnInteraction: true
        }
      });
    }

    if (document.querySelector('.stellar-carousel')) {
      contentSwiper = new window.Swiper('.stellar-carousel', {
        breakpoints: {
          320: { slidesPerView: 1 },
          640: { slidesPerView: 2 },
          1024: { slidesPerView: 3 }
        },
        grabCursor: true,
        loop: false,
        centeredSlides: false,
        initialSlide: 0,
        spaceBetween: 24,
        navigation: {
          nextEl: '.carousel-next',
          prevEl: '.carousel-prev'
        }
      });
    }
  };

  const initParticles = () => {
    document.querySelectorAll('[data-particle-animation]').forEach((canvas) => {
      particleAnimations.push(new ParticleAnimation(canvas, {
        quantity: canvas.dataset.particleQuantity,
        staticity: canvas.dataset.particleStaticity,
        ease: canvas.dataset.particleEase
      }));
    });
  };

  const initHighlighters = () => {
    document.querySelectorAll('[data-highlighter]').forEach((element) => {
      highlighters.push(new Highlighter(element));
    });
  };

  const init = () => {
    destroyInstances();
    initAOS();
    initSwipers();
    initParticles();
    initHighlighters();
  };

  window.AcmewerxRuntime = Object.freeze({
    init
  });
})();
