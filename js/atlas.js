/*
 * Atlas sayfası: mevsime ve ada göre süzme, sayfalama.
 */
const SAYFADAKI_KART = 6;
const kutular = [...document.querySelectorAll("[data-mevsim]")];
const aramaKutusu = document.getElementById("atlasArama");
const mevsimSecenekleri = document.querySelectorAll('input[name="mevsim"]');
const sayfalama = document.getElementById("atlasSayfalar");
const sonucYazisi = document.getElementById("atlasSonuc");
const bosMesaj = document.getElementById("atlasBos");
let etkinSayfa = 1;

const kucult = (metin) => metin.toLocaleLowerCase(DIL_KODU);

function eslesenler() {
  const mevsim = document.querySelector('input[name="mevsim"]:checked').value;
  const aranan = kucult(aramaKutusu.value.trim());
  return kutular.filter((kutu) => {
    const { ad, latince, yildizlar } = kutu.querySelector("[data-takimyildiz]").dataset;
    const mevsimUygun = mevsim === "hepsi" || kutu.dataset.mevsim === mevsim;
    return mevsimUygun && kucult(`${ad} ${latince} ${yildizlar}`).includes(aranan);
  });
}

function sayfalamayiCiz(sayfaSayisi) {
  const ogeler = Array.from({ length: sayfaSayisi }, (_, sira) => {
    const no = sira + 1;
    const oge = document.createElement("li");
    oge.className = `page-item${no === etkinSayfa ? " active" : ""}`;
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "page-link";
    dugme.textContent = no;
    dugme.setAttribute("aria-label", c`Sayfa ${no}`);
    if (no === etkinSayfa) dugme.setAttribute("aria-current", "page");
    dugme.addEventListener("click", () => {
      etkinSayfa = no;
      listele();
      sonucYazisi.scrollIntoView({ block: "center" });
      sayfalama.querySelector('[aria-current="page"]').focus({ preventScroll: true });
    });
    oge.append(dugme);
    return oge;
  });
  sayfalama.replaceChildren(...ogeler);
  sayfalama.parentElement.classList.toggle("d-none", sayfaSayisi < 2);
}

function listele() {
  const bulunanlar = eslesenler();
  const ilk = (etkinSayfa - 1) * SAYFADAKI_KART;
  const gorunenler = bulunanlar.slice(ilk, ilk + SAYFADAKI_KART);
  kutular.forEach((kutu) => kutu.classList.toggle("d-none", !gorunenler.includes(kutu)));
  sonucYazisi.textContent = c`${bulunanlar.length} sonuç`;
  bosMesaj.classList.toggle("d-none", bulunanlar.length > 0);
  sayfalamayiCiz(Math.ceil(bulunanlar.length / SAYFADAKI_KART));
}

function bastanListele() {
  etkinSayfa = 1;
  listele();
}

aramaKutusu.addEventListener("input", bastanListele);
mevsimSecenekleri.forEach((secenek) => secenek.addEventListener("change", bastanListele));
document.getElementById("atlasTemizle").addEventListener("click", () => {
  aramaKutusu.value = "";
  document.getElementById("mevsimHepsi").checked = true;
  bastanListele();
});
listele();
