// Native disclosures handle opening, keyboard navigation and no-script browsing.
(function () {
  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.menu');
  const nav = header.querySelector('nav');
  function closeOutside(event) {
    if (!header.contains(event.target)) menu.open = false;
    nav.querySelectorAll('details[open]').forEach(group => {
      if (!group.contains(event.target)) group.open = false;
    });
  }
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = nav.querySelector('details[open]') || menu;
    if (open.open) {
      open.open = false;
      open.querySelector('summary').focus();
    }
  });
}());
