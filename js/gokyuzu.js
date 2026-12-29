/*
 * Gökyüzü sayfası: sürükleyerek gezilen gök. Telefonda sensöre ve kameraya bağlanınca
 * yıldızların adları, kameranın gösterdiği görüntünün üstünde doğru yerlerinde durur.
 */
const sahne = document.getElementById("gokSahnesi");
const gokTuvali = document.getElementById("gokTuvali");
const cizer = gokTuvali.getContext("2d");
const kameraGoruntusu = document.getElementById("kameraGoruntusu");
const gokSehri = document.getElementById("gokSehir");
const gokHedefi = document.getElementById("gokHedef");
const KAMERA_ACISI = 63; // telefon ana kameralarının uzun kenarda gördüğü yaklaşık açı

const durum = {
  yon: 180, // bakılan azimut
  egim: 25, // bakılan yükseklik
  aci: 75, // ekranın uzun kenarında görünen açı
  sensor: false,
  kaydirma: 0, // kullanıcı yıldızları parmağıyla kaydırınca pusula hatası düzelir
};
let kameraAkisi = null;
let gokVerisi = null;
let cizimSirada = false;

const SAMANYOLU_IZI = document.createElement("canvas");
SAMANYOLU_IZI.width = SAMANYOLU_IZI.height = 128;
{
  const iz = SAMANYOLU_IZI.getContext("2d");
  const gecis = iz.createRadialGradient(64, 64, 0, 64, 64, 64);
  gecis.addColorStop(0, "rgb(150, 185, 240)");
  gecis.addColorStop(1, "rgba(150, 185, 240, 0)");
  iz.fillStyle = gecis;
  iz.fillRect(0, 0, 128, 128);
}

const carp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const birim = (a) => a.map((deger) => deger / (Math.hypot(...a) || 1));

function yonVektoru({ azimut, yukseklik }) {
  const [a, y] = [azimut * DERECE, yukseklik * DERECE];
  return [Math.cos(y) * Math.sin(a), Math.cos(y) * Math.cos(a), Math.sin(y)];
}

/** Bütün göğü o an için yön vektörlerine çevirir. Gök yavaş döndüğü için 20 saniyede bir yeter. */
function goguHesapla() {
  const sehir = SEHIRLER[gokSehri.value];
  const an = new Date();
  yonSensoru.sapma = sehir.sapma;
  const vektor = (sag, dik) => yonVektoru(yildizKonumu(sag, dik, an, sehir));
  const gunes = gokCismiKonumu("Sun", an, sehir);
  gokVerisi = {
    yildizlar: YILDIZLAR.map(([sag, dik, kadir, renk]) => ({ v: vektor(sag, dik), kadir, renk })),
    cizgiler: CIZGILER.map((cizgi) => cizgi.map(([sag, dik]) => vektor(sag, dik))),
    adlar: TAKIMYILDIZ_ADLARI.map(([ad, sag, dik]) => ({ ad: c(ad), v: vektor(sag, dik) })),
    samanyolu: SAMANYOLU.map(([sag, dik, yogunluk]) => ({ v: vektor(sag, dik), yogunluk })),
    cisimler: tumCisimler(an, sehir)
      .sort((a, b) => a.kadir - b.kadir)
      .map((cisim) => ({ ...cisim, v: yonVektoru(cisim) })),
    gunes: { ...gunes, v: yonVektoru(gunes) },
  };
  document.getElementById("gokGunduz").classList.toggle("d-none", gunes.yukseklik < -6);
  hedefListesiniKur();
  ciz();
}

let sonListe = "";
function hedefListesiniKur() {
  const yukarida = gokVerisi.cisimler.filter((cisim) => cisim.yukseklik > 3);
  const liste = yukarida.map((cisim) => cisim.ad).join();
  if (liste === sonListe) return;
  sonListe = liste;
  const secili = gokHedefi.value;
  gokHedefi.replaceChildren(
    new Option(c`Bir hedef seç`, ""),
    ...yukarida.map((cisim) => new Option(cisim.ad)),
  );
  if (yukarida.some((cisim) => cisim.ad === secili)) gokHedefi.value = secili;
}

