/*
 * Gökyüzü hesapları: bir yıldız, verilen şehir ve saatte nerede?
 * Gezegenler ve Ay için Astronomy Engine kütüphanesi (Astronomy) kullanılır.
 */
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
  return c(yonler[Math.round(azimut / 45) % 8]);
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

/** Gezegenlerin geçtiği takımyıldızlar (Astronomy.Constellation kısaltmasıyla). */
const TAKIMYILDIZLARI = {
  Psc: c`Balıklar`,
  Ari: c`Koç`,
  Tau: c`Boğa`,
  Gem: c`İkizler`,
  Cnc: c`Yengeç`,
  Leo: c`Aslan`,
  Vir: c`Başak`,
  Lib: c`Terazi`,
  Sco: c`Akrep`,
  Oph: c`Yılancı`,
  Sgr: c`Yay`,
  Cap: c`Oğlak`,
  Aqr: c`Kova`,
  Cet: c`Balina`,
  Ori: c`Avcı`,
  Sex: c`Altılık`,
};
