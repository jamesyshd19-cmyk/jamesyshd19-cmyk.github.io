(() => {
  const header = document.querySelector('.site-header');
  const toggle = header?.querySelector('.phone-menu-toggle');
  const nav = header?.querySelector('#site-navigation');
  if (!toggle || !nav) return;

  const phone = window.matchMedia('(max-width: 600px)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = open => toggle.setAttribute('aria-expanded', String(open));

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  nav.addEventListener('click', event => {
    if (phone.matches && event.target instanceof Element && event.target.closest('a[href^="#"]')) {
      setOpen(false);
    }
  });

  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !phone.matches || !isOpen()) return;
    event.preventDefault();
    setOpen(false);
    toggle.focus();
  });

  function updateWidth() {
    const menuHadFocus = document.activeElement === toggle;
    setOpen(phone.matches && nav.contains(document.activeElement));
    toggle.hidden = !phone.matches;
    if (!phone.matches && menuHadFocus) nav.querySelector('a')?.focus();
  }

  if (phone.addEventListener) phone.addEventListener('change', updateWidth);
  else phone.addListener(updateWidth);
  updateWidth();
})();
