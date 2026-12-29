/*
 * İli konumdan bulur. İlk girişte tarayıcı konum izni sorar; izin verilirse en yakın il merkezi seçilir.
 * Konum bir yere gönderilmez ve saklanmaz, yalnızca bulunan ilin adı hatırlanır.
 */
const KONUM_ANAHTARI = "yildizDefteri.konumSoruldu";
const EN_UZAK = 160; // km; bundan uzaktaysa kişi Türkiye dışındadır
const ilSecimi = document.querySelector(
  "#haritaSehir, #geceSehir, #gokSehir, #pusulaSehir, #tutulmaSehir, #gezegenSehir",
);

function enYakinIl(enlem, boylam) {
  const uzaklik = ({ enlem: e, boylam: b }) =>
    111.2 * Math.hypot(e - enlem, (b - boylam) * Math.cos(((e + enlem) / 2) * DERECE));
  const [kod, sehir] = Object.entries(SEHIRLER).reduce((a, b) => (uzaklik(b[1]) < uzaklik(a[1]) ? b : a));
  return uzaklik(sehir) <= EN_UZAK ? kod : null;
}

const konumDugmesi = document.createElement("button");
const konumMesaji = document.createElement("span");

function konumuBul(kendiliginden) {
  const mesaj = (metin) => {
    konumMesaji.textContent = metin;
    konumMesaji.classList.toggle("d-none", !metin);
  };
  if (!kendiliginden) mesaj(c`Konumun bulunuyor.`);
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const kod = enYakinIl(coords.latitude, coords.longitude);
      if (!kod) {
        mesaj(c`Türkiye dışında görünüyorsun. Listeden bir il seç.`);
        return;
      }
      ilSecimi.value = kod;
      ilSecimi.dispatchEvent(new Event("change"));
      mesaj(c`${SEHIRLER[kod].ad} seçildi: konumuna en yakın il merkezi.`);
      setTimeout(() => mesaj(""), 8000);
    },
    () => mesaj(kendiliginden ? "" : c`Konumun alınamadı. İlini listeden seç.`),
    { timeout: 10000, maximumAge: 60 * 60 * 1000 },
  );
}

if (ilSecimi && navigator.geolocation) {
  konumDugmesi.type = "button";
  konumDugmesi.className = "btn btn-outline-primary btn-sm konum-dugmesi";
  const simge = document.createElement("i");
  simge.className = "bi bi-geo-alt-fill me-1";
  simge.setAttribute("aria-hidden", "true");
  konumDugmesi.append(simge, c`Konumumu kullan`);
  konumMesaji.className = "konum-mesaji d-none";
  konumMesaji.setAttribute("role", "status");
  const kutu = document.createElement("div");
  kutu.className = `konum-kutusu mt-2 ${ilSecimi.classList.contains("mb-4") || ilSecimi.classList.contains("mb-3") ? "mb-4" : ""}`;
  kutu.append(konumDugmesi, konumMesaji);
  ilSecimi.classList.remove("mb-3", "mb-4");
  ilSecimi.after(kutu);
  konumDugmesi.addEventListener("click", () => konumuBul(false));

  // Yalnızca ilk girişte kendiliğinden sorulur; il seçildiyse ya da bir kez sorulduysa bir daha sorulmaz.
  try {
    const ilkGiris = !localStorage.getItem(SEHIR_ANAHTARI) && !localStorage.getItem(KONUM_ANAHTARI);
    if (ilkGiris && !new URLSearchParams(location.search).has("il")) {
      localStorage.setItem(KONUM_ANAHTARI, "evet");
      konumuBul(true);
    }
  } catch {
    // Tarayıcı kayda izin vermiyorsa her sayfada sormamak için kendiliğinden sorulmaz.
  }
}
