/*
 * Ana sayfadaki gece puanı satırı.
 */
const ozetPuani = document.getElementById("ozetPuan");
let ozetIstegi = 0;

async function ozetiYaz() {
  const istek = ++ozetIstegi;
  const kod = document.getElementById("haritaSehir").value;
  const sehir = SEHIRLER[kod];
  let hava = null;
  try {
    hava = await ilinHavasi(sehir, kod);
  } catch {
    // Tahmin gelmezse satır yalnızca Ay ve karanlığa göre yazılır.
  }
  if (istek !== ozetIstegi) return; // bu arada başka bir il seçildi
  const gece = geceyiPuanla(sehir, geceBaslangici(), hava);
  ozetPuani.textContent = hava ? puanYaz(gece.puan) : "–";
  ozetPuani.dataset.basamak = hava ? puanBasamagi(gece.puan) : 0;
  document.getElementById("ozetKarar").textContent = hava ? karar(gece.puan) : c`Bulut tahmini alınamadı`;
  const saat = gece.enIyi && gece.puan >= 3 ? " " + c`En iyi saat ${saatMetni(gece.enIyi.an)}.` : "";
  document.getElementById("ozetNeden").textContent = neden(gece) + saat;
}

document.getElementById("haritaSehir").addEventListener("change", ozetiYaz);
ozetiYaz();
