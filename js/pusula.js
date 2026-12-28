/*
 * Yıldız pusulası: telefonun yön sensörüyle seçilen gök cismini buldurur.
 * Telefon yatayken pusula gibi, göğe kaldırılınca arka kameranın baktığı yöne göre çalışır.
 */
if (!mobilCihaz) location.replace("index.html"); // bilgisayarda pusula sensörü yok

const ISABET_ACISI = 7;

const hedefSecimi = document.getElementById("pusulaHedef");
const pusulaSehri = document.getElementById("pusulaSehir");
const baslatDugmesi = document.getElementById("pusulaBaslat");
const mesajKutusu = document.getElementById("pusulaMesaj");
const altMesaj = document.getElementById("pusulaAltMesaj");
const yardimKutusu = document.getElementById("pusulaYardim");
const ayarKutusu = document.getElementById("pusulaAyar");
const kadran = document.getElementById("kadran");
const hedefIsareti = document.getElementById("hedefIsareti");
const SVG = "http://www.w3.org/2000/svg";

let cisimler = [];
let bakis = null; // yumuşatılmış sensör okuması: { ust: [doğu, kuzey, yukarı], kamera: [...] }
let iphoneFarki = null;
let sonGoreli = null; // kuzeyi bilmeyen tarayıcının son okuması
let elleFark = null; // kullanıcı gördüğü bir cisme doğrultunca bulunan düzeltme
let isabetVardi = false;
let kuzeyBiliniyor = false;
let cizimBekliyor = false;

const yaz = (oge, metin) => {
  if (oge.textContent !== metin) oge.textContent = metin; // ekran okuyucu aynı sözü tekrarlamasın
};
const aciFarki = (hedef, simdiki) => ((((hedef - simdiki) % 360) + 540) % 360) - 180;
const vektordenYon = ([dogu, kuzey]) => (Math.atan2(dogu, kuzey) / DERECE + 360) % 360;

/** Sensörün üç açısından telefonun üst kenarının ve arka kamerasının baktığı yönü bulur. */
function telefonYonleri(alfa, beta, gama) {
  const [sa, ca] = [Math.sin(alfa * DERECE), Math.cos(alfa * DERECE)];
  const [sb, cb] = [Math.sin(beta * DERECE), Math.cos(beta * DERECE)];
  const [sg, cg] = [Math.sin(gama * DERECE), Math.cos(gama * DERECE)];
  // Ekran yan çevrildiyse "üst kenar" da değişir.
  const ekran = (screen.orientation?.angle ?? 0) * DERECE;
  const sag = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg];
  const boy = [-cb * sa, ca * cb, sb];
  return {
    ust: boy.map((deger, i) => deger * Math.cos(ekran) + sag[i] * Math.sin(ekran)),
    kamera: [-(cg * sa * sb + ca * sg), -(sa * sg - ca * cg * sb), -(cb * cg)],
  };
}

function yumusat(eski, yeni) {
  return eski ? eski.map((deger, i) => deger + (yeni[i] - deger) * 0.2) : yeni;
}

function sensorOkundu(olay) {
  if (olay.alpha === null || olay.beta === null || olay.gamma === null) return;
  let alfa = olay.alpha;
  let sapma = SEHIRLER[pusulaSehri.value].sapma; // pusula manyetik kuzeyi gösterir

  if (typeof olay.webkitCompassHeading === "number") {
    // iPhone: alpha rastgele bir yerden başlar. Kuzeyle farkı, telefon yatayken pusuladan öğrenilir.
    if (olay.webkitCompassHeading < 0) return;
    const yatay = Math.abs(olay.beta) < 45 && Math.abs(olay.gamma) < 45;
    if (yatay || iphoneFarki === null) iphoneFarki = 360 - olay.webkitCompassHeading - alfa;
    alfa += iphoneFarki;
  } else if (!olay.absolute && olay.type !== "deviceorientationabsolute") {
    // Bazı tarayıcılar yalnızca dönüşü ölçer, kuzeyi bilmez. Kuzeyi bilen okuma geliyorsa bu atlanır.
    if (kuzeyBiliniyor) return;
    sonGoreli = telefonYonleri(alfa, olay.beta, olay.gamma);
    if (elleFark === null) return;
    alfa -= elleFark;
    sapma = 0;
  }
  if (sapma !== 0 && !kuzeyBiliniyor) {
    kuzeyBiliniyor = true;
    ayarKutusu.classList.add("d-none");
  }

  const yeni = telefonYonleri(alfa - sapma, olay.beta, olay.gamma);
  bakis = { ust: yumusat(bakis?.ust, yeni.ust), kamera: yumusat(bakis?.kamera, yeni.kamera) };
  if (!cizimBekliyor) {
    cizimBekliyor = true;
    requestAnimationFrame(pusulayiCiz);
  }
}

