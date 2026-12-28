/*
 * Ana sayfadaki yuvarlak gökyüzü haritası.
 * Ortası tam tepemiz, kenarı ufuktur. Yukarı baktığımız için doğu solda kalır.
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
  ["Kutup Yıldızı", 37.95, 89.26, 2],
];
const GEZEGENLER = [
  ["Merkür", "Mercury"],
  ["Venüs", "Venus"],
  ["Mars", "Mars"],
  ["Jüpiter", "Jupiter"],
  ["Satürn", "Saturn"],
];

const tuval = document.getElementById("gokHaritasi");
const cizim = tuval.getContext("2d");
const sehirSecimi = document.getElementById("haritaSehir");
const saatSecimi = document.getElementById("haritaSaat");
const cizgiSecimi = document.getElementById("haritaCizgi");
const geceBasi = geceBaslangici();

function seciliAn() {
  return new Date(geceBasi.getTime() + saatSecimi.valueAsNumber * 15 * DAKIKA);
}

function yildizRengi(renkIndeksi) {
  if (renkIndeksi < 0) return "#c9dcff";
  if (renkIndeksi < 0.4) return "#eef3ff";
  if (renkIndeksi < 0.9) return "#fff6dc";
  return renkIndeksi < 1.3 ? "#ffe0a8" : "#ffc48a";
}

/** Bu an görünen adlı yıldızlar, gezegenler ve Ay; en parlaktan sönüğe. */
function adliCisimler(tarih, sehir) {
  const yildizlar = PARLAK_YILDIZLAR.map(([ad, sagAciklik, dikAciklik, kadir]) => ({
    ad,
    kadir,
    tur: "yildiz",
    ...yildizKonumu(sagAciklik, dikAciklik, tarih, sehir),
  }));
  const gezegenler = GEZEGENLER.map(([ad, cisim]) => ({
    ad,
    kadir: Astronomy.Illumination(cisim, tarih).mag,
    tur: "gezegen",
    ...gokCismiKonumu(cisim, tarih, sehir),
  }));
  const ay = { ad: "Ay", kadir: -12, tur: "ay", ...gokCismiKonumu("Moon", tarih, sehir) };
  return [ay, ...gezegenler, ...yildizlar]
    .filter((cisim) => cisim.yukseklik > 0)
    .sort((a, b) => a.kadir - b.kadir);
}

function haritayiCiz(tarih, sehir, cisimler) {
  const genislik = tuval.clientWidth;
  const oran = window.devicePixelRatio || 1;
  tuval.width = genislik * oran;
  tuval.height = genislik * oran;
  cizim.setTransform(oran, 0, 0, oran, 0, 0);

  const merkez = genislik / 2;
  const yaricap = merkez - 30;
  const yaziRengi = getComputedStyle(document.body).color;

  // Yön ve yüksekliği tuval üzerindeki noktaya çevirir (stereografik izdüşüm).
  const nokta = ({ azimut, yukseklik }) => {
    const uzaklik = Math.tan(((90 - yukseklik) / 2) * DERECE) * yaricap;
    return [merkez - Math.sin(azimut * DERECE) * uzaklik, merkez - Math.cos(azimut * DERECE) * uzaklik];
  };
  const daire = (x, y, r) => {
    cizim.beginPath();
    cizim.arc(x, y, r, 0, Math.PI * 2);
  };

  // Kenar: 10 derecelik çentikler ve yön harfleri
  cizim.strokeStyle = yaziRengi;
  cizim.fillStyle = yaziRengi;
  cizim.textAlign = "center";
  cizim.textBaseline = "middle";
  cizim.font = "600 17px Jost, sans-serif";
  const yonHarfleri = { 0: "K", 90: "D", 180: "G", 270: "B" };
  for (let aci = 0; aci < 360; aci += 10) {
    const x = -Math.sin(aci * DERECE);
    const y = -Math.cos(aci * DERECE);
    if (yonHarfleri[aci]) {
      cizim.fillText(yonHarfleri[aci], merkez + x * (yaricap + 17), merkez + y * (yaricap + 17));
      continue;
    }
    const boy = aci % 30 === 0 ? 12 : 7;
    cizim.beginPath();
    cizim.moveTo(merkez + x * (yaricap + 5), merkez + y * (yaricap + 5));
    cizim.lineTo(merkez + x * (yaricap + 5 + boy), merkez + y * (yaricap + 5 + boy));
    cizim.stroke();
  }

  cizim.save();
  daire(merkez, merkez, yaricap);
  cizim.fillStyle = "#0b1529";
  cizim.fill();
  cizim.clip();

  // Samanyolu: üst üste binen soluk lekeler
  SAMANYOLU.forEach(([sagAciklik, dikAciklik, yogunluk]) => {
    const konum = yildizKonumu(sagAciklik, dikAciklik, tarih, sehir);
    if (konum.yukseklik < -4) return;
    const [x, y] = nokta(konum);
    const r = genislik * 0.045;
    const leke = cizim.createRadialGradient(x, y, 0, x, y, r);
    leke.addColorStop(0, `rgba(150, 185, 240, ${0.03 + yogunluk * 0.016})`);
    leke.addColorStop(1, "rgba(150, 185, 240, 0)");
    cizim.fillStyle = leke;
    cizim.fillRect(x - r, y - r, r * 2, r * 2);
  });

  if (cizgiSecimi.checked) {
    cizim.strokeStyle = "rgba(245, 184, 46, 0.42)";
    cizim.lineWidth = 1.2;
    CIZGILER.forEach((cizgi) => {
      const konumlar = cizgi.map(([sag, dik]) => yildizKonumu(sag, dik, tarih, sehir));
      cizim.beginPath();
      for (let i = 1; i < konumlar.length; i++) {
        if (konumlar[i - 1].yukseklik < -5 || konumlar[i].yukseklik < -5) continue;
        cizim.moveTo(...nokta(konumlar[i - 1]));
        cizim.lineTo(...nokta(konumlar[i]));
      }
      cizim.stroke();
    });
  }

  const olcek = genislik / 560;
  YILDIZLAR.forEach(([sagAciklik, dikAciklik, kadir, renk]) => {
    const konum = yildizKonumu(sagAciklik, dikAciklik, tarih, sehir);
    if (konum.yukseklik < 0) return;
    daire(...nokta(konum), Math.max(0.6, 4.6 * 0.68 ** (kadir + 0.6)) * Math.max(0.75, olcek));
    cizim.fillStyle = yildizRengi(renk);
    cizim.fill();
  });

  // Gezegenler, Ay ve adlar; üst üste binecek adlar atlanır
  const doluAlanlar = [];
  cizim.font = `500 ${genislik < 420 ? 12 : 14}px Jost, sans-serif`;
  cizim.textBaseline = "middle";
  cisimler.forEach((cisim) => {
    const [x, y] = nokta(cisim);
    if (cisim.tur !== "yildiz") {
      daire(x, y, cisim.tur === "ay" ? 9 : 4.5);
      cizim.fillStyle = cisim.tur === "ay" ? "#fff1c9" : "#ff9d6b";
      cizim.fill();
    }
    const yaziBoyu = cizim.measureText(cisim.ad).width;
    const solda = x > merkez;
    const bosluk = cisim.tur === "ay" ? 14 : 9;
    const sol = solda ? x - bosluk - yaziBoyu : x + bosluk;
    const alan = [sol - 3, y - 9, sol + yaziBoyu + 3, y + 9];
    const cakisiyor = doluAlanlar.some(
      (a) => alan[0] < a[2] && alan[2] > a[0] && alan[1] < a[3] && alan[3] > a[1],
    );
    if (cakisiyor) return;
    doluAlanlar.push(alan);
    cizim.textAlign = "left";
    cizim.lineWidth = 4;
    cizim.strokeStyle = "#0b1529";
    cizim.strokeText(cisim.ad, sol, y);
    cizim.fillStyle = cisim.tur === "yildiz" ? "#ffffff" : "#ffd9c4";
    cizim.fillText(cisim.ad, sol, y);
  });
  cizim.restore();
}