/** Ekranın sağının, üstünün ve ilerisinin gerçek dünyadaki yönü. */
function bakisEkseni() {
  if (durum.sensor && yonSensoru.bakis) {
    const { kamera, sag } = yonSensoru.bakis;
    const [s, c] = [Math.sin(durum.kaydirma * DERECE), Math.cos(durum.kaydirma * DERECE)];
    const cevir = ([x, y, z]) => [x * c + y * s, y * c - x * s, z];
    const ileri = birim(cevir(kamera));
    const yatay = cevir(sag);
    const taban = carp(yatay, ileri);
    const sagYon = birim(yatay.map((deger, i) => deger - ileri[i] * taban));
    return { sag: sagYon, ust: capraz(sagYon, ileri), ileri };
  }
  const ileri = yonVektoru({ azimut: durum.yon, yukseklik: durum.egim });
  const sag = [Math.cos(durum.yon * DERECE), -Math.sin(durum.yon * DERECE), 0];
  return { sag, ust: capraz(sag, ileri), ileri };
}

/** Görüntünün odak uzaklığı (piksel). Kamera açıkken videonun ekrana sığma biçiminden bulunur. */
function odakUzakligi(genislik, yukseklik) {
  if (kameraAkisi && kameraGoruntusu.videoWidth) {
    const [vg, vy] = [kameraGoruntusu.videoWidth, kameraGoruntusu.videoHeight];
    const olcek = Math.max(genislik / vg, yukseklik / vy);
    return (Math.max(vg, vy) * olcek) / 2 / Math.tan((KAMERA_ACISI / 2) * DERECE);
  }
  return Math.max(genislik, yukseklik) / 2 / Math.tan((durum.aci / 2) * DERECE);
}

function yildizinRengi(renk) {
  if (renk < 0) return "#c9dcff";
  if (renk < 0.9) return "#fff6e4";
  return renk < 1.3 ? "#ffe0a8" : "#ffc48a";
}

function ciz() {
  if (cizimSirada) return;
  cizimSirada = true;
  requestAnimationFrame(() => {
    cizimSirada = false;
    if (gokVerisi) kareyiCiz();
  });
}

