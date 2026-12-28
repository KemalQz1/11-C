/*
 * Gece puanı: "Bu gece çıkmaya değer mi?"
 * Bulut tahmini Open-Meteo'dan gelir. Karanlık, Ay ve hedefler bu sitede hesaplanır.
 * Dışarı giden tek bilgi seçilen ilin koordinatıdır.
 */
const HAVA_ADRESI = "https://api.open-meteo.com/v1/forecast";
const HAVA_ANAHTARI = "yildizDefteri.hava";
const HAVA_OMRU = 60 * DAKIKA;
const GECE_SAATI = 12; // 18.00'den 06.00'ya

const kisitla = (deger, en_az = 0, en_cok = 1) => Math.min(en_cok, Math.max(en_az, deger));
const puanYaz = (puan) => puan.toFixed(1).replace(".", ",");
const saatYaz = (tarih) =>
  tarih
    .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
    .replace(":", ".");

/** Sunucudan gelen her sayı denetlenir; beklenmeyen bir şey varsa o değer yok sayılır. */
function sayiListesi(liste, enAz, enCok) {
  if (!Array.isArray(liste)) return [];
  return liste.map((x) => (typeof x === "number" && x >= enAz && x <= enCok ? x : null));
}

function onbellek() {
  try {
    const kayit = JSON.parse(localStorage.getItem(HAVA_ANAHTARI));
    return kayit && typeof kayit === "object" && !Array.isArray(kayit) ? kayit : {};
  } catch {
    return {};
  }
}

/** Hava tahminini getirir; aynı istek bir saat içinde ikinci kez gönderilmez. */
async function havaGetir(anahtar, sorgu) {
  const simdi = Date.now();
  const kayitlar = onbellek();
  const eski = Object.hasOwn(kayitlar, anahtar) ? kayitlar[anahtar] : null;
  if (eski && simdi - eski.an >= 0 && simdi - eski.an < HAVA_OMRU) return eski.veri;

  const yanit = await fetch(`${HAVA_ADRESI}?${new URLSearchParams(sorgu)}`, {
    credentials: "omit",
    signal: AbortSignal.timeout?.(10000),
  });
  if (!yanit.ok) throw new Error(`Hava tahmini alınamadı: ${yanit.status}`);
  const veri = await yanit.json();
  try {
    const taze = Object.entries(kayitlar).filter(([, kayit]) => simdi - kayit?.an < HAVA_OMRU);
    localStorage.setItem(
      HAVA_ANAHTARI,
      JSON.stringify({ ...Object.fromEntries(taze), [anahtar]: { an: simdi, veri } }),
    );
  } catch {
    // Kayıt yapılamazsa tahmin bir sonraki sayfada yeniden istenir.
  }
  return veri;
}

/** Yanıttaki saatlik değerleri "an → hava" tablosuna çevirir. */
function havaTablosu(veri) {
  const saatlik = veri?.hourly ?? {};
  const bulut = sayiListesi(saatlik.cloud_cover, 0, 100);
  const yagis = sayiListesi(saatlik.precipitation_probability, 0, 100);
  const sicaklik = sayiListesi(saatlik.temperature_2m, -60, 60);
  const tablo = new Map();
  sayiListesi(saatlik.time, 0, 1e11).forEach((an, i) => {
    if (an === null || bulut[i] === null || bulut[i] === undefined) return;
    tablo.set(an * 1000, { bulut: bulut[i], yagis: yagis[i] ?? 0, sicaklik: sicaklik[i] ?? null });
  });
  return tablo;
}

async function ilinHavasi(sehir, kod) {
  const veri = await havaGetir(kod, {
    latitude: sehir.enlem,
    longitude: sehir.boylam,
    hourly: "cloud_cover,precipitation_probability,temperature_2m",
    forecast_days: 8,
    timeformat: "unixtime",
  });
  const tablo = havaTablosu(veri);
  if (tablo.size === 0) throw new Error("Hava tahmini boş geldi");
  return tablo;
}

