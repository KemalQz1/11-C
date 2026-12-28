/*
 * Gökyüzü hesapları: bir yıldız, verilen şehir ve saatte nerede?
 * Gezegenler ve Ay için Astronomy Engine kütüphanesi (Astronomy) kullanılır.
 */
const SEHIRLER = {
  adana: { ad: "Adana", ek: "Adana’nın", enlem: 37.0, boylam: 35.32 },
  ankara: { ad: "Ankara", ek: "Ankara’nın", enlem: 39.93, boylam: 32.86 },
  antalya: { ad: "Antalya", ek: "Antalya’nın", enlem: 36.9, boylam: 30.7 },
  bursa: { ad: "Bursa", ek: "Bursa’nın", enlem: 40.19, boylam: 29.06 },
  diyarbakir: { ad: "Diyarbakır", ek: "Diyarbakır’ın", enlem: 37.91, boylam: 40.24 },
  erzurum: { ad: "Erzurum", ek: "Erzurum’un", enlem: 39.9, boylam: 41.27 },
  gaziantep: { ad: "Gaziantep", ek: "Gaziantep’in", enlem: 37.07, boylam: 37.38 },
  istanbul: { ad: "İstanbul", ek: "İstanbul’un", enlem: 41.01, boylam: 28.98 },
  izmir: { ad: "İzmir", ek: "İzmir’in", enlem: 38.42, boylam: 27.14 },
  konya: { ad: "Konya", ek: "Konya’nın", enlem: 37.87, boylam: 32.48 },
  trabzon: { ad: "Trabzon", ek: "Trabzon’un", enlem: 41.0, boylam: 39.72 },
  van: { ad: "Van", ek: "Van’ın", enlem: 38.49, boylam: 43.38 },
};

const DERECE = Math.PI / 180;
const DAKIKA = 60 * 1000;
const SAAT = 60 * DAKIKA;
const TURKIYE_FARKI = 3 * SAAT; // Türkiye saati = UTC + 3

/** Greenwich yıldız zamanı (derece). Aynı an için yeniden hesaplanmaz; harita bunu binlerce kez sorar. */
let sonAn = null;
let sonYildizZamani = 0;

function yildizZamani(tarih) {
  if (sonAn !== tarih.getTime()) {
    sonAn = tarih.getTime();
    sonYildizZamani = Astronomy.SiderealTime(tarih) * 15;
  }
  return sonYildizZamani;
}

/**
 * Sağ açıklık ve dik açıklığı (derece), gözlemcinin gördüğü yöne çevirir.
 * azimut: 0 kuzey, 90 doğu, 180 güney, 270 batı. yukseklik: 0 ufuk, 90 tepe noktası.
 */
function yildizKonumu(sagAciklik, dikAciklik, tarih, sehir) {
  const saatAcisi = (yildizZamani(tarih) + sehir.boylam - sagAciklik) * DERECE;
  const dik = dikAciklik * DERECE;
  const enlem = sehir.enlem * DERECE;

  const yukseklik = Math.asin(
    Math.sin(enlem) * Math.sin(dik) + Math.cos(enlem) * Math.cos(dik) * Math.cos(saatAcisi),
  );
  const azimut = Math.atan2(
    -Math.cos(dik) * Math.sin(saatAcisi),
    Math.sin(dik) * Math.cos(enlem) - Math.cos(dik) * Math.cos(saatAcisi) * Math.sin(enlem),
  );
  return { azimut: (azimut / DERECE + 360) % 360, yukseklik: yukseklik / DERECE };
}

/** Güneş, Ay veya bir gezegenin yönü ve yüksekliği. */
function gokCismiKonumu(cisim, tarih, sehir) {
  const gozlemci = new Astronomy.Observer(sehir.enlem, sehir.boylam, 0);
  const ekvator = Astronomy.Equator(cisim, tarih, gozlemci, true, true);
  const ufuk = Astronomy.Horizon(tarih, gozlemci, ekvator.ra, ekvator.dec, "normal");
  return { azimut: ufuk.azimuth, yukseklik: ufuk.altitude };
}

/** "Bu gece"nin başladığı an: Türkiye saatiyle 18.00. Sabah 06.00'ya kadar önceki geceden sayılır. */
function geceBaslangici(simdi = new Date()) {
  const yerel = new Date(simdi.getTime() + TURKIYE_FARKI);
  if (yerel.getUTCHours() < 6) yerel.setUTCDate(yerel.getUTCDate() - 1);
  yerel.setUTCHours(18, 0, 0, 0);
  return new Date(yerel.getTime() - TURKIYE_FARKI);
}

function yonAdi(azimut) {
  const yonler = ["kuzey", "kuzeydoğu", "doğu", "güneydoğu", "güney", "güneybatı", "batı", "kuzeybatı"];
  return yonler[Math.round(azimut / 45) % 8];
}

/* Seçilen şehir sayfalar arasında hatırlanır. */
const SEHIR_ANAHTARI = "yildizDefteri.sehir";

function kayitliSehir() {
  try {
    const kod = localStorage.getItem(SEHIR_ANAHTARI);
    return Object.hasOwn(SEHIRLER, kod) ? kod : "ankara";
  } catch {
    return "ankara";
  }
}

function sehirKaydet(kod) {
  try {
    localStorage.setItem(SEHIR_ANAHTARI, kod);
  } catch {
    // Kayıt yapılamazsa seçim yalnızca bu sayfada geçerli olur.
  }
}
