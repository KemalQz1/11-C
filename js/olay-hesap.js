/*
 * Gök olaylarını istenen yıl için hesaplar; tarihler elle yazılmaz, bu yüzden takvim eskimez.
 * Gezegen, Ay ve tutulma hesapları Astronomy Engine'den, meteor yağmurlarının Güneş boylamları ve
 * saatlik sayıları Uluslararası Meteor Örgütü'nden (IMO) gelir.
 */
const GUN = 24 * SAAT;
const OLAY_SEHRI = { enlem: 39.93, boylam: 32.86 }; // Ankara
const turkiyeTarihi = (an) => new Date(an.getTime() + TURKIYE_FARKI).toISOString().slice(0, 10);
const gunEkle = (tarih, gun) => new Date(Date.parse(tarih) + gun * GUN).toISOString().slice(0, 10);
const yilBasi = (yil) => new Date(Date.UTC(yil, 0, 1) - TURKIYE_FARKI);

const gunBicimi = new Intl.DateTimeFormat(DIL_KODU, { day: "numeric", month: "long", timeZone: "UTC" });
/** "2027-02-03" -> "3 Şubat" */
const gunMetni = (tarih) => gunBicimi.format(new Date(tarih));
/** "2027-08-12" -> "12–13 Ağustos gecesi" */
const geceMetni = (aksam) => c`${gunBicimi.formatRange(new Date(aksam), new Date(gunEkle(aksam, 1)))} gecesi`;

/** Bir aramayı yıl bitene kadar yineler. ara(an) bir sonraki sonucu, zaman(sonuc) onun tarihini verir. */
function yilIcinde(yil, ara, zaman) {
  const sonuclar = [];
  let an = yilBasi(yil);
  for (let i = 0; i < 20; i++) {
    const sonuc = ara(an);
    const bulunan = zaman(sonuc);
    if (bulunan >= yilBasi(yil + 1)) break;
    sonuclar.push(sonuc);
    an = new Date(bulunan.getTime() + 5 * GUN);
  }
  return sonuclar;
}

/* ---------- Meteor yağmurları ----------
 * boylam: yağmurun en yoğun olduğu andaki Güneş boylamı (derece, J2000). sayi: saatte en çok meteor. */
const YILLIK_KAYMA = 0.01397; // ilkbahar noktasının yılda kaydığı derece
const YAGMURLAR = [
  { ad: c`Quadrantid`, boylam: 283.15, sayi: 80 },
  { ad: c`Lirid`, boylam: 32.32, sayi: 18 },
  { ad: c`Eta Aquariid`, boylam: 45.5, sayi: 50 },
  { ad: c`Güney Delta Aquariid`, boylam: 127, sayi: 25 },
  { ad: c`Perseid`, boylam: 140, sayi: 110 },
  { ad: c`Orionid`, boylam: 208, sayi: 20 },
  { ad: c`Leonid`, boylam: 235.27, sayi: 15 },
  { ad: c`Geminid`, boylam: 262.2, sayi: 150 },
  { ad: c`Ursid`, boylam: 270.7, sayi: 10 },
];

function gozlemKolayligi(ayIsigi, ayBuyuyor) {
  if (ayIsigi <= 15) return { metin: c`Çok uygun`, renk: "warning" };
  if (ayIsigi <= 35) return { metin: c`Uygun`, renk: "warning" };
  // Büyüyen Ay gece yarısından sonra batar, en iyi saatler karanlık kalır.
  if (ayIsigi <= 70 || (ayBuyuyor && ayIsigi <= 90)) return { metin: c`Orta`, renk: "primary" };
  return { metin: c`Zor`, renk: "secondary" };
}

function meteorYagmurlari(yil) {
  return YAGMURLAR.map(({ ad, boylam, sayi }) => {
    const gunBoylami = boylam + (yil - 2000) * YILLIK_KAYMA;
    const doruk = Astronomy.SearchSunLongitude(gunBoylami, yilBasi(yil), 367).date;
    // Doruğa en yakın gece; ortası Türkiye saatiyle 02.00 sayılır.
    const sabah = Math.round((doruk.getTime() + TURKIYE_FARKI - 2 * SAAT) / GUN) * GUN;
    const geceYarisi = new Date(sabah + 2 * SAAT - TURKIYE_FARKI);
    const ayIsigi = Math.round(Astronomy.Illumination("Moon", geceYarisi).phase_fraction * 100);
    const gozlem = gozlemKolayligi(ayIsigi, Astronomy.MoonPhase(geceYarisi) < 180);
    const tarih = new Date(sabah - GUN).toISOString().slice(0, 10); // gecenin başladığı akşam
    return { tarih, ad, sayi, ayIsigi, gozlem };
  }).sort((a, b) => a.tarih.localeCompare(b.tarih));
}

/* ---------- Yeni ay ve dolunay ---------- */
function ayEvreleri(yil) {
  const gunler = (evre) =>
    yilIcinde(
      yil,
      (an) => Astronomy.SearchMoonPhase(evre, an, 40),
      (sonuc) => sonuc.date,
    ).map((sonuc) => turkiyeTarihi(sonuc.date));
  return { yeniAy: gunler(0), dolunay: gunler(180) };
}