function kareyiCiz() {
  const genislik = sahne.clientWidth;
  const yukseklik = sahne.clientHeight;
  const oran = Math.min(2, window.devicePixelRatio || 1);
  const [pg, py] = [Math.round(genislik * oran), Math.round(yukseklik * oran)];
  if (gokTuvali.width !== pg || gokTuvali.height !== py) [gokTuvali.width, gokTuvali.height] = [pg, py];
  cizer.setTransform(oran, 0, 0, oran, 0, 0);
  cizer.clearRect(0, 0, genislik, yukseklik);

  const eksen = bakisEkseni();
  const odak = odakUzakligi(genislik, yukseklik);
  const [ox, oy] = [genislik / 2, yukseklik / 2];
  /** Yön vektörünü ekrandaki noktaya çevirir; arkada kalanlar için null döner. */
  const nokta = (v, pay = 40) => {
    const derinlik = carp(v, eksen.ileri);
    if (derinlik < 0.12) return null;
    const x = ox + (carp(v, eksen.sag) / derinlik) * odak;
    const y = oy - (carp(v, eksen.ust) / derinlik) * odak;
    return x < -pay || x > genislik + pay || y < -pay || y > yukseklik + pay ? null : [x, y];
  };
  const daire = (x, y, r) => {
    cizer.beginPath();
    cizer.arc(x, y, r, 0, Math.PI * 2);
  };

  yeriCiz(eksen, odak, genislik, yukseklik);

  // Samanyolu, kamera kapalıyken üst üste binen soluk lekelerle çizilir.
  if (!kameraAkisi) {
    const r = odak * 0.11;
    gokVerisi.samanyolu.forEach(({ v, yogunluk }) => {
      const yer = v[2] > 0 && nokta(v, r);
      if (!yer) return;
      cizer.globalAlpha = 0.03 + yogunluk * 0.018;
      cizer.drawImage(SAMANYOLU_IZI, yer[0] - r, yer[1] - r, r * 2, r * 2);
    });
    cizer.globalAlpha = 1;
  }

  cizer.strokeStyle = "rgba(245, 184, 46, 0.5)";
  cizer.lineWidth = 1.3;
  cizer.beginPath();
  gokVerisi.cizgiler.forEach((cizgi) => {
    for (let i = 1; i < cizgi.length; i++) {
      const [a, b] = [nokta(cizgi[i - 1], 900), nokta(cizgi[i], 900)];
      if (!a || !b || (cizgi[i - 1][2] < 0 && cizgi[i][2] < 0)) continue;
      cizer.moveTo(...a);
      cizer.lineTo(...b);
    }
  });
  cizer.stroke();

  gokVerisi.yildizlar.forEach(({ v, kadir, renk }) => {
    const yer = v[2] > 0 && nokta(v);
    if (!yer) return;
    daire(...yer, Math.max(0.9, 6.5 * 0.68 ** (kadir + 0.6)));
    cizer.fillStyle = yildizinRengi(renk);
    cizer.fill();
  });

  // Adlar: üst üste binecek olan atlanır, önce en parlaklar yazılır.
  const dolu = [];
  const yazi = (metin, x, y, renk, font) => {
    cizer.font = font;
    const boy = cizer.measureText(metin).width;
    const alan = [x - 3, y - 10, x + boy + 3, y + 10];
    if (dolu.some((a) => alan[0] < a[2] && alan[2] > a[0] && alan[1] < a[3] && alan[3] > a[1])) return;
    dolu.push(alan);
    cizer.lineWidth = 4;
    cizer.strokeStyle = "rgba(7, 14, 29, 0.85)";
    cizer.strokeText(metin, x, y);
    cizer.fillStyle = renk;
    cizer.fillText(metin, x, y);
  };
  cizer.textBaseline = "middle";
  cizer.textAlign = "left";

  const { gunes } = gokVerisi;
  const gunesYeri = gunes.yukseklik > 0 && nokta(gunes.v);
  if (gunesYeri) {
    daire(...gunesYeri, 20);
    cizer.fillStyle = "#ffd766";
    cizer.fill();
    yazi(c`Güneş (bakma!)`, gunesYeri[0] + 27, gunesYeri[1], "#ffe9ae", "600 16px Jost, sans-serif");
  }
  gokVerisi.cisimler.forEach((cisim) => {
    const yer = cisim.yukseklik > 0 && nokta(cisim.v);
    if (!yer) return;
    if (cisim.tur !== "yildiz") {
      daire(...yer, cisim.tur === "ay" ? 13 : cisim.arac ? 4 : 6);
      cizer.fillStyle = cisim.tur === "ay" ? "#fff1c9" : cisim.renk;
      cizer.fill();
    }
    if (cisim.ad === gokHedefi.value) {
      daire(...yer, 26);
      cizer.strokeStyle = "#f5b82e";
      cizer.lineWidth = 3;
      cizer.stroke();
    }
    const renk = cisim.renk ?? "#ffffff";
    const bosluk = cisim.ad === gokHedefi.value ? 32 : cisim.tur === "ay" ? 19 : 11;
    yazi(cisim.ad, yer[0] + bosluk, yer[1], renk, "500 15px Jost, sans-serif");
  });
  gokVerisi.adlar.forEach(({ ad, v }) => {
    const yer = v[2] > 0.05 && nokta(v);
    if (yer) yazi(ad, yer[0], yer[1], "#e9c56a", "italic 500 15px Jost, sans-serif");
  });

  // Ufuk çizgisindeki yönler
  [c`Kuzey`, c`Kuzeydoğu`, c`Doğu`, c`Güneydoğu`, c`Güney`, c`Güneybatı`, c`Batı`, c`Kuzeybatı`].forEach(
    (ad, i) => {
      const yer = nokta(yonVektoru({ azimut: i * 45, yukseklik: 0 }));
      if (yer) yazi(ad, yer[0], yer[1] - 14, "#ffffff", "600 16px Jost, sans-serif");
    },
  );

  hedefeYonlendir(eksen, genislik, yukseklik);
  ortayiYaz(eksen);
}

