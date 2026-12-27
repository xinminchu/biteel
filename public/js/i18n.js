// Biteel i18n core. Loaded in <head> on every page before other scripts.
// Language choice persists in localStorage ('biteel-lang'); ?lang=en|zh
// overrides and stores. Static copy: elements carry data-en="English
// innerHTML" (Chinese original is the element content). Dynamic copy:
// BT.t('中文', 'English'). Toggling reloads so every module re-renders
// in the chosen language; numbers and charts are unchanged.
(function () {
  var lang = 'zh';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'zh') {
      lang = q;
      localStorage.setItem('biteel-lang', q);
    } else {
      var saved = localStorage.getItem('biteel-lang');
      if (saved === 'en' || saved === 'zh') lang = saved;
    }
  } catch (e) { /* storage unavailable: default zh */ }

  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  if (lang === 'en') {
    document.documentElement.classList.add('bt-pending');
    setTimeout(function () {
      document.documentElement.classList.remove('bt-pending');
    }, 2000);
  }

  function applyStatic() {
    if (lang !== 'en') return;
    var els = document.querySelectorAll('[data-en]');
    for (var i = 0; i < els.length; i++) {
      els[i].innerHTML = els[i].getAttribute('data-en');
    }
    var attrs = ['placeholder', 'aria-label', 'alt', 'title'];
    attrs.forEach(function (a) {
      var nodes = document.querySelectorAll('[data-en-' + a + ']');
      for (var j = 0; j < nodes.length; j++) {
        nodes[j].setAttribute(a, nodes[j].getAttribute('data-en-' + a));
      }
    });
    var titleEn = document.body && document.body.getAttribute('data-title-en');
    if (titleEn) document.title = titleEn;
    var lockup = document.querySelector('.hero-lockup');
    if (lockup) {
      lockup.src = '/assets/logo/lockup-en-light.svg';
      lockup.alt = 'Biteel — Every megawatt, decided.';
    }
    document.documentElement.classList.remove('bt-pending');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyStatic);
  } else {
    applyStatic();
  }

  window.BT = {
    lang: lang,
    t: function (zh, en) { return lang === 'en' ? en : zh; },
    setLang: function (next) {
      if (next !== 'en' && next !== 'zh') return;
      try { localStorage.setItem('biteel-lang', next); } catch (e) {}
      var url = new URL(location.href);
      url.searchParams.delete('lang');
      location.href = url.toString();
    }
  };
})();
