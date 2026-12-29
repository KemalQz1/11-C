/*
 * Dil yardımcıları ve tema seçimi (gündüz, gece, kırmızı ışık).
 * <head> içinde yüklenir; böylece sayfa yanlış renkle açılıp sonra değişmez.
 */

/* ---------- Dil ----------
 * Kodun içindeki metinler Türkçe yazılır: c`Saat ${saat}`. Çevrilmiş sayfalarda js/dil/ altındaki
 * sözlük önce yüklenir ve bu metnin karşılığını verir; Türkçe sayfada sözlük yoktur. */
const DIL = document.documentElement.lang;
const DIL_ANAHTARI = "yildizDefteri.dil";
const DILLER = ["tr", "en", "ru", "de", "es"];
try {
  // Daha önce başka bir dil seçildiyse Türkçe adres açılınca o dildeki sayfaya geçilir.
  const secilenDil = localStorage.getItem(DIL_ANAHTARI);
  const sayfaAdi = location.pathname.split("/").pop() || "index.html";
  if (DIL === "tr" && DILLER.indexOf(secilenDil) > 0 && document.documentElement.dataset.cevrildi) {
    location.replace(`${secilenDil}/${sayfaAdi}${location.search}${location.hash}`);
  }
} catch {
  // Kayıt okunamıyorsa sayfa kendi dilinde kalır.
}
document.addEventListener("click", (olay) => {
  const dil = olay.target.closest("[data-dil]")?.dataset.dil;
  if (!dil) return;
  try {
    localStorage.setItem(DIL_ANAHTARI, dil);
  } catch {
    // Seçim hatırlanamaz ama bağlantı yine çalışır.
  }
});

const DIL_KODU = { tr: "tr-TR", en: "en-GB", ru: "ru-RU", de: "de-DE", es: "es-ES" }[DIL];
const KOK = DIL === "tr" ? "" : "../"; // çevrilmiş sayfalar kendi dil klasöründe durur

function c(parcalar, ...degerler) {
  const kalip = typeof parcalar === "string" ? parcalar : parcalar.reduce((a, b, i) => `${a}{${i - 1}}${b}`);
  const ceviri = typeof CEVIRI === "undefined" ? kalip : (CEVIRI[kalip] ?? kalip);
  return ceviri.replace(/\{(\d)\}/g, (_, sira) => degerler[sira]);
}
const sayiMetni = (sayi, basamak) =>
  sayi.toLocaleString(DIL_KODU, { minimumFractionDigits: basamak, maximumFractionDigits: basamak });
const yuzdeMetni = (sayi) => c`%${sayi}`;
const saatMetni = (tarih) => {
  const saat = tarih.toLocaleTimeString(DIL_KODU, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  });
  return DIL === "tr" ? saat.replace(":", ".") : saat;
};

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