/** Ufuk, ekranda her zaman düz bir çizgidir; altında kalan bölüm koyu boyanır. */
function yeriCiz(eksen, odak, genislik, yukseklik) {
  const [ox, oy] = [genislik / 2, yukseklik / 2];
  const yukari = (x, y) => eksen.sag[2] * (x - ox) - eksen.ust[2] * (y - oy) + eksen.ileri[2] * odak;
  const kose = [
    [0, 0],
    [genislik, 0],
    [genislik, yukseklik],
    [0, yukseklik],
  ];
  const yer = [];
  const kesisim = [];
  kose.forEach((a, i) => {
    const b = kose[(i + 1) % 4];
    const [ya, yb] = [yukari(...a), yukari(...b)];
    if (ya < 0) yer.push(a);
    if (ya < 0 !== yb < 0) {
      const t = ya / (ya - yb);
      const n = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      yer.push(n);
      kesisim.push(n);
    }
  });
  if (yer.length > 2) {
    cizer.beginPath();
    yer.forEach((n) => cizer.lineTo(...n));
    cizer.closePath();
    cizer.fillStyle = kameraAkisi ? "rgba(5, 11, 22, 0.35)" : "#050b16";
    cizer.fill();
  }
  if (kesisim.length === 2) {
    cizer.beginPath();
    cizer.moveTo(...kesisim[0]);
    cizer.lineTo(...kesisim[1]);
    cizer.strokeStyle = "#6d86b3";
    cizer.lineWidth = 1.5;
    cizer.stroke();
  }
}

const hedefYazisi = document.getElementById("gokYonlendirme");
const yaziDegistir = (kutu, metin) => {
  if (kutu.textContent !== metin) kutu.textContent = metin; // ekran okuyucu aynı sözü tekrarlamasın
};

/** Seçilen hedef ekranda değilse kenarda onu gösteren bir ok çizer. */
function hedefeYonlendir(eksen, genislik, yukseklik) {
  const hedef = gokVerisi.cisimler.find((cisim) => cisim.ad === gokHedefi.value);
  if (!hedef) {
    yaziDegistir(hedefYazisi, "");
    return;
  }
  const uzaklik = Math.acos(kisit(carp(hedef.v, eksen.ileri))) / DERECE;
  if (uzaklik < 8) {
    yaziDegistir(hedefYazisi, c`${hedef.ad} tam karşında!`);
    return;
  }
  const aci = Math.atan2(-carp(hedef.v, eksen.ust), carp(hedef.v, eksen.sag));
  const r = Math.min(genislik, yukseklik) * 0.3;
  cizer.save();
  cizer.translate(genislik / 2 + Math.cos(aci) * r, yukseklik / 2 + Math.sin(aci) * r);
  cizer.rotate(aci);
  cizer.beginPath();
  cizer.moveTo(24, 0);
  cizer.lineTo(-12, -15);
  cizer.lineTo(-4, 0);
  cizer.lineTo(-12, 15);
  cizer.closePath();
  cizer.fillStyle = "#f5b82e";
  cizer.fill();
  cizer.restore();
  yaziDegistir(
    hedefYazisi,
    c`${hedef.ad} için oku izle, ${Math.max(10, Math.round(uzaklik / 10) * 10)}° kaldı.`,
  );
}
const kisit = (deger) => Math.min(1, Math.max(-1, deger));

/** Ekranın ortasına en yakın cismi alttaki satırda anlatır. */
function ortayiYaz(eksen) {
  const adaylar = gokVerisi.cisimler
    .filter((cisim) => cisim.yukseklik > 0)
    .map((cisim) => ({ cisim, uzaklik: Math.acos(kisit(carp(cisim.v, eksen.ileri))) / DERECE }))
    .filter((aday) => aday.uzaklik < 12)
    .sort((a, b) => a.uzaklik - b.uzaklik);
  const kutu = document.getElementById("gokOrta");
  if (!adaylar.length) {
    const yon = vektordenYon(eksen.ileri);
    const egim = Math.asin(kisit(eksen.ileri[2])) / DERECE;
    yaziDegistir(
      kutu,
      egim < 0
        ? c`Yüzün ${yonAdi(yon)} yönünde. Göğü görmek için yukarı bak.`
        : c`Yüzün ${yonAdi(yon)} yönünde, ufuktan ${Math.round(egim / 5) * 5}° yukarı bakıyorsun.`,
    );
    return;
  }
  const { cisim } = adaylar[0];
  const tur = { ay: c`Dünya’nın uydusu`, gezegen: c`gezegen`, yildiz: c`yıldız` }[cisim.tur];
  const adi = cisim.ad === c`Ülker` ? c`yıldız kümesi` : cisim.arac ? c`${tur}, ${cisim.arac} gerekir` : tur;
  const yer = c`${yonAdi(cisim.azimut)} yönünde, ufuktan ${Math.round(cisim.yukseklik)}° yukarıda`;
  yaziDegistir(kutu, c`${cisim.ad} (${adi}) ${yer}.`);
}

