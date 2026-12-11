(function () {
  try {
    var savedLang = localStorage.getItem('clubLang') || 'ar';
    var isRtl = savedLang === 'ar';
    document.documentElement.setAttribute('lang', savedLang);
    document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');

    var savedTheme = localStorage.getItem('clubTheme');
    if (savedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
