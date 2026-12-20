(() => {
  const practice = document.getElementById('skillTabs');
  if (!practice && new URLSearchParams(location.search).get('topic') !== 'rl-asteroids') return;
  const tabs = practice || document.getElementById('readingSkillTabs');
  document.body.classList.add(practice ? 'asteroid-practice' : 'asteroid-test');
  const labels = {
    en: ['Scroll skills left', 'Scroll skills right'],
    es: ['Desplazar destrezas a la izquierda', 'Desplazar destrezas a la derecha'],
    de: ['Fertigkeiten nach links scrollen', 'Fertigkeiten nach rechts scrollen'],
    fr: ['Défiler vers la gauche', 'Défiler vers la droite']
  };
  const row = document.createElement('div');
  row.className = 'asteroid-navigation';
  tabs.before(row);

  function arrow(direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.textContent = direction < 0 ? '‹' : '›';
    button.setAttribute('aria-controls', tabs.id);
    button.addEventListener('click', () => {
      // Align one tab at a time, including after a partial swipe.
      const start = tabs.getBoundingClientRect().left + parseFloat(getComputedStyle(tabs).paddingLeft);
      const offsets = Array.from(tabs.children, item => item.getBoundingClientRect().left - start);
      if (direction < 0) offsets.reverse();
      const step = offsets.find(offset => direction * offset > 4);
      tabs.scrollBy({left: step ?? direction * tabs.clientWidth});
      updateEdges();
    });
    return button;
  }
  const left = arrow(-1), right = arrow(1);
  row.append(left, tabs, right);

  function updateEdges() {
    left.disabled = tabs.scrollLeft <= 1;
    right.disabled = tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 1;
  }
  function layout() {
    const names = labels[document.documentElement.lang] || labels.en;
    left.setAttribute('aria-label', names[0]);
    right.setAttribute('aria-label', names[1]);
    // Compare against the full row so the arrows never create their own overflow.
    left.hidden = right.hidden = tabs.hidden || tabs.scrollWidth <= row.clientWidth + 1;
    updateEdges();
  }
  tabs.addEventListener('scroll', updateEdges, {passive: true});
  new ResizeObserver(layout).observe(row);
  new MutationObserver(layout).observe(tabs, {childList: true, attributes: true, attributeFilter: ['hidden']});
  layout();
})();
