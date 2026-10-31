(() => {
  const button = document.querySelector('.kakao-consult');
  const footer = document.querySelector('.rl_footer4_component');
  if (!button || !footer) return;
  const slot = document.createElement('div');
  slot.className = 'kakao-footer-slot';
  footer.append(slot);
  slot.append(button);
  if (!('IntersectionObserver' in window)) {
    button.classList.add('is-docked');
    return;
  }
  new IntersectionObserver(entries => {
    button.classList.toggle('is-docked', entries[0].isIntersecting);
  }, {rootMargin:'0px 0px 80px 0px'}).observe(footer);
})();
