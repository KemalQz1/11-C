/*
 * 2 Ağustos 2027 Güneş tutulması: geri sayım, seçilen il için canlandırma ve Türkiye haritası.
 * Güneş ile Ay'ın yeri her kare için o ilin göğünde yeniden hesaplanır.
 */
const tutulmaIli = document.getElementById("tutulmaSehir");
const tutulmaZamani = document.getElementById("tutulmaZaman");
const tutulmaOynat = document.getElementById("tutulmaOynat");
const tutulmaHaritasi = document.getElementById("tutulmaHaritasi");
const GUNES_YARICAPI = 80; // çizimdeki piksel
const ADIM = 200;
let tutulma = null;
let oynuyor = false;

const saniyesizSaat = (tarih) =>
  tarih
    .toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" })
    .replace(":", ".");

/** O anda Ay'ın Güneş'e göre yeri ve Güneş yüzeyinin örtülen oranı. */
function tutulmaAni(tarih, sehir) {
  const gozlemci = new Astronomy.Observer(sehir.enlem, sehir.boylam, 0);
  const konum = (cisim, km) => {
    const ekvator = Astronomy.Equator(cisim, tarih, gozlemci, true, true);
    const ufuk = Astronomy.Horizon(tarih, gozlemci, ekvator.ra, ekvator.dec);
    const yaricap = Math.asin(km / (ekvator.dist * Astronomy.KM_PER_AU)) / DERECE;
    return { azimut: ufuk.azimuth, yukseklik: ufuk.altitude, yaricap };
  };
  const gunes = konum("Sun", 695700);
  const ay = konum("Moon", 1737.4);
  const olcek = GUNES_YARICAPI / gunes.yaricap;
  const x = (ay.azimut - gunes.azimut) * Math.cos(gunes.yukseklik * DERECE) * olcek;
  const y = -(ay.yukseklik - gunes.yukseklik) * olcek;
  const r = ay.yaricap * olcek;
  return { x, y, r, gunes, oran: ortulenOran(Math.hypot(x, y), GUNES_YARICAPI, r) };
}

function ortulenOran(uzaklik, gunes, ay) {
  if (uzaklik >= gunes + ay) return 0;
  if (uzaklik <= Math.abs(ay - gunes)) return Math.min(1, (ay / gunes) ** 2);
  const a = 2 * Math.acos((uzaklik ** 2 + gunes ** 2 - ay ** 2) / (2 * uzaklik * gunes));
  const b = 2 * Math.acos((uzaklik ** 2 + ay ** 2 - gunes ** 2) / (2 * uzaklik * ay));
  return (gunes ** 2 * (a - Math.sin(a)) + ay ** 2 * (b - Math.sin(b))) / (2 * Math.PI * gunes ** 2);
}

function kareyiGoster() {
  const { basla, bitis, sehir } = tutulma;
  const an = new Date(basla.getTime() + ((bitis - basla) * tutulmaZamani.valueAsNumber) / ADIM);
  const { x, y, r, gunes, oran } = tutulmaAni(an, sehir);
  ["tutulmaAy", "hilalAy"].forEach((kimlik) => {
    const ay = document.getElementById(kimlik);
    ay.setAttribute("cx", x.toFixed(2));
    ay.setAttribute("cy", y.toFixed(2));
    ay.setAttribute("r", r.toFixed(2));
  });
  document.getElementById("tutulmaKaranlik").setAttribute("opacity", (oran * 0.45).toFixed(3));
  const yuzde = Math.round(oran * 100);
  document.getElementById("anSaat").textContent = saniyesizSaat(an);
  document.getElementById("anOran").textContent = `%${yuzde}`;
  document.getElementById("anYer").textContent =
    `Güneş ${yonAdi(gunes.azimut)} yönünde, ufuktan ${Math.round(gunes.yukseklik)}° yukarıda.`;
  tutulmaZamani.setAttribute("aria-valuetext", `Saat ${saniyesizSaat(an)}, yüzde ${yuzde} örtülü`);
}

function iliGoster() {
  const kod = tutulmaIli.value;
  const sehir = SEHIRLER[kod];
  const olay = Astronomy.SearchLocalSolarEclipse(
    new Date("2027-07-25T00:00:00Z"),
    new Astronomy.Observer(sehir.enlem, sehir.boylam, 0),
  );
  tutulma = {
    sehir,
    basla: olay.partial_begin.time.date,
    orta: olay.peak.time.date,
    bitis: olay.partial_end.time.date,
  };
  // Saatler ve oran, sayfadaki 81 il tablosundan okunur; ikisi hiçbir zaman farklı görünmez.
  const satir = document.querySelector(`tr[data-il="${kod}"]`);
  const [bas, orta, son, oran] = [...satir.querySelectorAll("td")].map((hucre) => hucre.textContent);
  document.getElementById("tutBas").textContent = bas;
  document.getElementById("tutOrta").textContent = orta;
  document.getElementById("tutSon").textContent = son;
  document.getElementById("tutOran").textContent = oran;
  document.getElementById("tutulmaOzet").textContent =
    `${sehir.ek} göğünde saat ${orta} olduğunda Güneş yüzeyinin yüzde ${oran.slice(1)} kadarı örtülecek.`;
  document.querySelector("tr.table-active")?.classList.remove("table-active");
  satir.classList.add("table-active");
  tutulmaHaritasi.querySelector(".secili")?.classList.remove("secili");
  tutulmaHaritasi.querySelector(`[data-il="${kod}"]`).classList.add("secili");
  tutulmaZamani.value = Math.round(((tutulma.orta - tutulma.basla) / (tutulma.bitis - tutulma.basla)) * ADIM);
  kareyiGoster();
  geriSay();
}

