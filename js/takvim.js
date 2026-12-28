/*
 * Takvim sayfası: geçen olayları soluklaştırır, sıradakini işaretler.
 */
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
