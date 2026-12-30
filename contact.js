// The form's POST target lives on the form's own action attribute in
// services.html, which doubles as the no-JS fallback.
(function () {
  var form = document.querySelector('form.booking');
  if (!form) return;

  var status = form.querySelector('.form-status');
  var submit = form.querySelector('button[type="submit"]');
  var notice = form.querySelector('.form-notice');
  var endpoint = form.getAttribute('action');

  if (!endpoint) {
    notice.hidden = false;
  }
  // Each service ticket links here as ?job=<key>, so the visitor arrives with
  // their job already picked instead of the first option by default.
  var picker = form.querySelector('select[name="job"]');
  function pick(search) {
    var wanted = new URLSearchParams(search).get('job');
    if (!wanted || !picker) return;
    Array.prototype.forEach.call(picker.options, function (opt) {
      if (opt.getAttribute('data-job') === wanted) picker.value = opt.value;
    });
    // Show that the job was filled in for them (styles.css, .is-picked).
    picker.closest('.field').classList.remove('is-picked');
    void picker.offsetWidth;
    advise();
    if (picker.value) picker.closest('.field').classList.add('is-picked');
  }
  // What is worth saying depends on the job. With JS off it stays about dogs.
  var hint = form.querySelector('#f-hint'), hints = {
    dog: hint.textContent,
    reptile: 'Say what animal it is, what it eats and how often, and if the tank is easy to move.',
    wash: 'Say what needs washing, how big it is, and if there is an outside tap.',
    garden: 'Say what needs doing and roughly how big the garden is.',
    tutoring: 'Say the subject, the year group, and what they are stuck on.',
    printing: 'Say what you want made and roughly how big. A link or a picture on Instagram helps.',
    pc: 'Say what computer it is and what it is doing, or not doing.',
    work: 'Say what it is, when, and where.'
  };
  function advise() { hint.textContent = hints[picker.selectedOptions[0].getAttribute('data-job')] || 'Say what it is and when you need it. If it is about an animal, say what kind.'; }
  picker.addEventListener('change', advise);
  advise(); pick(location.search);
  document.addEventListener('page:show', function (e) { pick(e.detail.url.search); });
  document.addEventListener('page:ready', function (e) { pick(e.detail.url.search); });

  // The Instagram link is printed directly under the form, so a failure
  // points at it rather than repeating it.
  var failed = 'That did not send, so nothing reached me. Try again in a minute, or message me on Instagram below.';

  // ?debug on the URL puts formspree's own reason on the page. A phone has no
  // console, and a real visitor should never be shown the raw error.
  var debug = /[?&]debug/.test(location.search);

  function detail(text) {
    return debug ? failed + ' [' + text + ']' : failed;
  }

  function say(text, kind) {
    status.textContent = text;
    status.className = 'form-status is-' + kind;
    // Restart the arrival each time, so a new message reads as a change.
    void status.offsetWidth;
    status.classList.add('is-new');
    // On a phone the result lands below the button, under the fold.
    status.scrollIntoView({ block: 'nearest' });
  }

  // A field with only spaces in it counts as empty.
  var must = form.querySelectorAll('input[required], textarea[required]');
  Array.prototype.forEach.call(must, function (f) {
    f.addEventListener('input', function () { f.setCustomValidity(''); });
    f.addEventListener('blur', function () { if (f.value && !f.value.trim()) f.value = ''; });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    for (var i = 0; i < must.length; i++) {
      if (must[i].value.trim()) continue;
      must[i].value = ''; must[i].reportValidity(); return;
    }

    if (!endpoint) {
      say('This form is not connected yet, so nothing was sent. Your text is still here, so you can copy it into an Instagram message below.', 'warn');
      return;
    }

    // Disabling the focused button drops focus to the page, so a keyboard
    // user would be sent back to the top. Hand it back once it is enabled.
    var hadFocus = document.activeElement === submit;
    submit.disabled = true;
    say('Sending.', 'busy');

    fetch(endpoint, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      });
    }).then(function (res) {
      if (res.ok) {
        form.reset();
        say('Got it. I will reply within two days.', 'ok');
        return;
      }
      // Formspree explains a refusal in the response body, naming the offending
      // field separately from the message: "is missing" alone says nothing.
      var reason = (res.data.errors || []).map(function (e) {
        return (e.field ? e.field + ' ' : '') + e.message;
      }).join('; ');
      var why = 'HTTP ' + res.status + ': ' + (reason || JSON.stringify(res.data));
      console.error('Formspree refused this submission. ' + why);
      say(detail(why), 'error');
    }).catch(function (err) {
      console.error('Could not reach Formspree at all: network error, CORS, or a blocked request.', err);
      say(detail('never reached formspree: ' + err), 'error');
    }).then(function () {
      submit.disabled = false;
      if (hadFocus && (!document.activeElement || document.activeElement === document.body)) {
        submit.focus({ preventScroll: true });
      }
    });
  });
})();
