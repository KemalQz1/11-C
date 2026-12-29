/*
 * "Bu gece" sayfası: gece puanı, saatlik halka, gözlem planı, yedi gece ve Türkiye haritası.
 */
const geceSehri = document.getElementById("geceSehir");
const haritaCizimi = document.getElementById("bulutHaritasi");
const GUN = 24 * SAAT;
let geceIstegi = 0;

const metinYaz = (id, metin) => {
  document.getElementById(id).textContent = metin;
};
const goster = (id, gorunur) => document.getElementById(id).classList.toggle("d-none", !gorunur);
const oge = (etiket, sinif, metin) => {
  const yeni = document.createElement(etiket);
  if (sinif) yeni.className = sinif;
  if (metin !== undefined) yeni.textContent = metin;
  return yeni;
};

/** Halkadaki dilimler: 18.00 solda, gece yarısı tepede, 06.00 sağda. Dilim ne kadar sarıysa saat o kadar iyi. */
function halkayiCiz(gece, hava) {
  document.querySelectorAll("#saatHalkasi [data-saat]").forEach((dilim, i) => {
    const saat = gece.saatler[i];
    dilim.dataset.basamak = saat.bilinmiyor ? 0 : puanBasamagi(saat.puan);
    dilim.classList.toggle("gecti", saat.gecti);
    dilim.classList.toggle("en-iyi", saat === gece.enIyi && gece.puan >= 3);
  });
  metinYaz("halkaPuan", gece.enIyi && hava ? puanYaz(gece.puan) : "–");

  const satirlar = gece.saatler.map((saat) => {
    const satir = oge("tr");
    const baslik = oge("th", "rakam", saatMetni(saat.an));
    baslik.scope = "row";
    const ay = saat.ayYuksekligi > 0 ? c`${Math.round(saat.ayYuksekligi)}° yukarıda` : c`Batık`;
    satir.append(
      baslik,
      oge("td", "rakam", saat.bulut === undefined ? "–" : yuzdeMetni(Math.round(saat.bulut))),
      oge("td", "", ay),
      oge("td", "rakam", typeof saat.sicaklik === "number" ? `${Math.round(saat.sicaklik)}°` : "–"),
      oge("td", "rakam fw-bold", saat.gecti ? c`Geçti` : saat.bilinmiyor ? "–" : puanYaz(saat.puan)),
    );
    return satir;
  });
  document.getElementById("saatTablosu").replaceChildren(...satirlar);
}

function sicaklikOnerisi(sicaklik) {
  if (typeof sicaklik !== "number") return c`Hava durumuna göre giyin, gece gündüzden serin olur.`;
  const derece = `${Math.round(sicaklik)}°`;
  if (sicaklik < 5)
    return c`O saatte ${derece} bekleniyor. Mont, bere ve eldiven al; yıldıza bakarken hareketsiz kalırsın.`;
  if (sicaklik < 15) return c`O saatte ${derece} bekleniyor. Kalın bir ceket al.`;
  return c`O saatte ${derece} bekleniyor. İnce bir üst yeter.`;
}

/** En iyi saatte yukarıda olan üç hedef: önce Ay ve gezegenler, sonra parlak yıldızlar. */
function hedefleriSec(sehir, an) {
  const gorunen = adliCisimler(an, sehir).filter((cisim) => cisim.yukseklik > 15 && cisim.kadir < 2);
  const gezegenler = gorunen.filter((cisim) => cisim.tur !== "yildiz");
  const yildizlar = gorunen.filter((cisim) => cisim.tur === "yildiz");
  return [...gezegenler, ...yildizlar].slice(0, 3);
}

