/* Google Analytics 4 for the whole site.

   Every page loads this one file near the top of its <head>:
     <script src="/js/analytics.js" async></script>
   To change the measurement ID, or switch analytics off for the whole site,
   edit only this file.

   Visits are counted only on the live domain, so local testing
   (localhost, file://) does not show up in the reports. */
(function () {
  var ID = 'G-129QRHXWWJ';
  var LIVE_HOST = 'yaroslavry.github.io';

  if (location.hostname !== LIVE_HOST) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