/** Seçilen hedefin önümüzdeki 24 saatte doğacağı saati bulur. */
function dogusSaati(ad) {
  const sehir = SEHIRLER[pusulaSehri.value];
  for (let dakika = 10; dakika <= 24 * 60; dakika += 10) {
    const tarih = new Date(Date.now() + dakika * DAKIKA);
    if (tumCisimler(tarih, sehir).find((cisim) => cisim.ad === ad).yukseklik > 3) {
      return tarih
        .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
        .replace(":", ".");
    }
  }
  return null;
}

function seciliHedef() {
  return cisimler.find((cisim) => cisim.ad === hedefSecimi.value);
}

/** Kadranda ufkun üstündeki cisimleri küçük, hedefi büyük nokta olarak gösterir. */
function isaretleriYerlestir() {
  const gorunenler = cisimler.filter((cisim) => cisim.yukseklik > 3 && cisim.ad !== hedefSecimi.value);
  const noktalar = gorunenler.map((cisim) => {
    const nokta = document.createElementNS(SVG, "circle");
    nokta.setAttribute("cy", "-92");
    nokta.setAttribute("r", "2.6");
    nokta.setAttribute("transform", `rotate(${cisim.azimut})`);
    nokta.setAttribute("class", "kadran-nokta");
    return nokta;
  });
  document.getElementById("digerIsaretler").replaceChildren(...noktalar);
  const hedef = seciliHedef();
  hedefIsareti.setAttribute("transform", `rotate(${hedef.azimut})`);
  hedefIsareti.classList.toggle("d-none", hedef.yukseklik <= 3);
  document
    .getElementById("hedefYukseklik")
    .setAttribute("transform", `translate(0 ${-Math.max(0, hedef.yukseklik) * 2})`);
}

function hedefBilgisiniYaz() {
  const hedef = seciliHedef();
  const bilgi = document.getElementById("hedefBilgi");
  if (hedef.yukseklik > 3) {
    bilgi.textContent = `${hedef.ad} şu an ${yonAdi(hedef.azimut)} yönünde, ufuktan ${Math.round(hedef.yukseklik)}° yukarıda.`;
    return;
  }
  const saat = dogusSaati(hedef.ad);
  bilgi.textContent = saat
    ? `${hedef.ad} şu an görünmüyor, ufka çok yakın ya da altında. Saat ${saat} gibi yükselmiş olacak.`
    : `${hedef.ad} bugün bu ilden görünmüyor.`;
}

