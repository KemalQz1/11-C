/*
 * Takvim sayfası: tutulmaya kalan günü yazar, geçen olayları soluklaştırır, sıradakini işaretler.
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
      rozet.textContent = c`Geçti`;
    } else if (!siradakiBulundu) {
      siradakiBulundu = true;
      rozet.className = "badge text-bg-warning ms-2";
      rozet.textContent = c`Sıradaki`;
    } else {
      return;
    }
    satir.querySelector("th").append(rozet);
  });
});
