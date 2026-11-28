(() => {
  "use strict";

  const select = (selector, context = document) => context.querySelector(selector);
  const selectAll = (selector, context = document) => [...context.querySelectorAll(selector)];

  // Hide the opening screen after the document is ready.
  const loader = select(".page-loader");
  const hideLoader = () => window.setTimeout(() => loader?.classList.add("is-hidden"), 450);
  if (document.readyState === "complete") hideLoader();
  else window.addEventListener("load", hideLoader, { once: true });
  window.setTimeout(hideLoader, 2200); // Fallback for slow third-party resources.

  // Mobile navigation.
  const menuButton = select(".menu-toggle");
  const nav = select(".main-nav");
  const backdrop = select(".nav-backdrop");
  const syncMenu = (open) => {
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    nav?.classList.toggle("is-open", open);
    backdrop?.classList.toggle("is-visible", open);
    document.body.classList.toggle("menu-open", open);
  };
  const closeMenu = () => syncMenu(false);

  menuButton?.addEventListener("click", () => {
    syncMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });

  selectAll(".main-nav a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });
  backdrop?.addEventListener("click", closeMenu);
  document.addEventListener("click", event => {
    if (nav?.classList.contains("is-open") &&
        !nav.contains(event.target) &&
        !menuButton?.contains(event.target)) closeMenu();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 720) closeMenu();
  });

  // Highlight the menu item for the section currently on screen.
  const navLinks = selectAll(".main-nav a[href^='#']");
  const sectionById = new Map();
  navLinks.forEach(link => {
    const id = link.getAttribute("href").slice(1);
    const section = document.getElementById(id);
    if (section) sectionById.set(section, link);
  });
  const navSections = [...sectionById.keys()];
  if (navSections.length && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const activeLink = sectionById.get(entry.target);
        if (!activeLink) return;
        navLinks.forEach(link => link.classList.toggle("is-active", link === activeLink));
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    navSections.forEach(section => navObserver.observe(section));
  }

  // Before / After comparison sliders.
  const baSliders = selectAll("[data-ba-slider]");
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  baSliders.forEach(slider => {
    const after = select(".ba-after", slider);
    const handle = select(".ba-handle", slider);
    const knob = select(".ba-knob", slider);
    if (!after || !handle) return;
    let dragging = false;
    let sliderRect = null;

    const setPos = (percent) => {
      const pos = clamp(percent, 0, 100);
      after.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
      handle.style.left = `${pos}%`;
      if (knob) knob.setAttribute("aria-valuenow", String(Math.round(pos)));
    };
    const posFromEvent = (clientX) => {
      if (!sliderRect) sliderRect = slider.getBoundingClientRect();
      return sliderRect.width ? ((clientX - sliderRect.left) / sliderRect.width) * 100 : 50;
    };

    setPos(50);
    slider.classList.add("is-set");

    const start = (event) => {
      dragging = true;
      sliderRect = slider.getBoundingClientRect();
      slider.classList.add("is-dragging");
      if (event.pointerType !== "mouse" || event.isPrimary) setPos(posFromEvent(event.clientX));
      try { event.target.setPointerCapture?.(event.pointerId); } catch { /* not critical */ }
    };
    const move = (event) => {
      if (!dragging) return;
      event.preventDefault();
      setPos(posFromEvent(event.clientX));
    };
    const end = () => {
      dragging = false;
      slider.classList.remove("is-dragging");
      sliderRect = null;
    };

    slider.addEventListener("pointerdown", start);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

    knob?.addEventListener("keydown", event => {
      const current = Number(knob.getAttribute("aria-valuenow")) || 50;
      let next = null;
      if (event.key === "ArrowLeft") next = current - 5;
      else if (event.key === "ArrowRight") next = current + 5;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = 100;
      if (next === null) return;
      event.preventDefault();
      setPos(next);
    });
  });

  const header = select(".site-header");
  const syncHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  const slides = selectAll(".hero-slide");
  const dots = selectAll(".hero-dot");
  const slideCurrent = select("#slide-current");
  let slideIndex = 0;
  let slideTimer;
  const showSlide = (index) => {
    if (!slides.length) return;
    slideIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === slideIndex));
    dots.forEach((dot, i) => {
      const active = i === slideIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-current", active ? "true" : "false");
    });
    if (slideCurrent) slideCurrent.textContent = String(slideIndex + 1).padStart(2, "0");
  };
  const queueSlides = () => {
    window.clearInterval(slideTimer);
    if (slides.length > 1) slideTimer = window.setInterval(() => showSlide(slideIndex + 1), 7000);
  };
  dots.forEach((dot, index) => dot.addEventListener("click", () => {
    showSlide(index);
    queueSlides();
  }));
  queueSlides();

  // Scroll progress.
  const progressBar = select(".scroll-progress span");
  let scrollTicking = false;
  const updateScrollProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (progressBar) progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    scrollTicking = false;
  };
  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateScrollProgress);
      scrollTicking = true;
    }
  }, { passive: true });
  updateScrollProgress();

  // Reveal content as it enters the viewport.
  const revealItems = selectAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.13, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  // Footer year.
  const year = select("#current-year");
  if (year) year.textContent = new Date().getFullYear();

  // Set the form start time to help the PHP endpoint reject automated spam.
  const form = select("#contact-form");
  const startField = select("#form-started-at");
  if (startField) startField.value = String(Math.floor(Date.now() / 1000));

  // Contact form: sends to contact.php on a PHP-enabled host.
  const status = select("#form-status");
  const submitButton = select(".submit-button");
  const swal = select("#swal");
  const swalTitle = select("#swal-title");
  const swalText = select("#swal-text");
  const swalIcon = select("#swal-icon");
  const swalOk = select("#swal-ok");
  const showAlert = (title, message, type = "success") => {
    if (!swal) return;
    if (swalTitle) swalTitle.textContent = title;
    if (swalText) swalText.textContent = message;
    if (swalIcon) {
      swalIcon.className = `swal-icon is-${type}`;
      swalIcon.textContent = type === "success" ? "✓" : "!";
    }
    if (status) status.textContent = message;
    swal.hidden = false;
    swalOk?.focus();
  };
  const closeAlert = () => {
    if (swal) swal.hidden = true;
  };
  swalOk?.addEventListener("click", closeAlert);
  swal?.addEventListener("click", event => {
    if (event.target === swal) closeAlert();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && swal && !swal.hidden) closeAlert();
  });

  form?.addEventListener("submit", async event => {
    event.preventDefault();
    if (status) status.textContent = "";

    if (!form.reportValidity()) {
      showAlert("Eksik bilgi", "Lütfen ad soyad, telefon ve mesaj alanlarını kontrol edin.", "error");
      return;
    }

    const originalLabel = select(".submit-label", submitButton)?.textContent || "MESAJI GÖNDER";
    submitButton.disabled = true;
    const label = select(".submit-label", submitButton);
    if (label) label.textContent = "GÖNDERİLİYOR...";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      });
      let result;
      try { result = await response.json(); }
      catch { throw new Error("Sunucu yanıtı okunamadı. PHP iletişim dosyasının sunucuda etkin olduğundan emin olun."); }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Mesajınız gönderilemedi. Lütfen daha sonra tekrar deneyin.");
      }

      form.reset();
      if (startField) startField.value = String(Math.floor(Date.now() / 1000));
      showAlert("Mesajınız iletildi", result.message || "Teşekkür ederiz. En kısa sürede sizinle iletişime geçeceğiz.", "success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Bir bağlantı hatası oluştu. Lütfen tekrar deneyin.";
      showAlert("Gönderilemedi", message, "error");
    } finally {
      submitButton.disabled = false;
      if (label) label.textContent = originalLabel;
    }
  });
})();
