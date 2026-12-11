// app.js: ilanlar.json dosyasını okur, süzer ve başvuracaklarım listesini localStorage'da saklar.

const ADRES = "ilanlar.json";
const DEPOLAMA_ANAHTARI = "basvuracaklarim";
const $ = (secici) => document.querySelector(secici);

const ALAN_ADI = { "on-yuz": "Ön yüz", "arka-uc": "Arka uç", veri: "Veri", sistem: "Sistem" };

let ilanlar = [];
let kayitliIdler = kayitlilariYukle();

// localStorage'dan kayıtlı ilan numaralarını güvenli biçimde okur.
function kayitlilariYukle() {
  try {
    const ham = localStorage.getItem(DEPOLAMA_ANAHTARI);
    const veri = ham ? JSON.parse(ham) : [];
    return Array.isArray(veri) ? veri : [];
  } catch {
    return [];
  }
}

// Güncel listeyi metin (JSON) olarak localStorage'a yazar.
function kayitlilariSakla() {
  localStorage.setItem(DEPOLAMA_ANAHTARI, JSON.stringify(kayitliIdler));
}

// İlan listedeyse çıkarır, değilse ekler ve ekranı günceller.
function listedeDegistir(ilanId) {
  if (kayitliIdler.includes(ilanId)) {
    kayitliIdler = kayitliIdler.filter((id) => id !== ilanId);
  } else {
    kayitliIdler.push(ilanId);
  }
  kayitlilariSakla();
  suzVeCiz();
  kayitlilariCiz();
}

// Dört durum tek yerden yönetilir: yukleniyor, bos, hata, veri.
function durum(tur, mesaj) {
  $("#durum").dataset.durum = tur;
  $("#durum").textContent = mesaj;
}

// Bir ilan nesnesinden bir kart (<li>) üretir.
function kart(ilan) {
  const li = document.createElement("li");
  li.className = "kart";
  li.dataset.id = ilan.id;

  const baslik = document.createElement("h3");
  baslik.textContent = ilan.pozisyon;

  const firma = document.createElement("p");
  firma.textContent = `${ilan.firma} · ${ilan.sehir}`;

  const bilgi = document.createElement("p");
  bilgi.textContent = `${ALAN_ADI[ilan.alan] ?? ilan.alan} · ` +
    `${ilan.tur === "staj" ? "Staj" : "İş"} · son başvuru ${ilan.sonBasvuru}`;

  const aciklama = document.createElement("p");
  aciklama.textContent = ilan.aciklama;

  const eklendiMi = kayitliIdler.includes(ilan.id);
  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = eklendiMi ? "liste-dugme eklendi" : "liste-dugme";
  dugme.textContent = eklendiMi ? "Listede ✓ (Çıkar)" : "Başvuracaklarıma Ekle";
  dugme.setAttribute("aria-pressed", String(eklendiMi));
  dugme.addEventListener("click", () => listedeDegistir(ilan.id));

  li.append(baslik, firma, bilgi, aciklama, dugme);
  return li;
}

// Verilen listeyi #ilanlar içine çizer ve durumu günceller.
function ciz(liste) {
  $("#ilanlar").replaceChildren(...liste.map(kart));
  if (liste.length === 0) durum("bos", "Gösterilecek ilan yok.");
  else durum("veri", `${liste.length} ilan`);
}

// Kaydedilen ilanları #kayitli-liste bölümüne çizer.
function kayitlilariCiz() {
  const secilenIlanlar = ilanlar.filter((ilan) => kayitliIdler.includes(ilan.id));
  $("#kayitli-sayi").textContent = secilenIlanlar.length;
  $("#kayitli-bos").hidden = secilenIlanlar.length > 0;

  const ogeler = secilenIlanlar.map((ilan) => {
    const li = document.createElement("li");

    const metin = document.createElement("span");
    metin.textContent = `${ilan.pozisyon} — ${ilan.firma} (${ilan.sehir})`;

    const cikarDugme = document.createElement("button");
    cikarDugme.type = "button";
    cikarDugme.className = "cikar-dugme";
    cikarDugme.textContent = "Çıkar";
    cikarDugme.addEventListener("click", () => listedeDegistir(ilan.id));

    li.append(metin, cikarDugme);
    return li;
  });

  $("#kayitli-liste").replaceChildren(...ogeler);
}

// Seçilen alan ve arama metnine göre ilanları süzüp çizer.
function suzVeCiz() {
  const secilenAlan = $("#alan").value;
  const aranan = $("#arama").value.trim().toLocaleLowerCase("tr");

  const suzulen = ilanlar.filter((ilan) => {
    const alanUygun = secilenAlan === "" || ilan.alan === secilenAlan;
    const metinUygun =
      aranan === "" ||
      ilan.pozisyon.toLocaleLowerCase("tr").includes(aranan) ||
      ilan.firma.toLocaleLowerCase("tr").includes(aranan);
    return alanUygun && metinUygun;
  });

  ciz(suzulen);
}

$("#alan").addEventListener("change", suzVeCiz);
$("#arama").addEventListener("input", suzVeCiz);

async function baslat() {
  durum("yukleniyor", "İlanlar yükleniyor…");
  try {
    const yanit = await fetch(ADRES);

    if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);

    ilanlar = await yanit.json();

    suzVeCiz();
    kayitlilariCiz();
  } catch (hata) {
    durum("hata", "İlanlar yüklenemedi: " + hata.message);
  }
}

baslat();