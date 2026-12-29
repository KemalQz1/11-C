/*
 * Ana sayfadaki "Yaklaşan gök olayları": yılın bütün olayları sayfada gizli durur,
 * tarihi gelmemiş ilk üçü kalan günle birlikte gösterilir.
 */
{
  const bugun = new Date(Date.now() + TURKIYE_FARKI).toISOString().slice(0, 10); // Türkiye'deki tarih
  const duz = (oge) => oge.textContent.replace(/\s+/g, " ").trim();
  const kalanGunler = (tarih) => Math.round((Date.parse(tarih) - Date.parse(bugun)) / (24 * SAAT));
  const olaylar = [...document.querySelectorAll("[data-olay]")].filter(
    (olay) => kalanGunler(olay.dataset.olay) >= 0,
  );

  olaylar.slice(0, 3).forEach((olay) => {
    const kalan = kalanGunler(olay.dataset.olay);
    olay.querySelector("[data-kalan]").textContent =
      kalan === 0 ? c`Bugün` : kalan === 1 ? c`Yarın` : c`${kalan} gün kaldı`;
    olay.classList.remove("d-none");
    olay.querySelector("button").addEventListener("click", () => {
      takvimDosyasiIndir({
        kimlik: `gok-olayi-${olay.dataset.olay}`,
        basla: olay.dataset.olay.replaceAll("-", ""),
        baslik: duz(olay.querySelector("h3")),
        aciklama: `${duz(olay.querySelector("p.text-body-secondary"))}. ${duz(olay.querySelector("[data-aciklama]"))}\n${location.href.split(/[?#]/)[0]}`,
        uyariZamani: "PT17H", // bütün gün süren olayın başından 17 saat sonra, yani 17.00'de
        uyari: c`Görmek istediğin gök olayı bugün.`,
      });
    });
  });
  document.getElementById("olaylarBolumu").classList.toggle("d-none", olaylar.length === 0);
}
