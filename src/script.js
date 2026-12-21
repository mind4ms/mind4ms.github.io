{
  // Mobile menu
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }

  // Pre-select the track when arriving from a track page (apply.html?track=slug)
  const track = new URLSearchParams(location.search).get('track');
  const sel = document.getElementById('f-track');
  if (track && sel && [...sel.options].some(o => o.value === track)) sel.value = track;

  // Forms: sent by email through Web3Forms (access key set in content/settings.json)
  for (const form of document.querySelectorAll('.js-form')) {
    const status = form.querySelector('.status');
    const show = (msg, kind) => {
      status.textContent = msg;
      status.className = 'status full show ' + kind;
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const key = form.dataset.key;
      if (!key) return show(form.dataset.off, 'warn');
      const data = Object.fromEntries(new FormData(form));
      if (data.botcheck) return; // spam bot filled the hidden field
      delete data.botcheck;
      const btn = form.querySelector('button[type=submit]');
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = form.dataset.sending;
      const trackSel = form.querySelector('#f-track');
      if (trackSel) data.track = trackSel.options[trackSel.selectedIndex].text;
      data.language = document.documentElement.lang;
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ access_key: key, subject: form.dataset.subject, from_name: 'MIND website', ...data }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || out.success === false) throw new Error(out.message || res.status);
        form.reset();
        show(form.dataset.ok, 'ok');
      } catch {
        show(form.dataset.err, 'err');
      } finally {
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  }
}