function planiYaz(gece, sehir) {
  const cikilir = Boolean(gece.enIyi) && gece.puan >= 3;
  goster("planBolumu", cikilir);
  if (!cikilir) return;
  const { an, sicaklik } = gece.enIyi;
  metinYaz("planSaat", saatMetni(an));
  metinYaz("planCikis", saatMetni(new Date(an.getTime() - 20 * DAKIKA)));
  metinYaz("planGiysi", sicaklikOnerisi(sicaklik));
  const satirlar = hedefleriSec(sehir, an).map((cisim) => {
    const satir = oge("li", "mb-3");
    const baglanti = oge("a", "fw-bold fs-5", cisim.ad);
    baglanti.href = `gokyuzu.html?hedef=${encodeURIComponent(cisim.ad)}`;
    const yer = c`${yonAdi(cisim.azimut)} yönünde, ufuktan ${Math.round(cisim.yukseklik)}° yukarıda`;
    satir.append(baglanti, oge("span", "d-block", yer[0].toLocaleUpperCase(DIL_KODU) + yer.slice(1)));
    return satir;
  });
  document.getElementById("planHedefler").replaceChildren(...satirlar);
}

function haftayiYaz(sehir, hava) {
  goster("haftaBolumu", Boolean(hava));
  if (!hava) return;
  const ilkGece = geceBaslangici().getTime();
  const geceler = Array.from({ length: 7 }, (_, i) => {
    const basi = new Date(ilkGece + i * GUN);
    return { basi, ...geceyiPuanla(sehir, basi, hava) };
  }).filter((gece) => gece.enIyi);
  const enYuksek = Math.max(...geceler.map((gece) => gece.puan));
  const satirlar = geceler.map((gece) => {
    const satir = oge("li", "hafta-gecesi border-bottom py-3");
    const gun = gece.basi.toLocaleDateString(DIL_KODU, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Europe/Istanbul",
    });
    const puan = oge("span", "puan-kutusu rakam", puanYaz(gece.puan));
    puan.dataset.basamak = puanBasamagi(gece.puan);
    const yazi = oge("div", "flex-grow-1");
    const baslik = oge("strong", "d-block", gun);
    if (gece.puan === enYuksek && enYuksek >= 3) {
      baslik.append(oge("span", "badge text-bg-warning ms-2", c`Haftanın gecesi`));
    }
    const saat = gece.puan >= 3 ? " " + c`En iyi saat ${saatMetni(gece.enIyi.an)}.` : "";
    yazi.append(baslik, oge("span", "text-body-secondary", neden(gece) + saat));
    satir.append(puan, yazi);
    return satir;
  });
  document.getElementById("haftaListesi").replaceChildren(...satirlar);
}

async function geceyiGoster() {
  const istek = ++geceIstegi;
  const kod = geceSehri.value;
  const sehir = SEHIRLER[kod];
  metinYaz("geceIli", sehir.ad);
  metinYaz("geceKarar", c`Bulutlara bakılıyor`);
  metinYaz("geceNeden", c`Tahmin birkaç saniye içinde gelir.`);
  let hava = null;
  try {
    hava = await ilinHavasi(sehir, kod);
  } catch {
    // Aşağıda bulut bilgisi olmadan gösterilir.
  }
  if (istek !== geceIstegi) return; // bu arada başka bir il seçildi

  const gece = geceyiPuanla(sehir, geceBaslangici(), hava);
  metinYaz("geceKarar", hava ? karar(gece.puan) : c`Bulut tahmini alınamadı`);
  metinYaz("geceNeden", neden(gece));
  goster("havaHatasi", !hava);
  const gec = gece.gecSaat;
  goster("gecNotu", Boolean(hava && gec));
  if (gec)
    metinYaz(
      "gecNotu",
      c`Uykusuz kalabilirsen saat ${saatMetni(gec.an)} daha iyi: ${puanYaz(gec.puan)} puan.`,
    );
  halkayiCiz(gece, hava);
  planiYaz(gece, sehir);
  haftayiYaz(sehir, hava);
}

/* ---------- 81 ilin bulut haritası ---------- */
const haritaNoktalari = [...haritaCizimi.querySelectorAll("[data-il]")];

function haritadaIsaretle() {
  haritaNoktalari.forEach((nokta) => nokta.classList.toggle("secili", nokta.dataset.il === geceSehri.value));
}

