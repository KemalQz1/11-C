/*
 * Takvim sayfası: seçilen ilin tutulma bilgisini gösterir, tutulmaya kalan günü yazar, geçen olayları soluklaştırır, sıradakini işaretler.
 */
const kalan = Math.ceil((new Date("2027-08-02T00:00:00+03:00") - Date.now()) / (24 * 60 * 60 * 1000));
if (kalan > 0) {
  document.getElementById("kalanGun").textContent = kalan;
  document.getElementById("geriSayim").classList.remove("d-none");
}

document.querySelectorAll("table[data-takvim]").forEach((tablo) => {
  let siradakiBulundu = false;
  tablo.querySelectorAll("tr[data-tarih]").forEach((satir) => {
    const gunSonu = new Date(`${satir.dataset.tarih}T23:59:59+03:00`);
    const rozet = document.createElement("span");
    if (gunSonu < new Date()) {
      rozet.className = "badge text-bg-secondary ms-2";
      rozet.textContent = "Geçti";
    } else if (!siradakiBulundu) {
      siradakiBulundu = true;
      rozet.className = "badge text-bg-warning ms-2";
      rozet.textContent = "Sıradaki";
    } else {
      return;
    }
    satir.querySelector("th").append(rozet);
  });
});

/* Tutulma kartı, sayfadaki 81 il tablosundan okur. */
const tutulmaSehri = document.getElementById("tutulmaSehir");

/** Güneş'in verilen oranı örtülsün diye Ay'ın merkezini ne kadar kaydırmak gerektiğini bulur. */
function ayKaymasi(oran) {
  const [gunes, ay] = [80, 82.4];
  const ortulen = (uzaklik) => {
    const a = 2 * Math.acos((uzaklik ** 2 + gunes ** 2 - ay ** 2) / (2 * uzaklik * gunes));
    const b = 2 * Math.acos((uzaklik ** 2 + ay ** 2 - gunes ** 2) / (2 * uzaklik * ay));
    return (gunes ** 2 * (a - Math.sin(a)) + ay ** 2 * (b - Math.sin(b))) / (2 * Math.PI * gunes ** 2);
  };
  let [yakin, uzak] = [3, gunes + ay];
  for (let i = 0; i < 40; i++) {
    const orta = (yakin + uzak) / 2;
    if (ortulen(orta) > oran) yakin = orta;
    else uzak = orta;
  }
  return yakin;
}

function tutulmayiGoster() {
  const kod = tutulmaSehri.value;
  const satir = document.querySelector(`tr[data-il="${kod}"]`);
  const [baslangic, enBuyuk, bitis, oran] = [...satir.querySelectorAll("td")].map(
    (hucre) => hucre.textContent,
  );
  document.getElementById("tutBas").textContent = baslangic;
  document.getElementById("tutOrta").textContent = enBuyuk;
  document.getElementById("tutSon").textContent = bitis;
  document.getElementById("tutOran").textContent = oran;
  document.getElementById("tutulmaOzet").textContent =
    `${SEHIRLER[kod].ek} göğünde saat ${enBuyuk} olduğunda Güneş yüzeyinin yüzde ${oran.slice(1)} kadarı örtülecek.`;
  const kayma = ayKaymasi(Number(oran.slice(1).replace(",", ".")) / 100);
  document.getElementById("tutulmaAy").setAttribute("cy", kayma);
  document.querySelector("tr[data-il].table-active")?.classList.remove("table-active");
  satir.classList.add("table-active");
}

tutulmaSehri.value = kayitliSehir();
tutulmaSehri.addEventListener("change", () => {
  sehirKaydet(tutulmaSehri.value);
  tutulmayiGoster();
});
tutulmayiGoster();
