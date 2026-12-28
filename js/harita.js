/*
 * Ana sayfadaki yuvarlak gökyüzü haritası.
 * Ortası tam tepemiz, kenarı ufuktur. Yukarı baktığımız için doğu solda kalır.
 */
const tuval = document.getElementById("gokHaritasi");
const cizim = tuval.getContext("2d");
const sehirSecimi = document.getElementById("haritaSehir");
const saatSecimi = document.getElementById("haritaSaat");
const cizgiSecimi = document.getElementById("haritaCizgi");
const oynatDugmesi = document.getElementById("geceOynat");
const geceBasi = geceBaslangici();
const SON_ADIM = 48; // 18.00'den 06.00'ya, 15 dakikalık adımlarla
let oynatmaAdimi = null; // oynatılırken kesirli ilerler, dururken null'dır

// Samanyolu lekesi bir kez çizilir, sonra her noktaya kopyalanır; böylece harita akıcı döner.
const SAMANYOLU_LEKESI = document.createElement("canvas");
SAMANYOLU_LEKESI.width = SAMANYOLU_LEKESI.height = 128;
{
  const leke = SAMANYOLU_LEKESI.getContext("2d");
  const gecis = leke.createRadialGradient(64, 64, 0, 64, 64, 64);
  gecis.addColorStop(0, "rgb(150, 185, 240)");
  gecis.addColorStop(1, "rgba(150, 185, 240, 0)");
  leke.fillStyle = gecis;
  leke.fillRect(0, 0, 128, 128);
}

function seciliAn() {
  return new Date(geceBasi.getTime() + (oynatmaAdimi ?? saatSecimi.valueAsNumber) * 15 * DAKIKA);
}

function yildizRengi(renkIndeksi) {
  if (renkIndeksi < 0) return "#c9dcff";
  if (renkIndeksi < 0.4) return "#eef3ff";
  if (renkIndeksi < 0.9) return "#fff6dc";
  return renkIndeksi < 1.3 ? "#ffe0a8" : "#ffc48a";
}