/** Bakışı bir hedefe çevirir (sensör kapalıyken). */
function hedefeBak(cisim) {
  if (durum.sensor || !cisim) return;
  durum.yon = cisim.azimut;
  durum.egim = Math.min(80, cisim.yukseklik + 6); // altta yazıya yer kalsın
}

/* ---------- Sürükleme, yakınlaştırma, klavye ---------- */
const parmaklar = new Map();
const araliktaTut = (aci) => Math.min(110, Math.max(20, aci));

gokTuvali.addEventListener("pointerdown", (olay) => {
  parmaklar.set(olay.pointerId, [olay.clientX, olay.clientY]);
  gokTuvali.setPointerCapture(olay.pointerId);
});
gokTuvali.addEventListener("pointermove", (olay) => {
  const eski = parmaklar.get(olay.pointerId);
  if (!eski) return;
  const yeni = [olay.clientX, olay.clientY];
  const derece = 1 / (odakUzakligi(sahne.clientWidth, sahne.clientHeight) * DERECE);
  if (parmaklar.size === 2) {
    const diger = [...parmaklar].find(([kimlik]) => kimlik !== olay.pointerId)[1];
    const once = Math.hypot(eski[0] - diger[0], eski[1] - diger[1]);
    const sonra = Math.hypot(yeni[0] - diger[0], yeni[1] - diger[1]);
    if (once > 0 && sonra > 0) durum.aci = araliktaTut((durum.aci * once) / sonra);
  } else {
    const yatay = ((yeni[0] - eski[0]) * derece) / Math.max(0.3, Math.cos(durum.egim * DERECE));
    if (durum.sensor) {
      durum.kaydirma -= (yeni[0] - eski[0]) * derece;
    } else {
      durum.yon = (durum.yon - yatay + 360) % 360;
      durum.egim = Math.min(89, Math.max(-20, durum.egim + (yeni[1] - eski[1]) * derece));
    }
  }
  parmaklar.set(olay.pointerId, yeni);
  ciz();
});
["pointerup", "pointercancel"].forEach((ad) =>
  gokTuvali.addEventListener(ad, (olay) => parmaklar.delete(olay.pointerId)),
);
document.querySelectorAll("[data-yakin]").forEach((dugme) =>
  dugme.addEventListener("click", () => {
    durum.aci = araliktaTut(durum.aci * Number(dugme.dataset.yakin));
    ciz();
  }),
);
gokTuvali.addEventListener("keydown", (olay) => {
  const adim = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[olay.key];
  if (!adim) return;
  olay.preventDefault();
  if (durum.sensor) durum.kaydirma += adim[0] / 5;
  durum.yon = (durum.yon + adim[0] + 360) % 360;
  durum.egim = Math.min(89, Math.max(-20, durum.egim + adim[1]));
  ciz();
});

/* ---------- Telefon: sensör ve kamera ---------- */
const gokMesaji = document.getElementById("gokMesaj");
const mesajVer = (metin) => {
  yaziDegistir(gokMesaji, metin);
  gokMesaji.classList.toggle("d-none", !metin);
};
const kuzeyAyari = document.getElementById("gokAyar");
const ayarlanacak = () => gokVerisi.cisimler.find((cisim) => cisim.yukseklik > 8 && cisim.yukseklik < 75);

function kamerayiKapat() {
  kameraAkisi?.getTracks().forEach((iz) => iz.stop());
  kameraAkisi = null;
  kameraGoruntusu.srcObject = null;
  sahne.classList.remove("kamerali");
}

async function kamerayiAc() {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    kameraAkisi = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    kameraGoruntusu.srcObject = kameraAkisi;
    await kameraGoruntusu.play();
    sahne.classList.add("kamerali");
    return true;
  } catch {
    kamerayiKapat();
    return false;
  }
}

