/*
 * Ana sayfadaki "Yaklaşan gök olayları": önümüzdeki 30 gün içindeki ilk üç olayı hesaplayıp gösterir.
 * Tepedeki tutulma uyarısı da ancak son 30 günde görünür.
 */
{
  const EN_COK_GUN = 30;
  const bugun = turkiyeTarihi(new Date());
  const sonGun = gunEkle(bugun, EN_COK_GUN);
  const yakinMi = (tarih) => tarih >= bugun && tarih <= sonGun;

  const yillar = [...new Set([bugun, sonGun].map((tarih) => Number(tarih.slice(0, 4))))];
  const olaylar = yillar
    .flatMap((yil) => [
      ...meteorYagmurlari(yil).map((olay) => ({
        tarih: olay.tarih,
        ad: olay.ad,
        tur: c`Meteor yağmuru`,
        zaman: geceMetni(olay.tarih),
        aciklama: `${c`Saatte en çok`}: ${olay.sayi}. ${c`Ay ışığı`}: ${yuzdeMetni(olay.ayIsigi)}. ${c`Gözlem`}: ${olay.gozlem.metin}.`,
      })),
      ...gezegenOlaylari(yil).map((olay) => ({ ...olay, tur: c`Gezegen`, zaman: gunMetni(olay.tarih) })),
      ...tutulmalar(yil).map((olay) => ({
        ...olay,
        tur: c`Tutulma`,
        zaman: olay.gece ? geceMetni(olay.tarih) : gunMetni(olay.tarih),
      })),
    ])
    .filter((olay) => yakinMi(olay.tarih))
    .sort((a, b) => a.tarih.localeCompare(b.tarih))
    .slice(0, 3);

  const kalip = document.getElementById("olayKalibi").content;
  olaylar.forEach(({ tarih, ad, tur, zaman, aciklama }) => {
    const kart = kalip.cloneNode(true);
    const yaz = (alan, metin) => {
      kart.querySelector(`[data-alan=${alan}]`).textContent = metin;
    };
    const kalan = Math.round((Date.parse(tarih) - Date.parse(bugun)) / GUN);
    yaz("kalan", kalan === 0 ? c`Bugün` : kalan === 1 ? c`Yarın` : c`${kalan} gün kaldı`);
    yaz("ad", ad);
    yaz("tur", `${tur}, ${zaman}`);
    yaz("aciklama", aciklama);
    kart.querySelector("button").addEventListener("click", () => {
      takvimDosyasiIndir({
        kimlik: `gok-olayi-${tarih}`,
        basla: tarih.replaceAll("-", ""),
        baslik: ad,
        aciklama: `${tur}, ${zaman}. ${aciklama}\n${location.href.split(/[?#]/)[0]}`,
        uyariZamani: "PT17H", // bütün gün süren olayın başından 17 saat sonra, yani 17.00'de
        uyari: c`Görmek istediğin gök olayı bugün.`,
      });
    });
    document.getElementById("olayListesi").append(kart);
  });
  document.getElementById("olaylarBolumu").classList.toggle("d-none", olaylar.length === 0);

  const uyari = document.getElementById("tutulmaUyarisi");
  uyari.classList.toggle("d-none", !yakinMi(uyari.dataset.gun));
}