/* ---------- Geri sayım ---------- */
function geriSay() {
  const kalan = Math.floor((tutulma.basla - Date.now()) / 1000);
  document.getElementById("sayac").classList.toggle("d-none", kalan <= 0);
  const durum = document.getElementById("sayacDurum");
  if (kalan <= 0) {
    durum.textContent = Date.now() < tutulma.bitis ? "Tutulma şu anda sürüyor!" : "Bu tutulma sona erdi.";
    return;
  }
  durum.textContent = `${tutulma.sehir.ad} için tutulmanın başlamasına`;
  const parcalar = {
    gun: Math.floor(kalan / 86400),
    saat: Math.floor(kalan / 3600) % 24,
    dakika: Math.floor(kalan / 60) % 60,
    saniye: kalan % 60,
  };
  Object.entries(parcalar).forEach(([ad, sayi]) => {
    document.querySelector(`[data-sayac="${ad}"]`).textContent = sayi;
  });
}

/* ---------- Oynatma ---------- */
function oynatmayiAyarla(acik) {
  oynuyor = acik;
  tutulmaOynat.setAttribute("aria-pressed", String(acik));
  tutulmaOynat.querySelector("i").className = `bi bi-${acik ? "pause" : "play"}-fill`;
  tutulmaOynat.querySelector("span").textContent = acik ? "Durdur" : "Tutulmayı oynat";
}

tutulmaOynat.addEventListener("click", () => {
  if (oynuyor) {
    oynatmayiAyarla(false);
    return;
  }
  oynatmayiAyarla(true);
  let adim = 0;
  let onceki = performance.now();
  const kare = (simdi) => {
    if (!oynuyor) return;
    adim += ((simdi - onceki) / 1000) * (ADIM / 12); // bütün tutulma 12 saniyede
    onceki = simdi;
    tutulmaZamani.value = adim;
    kareyiGoster();
    if (adim >= ADIM) oynatmayiAyarla(false);
    else requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
});
tutulmaZamani.addEventListener("input", () => {
  oynatmayiAyarla(false);
  kareyiGoster();
});

/* ---------- Takvime ekle ve paylaş ---------- */
document.getElementById("takvimeEkle").addEventListener("click", () => {
  const damga = (tarih) => tarih.toISOString().replace(/[-:]|\.\d+/g, "");
  const oran = document.getElementById("tutOran").textContent;
  const satirlar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yildiz Defteri//Tutulma//TR",
    "BEGIN:VEVENT",
    `UID:tutulma-2027-${tutulmaIli.value}@yildiz-defteri`,
    `DTSTAMP:${damga(new Date())}`,
    `DTSTART:${damga(tutulma.basla)}`,
    `DTEND:${damga(tutulma.bitis)}`,
    `SUMMARY:Güneş tutulması (${tutulma.sehir.ad})`,
    `DESCRIPTION:En çok ${oran} örtülecek\\, saat ${saniyesizSaat(tutulma.orta)}. Tutulma gözlüğü olmadan bakma.`,
    "BEGIN:VALARM",
    "TRIGGER:-P7D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Tutulma gözlüğünü hazırla",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const baglanti = document.createElement("a");
  baglanti.href = URL.createObjectURL(new Blob([satirlar.join("\r\n")], { type: "text/calendar" }));
  baglanti.download = `gunes-tutulmasi-${tutulmaIli.value}.ics`;
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(baglanti.href), 10000);
});

document.getElementById("tutulmaPaylas").addEventListener("click", async (olay) => {
  const dugme = olay.currentTarget;
  const adres = `${location.origin}${location.pathname}?il=${tutulmaIli.value}`;
  const metin = document.getElementById("tutulmaOzet").textContent;
  try {
    if (navigator.share) {
      await navigator.share({ title: "2 Ağustos 2027 Güneş tutulması", text: metin, url: adres });
    } else {
      await navigator.clipboard.writeText(`${metin} ${adres}`);
      dugme.querySelector("span").textContent = "Bağlantı kopyalandı";
    }
  } catch (hata) {
    if (hata.name !== "AbortError") dugme.querySelector("span").textContent = "Kopyalanamadı";
  }
});

/* ---------- Harita ---------- */
tutulmaHaritasi.addEventListener("click", (olay) => {
  const uzaklik = (nokta) => {
    const kutu = nokta.getBoundingClientRect();
    return Math.hypot(kutu.x + kutu.width / 2 - olay.clientX, kutu.y + kutu.height / 2 - olay.clientY);
  };
  const yakin = [...tutulmaHaritasi.querySelectorAll("[data-il]")].reduce((a, b) =>
    uzaklik(b) < uzaklik(a) ? b : a,
  );
  if (uzaklik(yakin) > 40) return;
  tutulmaIli.value = yakin.dataset.il;
  tutulmaIli.dispatchEvent(new Event("change"));
  document.getElementById("haritaIlSecimi").textContent = yakin.querySelector("title").textContent;
});

const paylasilanIl = new URLSearchParams(location.search).get("il");
tutulmaIli.value = Object.hasOwn(SEHIRLER, paylasilanIl) ? paylasilanIl : kayitliSehir();
tutulmaIli.addEventListener("change", () => {
  oynatmayiAyarla(false);
  sehirKaydet(tutulmaIli.value);
  iliGoster();
});
iliGoster();
setInterval(geriSay, 1000);