function pusulayiCiz() {
  cizimBekliyor = false;
  if (!bakis) return;
  const kaldirildi = bakis.kamera[2] > -0.7; // arka kamera artık yere bakmıyor
  const yon = vektordenYon(kaldirildi ? bakis.kamera : bakis.ust);
  const uzunluk = Math.hypot(...bakis.kamera) || 1;
  const kameraYuksekligi = Math.asin(bakis.kamera[2] / uzunluk) / DERECE;

  kadran.setAttribute("transform", `rotate(${-yon})`);
  document.getElementById("yonDerece").textContent = `${Math.round(yon) % 360}°`;
  document.getElementById("yonAdi").textContent = yonAdi(yon);
  document
    .getElementById("telefonYukseklik")
    .setAttribute("transform", `translate(0 ${-Math.min(90, Math.max(0, kameraYuksekligi)) * 2})`);

  const hedef = seciliHedef();
  if (hedef.yukseklik <= 3) {
    yaz(mesajKutusu, `${hedef.ad} şu an görünmüyor`);
    yaz(altMesaj, "Listeden başka bir hedef seç.");
    return;
  }

  const donus = aciFarki(hedef.azimut, yon);
  const kalkis = hedef.yukseklik - kameraYuksekligi;
  const yuk = hedef.yukseklik * DERECE;
  const hedefYonu = [
    Math.cos(yuk) * Math.sin(hedef.azimut * DERECE),
    Math.cos(yuk) * Math.cos(hedef.azimut * DERECE),
    Math.sin(yuk),
  ];
  const carpim = hedefYonu.reduce((toplam, deger, i) => toplam + deger * bakis.kamera[i], 0) / uzunluk;
  const uzaklik = Math.acos(Math.min(1, Math.max(-1, carpim))) / DERECE;
  const isabet = kaldirildi && uzaklik < (isabetVardi ? ISABET_ACISI + 3 : ISABET_ACISI);

  if (isabet && !isabetVardi) navigator.vibrate?.(80);
  isabetVardi = isabet;
  document.getElementById("pusulaDurum").classList.toggle("isabet", isabet);

  if (isabet) {
    yaz(mesajKutusu, `${hedef.ad} tam karşında!`);
    yaz(altMesaj, "Telefonu indir ve aynı yere bak.");
  } else if (Math.abs(donus) > 10 && hedef.yukseklik < 80) {
    yaz(mesajKutusu, `${donus > 0 ? "Sağa" : "Sola"} dön`);
    yaz(altMesaj, `Yaklaşık ${Math.round(Math.abs(donus) / 5) * 5}° kaldı.`);
  } else if (!kaldirildi) {
    yaz(mesajKutusu, "Doğru yöndesin, telefonu kaldır");
    yaz(
      altMesaj,
      `Arka kamerayı göğe doğrult. ${hedef.ad} ufuktan ${Math.round(hedef.yukseklik)}° yukarıda.`,
    );
  } else {
    yaz(mesajKutusu, kalkis > 0 ? "Biraz yukarı" : "Biraz aşağı");
    yaz(altMesaj, `Yaklaşık ${Math.max(5, Math.round(Math.abs(kalkis) / 5) * 5)}° kaldı.`);
  }
}

/** Elle ayarda kullanılacak, o an görünen en parlak cisim. */
function ayarCismi() {
  return cisimler.find((cisim) => cisim.yukseklik > 8 && cisim.yukseklik < 75);
}

function yardimGoster(baslik, aciklama) {
  yaz(mesajKutusu, baslik);
  yaz(altMesaj, aciklama);
  baslatDugmesi.classList.remove("d-none");
  yardimKutusu.classList.remove("d-none");
}

function elleAyarIste() {
  const cisim = ayarCismi();
  if (!cisim) {
    yardimGoster(
      "Bu tarayıcı kuzeyi bilmiyor",
      "Bağlantıyı kopyalayıp telefonundaki başka bir tarayıcıda aç.",
    );
    return;
  }
  yaz(mesajKutusu, "Bir kez ayarlayalım");
  yaz(
    altMesaj,
    `${cisim.ad} ${yonAdi(cisim.azimut)} yönünde, ufuktan ${Math.round(cisim.yukseklik)}° yukarıda.`,
  );
  document.getElementById("ayarCismi").textContent = cisim.ad;
  ayarKutusu.classList.remove("d-none");
}

/** Kullanıcı arka kamerayı gördüğü cisme doğrulttu: aradaki fark, tarayıcının bilmediği kuzeyi verir. */
function elleAyarla() {
  const cisim = ayarCismi();
  if (!sonGoreli || !cisim) return;
  // Alfa saat yönünün tersine artar; bu yüzden fark ters işaretle uygulanır.
  elleFark = aciFarki(cisim.azimut, vektordenYon(sonGoreli.kamera));
  bakis = null;
  ayarKutusu.classList.add("d-none");
  yaz(mesajKutusu, "Ayarlandı");
  yaz(altMesaj, "Şimdi hedefini seç ve telefonun yönlendirmesini izle.");
}