function haritayiCiz(tarih, sehir, cisimler) {
  const genislik = tuval.clientWidth;
  const oran = window.devicePixelRatio || 1;
  const piksel = Math.round(genislik * oran);
  if (tuval.width !== piksel) {
    tuval.width = piksel;
    tuval.height = piksel;
  }
  cizim.setTransform(oran, 0, 0, oran, 0, 0);

  cizim.clearRect(0, 0, genislik, genislik);

  const merkez = genislik / 2;
  const yaricap = merkez - 30;
  const yaziRengi = getComputedStyle(tuval).color;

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
  cizim.fillStyle = "#070e1d";
  cizim.fill();
  cizim.strokeStyle = "#f5b82e";
  cizim.lineWidth = 3;
  cizim.stroke();
  cizim.clip();

  // Samanyolu: üst üste binen soluk lekeler
  SAMANYOLU.forEach(([sagAciklik, dikAciklik, yogunluk]) => {
    const konum = yildizKonumu(sagAciklik, dikAciklik, tarih, sehir);
    if (konum.yukseklik < -4) return;
    const [x, y] = nokta(konum);
    const r = genislik * 0.055;
    cizim.globalAlpha = 0.02 + yogunluk * 0.012;
    cizim.drawImage(SAMANYOLU_LEKESI, x - r, y - r, r * 2, r * 2);
  });
  cizim.globalAlpha = 1;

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
    cizim.strokeStyle = "#070e1d";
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
      const ad = document.createElement(mobilCihaz ? "a" : "span");
      ad.className = "fw-bold";
      if (mobilCihaz) ad.href = `pusula.html?hedef=${encodeURIComponent(cisim.ad)}`;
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

/** Haritanın altındaki satır: gün batımı, tam karanlık, gün doğumu ve Ay. */
function geceBilgisiniYaz() {
  const sehir = SEHIRLER[sehirSecimi.value];
  const gozlemci = new Astronomy.Observer(sehir.enlem, sehir.boylam, 0);
  const ogle = new Date(geceBasi.getTime() - 6 * SAAT);
  const geceYarisi = new Date(geceBasi.getTime() + 6 * SAAT);
  const saatYaz = (olay) =>
    olay
      ? olay.date
          .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
          .replace(":", ".")
      : "–";
  const yaz = (alan, metin) => {
    document.querySelector(`[data-gece="${alan}"]`).textContent = metin;
  };
  yaz("batim", saatYaz(Astronomy.SearchRiseSet("Sun", gozlemci, -1, ogle, 1)));
  yaz("karanlik", saatYaz(Astronomy.SearchAltitude("Sun", gozlemci, -1, ogle, 1, -18)));
  yaz("dogum", saatYaz(Astronomy.SearchRiseSet("Sun", gozlemci, 1, geceYarisi, 1)));

  // Bu satırdaki her sayı seçilen ilin enlem ve boylamından gelir.
  const virgullu = (sayi) => sayi.toFixed(2).replace(".", ",");
  document.getElementById("ilBilgisi").textContent =
    `${sehir.ad}: ${virgullu(sehir.enlem)}° kuzey, ${virgullu(sehir.boylam)}° doğu. ` +
    `Kutup Yıldızı burada ufuktan yaklaşık ${sehir.enlem.toFixed(1).replace(".", ",")}° yukarıda durur.`;

  // Evre açısı: 0 yeni ay, 90 ilk dördün, 180 dolunay, 270 son dördün
  const evre = Astronomy.MoonPhase(geceYarisi);
  const evreAdlari = [
    "Yeni ay",
    "Büyüyen hilal",
    "İlk dördün",
    "Büyüyen şişkin ay",
    "Dolunay",
    "Küçülen şişkin ay",
    "Son dördün",
    "Küçülen hilal",
  ];
  yaz("ayAdi", `Ay: ${evreAdlari[Math.round(evre / 45) % 8].toLocaleLowerCase("tr-TR")}`);
  yaz("ay", `%${Math.round(Astronomy.Illumination("Moon", geceYarisi).phase_fraction * 100)} aydınlık`);
  const buyuyor = evre < 180;
  const kosinus = Math.cos(evre * DERECE);
  const icKavis = Math.abs(kosinus) * 16;
  const yon = kosinus > 0 === buyuyor ? 0 : 1;
  document
    .getElementById("aySekli")
    .setAttribute("d", `M0-16A16 16 0 0 ${buyuyor ? 1 : 0} 0 16A${icKavis} 16 0 0 ${yon} 0-16Z`);
}

function oynatmayiDurdur() {
  if (oynatmaAdimi === null) return;
  oynatmaAdimi = null;
  oynatDugmesi.setAttribute("aria-pressed", "false");
  oynatDugmesi.querySelector("i").className = "bi bi-play-fill";
  oynatDugmesi.querySelector("span").textContent = "Geceyi oynat";
  guncelle();
}

/** 18.00'den 06.00'ya kadar göğün dönüşünü yaklaşık 12 saniyede gösterir. */
function geceyiOynat() {
  oynatmaAdimi = saatSecimi.valueAsNumber >= SON_ADIM ? 0 : saatSecimi.valueAsNumber;
  oynatDugmesi.setAttribute("aria-pressed", "true");
  oynatDugmesi.querySelector("i").className = "bi bi-pause-fill";
  oynatDugmesi.querySelector("span").textContent = "Durdur";
  let oncekiKare = performance.now();
  const kare = (simdi) => {
    if (oynatmaAdimi === null) return;
    oynatmaAdimi += ((simdi - oncekiKare) / 1000) * 4;
    oncekiKare = simdi;
    saatSecimi.value = Math.min(SON_ADIM, Math.floor(oynatmaAdimi));
    if (oynatmaAdimi >= SON_ADIM) {
      oynatmayiDurdur();
      return;
    }
    guncelle();
    requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
}

// Şu an geceyse harita şu anı, değilse bu akşam 21.00'i göstererek açılır.
const gecenCeyrek = Math.floor((Date.now() - geceBasi.getTime()) / (15 * DAKIKA));
saatSecimi.value = gecenCeyrek >= 0 && gecenCeyrek <= SON_ADIM ? gecenCeyrek : 12;
sehirSecimi.value = kayitliSehir();

sehirSecimi.addEventListener("change", () => {
  sehirKaydet(sehirSecimi.value);
  geceBilgisiniYaz();
  guncelle();
  aksamRozetleriniGuncelle();
});
saatSecimi.addEventListener("input", () => {
  oynatmayiDurdur();
  guncelle();
});
oynatDugmesi.addEventListener("click", () => {
  if (oynatmaAdimi === null) geceyiOynat();
  else oynatmayiDurdur();
});
geceBilgisiniYaz();
cizgiSecimi.addEventListener("change", guncelle);
new ResizeObserver(guncelle).observe(tuval);
new MutationObserver(guncelle).observe(document.documentElement, { attributeFilter: ["data-tema"] });
document.fonts.ready.then(guncelle);
