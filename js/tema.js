/*
 * Tema seçimi: gündüz, gece, kırmızı ışık.
 * <head> içinde yüklenir; böylece sayfa yanlış renkle açılıp sonra değişmez.
 */
const TEMA_ANAHTARI = "yildizDefteri.tema";

function temaUygula(tema) {
  const kok = document.documentElement;
  // Bootstrap yalnızca light ve dark temalarını bilir; kırmızı, dark'ın üstüne kurulur.
  kok.dataset.bsTheme = tema === "gunduz" ? "light" : "dark";
  kok.dataset.tema = tema;
}

function kayitliTema() {
  try {
    return localStorage.getItem(TEMA_ANAHTARI) || "gunduz";
  } catch {
    return "gunduz";
  }
}

temaUygula(kayitliTema());

document.addEventListener("DOMContentLoaded", () => {
  const dugmeler = document.querySelectorAll("[data-tema-sec]");

  function isaretle(tema) {
    dugmeler.forEach((dugme) => {
      const secili = dugme.dataset.temaSec === tema;
      dugme.classList.toggle("active", secili);
      dugme.setAttribute("aria-pressed", String(secili));
    });
  }

  dugmeler.forEach((dugme) => {
    dugme.addEventListener("click", () => {
      const tema = dugme.dataset.temaSec;
      temaUygula(tema);
      isaretle(tema);
      try {
        localStorage.setItem(TEMA_ANAHTARI, tema);
      } catch {
        // Tarayıcı kayda izin vermiyorsa tema yalnızca bu sayfada geçerli olur.
      }
    });
  });

  isaretle(kayitliTema());
});
