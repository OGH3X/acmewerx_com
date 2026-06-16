(function() {
  'use strict';

  let clientSwiper = null;
  let contentSwiper = null;
  let particleAnimations = [];
  let highlighters = [];
  let popoutModal = null;
  let popoutFrame = null;
  let popoutTitle = null;
  let popoutLastFocus = null;

  const setBodyScrollLocked = (locked) => {
    document.body.style.overflow = locked ? 'hidden' : '';
  };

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

  const closePopout = () => {
    if (!popoutModal || popoutModal.classList.contains('hidden')) return;
    popoutModal.classList.add('hidden');
    setBodyScrollLocked(false);
    if (popoutFrame) {
      popoutFrame.src = 'about:blank';
    }
    if (popoutLastFocus && typeof popoutLastFocus.focus === 'function') {
      popoutLastFocus.focus();
    }
    popoutLastFocus = null;
  };

  const openPopout = (url, title, trigger) => {
    if (!url) return;

    let parsedUrl = null;
    try {
      parsedUrl = new URL(url, window.location.origin);
    } catch (error) {
      parsedUrl = null;
    }

    const hostname = parsedUrl ? parsedUrl.hostname.toLowerCase() : '';
    const isThirdPartyForm = hostname.includes('booking.builderall.com') || hostname.includes('app.mailingboss.com');

    if (isThirdPartyForm) {
      setBodyScrollLocked(false);
      const popup = window.open(
        parsedUrl.href,
        'acmewerxFormWindow',
        'noopener,noreferrer,width=1200,height=900,resizable=yes,scrollbars=yes'
      );
      if (popup) {
        popup.focus();
      } else {
        window.alert('Please allow popups for this site to continue.');
      }
      return;
    }

    if (!popoutModal || !popoutFrame) return;
    popoutLastFocus = trigger || null;
    popoutTitle.textContent = title || 'Embedded Content';
    popoutFrame.src = url;
    popoutModal.classList.remove('hidden');
    setBodyScrollLocked(true);
  };

  const ensurePopoutModal = () => {
    if (popoutModal) return;

    popoutModal = document.createElement('div');
    popoutModal.className = 'hidden fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-sm p-3 sm:p-4 md:p-6';
    popoutModal.setAttribute('role', 'dialog');
    popoutModal.setAttribute('aria-modal', 'true');
    popoutModal.innerHTML = `
      <div class="mx-auto h-full w-full max-w-6xl rounded-2xl border border-slate-800 bg-slate-950/95 shadow-2xl flex flex-col overflow-hidden">
        <div class="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3 sm:px-5">
          <p data-popout-title class="text-sm sm:text-base text-slate-100">Embedded Content</p>
          <button type="button" data-popout-close class="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300 hover:text-white hover:border-slate-500">Close</button>
        </div>
        <div class="flex-1 min-h-0">
          <iframe data-popout-frame title="Popout content" class="h-full w-full border-0 bg-slate-950" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; fullscreen"></iframe>
        </div>
      </div>
    `;

    document.body.appendChild(popoutModal);
    popoutFrame = popoutModal.querySelector('[data-popout-frame]');
    popoutTitle = popoutModal.querySelector('[data-popout-title]');

    popoutModal.addEventListener('click', (event) => {
      if (event.target === popoutModal || event.target.closest('[data-popout-close]')) {
        closePopout();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closePopout();
      }
    });
  };

  const initPopouts = () => {
    ensurePopoutModal();

    if (popoutModal && popoutModal.classList.contains('hidden')) {
      // Fail-safe: route transitions and re-init should never leave scrolling locked.
      setBodyScrollLocked(false);
    }

    document.querySelectorAll('[data-popout-trigger]').forEach((trigger) => {
      if (trigger.dataset.popoutBound === 'true') return;
      trigger.dataset.popoutBound = 'true';
      trigger.addEventListener('click', () => {
        openPopout(trigger.dataset.popoutUrl, trigger.dataset.popoutTitle, trigger);
      });
    });

    if (window.__acmewerxPopoutDelegationBound) return;
    window.__acmewerxPopoutDelegationBound = true;

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;

      const href = link.getAttribute('href') || '';
      const isMatchedPopoutUrl = (rawHref) => {
        try {
          const parsed = new URL(rawHref, window.location.origin);
          const host = parsed.hostname.toLowerCase();
          const path = parsed.pathname.toLowerCase();

          const isSubscribe = host.includes('app.mailingboss.com')
            && path.includes('/lists/')
            && path.includes('/subscribe');
          const isBooking = host.includes('booking.builderall.com')
            && path.startsWith('/c/drwhetsel/acmewerx');

          return Object.freeze({
            isSubscribe,
            isBooking
          });
        } catch (error) {
          return Object.freeze({
            isSubscribe: false,
            isBooking: false
          });
        }
      };
      const match = isMatchedPopoutUrl(href);
      const isSubscribeCta = match.isSubscribe;
      const isBookingCta = match.isBooking;

      if (!isSubscribeCta && !isBookingCta) return;

      event.preventDefault();
      openPopout(
        href,
        isSubscribeCta ? 'ACMEWERX Newsletter Subscribe' : 'ACMEWERX Advisory Booking',
        link
      );
    });
  };

  const init = () => {
    destroyInstances();
    initAOS();
    initSwipers();
    initParticles();
    initHighlighters();
    initPopouts();
  };

  window.AcmewerxRuntime = Object.freeze({
    init
  });
})();