function listeyiYaz(cisimler) {
  const satirlar = cisimler
    .filter((cisim) => cisim.yukseklik > 8)
    .slice(0, 4)
    .map((cisim) => {
      const satir = document.createElement("li");
      satir.className = "list-group-item bg-transparent px-0 d-flex justify-content-between gap-3";
      const ad = document.createElement("strong");
      ad.textContent = cisim.ad;
      const yer = document.createElement("span");
      yer.textContent = `${yonAdi(cisim.azimut)}, ufuktan ${Math.round(cisim.yukseklik)}° yukarıda`;
      satir.append(ad, yer);
      return satir;
    });
  document.getElementById("parlakListe").replaceChildren(...satirlar);
}

function guncelle() {
  const sehir = SEHIRLER[sehirSecimi.value];
  const tarih = seciliAn();
  const cisimler = adliCisimler(tarih, sehir);
  const gunesYuksekligi = gokCismiKonumu("Sun", tarih, sehir).yukseklik;
  const saat = tarih
    .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
    .replace(":", ".");
  const gun = tarih.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "long",
    timeZone: "Europe/Istanbul",
  });

  haritayiCiz(tarih, sehir, cisimler);
  listeyiYaz(cisimler);
  document.getElementById("sehirEki").textContent = sehir.ek;
  document.getElementById("haritaZaman").textContent = `${gun}, ${saat}`;
  document.getElementById("listeSaat").textContent = saat;
  document.getElementById("aydinlikNotu").classList.toggle("d-none", gunesYuksekligi < -6);
  saatSecimi.setAttribute("aria-valuetext", `${gun}, ${saat}`);
  tuval.setAttribute(
    "aria-label",
    `${sehir.ad} için ${gun} saat ${saat} gökyüzü haritası. En parlak cisimler listede yazıyor.`,
  );
}

// Şu an geceyse harita şu anı, değilse bu akşam 21.00'i göstererek açılır.
const gecenCeyrek = Math.floor((Date.now() - geceBasi.getTime()) / (15 * DAKIKA));
saatSecimi.value = gecenCeyrek >= 0 && gecenCeyrek <= 48 ? gecenCeyrek : 12;
sehirSecimi.value = kayitliSehir();

sehirSecimi.addEventListener("change", () => {
  sehirKaydet(sehirSecimi.value);
  guncelle();
  aksamRozetleriniGuncelle();
});
saatSecimi.addEventListener("input", guncelle);
cizgiSecimi.addEventListener("change", guncelle);
new ResizeObserver(guncelle).observe(tuval);
new MutationObserver(guncelle).observe(document.documentElement, { attributeFilter: ["data-tema"] });
document.fonts.ready.then(guncelle);
