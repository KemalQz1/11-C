/*
 * Adı yazılan gök cisimleri. Ana sayfadaki harita ve pusula aynı listeyi kullanır.
 * Her yıldız: [ad, sağ açıklık, dik açıklık, parlaklık (kadir; küçük sayı daha parlak)]
 */
const PARLAK_YILDIZLAR = [
  ["Sirius", 101.29, -16.72, -1.4],
  ["Arcturus", 213.92, 19.18, 0],
  ["Vega", 279.23, 38.78, 0],
  ["Capella", 79.17, 46.0, 0.1],
  ["Rigel", 78.63, -8.2, 0.2],
  ["Procyon", 114.83, 5.22, 0.4],
  ["Betelgeuse", 88.79, 7.41, 0.5],
  ["Altair", 297.7, 8.87, 0.8],
  ["Aldebaran", 68.98, 16.51, 0.9],
  ["Antares", 247.35, -26.43, 1],
  ["Spica", 201.3, -11.16, 1],
  ["Pollux", 116.33, 28.03, 1.1],
  ["Fomalhaut", 344.41, -29.62, 1.2],
  ["Deneb", 310.36, 45.28, 1.3],
  ["Regulus", 152.09, 11.97, 1.4],
  ["Ülker", 56.87, 24.11, 1.6],
  ["Alphard", 141.9, -8.66, 2],
  ["Kutup Yıldızı", 37.95, 89.26, 2],
  ["Diphda", 10.9, -17.99, 2],
  ["Arneb", 83.18, -17.82, 2.6],
  ["Baten Kaitos", 27.87, -10.33, 3.7],
];
/* Her gezegen: [ad, Astronomy Engine'deki adı, haritadaki rengi, görmek için gereken araç] */
const GEZEGENLER = [
  ["Merkür", "Mercury", "#cdbba6", null],
  ["Venüs", "Venus", "#fff0c4", null],
  ["Mars", "Mars", "#ff8a5c", null],
  ["Jüpiter", "Jupiter", "#f2c999", null],
  ["Satürn", "Saturn", "#ecd98f", null],
  ["Uranüs", "Uranus", "#9fe3e3", "dürbün"],
  ["Neptün", "Neptune", "#86a8ff", "teleskop"],
];

/** Listedeki bütün cisimlerin o anki yönü ve yüksekliği; ufkun altındakiler dahil. */
function tumCisimler(tarih, sehir) {
  const yildizlar = PARLAK_YILDIZLAR.map(([ad, sagAciklik, dikAciklik, kadir]) => ({
    ad: c(ad),
    kadir,
    tur: "yildiz",
    ...yildizKonumu(sagAciklik, dikAciklik, tarih, sehir),
  }));
  const gezegenler = GEZEGENLER.map(([ad, cisim, renk, arac]) => ({
    ad: c(ad),
    renk,
    arac: arac && c(arac),
    kadir: Astronomy.Illumination(cisim, tarih).mag,
    tur: "gezegen",
    ...gokCismiKonumu(cisim, tarih, sehir),
  }));
  const ay = { ad: c`Ay`, kadir: -12, tur: "ay", ...gokCismiKonumu("Moon", tarih, sehir) };
  return [ay, ...gezegenler, ...yildizlar];
}

/** Yalnızca ufkun üstündekiler, en parlaktan sönüğe. */
function adliCisimler(tarih, sehir) {
  return tumCisimler(tarih, sehir)
    .filter((cisim) => cisim.yukseklik > 0)
    .sort((a, b) => a.kadir - b.kadir);
}

/* Gökyüzü sayfasında çizgilerin ortasına yazılan takımyıldız adları: [ad, sağ açıklık, dik açıklık] */
const TAKIMYILDIZ_ADLARI = [
  ["Avcı", 84, 3],
  ["Boğa", 67, 17],
  ["İkizler", 109, 24],
  ["Büyük Köpek", 105, -23],
  ["Tavşan", 83, -19],
  ["Arabacı", 83, 41],
  ["Aslan", 160, 17],
  ["Çoban", 218, 28],
  ["Başak", 200, -2],
  ["Su Yılanı", 150, -12],
  ["Çalgı", 284, 36],
  ["Kuğu", 306, 41],
  ["Akrep", 253, -31],
  ["Kanatlı At", 345, 19],
  ["Andromeda", 10, 36],
  ["Kahraman", 53, 44],
  ["Balina", 25, -8],
  ["Büyük Ayı", 170, 56],
  ["Küçük Ayı", 235, 78],
  ["Kraliçe", 15, 60],
];
