'use strict';

(() => {
  // The positions match the four quadrants of each plate photograph.
  const dishes = [
    [817, 'вишня, шоколадный бисквит, хрустящее пралине, фисташковый и ванильный муссы'],
    [949, 'фисташковый крем «Шантильи», малиновое компоте, хрустящие шарики, сублимированная малина'],
    [835, 'тонкий бисквит, сливочное суфле, тёмный шоколад, шоколадный крем'],
    [910, 'бисквит, суфле «Птичье молоко», фруктовый конфитюр, взбитые сливки, вишня в сиропе'],
    [798, 'медовые коржи, ореховая прослойка, крем на варёной сгущёнке, шоколадные диски'],
    [907, 'мусс на бельгийском шоколаде, фруктовое конфи, миндальный бисквит'],
    [823, 'молочные коржи со взбитыми сливками'],
    [902, 'миндальное печенье, крем из бельгийского шоколада, разные вкусы'],
    [826, 'бисквит с мандаринами, крем из сливок и творога'],
    [882, 'заварное тесто, начинка из творога и сливочного масла'],
    [824, 'заварной бисквит с бельгийским какао, печенье, сырный крем'],
    [908, 'слоёное тесто ручной работы, молочный заварной крем']
  ];
  $('#picks').innerHTML = dishes.map(([id, ingredients], i) => {
    const p = product(id);
    const sheet = 'abc'[Math.floor(i / 4)];
    const x = i % 2 * 100;
    const y = Math.floor(i / 2) % 2 * 100;
    return `<article class="product dish">
      <button class="preview" data-product="${id}">
        <span class="dish-photo"><span class="plate" style="background-image:url(assets/plates-${sheet}.webp);background-position:${x}% ${y}%"></span></span>
        <span class="product-title">${nameOf(p)}</span>
        <span class="ingredients">${ingredients}</span>
      </button>
      <div class="product-bottom"><span class="price">${price(p)}</span><div data-control="${id}">${controls(p)}</div></div>
    </article>`;
  }).join('');

  const extraLinks = '<button data-open="search">Поиск</button><button data-open="saved">Избранное</button>';
  $('#categories').insertAdjacentHTML('beforeend', extraLinks);
  $('#categories').addEventListener('click', () => toggleDropdown(false));

  const originalMenu = menuContent;
  menuContent = () => originalMenu()
    .replace('<a href="#about">О кондитерской</a>', '<button data-open="story">О кондитерской</button>')
    .replace('<a href="tel:', extraLinks + '<a href="tel:');
  const originalPanel = showPanel;
  showPanel = (key, p, back) => {
    if (key !== 'story') return originalPanel(key, p, back);
    parentPanel = currentPanel === 'menu' ? 'menu' : '';
    currentPanel = key;
    $('.back').hidden = !parentPanel;
    $('#panel-title').textContent = 'О кондитерской';
    panel.className = 'story';
    panelBody.replaceChildren($('#history').content.cloneNode(true));
    if (!panel.open) panel.showModal();
    panelBody.scrollTop = 0;
  };

  const hero = $('.hero');
  const toggle = $('.rotation');
  let timer;
  function rotate(enabled) {
    clearInterval(timer);
    timer = null;
    toggle.classList.toggle('paused', !enabled);
    toggle.setAttribute('aria-label', enabled ? 'Остановить смену баннеров' : 'Включить смену баннеров');
    if (enabled) timer = setInterval(() => {
      if (!document.hidden && !panel.open && hero.getBoundingClientRect().bottom > 72) showSlide(slide + 1);
    }, 12000);
  }
  rotate(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  toggle.onclick = () => rotate(!timer);
  hero.addEventListener('focusin', e => {
    if (e.target !== toggle) rotate(false);
  });
  hero.addEventListener('touchmove', () => rotate(false), {passive:true});
})();