async function haritayiDoldur() {
  const kodlar = Object.keys(SEHIRLER);
  metinYaz("haritaDurum", c`81 ilin bulut tahmini alınıyor.`);
  try {
    const veri = await havaGetir("turkiye", {
      latitude: kodlar.map((kod) => SEHIRLER[kod].enlem).join(),
      longitude: kodlar.map((kod) => SEHIRLER[kod].boylam).join(),
      hourly: "cloud_cover",
      forecast_days: 2,
      timeformat: "unixtime",
    });
    if (!Array.isArray(veri) || veri.length !== kodlar.length) throw new Error("Eksik yanit");
    const puanlar = kodlar.map((kod, i) => {
      const hava = havaTablosu(veri[i]);
      if (hava.size === 0) throw new Error("Eksik yanit");
      return { kod, ...geceyiPuanla(SEHIRLER[kod], geceBaslangici(), hava) };
    });
    puanlar.forEach(({ kod, puan }) => {
      const nokta = haritaCizimi.querySelector(`[data-il="${kod}"]`);
      nokta.dataset.basamak = puanBasamagi(puan);
      nokta.querySelector("title").textContent = `${SEHIRLER[kod].ad}: ${puanYaz(puan)}`;
    });
    const sirali = puanlar.sort((a, b) => b.puan - a.puan);
    const cikilir = sirali.filter((il) => il.puan >= 5.5).length;
    metinYaz(
      "haritaDurum",
      cikilir ? c`Bu gece ${cikilir} ilde çıkmaya değer.` : c`Bu gece hiçbir ilde puan yüksek değil.`,
    );
    const satirlar = sirali.slice(0, 5).map(({ kod, puan, enIyi }) => {
      const satir = oge("li", "d-flex align-items-center gap-3 mb-2");
      const kutu = oge("span", "puan-kutusu rakam", puanYaz(puan));
      kutu.dataset.basamak = puanBasamagi(puan);
      satir.append(kutu, oge("span", "", c`${SEHIRLER[kod].ad}, saat ${enIyi ? saatMetni(enIyi.an) : "–"}`));
      return satir;
    });
    document.getElementById("enIyiIller").replaceChildren(...satirlar);
    goster("enIyiBolumu", true);
  } catch {
    metinYaz("haritaDurum", c`Türkiye haritası için tahmin alınamadı. Birkaç dakika sonra yeniden dene.`);
  }
}

/** Parmak küçük noktayı tutturamayabilir; dokunulan yere en yakın il seçilir. */
haritaCizimi.addEventListener("click", (olay) => {
  const uzaklik = (nokta) => {
    const kutu = nokta.getBoundingClientRect();
    return Math.hypot(kutu.x + kutu.width / 2 - olay.clientX, kutu.y + kutu.height / 2 - olay.clientY);
  };
  const yakin = haritaNoktalari.reduce((a, b) => (uzaklik(b) < uzaklik(a) ? b : a));
  if (uzaklik(yakin) > 40) return;
  geceSehri.value = yakin.dataset.il;
  geceSehri.dispatchEvent(new Event("change"));
  metinYaz("haritaSecim", c`${SEHIRLER[yakin.dataset.il].ad} seçildi. Ayrıntılar sayfanın başında.`);
});

geceSehri.value = kayitliSehir();
geceSehri.addEventListener("change", () => {
  sehirKaydet(geceSehri.value);
  haritadaIsaretle();
  geceyiGoster();
});
document.getElementById("havaYenile").addEventListener("click", geceyiGoster);
haritadaIsaretle();
geceyiGoster();

// 81 illik istek yalnızca harita ekrana yaklaşınca gönderilir.
new IntersectionObserver(
  (girisler, izleyici) => {
    if (!girisler.some((giris) => giris.isIntersecting)) return;
    izleyici.disconnect();
    haritayiDoldur();
  },
  { rootMargin: "300px" },
).observe(haritaCizimi);
