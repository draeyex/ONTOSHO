(function () {
  "use strict";

  const menuBtn = document.getElementById("menuBtn");
  const menuPanel = document.getElementById("menuPanel");
  const menuBackdrop = document.getElementById("menuBackdrop");
  const menuLinks = document.querySelectorAll(".oe-menu-link");

  function openMenu() {
    if (!menuPanel || !menuBackdrop) return;
    menuPanel.classList.add("active");
    menuBackdrop.classList.add("active");
    document.body.style.overflow = "hidden";
  }
  function closeMenu() {
    if (!menuPanel || !menuBackdrop) return;
    menuPanel.classList.remove("active");
    menuBackdrop.classList.remove("active");
    document.body.style.overflow = "";
  }
  if (menuBtn) menuBtn.addEventListener("click", openMenu);
  if (menuBackdrop) menuBackdrop.addEventListener("click", closeMenu);
  menuLinks.forEach(function (a) {
    a.addEventListener("click", function () { closeMenu(); });
  });

  const searchBtn = document.getElementById("searchBtn");
  const searchOverlay = document.getElementById("searchOverlay");
  const searchClose = document.getElementById("searchClose");
  const searchInput = document.getElementById("searchInput");
  function openSearch() {
    if (!searchOverlay) return;
    searchOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
    setTimeout(function () { if (searchInput) searchInput.focus(); }, 220);
  }
  function closeSearch() {
    if (!searchOverlay) return;
    searchOverlay.classList.remove("active");
    document.body.style.overflow = "";
    if (searchInput) searchInput.value = "";
  }
  if (searchBtn) searchBtn.addEventListener("click", openSearch);
  if (searchClose) searchClose.addEventListener("click", closeSearch);
  if (searchOverlay) {
    searchOverlay.addEventListener("click", function (e) {
      if (e.target === searchOverlay) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      const q = (searchInput.value || "").trim().toLowerCase();
      if (!q) return;
      const selectors = [
        ".oe-feed-copy .oe-copy",
        ".oe-feed-copy .oe-quote",
        ".oe-pmeta h3",
        ".oe-pmeta p",
        ".oe-award-copy h3",
        ".oe-award-copy p",
        ".oe-pub-row h3",
        ".oe-pub-row p",
        ".oe-sec-title",
        ".oe-sec-lede",
        ".oe-film-title",
        ".oe-svc-tit",
        ".oe-hero-statement",
        ".oe-p-bio p",
        ".oe-ph figcaption"
      ];
      const els = document.querySelectorAll(selectors.join(","));
      let found = null;
      els.forEach(function (el) {
        if (found) return;
        if (el.textContent.toLowerCase().indexOf(q) !== -1) {
          found = el;
        }
      });
      if (found) {
        closeSearch();
        setTimeout(function () {
          const rect = found.getBoundingClientRect();
          const top = rect.top + window.pageYOffset - 100;
          window.scrollTo({ top: top, behavior: "smooth" });
          found.animate(
            [{ background: "transparent" }, { background: "rgba(255,243,170,0.85)" }, { background: "transparent" }],
            { duration: 1800, easing: "cubic-bezier(0.22,1,0.36,1)" }
          );
        }, 260);
      } else {
        searchInput.animate(
          [
            { transform: "translateX(0)" },
            { transform: "translateX(-6px)" },
            { transform: "translateX(6px)" },
            { transform: "translateX(0)" },
          ],
          { duration: 300, easing: "ease-in-out" }
        );
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeMenu();
      closeSearch();
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    }
  });

  if ("IntersectionObserver" in window) {
    // Arm the hidden state ONLY now that the observer exists. If JS fails or
    // the API is missing, .reveal-ready is never set and content stays visible.
    document.documentElement.classList.add("reveal-ready");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const feedItems = document.querySelectorAll(".oe-feed-item");
    const feedObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.25 }
    );
    feedItems.forEach(function (el) { feedObs.observe(el); });

    const revealTargets = document.querySelectorAll(
      ".oe-sec-head, .oe-hero-head, .oe-pcard, .oe-award, .oe-ph, .oe-pub-row, .oe-film, .oe-svc, .oe-p-portrait, .oe-p-bio, .oe-foot-col, .oe-contact-form"
    );
    revealTargets.forEach(function (el) { el.classList.add("reveal"); });
    const revObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, idx) {
          if (entry.isIntersecting) {
            const delay = reduceMotion ? 0 : Math.min(idx % 6, 5) * 70;
            setTimeout(function () {
              entry.target.classList.add("is-visible");
            }, delay);
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealTargets.forEach(function (el) { revObs.observe(el); });
    // Safety net: anything still hidden after 3s becomes visible.
    setTimeout(function () {
      revealTargets.forEach(function (el) { el.classList.add("is-visible"); });
    }, 3000);
  }

  // Images that fail to load keep their slot (grey background) instead of
  // vanishing silently — layout stays intact and the failure is visible.
  document.querySelectorAll("img").forEach(function (img) {
    img.addEventListener("error", function () {
      img.classList.add("img-failed");
    });
    if (img.complete && img.naturalWidth === 0) {
      img.classList.add("img-failed");
    }
  });

  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const data = new FormData(contactForm);
      const name = (data.get("name") || "").toString().trim();
      const email = (data.get("email") || "").toString().trim();
      const phone = (data.get("phone") || "").toString().trim();
      const msg = (data.get("message") || "").toString().trim();
      if (!name || !email || !msg) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Please enter a valid email address.");
        return;
      }
      const wa = encodeURIComponent(
        "*New Project Enquiry*\n\n" +
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        (phone ? "Phone: " + phone + "\n" : "") +
        "\n" + msg
      );
      const btn = contactForm.querySelector(".oe-submit");
      if (btn) {
        const orig = btn.textContent;
        btn.classList.add("sent");
        btn.textContent = "Sent ✓";
        setTimeout(function () {
          btn.classList.remove("sent");
          btn.textContent = orig;
          contactForm.reset();
        }, 3200);
      }
      window.open("https://wa.me/8801752171478?text=" + wa, "_blank", "noopener");
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      const id = a.getAttribute("href").slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const rect = target.getBoundingClientRect();
      const top = rect.top + window.pageYOffset - 80;
      window.scrollTo({ top: top, behavior: "smooth" });
    });
  });

  let lastY = 0;
  const header = document.querySelector(".oe-header");
  window.addEventListener(
    "scroll",
    function () {
      const y = window.pageYOffset;
      if (header) {
        if (y > lastY && y > 260) {
          header.style.transform = "translateY(-100%)";
        } else {
          header.style.transform = "translateY(0)";
        }
        header.style.transition = "transform 0.4s cubic-bezier(0.22,1,0.36,1)";
      }
      lastY = y;
    },
    { passive: true }
  );
})();
