/*
 * Tema seçimi: gündüz, gece, kırmızı ışık.
 * <head> içinde yüklenir; böylece sayfa yanlış renkle açılıp sonra değişmez.
 */

// Tıklama tuzağına (clickjacking) karşı: site başka bir sayfanın içine gömülürse gizlenir.
if (window.self !== window.top) {
  document.documentElement.hidden = true;
}

// Pusula sayfası yalnızca telefon ve tablette gösterilir; stil.css bu bilgiye bakar.
const mobilCihaz =
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches);
document.documentElement.dataset.cihaz = mobilCihaz ? "mobil" : "masaustu";

const TEMA_ANAHTARI = "yildizDefteri.tema";

function temaUygula(tema) {
  const kok = document.documentElement;
  // Bootstrap yalnızca light ve dark temalarını bilir; kırmızı, dark'ın üstüne kurulur.
  kok.dataset.bsTheme = tema === "gunduz" ? "light" : "dark";
  kok.dataset.tema = tema;
}

function kayitliTema() {
  try {
    const tema = localStorage.getItem(TEMA_ANAHTARI);
    return ["gunduz", "gece", "kirmizi"].includes(tema) ? tema : "gunduz";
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