/** Tek bir saatin puanı: karanlık × açık gök × Ay ışığının etkisi, 10 üzerinden. */
function saatPuani({ gunes, ayYuksekligi, ayOrani, bulut, yagis }) {
  const karanlik = kisitla((-gunes - 6) / 9); // Güneş ufkun 15° altındayken 1 olur
  const ay = ayYuksekligi > 0 ? ayOrani ** 1.5 * kisitla(0.3 + ayYuksekligi / 30) : 0;
  const acik = 1 - (bulut ?? 0) / 100;
  const puan = 10 * karanlik * acik * (1 - 0.35 * ay) * (yagis > 50 ? 0.5 : 1);
  return Math.round(puan * 10) / 10; // ekranda yazan sayı ile verilen karar hep aynı olsun
}

/** Verilen gecenin 12 saatini puanlar ve çıkılacak en iyi saati seçer. hava yoksa yalnızca Ay ve karanlığa bakar. */
function geceyiPuanla(sehir, geceBasi, hava) {
  const simdi = Date.now();
  const ayOrani = Astronomy.Illumination("Moon", new Date(geceBasi.getTime() + 5 * SAAT)).phase_fraction;
  const saatler = Array.from({ length: GECE_SAATI }, (_, i) => {
    const an = new Date(geceBasi.getTime() + i * SAAT);
    const orta = new Date(an.getTime() + 30 * DAKIKA);
    const kosul = {
      an,
      gunes: gokCismiKonumu("Sun", orta, sehir).yukseklik,
      ayYuksekligi: gokCismiKonumu("Moon", orta, sehir).yukseklik,
      ayOrani,
      ...(hava?.get(an.getTime()) ?? {}),
    };
    const bilinmiyor = Boolean(hava) && kosul.bulut === undefined;
    return { ...kosul, gecti: an.getTime() + SAAT <= simdi, bilinmiyor, puan: saatPuani(kosul) };
  });
  const uygun = saatler.filter((saat) => !saat.gecti && !saat.bilinmiyor);
  // Çoğu insan gece yarısından sonra çıkmaz: önce 01.00'e kadarki saatlere bakılır.
  const aksam = uygun.filter((saat) => saatler.indexOf(saat) < 7);
  const enIyi = (liste) => liste.reduce((a, b) => (b.puan > (a?.puan ?? -1) ? b : a), null);
  const secilen = enIyi(aksam.length ? aksam : uygun);
  const gec = enIyi(uygun);
  return {
    saatler,
    ayOrani,
    enIyi: secilen,
    puan: secilen?.puan ?? 0,
    gecSaat: secilen && gec.puan > secilen.puan + 1.5 ? gec : null,
  };
}

/** Puanın renk basamağı (0 kapalı, 4 çok iyi). */
const puanBasamagi = (puan) => Math.min(4, Math.floor(puan / 2));

function karar(puan) {
  if (puan >= 7.5) return "Kesinlikle çık";
  if (puan >= 5.5) return "Çıkmaya değer";
  if (puan >= 3) return "Bulut aralarını kolla";
  return "Bu gece evde kal";
}

/** Kararın nedenini tek cümleyle anlatır. */
function neden({ enIyi, puan }) {
  if (!enIyi) return "Bu gece bitmek üzere. Yarın gecenin puanına bak.";
  const ayVar = enIyi.ayYuksekligi > 0 && enIyi.ayOrani > 0.4;
  if (enIyi.bulut === undefined) {
    return ayVar ? "Ay parlak, sönük yıldızlar zor seçilir." : "Ay ışığı az, gök karanlık olacak.";
  }
  const bulut = `bulut %${Math.round(enIyi.bulut)}`;
  if (enIyi.yagis > 50) return `Yağış bekleniyor, ${bulut}.`;
  if (puan < 3) return `Gök büyük ölçüde kapalı: ${bulut}.`;
  if (ayVar) return `Gökte ${bulut}, ama Ay parlak. Gezegenlere ve parlak yıldızlara bak.`;
  return `Gökte ${bulut} ve Ay ışığı az. Sönük yıldızlar için de uygun.`;
}
