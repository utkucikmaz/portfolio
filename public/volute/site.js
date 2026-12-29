// ---- Edit these two lines before publishing ----
const CONTACT_EMAIL = "utkucikmaz@gmail.com";
const APP_STORE_URL = "https://apps.apple.com/app/id6846443739";
// -------------------------------------------------

(function () {
  // What this page is written in: the home page has fewer languages than support and privacy.
  const langs = [...new Set([...document.querySelectorAll("[data-l]")].map(e => e.dataset.l))];
  let saved = null;
  try { saved = localStorage.getItem("spiral.lang"); } catch (e) {}
  const asked = new URLSearchParams(location.search).get("lang");
  const choice = [asked, saved, ...(navigator.languages || [navigator.language])].map(known).find(Boolean);
  set(choice || "en");

  // "pt-BR" → "pt", "zh-TW" → "zh-Hant", "no" → "nb"; null if the page isn't written in it.
  function known(tag) {
    if (!tag) return null;
    const parts = tag.toLowerCase().split("-");
    const code = { no: "nb", nn: "nb", iw: "he", in: "id" }[parts[0]] || parts[0];
    const found = code === "zh" ? (parts.some(p => ["hant", "tw", "hk", "mo"].includes(p)) ? "zh-Hant" : "zh-Hans") : code;
    return langs.includes(found) ? found : null;
  }
  function set(l) {
    document.documentElement.lang = l;
    document.documentElement.dir = ["ar", "he"].includes(l) ? "rtl" : "ltr";
    document.querySelectorAll(".lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.set === l));
    document.querySelectorAll(".langs select").forEach(m => { m.value = l; });
    document.querySelectorAll("img[data-src-lang]").forEach(img => { img.src = img.dataset.srcLang.replace("{l}", l); });
    const t = document.querySelector(`meta[name="title-${l}"]`);
    if (t) document.title = t.content;
  }
  function choose(l) {
    set(l);
    try { localStorage.setItem("spiral.lang", l); } catch (e) {}
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".lang button");
    if (b) choose(b.dataset.set);
  });
  document.querySelectorAll(".langs select").forEach(m => m.addEventListener("change", () => choose(m.value)));
  document.querySelectorAll("[data-email]").forEach(a => { a.href = "mailto:" + CONTACT_EMAIL; a.textContent = CONTACT_EMAIL; });
  document.querySelectorAll("[data-appstore]").forEach(a => { a.href = APP_STORE_URL; });
})();
