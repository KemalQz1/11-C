/*
 * Gezegenler sayfası: Güneş Sistemi'nin bugünkü dizilişi ve her gezegenin bu geceki durumu.
 */
const gezegenIli = document.getElementById("gezegenSehir");
const sistemGunu = document.getElementById("sistemGun");
const sistemOynat = document.getElementById("sistemOynat");
const BUGUN = new Date();
const GUN_SURESI = 24 * SAAT;
const EN_SON_GUN = Number(sistemGunu.max);
const ISIK_HIZI = 299792.458; // km/sn
let sistemOynuyor = false;

const TAKIMYILDIZLARI = {
  Psc: "Balıklar",
  Ari: "Koç",
  Tau: "Boğa",
  Gem: "İkizler",
  Cnc: "Yengeç",
  Leo: "Aslan",
  Vir: "Başak",
  Lib: "Terazi",
  Sco: "Akrep",
  Oph: "Yılancı",
  Sgr: "Yay",
  Cap: "Oğlak",
  Aqr: "Kova",
  Cet: "Balina",
  Ori: "Avcı",
  Sex: "Altılık",
};

/* ---------- Yukarıdan bakılan Güneş Sistemi ---------- */
function sistemiCiz() {
  const an = new Date(BUGUN.getTime() + sistemGunu.valueAsNumber * GUN_SURESI);
  document.querySelectorAll("#sistemCizimi [data-yorunge]").forEach((grup) => {
    const aci = Astronomy.EclipticLongitude(grup.dataset.gezegen, an) * DERECE;
    const r = Number(grup.dataset.yorunge);
    grup.setAttribute(
      "transform",
      `translate(${(r * Math.cos(aci)).toFixed(2)} ${(-r * Math.sin(aci)).toFixed(2)})`,
    );
  });
  const tarih = an.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
  document.getElementById("sistemTarih").textContent = tarih;
  sistemGunu.setAttribute("aria-valuetext", tarih);
}

function sistemOynatmaAyarla(acik) {
  sistemOynuyor = acik;
  sistemOynat.setAttribute("aria-pressed", String(acik));
  sistemOynat.querySelector("i").className = `bi bi-${acik ? "pause" : "play"}-fill`;
  sistemOynat.querySelector("span").textContent = acik ? "Durdur" : "Zamanı ilerlet";
}

sistemOynat.addEventListener("click", () => {
  if (sistemOynuyor) {
    sistemOynatmaAyarla(false);
    return;
  }
  sistemOynatmaAyarla(true);
  let gun = sistemGunu.valueAsNumber >= EN_SON_GUN ? 0 : sistemGunu.valueAsNumber;
  let onceki = performance.now();
  const kare = (simdi) => {
    if (!sistemOynuyor) return;
    gun += ((simdi - onceki) / 1000) * 40; // saniyede 40 gün
    onceki = simdi;
    sistemGunu.value = gun;
    sistemiCiz();
    if (gun >= EN_SON_GUN) sistemOynatmaAyarla(false);
    else requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
});
sistemGunu.addEventListener("input", () => {
  sistemOynatmaAyarla(false);
  sistemiCiz();
});

/* ---------- Gezegenlerin bu geceki durumu ---------- */
const gezegenSaati = (tarih) =>
  tarih
    .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
    .replace(":", ".");

/** Hava karanlıkken gezegenin en yüksekte olduğu an. 15.00'ten ertesi sabah 09.00'a kadar bakılır. */
function enIyiAn(cisim, sehir, gunesler) {
  let enIyi = null;
  gunesler.forEach(({ an, yukseklik }) => {
    if (yukseklik > -6 || an.getTime() < Date.now() - 15 * DAKIKA) return;
    const konum = gokCismiKonumu(cisim, an, sehir);
    if (!enIyi || konum.yukseklik > enIyi.yukseklik) enIyi = { an, ...konum };
  });
  return enIyi && enIyi.yukseklik >= 5 ? enIyi : null;
}

function geceCumlesi(cisim, ad, sehir, gunesler) {
  if (Astronomy.AngleFromSun(cisim, BUGUN) < 10) {
    return `${ad} bu günlerde gökte Güneş’e çok yakın, görünmez. Aramak için dürbünle Güneş’in yakınına bakma.`;
  }
  const an = enIyiAn(cisim, sehir, gunesler);
  if (!an) return "Bu gecenin kalan karanlık saatlerinde ufkun altında ya da ufka çok yakın.";
  return `En iyi saat ${gezegenSaati(an.an)}: ${yonAdi(an.azimut)} yönünde, ufuktan ${Math.round(an.yukseklik)}° yukarıda.`;
}

function gezegenleriYaz() {
  const sehir = SEHIRLER[gezegenIli.value];
  const gozlemci = new Astronomy.Observer(sehir.enlem, sehir.boylam, 0);
  const simdi = new Date();
  const basla = geceBaslangici(simdi).getTime() - 3 * SAAT;
  const gunesler = Array.from({ length: 73 }, (_, i) => {
    const an = new Date(basla + i * 15 * DAKIKA);
    return { an, yukseklik: gokCismiKonumu("Sun", an, sehir).yukseklik };
  });

  document.querySelectorAll("[data-gezegen-satiri]").forEach((satir) => {
    const cisim = satir.dataset.gezegenSatiri;
    const yaz = (alan, metin) => {
      satir.querySelector(`[data-alan="${alan}"]`).textContent = metin;
    };
    const ekvator = Astronomy.Equator(cisim, simdi, gozlemci, false, true);
    const km = ekvator.dist * Astronomy.KM_PER_AU;
    const dakika = km / ISIK_HIZI / 60;
    const isik =
      dakika < 60 ? `${Math.round(dakika)} dakika` : `${(dakika / 60).toFixed(1).replace(".", ",")} saat`;
    yaz("uzaklik", `${Math.round(km / 1e6).toLocaleString("tr-TR")} milyon km`);
    yaz("isik", isik);
    const yildiz = TAKIMYILDIZLARI[Astronomy.Constellation(ekvator.ra, ekvator.dec).symbol];
    yaz("takimyildiz", yildiz ?? "–");
    const konum = gokCismiKonumu(cisim, simdi, sehir);
    const ad = satir.querySelector("h3").textContent;
    yaz("gece", geceCumlesi(cisim, ad, sehir, gunesler));
    const yukarida = konum.yukseklik > 0;
    yaz(
      "simdi",
      yukarida
        ? `Şu an ${yonAdi(konum.azimut)} yönünde, ufuktan ${Math.round(konum.yukseklik)}° yukarıda.`
        : "Şu an ufkun altında.",
    );
    satir.querySelector("[data-alan=git]").classList.toggle("d-none", konum.yukseklik <= 3);
  });
  document.getElementById("gezegenIlEki").textContent = sehir.ek;
}

gezegenIli.value = kayitliSehir();
gezegenIli.addEventListener("change", () => {
  sehirKaydet(gezegenIli.value);
  gezegenleriYaz();
});
sistemiCiz();
gezegenleriYaz();
setInterval(gezegenleriYaz, 60 * 1000);
