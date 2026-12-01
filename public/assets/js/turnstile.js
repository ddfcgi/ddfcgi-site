// Cloudflare Turnstile for this site's forms (widget "DDF consultation form" in WWM's Cloudflare account).
// Adds Cloudflare's bot check to every form that posts to /api/. It stays invisible for almost everyone;
// Cloudflare only shows a checkbox to a visitor it's unsure about. The check adds a one-time token
// (cf-turnstile-response) to the form, and the Worker confirms it with Cloudflare before passing the entry on.
// If this script or Cloudflare can't load, the form still posts and the Worker decides what to do.
(function () {
  "use strict";
  var SITEKEY = "0x4AAAAAAGbZABMiP8ClcWp7";
  var forms = Array.prototype.slice.call(document.querySelectorAll('form[action*="/api/"]'));
  if (!forms.length) return;
  var ids = [];

  function token(form) {
    var input = form.querySelector('input[name="cf-turnstile-response"]');
    return input ? input.value : "";
  }

  // Called by the form script before it posts: waits up to 6 seconds for the token, then goes ahead either way.
  window.wwmTurnstile = {
    ready: function (form) {
      return new Promise(function (resolve) {
        if (!window.turnstile || token(form)) return resolve();
        var waited = 0;
        var timer = setInterval(function () {
          waited += 200;
          if (token(form) || waited >= 6000) { clearInterval(timer); resolve(); }
        }, 200);
      });
    },
    // Tokens work once, so a failed post needs a fresh one before the visitor tries again.
    reset: function (form) {
      var i = forms.indexOf(form);
      if (window.turnstile && i > -1 && ids[i] !== undefined) {
        try { window.turnstile.reset(ids[i]); } catch (e) { /* ignore */ }
      }
    }
  };

  window.wwmTurnstileLoaded = function () {
    forms.forEach(function (form, i) {
      var box = document.createElement("div");
      box.className = "turnstile-box";
      form.appendChild(box);
      try {
        ids[i] = window.turnstile.render(box, {
          sitekey: SITEKEY,
          appearance: "interaction-only",
          "refresh-expired": "auto"
        });
      } catch (e) { /* the Worker still decides */ }
    });
  };

  var s = document.createElement("script");
  s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=wwmTurnstileLoaded";
  s.async = true;
  s.defer = true;
  document.head.appendChild(s);
})();
