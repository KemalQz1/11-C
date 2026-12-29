/*
 * Takımyıldız kartları: "bu akşam görünür" rozeti ve ayrıntı penceresi.
 * Her kart kendi bilgisini data-* özniteliklerinde taşır.
 */

/** Saat 21.00'de ufuktan en az 15 derece yukarıda olan takımyıldızların rozetini gösterir. */
function aksamRozetleriniGuncelle() {
  const saat21 = new Date(geceBaslangici().getTime() + 3 * SAAT);
  const sehir = SEHIRLER[kayitliSehir()];
  document.querySelectorAll("[data-takimyildiz]").forEach((kart) => {
    const { yukseklik } = yildizKonumu(Number(kart.dataset.sag), Number(kart.dataset.dik), saat21, sehir);
    kart.querySelector("[data-aksam]").classList.toggle("d-none", yukseklik < 15);
  });
}

// Tek bir modal var; hangi karttan açıldıysa onun bilgisiyle doldurulur.
document.getElementById("takimyildizModal").addEventListener("show.bs.modal", (olay) => {
  const kart = olay.relatedTarget.closest("[data-takimyildiz]");
  const pencere = olay.currentTarget;
  const yaz = (alan, metin) => {
    pencere.querySelector(`[data-alan="${alan}"]`).textContent = metin;
  };
  const resim = pencere.querySelector("img");
  resim.src = kart.querySelector("img.isimli").src; // adlı harita, sayfanın dilinde
  resim.alt = c`${kart.dataset.ad} haritası, başlıca yıldızların adlarıyla`;
  yaz("ad", kart.dataset.ad);
  yaz("latince", kart.dataset.latince);
  yaz("bulma", kart.dataset.bulma);
  yaz("bilgi", kart.dataset.bilgi);
  yaz("parlak", kart.dataset.parlak);
  yaz("zaman", kart.dataset.zaman);
});

aksamRozetleriniGuncelle();
