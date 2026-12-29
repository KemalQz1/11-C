/*
 * Gözlem defteri: kayıtlar yalnızca bu tarayıcıda (localStorage) saklanır.
 * Yan menü (offcanvas) her sayfada, kayıt formu ana sayfadadır.
 */
const DEFTER_ANAHTARI = "yildizDefteri.kayitlar";
const defterListesi = document.getElementById("defterListesi");
const kayitFormu = document.getElementById("kayitFormu");
const EN_COK_KAYIT = 200;
let sonSilinen = null;

/**
 * Tarayıcıdaki kayıtlar elle ya da bir eklentiyle değiştirilebilir.
 * Bu yüzden biçimi beklenene uymayan kayıtlar hiç kullanılmaz.
 */
function kayitGecerli(kayit) {
  const metin = (deger, enCok) => typeof deger === "string" && deger.length > 0 && deger.length <= enCok;
  return (
    kayit !== null &&
    typeof kayit === "object" &&
    Number.isSafeInteger(kayit.id) &&
    metin(kayit.ad, 60) &&
    metin(kayit.sehir, 40) &&
    metin(kayit.takimyildiz, 40) &&
    metin(kayit.kosul, 40) &&
    metin(kayit.not, 600) &&
    /^\d{4}-\d{2}-\d{2}$/.test(kayit.tarih) &&
    !Number.isNaN(Date.parse(kayit.tarih))
  );
}

function kayitlariOku() {
  try {
    const kayitlar = JSON.parse(localStorage.getItem(DEFTER_ANAHTARI));
    return Array.isArray(kayitlar) ? kayitlar.filter(kayitGecerli).slice(0, EN_COK_KAYIT) : [];
  } catch {
    return [];
  }
}

/** Kayıt başarılıysa true döner; tarayıcı izin vermiyorsa false. */
function kayitlariYaz(kayitlar) {
  try {
    localStorage.setItem(DEFTER_ANAHTARI, JSON.stringify(kayitlar));
    return true;
  } catch {
    return false;
  }
}

function eleman(etiket, sinif, metin = "") {
  const yeni = document.createElement(etiket);
  yeni.className = sinif;
  yeni.textContent = metin; // textContent: yazılan metin HTML olarak çalışmaz
  return yeni;
}

function defteriCiz() {
  const kayitlar = kayitlariOku().sort((a, b) => b.tarih.localeCompare(a.tarih));
  const ogeler = kayitlar.map((kayit) => {
    const oge = eleman("li", "list-group-item bg-transparent px-0 py-3");
    const tarih = new Date(`${kayit.tarih}T12:00:00`).toLocaleDateString(DIL_KODU, { dateStyle: "long" });
    const ust = eleman("div", "d-flex justify-content-between align-items-start gap-2");
    ust.append(eleman("h3", "h6 mb-1", kayit.takimyildiz));
    const sil = eleman("button", "btn btn-sm btn-outline-primary", c`Sil`);
    sil.type = "button";
    sil.setAttribute("aria-label", c`${kayit.takimyildiz}, ${tarih} kaydını sil`);
    sil.addEventListener("click", () => kaydiSil(kayit.id));
    ust.append(sil);
    oge.append(
      ust,
      eleman(
        "p",
        "small text-body-secondary mb-1",
        c`${tarih}, ${kayit.sehir}. Gökyüzü ${kayit.kosul}. Yazan: ${kayit.ad}`,
      ),
      eleman("p", "mb-0 text-break", kayit.not),
    );
    return oge;
  });
  defterListesi.replaceChildren(...ogeler);
  document.getElementById("defterBos").classList.toggle("d-none", kayitlar.length > 0);
  document.getElementById("defterSayisi").textContent = kayitlar.length;
}

function kaydiSil(id) {
  const kayitlar = kayitlariOku();
  sonSilinen = kayitlar.find((kayit) => kayit.id === id);
  kayitlariYaz(kayitlar.filter((kayit) => kayit.id !== id));
  defteriCiz();
  bootstrap.Toast.getOrCreateInstance(document.getElementById("silindiToast")).show();
}

document.getElementById("geriAl").addEventListener("click", () => {
  if (!sonSilinen) return;
  kayitlariYaz([...kayitlariOku(), sonSilinen]);
  sonSilinen = null;
  defteriCiz();
  bootstrap.Toast.getOrCreateInstance(document.getElementById("silindiToast")).hide();
});

function formMesaji(tur, metin) {
  const uyari = eleman("div", `alert alert-${tur} alert-dismissible fade show`, metin);
  uyari.setAttribute("role", "alert");
  const kapat = eleman("button", "btn-close");
  kapat.type = "button";
  kapat.dataset.bsDismiss = "alert";
  kapat.setAttribute("aria-label", c`Mesajı kapat`);
  uyari.append(kapat);
  document.getElementById("formMesaji").replaceChildren(uyari);
}

if (kayitFormu) {
  const tarihAlani = document.getElementById("kayitTarih");
  const notAlani = document.getElementById("kayitNot");
  // Gelecekteki bir gözlem yazılamasın
  tarihAlani.max = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);

  // Yalnızca boşluktan oluşan metin geçerli sayılmasın
  const boslukDenetle = (alan, enAz) => {
    alan.setCustomValidity(alan.value.trim().length < enAz ? c`Eksik` : "");
  };
  const adAlani = document.getElementById("kayitAd");
  const metinleriDenetle = () => {
    boslukDenetle(adAlani, 2);
    boslukDenetle(notAlani, 10);
  };
  kayitFormu.addEventListener("input", metinleriDenetle);

  kayitFormu.addEventListener("submit", (olay) => {
    olay.preventDefault();
    metinleriDenetle();
    if (!kayitFormu.checkValidity()) {
      kayitFormu.classList.add("was-validated");
      kayitFormu.querySelector(":invalid").focus();
      return;
    }
    if (kayitlariOku().length >= EN_COK_KAYIT) {
      formMesaji(
        "warning",
        c`Defterin doldu (${EN_COK_KAYIT} kayıt). Yenisini yazmak için eski bir kaydı sil.`,
      );
      return;
    }
    const veri = Object.fromEntries(new FormData(kayitFormu));
    const yeniKayit = { ...veri, ad: veri.ad.trim(), not: veri.not.trim(), id: Date.now() };
    if (!kayitlariYaz([...kayitlariOku(), yeniKayit])) {
      formMesaji("danger", c`Tarayıcın kayda izin vermiyor. Gizli pencereden çıkıp yeniden dene.`);
      return;
    }
    kayitFormu.reset();
    kayitFormu.classList.remove("was-validated");
    formMesaji("success", c`Gözlemin deftere yazıldı. Üst menüdeki Defterim düğmesinden okuyabilirsin.`);
    defteriCiz();
  });
}

defteriCiz();
