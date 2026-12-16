(() => {
  const root = document.getElementById("flyer-carousel");
  const slides = document.getElementById("flyer-slides");
  const note = document.getElementById("flyer-status");
  const previous = document.getElementById("flyer-prev");
  const next = document.getElementById("flyer-next");
  const pause = document.getElementById("flyer-pause");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0, count = 0, timer, paused = reduced.matches, hovering = false;
  function stop() { clearInterval(timer); }
  function show(value) {
    index = (value + count) % count;
    Array.from(slides.children).forEach((slide, i) => { slide.hidden = i !== index; });
    note.textContent = (index + 1) + " de " + count;
  }
  function start() {
    stop();
    if (count > 1 && !paused && !hovering && !document.hidden && !root.contains(document.activeElement)) {
      timer = setInterval(() => show(index + 1), 6000);
    }
    pause.textContent = paused ? "REANUDAR" : "PAUSAR";
  }
  previous.addEventListener("click", () => { show(index - 1); start(); });
  next.addEventListener("click", () => { show(index + 1); start(); });
  pause.addEventListener("click", () => { paused = !paused; start(); });
  root.addEventListener("mouseenter", () => { hovering = true; stop(); });
  root.addEventListener("mouseleave", () => { hovering = false; start(); });
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", () => setTimeout(start, 0));
  document.addEventListener("visibilitychange", start);
  reduced.addEventListener("change", () => { paused = reduced.matches; start(); });
  root.addEventListener("keydown", event => {
    if (!count || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    show(index + (event.key === "ArrowLeft" ? -1 : 1));
    start();
  });
  let touchX;
  slides.addEventListener("touchstart", event => { touchX = event.changedTouches[0].clientX; }, { passive: true });
  slides.addEventListener("touchend", event => {
    const delta = event.changedTouches[0].clientX - touchX;
    if (count > 1 && Math.abs(delta) > 50) { show(index + (delta < 0 ? 1 : -1)); start(); }
  }, { passive: true });
  fetch("/api/events-page-registrations").then(response => {
    if (!response.ok) throw Error("API");
    return response.json();
  }).then(data => {
    const items = (data.registrations || []).filter(item => /^https:\/\//i.test(item.image || ""));
    items.forEach(item => {
      const slide = document.createElement("a");
      slide.className = "flyer-slide";
      slide.href = safeUrl(item.url);
      slide.target = "_blank";
      slide.rel = "noopener noreferrer";
      slide.hidden = true;
      const image = document.createElement("img");
      image.src = item.image;
      image.alt = item.title || "Próximo evento";
      image.addEventListener("error", () => {
        slide.remove();
        count = slides.children.length;
        if (count) show(Math.min(index, count - 1));
        else { stop(); root.hidden = true; }
        previous.hidden = next.hidden = pause.hidden = count < 2;
        start();
      });
      const caption = document.createElement("span");
      caption.textContent = item.title || "Ver evento";
      slide.append(image, caption);
      slides.append(slide);
    });
    count = slides.children.length;
    if (!count) { root.hidden = true; return; }
    root.hidden = false;
    previous.hidden = next.hidden = pause.hidden = count < 2;
    show(0);
    start();
  }).catch(() => { root.hidden = true; });
})();