/* ---------- Gezegenler ---------- */
const KARSI_KONUM = {
  Mars: (yer) =>
    c`Karşı konumda: yılın en parlak ve en yakın hâlinde. Turuncu rengi teleskopsuz seçilir. Takımyıldızı: ${yer}.`,
  Jupiter: (yer) => c`Karşı konumda: bütün gece gökyüzünde ve yılın en parlak hâlinde. Takımyıldızı: ${yer}.`,
  Saturn: (yer) => c`Karşı konumda. Halkaları için küçük bir teleskop yeter. Takımyıldızı: ${yer}.`,
  Uranus: (yer) =>
    c`Karşı konumda. Dürbünle soluk, yeşilimsi bir nokta olarak görünür. Takımyıldızı: ${yer}.`,
  Neptune: (yer) => c`Karşı konumda. Çıplak gözle görünmez, teleskop gerekir. Takımyıldızı: ${yer}.`,
};
const GEZEGEN_ADI = {
  Mercury: c`Merkür`,
  Venus: c`Venüs`,
  Mars: c`Mars`,
  Jupiter: c`Jüpiter`,
  Saturn: c`Satürn`,
  Uranus: c`Uranüs`,
  Neptune: c`Neptün`,
};

function gezegenOlaylari(yil) {
  const olaylar = [];
  const ekle = (cisim, an, aciklama) =>
    olaylar.push({ tarih: turkiyeTarihi(an), ad: GEZEGEN_ADI[cisim], aciklama });

  Object.entries(KARSI_KONUM).forEach(([cisim, cumle]) => {
    yilIcinde(
      yil,
      (an) => Astronomy.SearchRelativeLongitude(cisim, 0, an),
      (sonuc) => sonuc.date,
    ).forEach(({ date }) => {
      const ekvator = Astronomy.EquatorFromVector(Astronomy.GeoVector(cisim, date, true));
      ekle(cisim, date, cumle(TAKIMYILDIZLARI[Astronomy.Constellation(ekvator.ra, ekvator.dec).symbol]));
    });
  });

  ["Mercury", "Venus"].forEach((cisim) => {
    yilIcinde(
      yil,
      (an) => Astronomy.SearchMaxElongation(cisim, an),
      (sonuc) => sonuc.time.date,
    ).forEach(({ time, visibility }) => {
      const aksam = visibility === "evening";
      if (cisim === "Venus") {
        ekle(
          cisim,
          time.date,
          aksam
            ? c`Akşam göğünde Güneş’ten en uzak görünen konumunda. Gün battıktan sonra batıda çok parlak.`
            : c`Sabah göğünde Güneş’ten en uzak görünen konumunda. Gün doğmadan önce doğuda çok parlak.`,
        );
        return;
      }
      // Merkür'ün Türkiye'den ufka çok yakın kaldığı dönemler yazılmaz.
      const gozlemci = new Astronomy.Observer(OLAY_SEHRI.enlem, OLAY_SEHRI.boylam, 0);
      const gunes = Astronomy.SearchRiseSet("Sun", gozlemci, aksam ? -1 : 1, time.AddDays(-0.5), 2);
      if (gokCismiKonumu(cisim, gunes.date, OLAY_SEHRI).yukseklik < 15) return;
      ekle(
        cisim,
        time.date,
        aksam
          ? c`Akşam göğünde en uygun günlerinden biri. Gün battıktan sonra batı ufkuna bak.`
          : c`Sabah göğünde en uygun günlerinden biri. Gün doğmadan önce doğu ufkuna bak.`,
      );
    });
  });
  return olaylar.sort((a, b) => a.tarih.localeCompare(b.tarih));
}

/* ---------- Türkiye'den görülen tutulmalar ---------- */
const TUTULMA_NOKTALARI = [
  [41.68, 26.56], // Edirne
  [37.22, 28.36], // Muğla
  [39.93, 32.86], // Ankara
  [36.2, 36.16], // Hatay
  [40.6, 43.1], // Kars
];

function tutulmalar(yil) {
  const gunes = new Map();
  TUTULMA_NOKTALARI.forEach(([enlem, boylam]) => {
    const gozlemci = new Astronomy.Observer(enlem, boylam, 0);
    yilIcinde(
      yil,
      (an) => Astronomy.SearchLocalSolarEclipse(an, gozlemci),
      (sonuc) => sonuc.peak.time.date,
    ).forEach(({ peak, obscuration }) => {
      if (peak.altitude < 1 || obscuration < 0.05) return;
      const tarih = turkiyeTarihi(peak.time.date);
      gunes.set(tarih, {
        tarih,
        ad: c`Güneş tutulması`,
        aciklama: c`Türkiye’den görülecek. Tutulma gözlüğü gerekir.`,
      });
    });
  });
  const ay = yilIcinde(
    yil,
    (an) => Astronomy.SearchLunarEclipse(an),
    (sonuc) => sonuc.peak.date,
  )
    .filter(
      ({ kind, peak }) => kind !== "penumbral" && gokCismiKonumu("Moon", peak.date, OLAY_SEHRI).yukseklik > 1,
    )
    .map(({ kind, peak }) => ({
      tarih: turkiyeTarihi(new Date(peak.date.getTime() - 12 * SAAT)), // gecenin başladığı akşam
      gece: true,
      ad: kind === "total" ? c`Tam Ay tutulması` : c`Parçalı Ay tutulması`,
      aciklama: c`Ay, Dünya’nın gölgesinden geçecek. En iyi an saat ${saatMetni(peak.date)}. Çıplak gözle güvenle izlenir.`,
    }));
  return [...gunes.values(), ...ay].sort((a, b) => a.tarih.localeCompare(b.tarih));
}