async function pusulayiBaslat() {
  yardimKutusu.classList.add("d-none");
  if (typeof DeviceOrientationEvent === "undefined") {
    yardimGoster(
      "Bu tarayıcı sensöre ulaşamıyor",
      "Bağlantıyı kopyalayıp telefonundaki başka bir tarayıcıda aç.",
    );
    return;
  }
  // iPhone'daki bütün tarayıcılar sensör için izin ister ve bunu yalnızca bir dokunuştan sonra gösterir.
  if (typeof DeviceOrientationEvent.requestPermission === "function") {
    let izin = "denied";
    try {
      izin = await DeviceOrientationEvent.requestPermission();
    } catch {
      // Tarayıcı izin penceresini gösteremedi; aşağıdaki yardım çıkar.
    }
    if (izin !== "granted") {
      yardimGoster(
        "Pusula için izin gerekiyor",
        "Bu sekmeyi kapatıp sayfayı yeniden aç, başlata dokun ve “İzin Ver”i seç. İzin penceresi çıkmıyorsa bağlantıyı başka bir tarayıcıda aç.",
      );
      return;
    }
  }
  // Tarayıcıya göre iki olaydan biri gelir; ikisi de dinlenir.
  window.addEventListener("deviceorientationabsolute", sensorOkundu);
  window.addEventListener("deviceorientation", sensorOkundu);
  baslatDugmesi.classList.add("d-none");
  yaz(mesajKutusu, "Sensör bekleniyor");
  yaz(altMesaj, "Telefonu yatay tut.");
  setTimeout(() => {
    if (bakis) return;
    if (sonGoreli) {
      elleAyarIste();
      return;
    }
    yardimGoster(
      "Pusula sensörü yanıt vermiyor",
      "Tarayıcının site ayarlarında “Hareket sensörleri”ne izin ver ya da bağlantıyı başka bir tarayıcıda aç. Bazı telefonlarda pusula sensörü yoktur.",
    );
  }, 3000);
}

document.getElementById("ayarla").addEventListener("click", elleAyarla);
document.getElementById("baglantiKopyala").addEventListener("click", async (olay) => {
  const adres = location.href;
  try {
    await navigator.clipboard.writeText(adres);
    olay.target.textContent = "Kopyalandı";
  } catch {
    olay.target.textContent = adres; // kopyalama engelliyse adres elle seçilebilsin
  }
});

/** Konumları tazeler. Liste yalnızca bir cisim doğduğunda ya da battığında yeniden kurulur. */
let sonGruplar = "";
function gokyuzunuTazele() {
  const sehir = SEHIRLER[pusulaSehri.value];
  const simdi = new Date();
  cisimler = tumCisimler(simdi, sehir).sort((a, b) => a.kadir - b.kadir);
  const yukarida = cisimler.filter((cisim) => cisim.yukseklik > 3);
  const asagida = cisimler.filter((cisim) => cisim.yukseklik <= 3);
  const gruplar = yukarida.map((cisim) => cisim.ad).join();
  if (gruplar !== sonGruplar) {
    sonGruplar = gruplar;
    const istenen = hedefSecimi.value || new URLSearchParams(location.search).get("hedef");
    const grup = (etiket, liste) => {
      const oge = document.createElement("optgroup");
      oge.label = etiket;
      oge.append(...liste.map((cisim) => new Option(cisim.ad)));
      return oge;
    };
    hedefSecimi.replaceChildren(grup("Şu an yukarıda", yukarida), grup("Şu an görünmüyor", asagida));
    const varsayilan = (yukarida[0] ?? cisimler[0]).ad;
    hedefSecimi.value = cisimler.some((cisim) => cisim.ad === istenen) ? istenen : varsayilan;
  }
  const gunduz = gokCismiKonumu("Sun", simdi, sehir).yukseklik > -6;
  document.getElementById("gunduzNotu").classList.toggle("d-none", !gunduz);
  isaretleriYerlestir();
  hedefBilgisiniYaz();
  pusulayiCiz();
}

pusulaSehri.value = kayitliSehir();
pusulaSehri.addEventListener("change", () => {
  sehirKaydet(pusulaSehri.value);
  gokyuzunuTazele();
});
hedefSecimi.addEventListener("change", () => {
  isabetVardi = false;
  isaretleriYerlestir();
  hedefBilgisiniYaz();
  pusulayiCiz();
});
baslatDugmesi.addEventListener("click", pusulayiBaslat);
gokyuzunuTazele();
setInterval(gokyuzunuTazele, 30 * 1000);
