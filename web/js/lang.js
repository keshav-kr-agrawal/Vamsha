// One language on the screen at a time, and one switch for the whole site. Loaded in <head> on every page, before the
// page is painted. Fixed text carries both languages as [data-kn] / [data-en] elements (the other one is hidden);
// attributes carry data-alt-kn, data-label-kn and so on. Pages that draw themselves listen for "vamsha:lang".
(function () {
  var KEY = "vamsha.lang", root = document.documentElement;
  var q = new URLSearchParams(location.search).get("lang");
  if (q === "kn" || q === "en") try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) {}
  function get() { try { return JSON.parse(localStorage.getItem(KEY)) === "en" ? "en" : "kn"; } catch (e) { return q === "en" ? "en" : "kn"; } }
  var lang = get(); root.lang = lang;
  var css = document.createElement("style"); css.textContent = 'html[lang=kn] [data-en]:not(title,meta),html[lang=en] [data-kn]:not(title,meta){display:none!important}'; document.head.appendChild(css);
  var MAP = { alt: "alt", label: "aria-label", src: "src", href: "href", content: "content", placeholder: "placeholder" };
  function paint() {
    var t = document.querySelector("title[data-kn]"); if (t) document.title = t.getAttribute("data-" + lang);
    for (var k in MAP) document.querySelectorAll("[data-" + k + "-kn]").forEach(function (e) { e.setAttribute(MAP[k], e.getAttribute("data-" + k + "-" + lang)); });
    document.querySelectorAll("[data-langtoggle]").forEach(function (b) { b.innerHTML = '<span class="' + (lang === "kn" ? "on" : "") + '" lang="kn">ಕನ್ನಡ</span><span class="' + (lang === "en" ? "on" : "") + '" lang="en">English</span>'; b.setAttribute("aria-label", lang === "kn" ? "ಭಾಷೆ ಬದಲಿಸಿ" : "Change language"); });
  }
  function set(l) {
    lang = l === "en" ? "en" : "kn"; try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch (e) {}
    root.lang = lang; paint(); dispatchEvent(new CustomEvent("vamsha:lang", { detail: lang }));
  }
  window.vamshaLang = { get: function () { return lang; }, set: set, paint: paint };
  document.addEventListener("DOMContentLoaded", paint);
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-langtoggle]")) set(lang === "kn" ? "en" : "kn"); });
  addEventListener("storage", function (e) { if (e.key === KEY && get() !== lang) set(get()); }); // the other tab changed it
})();
