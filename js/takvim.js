/*
 * Takvim sayfası: seçilen yılın olaylarını olay-hesap.js ile hesaplayıp tablolara yazar.
 * Geçen olayları soluklaştırır, sıradakini işaretler.
 */
const yilSecimi = document.getElementById("takvimYili");
const bugunTarihi = turkiyeTarihi(new Date());
// Yılın son meteor yağmuru 22 Aralık dolayında; ondan sonra yeni yılın takvimi açılır.
const buYil = Number(bugunTarihi.slice(0, 4)) + (bugunTarihi.slice(5) > "12-23" ? 1 : 0);

const tutulmaBolumu = document.getElementById("tutulma");
const kalan = Math.round((Date.parse(tutulmaBolumu.dataset.gun) - Date.parse(bugunTarihi)) / GUN);
tutulmaBolumu.classList.toggle("d-none", kalan < 0);
if (kalan > 0) {
  document.getElementById("kalanGun").textContent = kalan;
  document.getElementById("geriSayim").classList.remove("d-none");
}

function hucre(tur, icerik, sinif = "") {
  const oge = document.createElement(tur);
  if (tur === "th") oge.scope = "row";
  oge.className = sinif;
  oge.append(icerik);
  return oge;
}

function rozet(metin, renk, sinif = "") {
  const oge = document.createElement("span");
  oge.className = `badge text-bg-${renk} ${sinif}`.trim();
  oge.textContent = metin;
  return oge;
}

/** Olayları tabloya yazar; hucreler(olay) satırın hücrelerini verir. Satır başlığına durum rozeti eklenir. */
function tabloyuYaz(kimlik, olaylar, hucreler) {
  const siradaki = Number(yilSecimi.value) === buYil && olaylar.find((olay) => olay.tarih >= bugunTarihi);
  const satirlar = olaylar.map((olay) => {
    const satir = document.createElement("tr");
    satir.append(...hucreler(olay));
    if (olay.tarih < bugunTarihi) satir.firstChild.append(rozet(c`Geçti`, "secondary", "ms-2"));
    else if (olay === siradaki) satir.firstChild.append(rozet(c`Sıradaki`, "warning", "ms-2"));
    return satir;
  });
  document.getElementById(kimlik).replaceChildren(...satirlar);
}

function yiliGoster() {
  const yil = Number(yilSecimi.value);

  tabloyuYaz("meteorSatirlari", meteorYagmurlari(yil), (olay) => [
    hucre("th", olay.ad),
    hucre("td", geceMetni(olay.tarih), "text-nowrap"),
    hucre("td", String(olay.sayi), "rakam"),
    hucre("td", yuzdeMetni(olay.ayIsigi), "rakam"),
    hucre("td", rozet(olay.gozlem.metin, olay.gozlem.renk)),
  ]);

  const { yeniAy, dolunay } = ayEvreleri(yil);
  const ayAdi = new Intl.DateTimeFormat(DIL_KODU, { month: "long", timeZone: "UTC" });
  const gunleri = (tarihler, ay) =>
    tarihler
      .filter((tarih) => Number(tarih.slice(5, 7)) === ay + 1)
      .map((tarih) => Number(tarih.slice(8)))
      .join(", ") || "–";
  document.getElementById("aySatirlari").replaceChildren(
    ...Array.from({ length: 12 }, (_, ay) => {
      const satir = document.createElement("tr");
      const ad = ayAdi.format(new Date(Date.UTC(yil, ay, 1)));
      satir.append(
        hucre("th", ad[0].toLocaleUpperCase(DIL_KODU) + ad.slice(1)),
        hucre("td", gunleri(yeniAy, ay), "rakam"),
        hucre("td", gunleri(dolunay, ay), "rakam"),
      );
      return satir;
    }),
  );

  tabloyuYaz("gezegenSatirlari", gezegenOlaylari(yil), (olay) => [
    hucre("th", gunMetni(olay.tarih)),
    hucre("td", olay.ad),
    hucre("td", olay.aciklama),
  ]);

  const yilinTutulmalari = tutulmalar(yil);
  tabloyuYaz("tutulmaSatirlari", yilinTutulmalari, (olay) => [
    hucre("th", olay.gece ? geceMetni(olay.tarih) : gunMetni(olay.tarih)),
    hucre("td", olay.ad),
    hucre("td", olay.aciklama),
  ]);
  document.getElementById("tutulmaTablosu").classList.toggle("d-none", yilinTutulmalari.length === 0);
  document.getElementById("tutulmaYok").classList.toggle("d-none", yilinTutulmalari.length > 0);
}

yilSecimi.replaceChildren(...Array.from({ length: 6 }, (_, i) => new Option(buYil + i, buYil + i)));
yilSecimi.addEventListener("change", yiliGoster);
yiliGoster();