async function gogeTut(kamerali) {
  mesajVer(c`Sensör bekleniyor. Telefonu birkaç saniye yatay tut.`);
  const izin = await yonSensoru.izinIste();
  if (izin !== "tamam") {
    mesajVer(
      izin === "yok"
        ? c`Bu tarayıcı yön sensörüne ulaşamıyor. Göğü parmağınla sürükleyerek gezebilirsin.`
        : c`Hareket sensörü izni verilmedi. Sayfayı kapatıp yeniden aç ve “İzin Ver”i seç. Göğü sürükleyerek de gezebilirsin.`,
    );
    return;
  }
  // Kamera izni sorulurken sensör susabilir; bu yüzden sensör, kamera açıldıktan sonra dinlenir.
  const kameraAcildi = kamerali ? await kamerayiAc() : true;
  const sonuc = await yonSensoru.dinle(ciz);
  if (sonuc === "sessiz") {
    kamerayiKapat();
    mesajVer(c`Yön sensörü yanıt vermiyor. Göğü parmağınla sürükleyerek gezebilirsin.`);
    ciz();
    return;
  }
  durum.sensor = true;
  document.body.classList.add("goge-tutuldu");
  document.getElementById("gokBaslat").classList.add("d-none");
  document.getElementById("gokBitir").classList.remove("d-none");
  if (sonuc === "elle") {
    const cisim = ayarlanacak();
    document.getElementById("gokAyarCismi").textContent = cisim?.ad ?? "Ay";
    kuzeyAyari.classList.toggle("d-none", !cisim);
    mesajVer(cisim ? "" : c`Bu tarayıcı kuzeyi bilmiyor. Yıldızları parmağınla yana kaydırarak hizala.`);
  } else {
    mesajVer(
      kameraAcildi
        ? c`Telefonu göğe kaldır. Adlar kayıksa ekranı parmağınla yana kaydırıp hizala.`
        : c`Kamera açılamadı ama gökyüzü telefonunla birlikte dönüyor. Telefonu göğe kaldır.`,
    );
    setTimeout(() => mesajVer(""), 9000);
  }
  ciz();
}

function gogeTutmayiBitir() {
  if (yonSensoru.bakis) {
    const eksen = bakisEkseni();
    durum.yon = vektordenYon(eksen.ileri);
    durum.egim = Math.asin(kisit(eksen.ileri[2])) / DERECE;
  }
  durum.sensor = false;
  kamerayiKapat();
  kuzeyAyari.classList.add("d-none");
  document.getElementById("gokBaslat").classList.remove("d-none");
  document.getElementById("gokBitir").classList.add("d-none");
  mesajVer("");
  ciz();
}

document.getElementById("kameraAc").addEventListener("click", () => gogeTut(true));
document.getElementById("sensorAc").addEventListener("click", () => gogeTut(false));
document.getElementById("gokBitir").addEventListener("click", gogeTutmayiBitir);
document.getElementById("gokAyarla").addEventListener("click", () => {
  const cisim = ayarlanacak();
  if (cisim && yonSensoru.elleAyarla(cisim.azimut)) kuzeyAyari.classList.add("d-none");
});
// Sayfadan çıkınca ya da başka uygulamaya geçince kamera açık kalmasın.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && kameraAkisi) gogeTutmayiBitir();
});
window.addEventListener("pagehide", kamerayiKapat);

/* ---------- Açılış ---------- */
gokSehri.value = kayitliSehir();
gokSehri.addEventListener("change", () => {
  sehirKaydet(gokSehri.value);
  goguHesapla();
});
gokHedefi.addEventListener("change", () => {
  hedefeBak(gokVerisi.cisimler.find((cisim) => cisim.ad === gokHedefi.value));
  ciz();
});
goguHesapla();
{
  const istenen = c(new URLSearchParams(location.search).get("hedef") ?? "");
  const hedef = gokVerisi.cisimler.find((cisim) => cisim.ad === istenen && cisim.yukseklik > 3);
  if (hedef) gokHedefi.value = hedef.ad;
  if (istenen && !hedef && gokVerisi.cisimler.some((cisim) => cisim.ad === istenen)) {
    mesajVer(c`${istenen} şu an ufkun altında. Doğduğunda burada görünür.`);
  }
  hedefeBak(hedef ?? gokVerisi.cisimler.find((cisim) => cisim.yukseklik > 15));
}
new ResizeObserver(ciz).observe(sahne);
document.fonts.ready.then(ciz);
setInterval(goguHesapla, 20 * 1000);
