/*
 * Galeri: tıklanan resmi, penceredeki carousel'de ilk slayt olarak açar.
 */
document.getElementById("galeriModal").addEventListener("show.bs.modal", (olay) => {
  const sira = Number(olay.relatedTarget.dataset.sira);
  olay.currentTarget.querySelectorAll(".carousel-item").forEach((slayt, i) => {
    slayt.classList.toggle("active", i === sira);
  });
});
