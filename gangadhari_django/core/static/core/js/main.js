// Nav scroll state + mobile toggle
const nav = document.querySelector("header.site-nav");
const toggle = document.querySelector(".nav-toggle");

window.addEventListener("scroll", () => {
  nav.classList.toggle("scrolled", window.scrollY > 40);
});

toggle?.addEventListener("click", () => {
  nav.classList.toggle("open");
});

document.querySelectorAll("nav.links a").forEach((a) => {
  a.addEventListener("click", () => nav.classList.remove("open"));
});

// Reveal on scroll
const revealEls = document.querySelectorAll(".reveal");
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
revealEls.forEach((el) => io.observe(el));

// Comic lightbox — navigation follows the same order as the gallery
const lightbox = document.getElementById("lightbox");
const lightboxImg = lightbox.querySelector("img");
const lbCount = lightbox.querySelector(".lb-count");
const lbPrev = lightbox.querySelector(".lb-prev");
const lbNext = lightbox.querySelector(".lb-next");
let currentIndex = 0;

function openAt(index) {
  const comics = window.__comics || [];
  if (!comics.length) return;
  currentIndex = (index + comics.length) % comics.length;
  const base = window.STATIC_BASE || "";
  lightboxImg.setAttribute("src", `${base}assets/images/comics/${comics[currentIndex]}`);
  lbCount.textContent = `Page ${currentIndex + 1} of ${comics.length}`;
  lightbox.classList.add("open");
}

document.querySelectorAll(".comic-grid figure").forEach((fig) => {
  fig.addEventListener("click", () => openAt(Number(fig.dataset.index)));
});

lbPrev.addEventListener("click", (e) => { e.stopPropagation(); openAt(currentIndex - 1); });
lbNext.addEventListener("click", (e) => { e.stopPropagation(); openAt(currentIndex + 1); });

lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox || e.target.classList.contains("close")) {
    lightbox.classList.remove("open");
    lightboxImg.removeAttribute("src");
  }
});
window.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "Escape") lightbox.classList.remove("open");
  if (e.key === "ArrowRight") openAt(currentIndex + 1);
  if (e.key === "ArrowLeft") openAt(currentIndex - 1);
});
