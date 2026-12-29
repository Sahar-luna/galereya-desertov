'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const site = 'https://www.галереядесертов.рф';
const sections = {
  all: 'Все десерты', tort: 'Торты', pir: 'Пирожные', custom: 'Торты на заказ',
  kor: 'Корпусные десерты', vyp: 'Выпечка', choc: 'Шоколад и конфеты',
  half: 'Торты-половинки', roll: 'Рулеты', pp: 'Постное и ПП'
};
const types = { all: 'Все торты на заказ', detskie: 'Детские', svadebnye: 'Свадебные', yubileynye: 'На юбилей' };
const picks = [798, 910, 835, 949];
const names = {
  949: 'Круассан с фисташкой и малиной', 1226: 'Меренговый рулет с фруктами и ягодами'
};
const featured = [817, 1226, 902, 849, 1270, 823, 907, 934, 908, 942, 836, 1229, 1058, 1014, 1030, 1045];
const productsById = new Map(products.map(p => [p.id, p]));
const product = id => productsById.get(Number(id));
const catalog = [...featured.map(product), ...products.filter(p => !featured.includes(p.id))];
const number = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 2}).replace(/^(\d)(\d{3})$/, '$1 $2');
const money = n => number(n) + ' ₽';
const weight = p => p.grams ? number(p.grams) + ' г' : p.min ? 'от ' + number(p.min) + ' кг' : 'На вес';
const startAmount = p => p.min || 1;
const linePrice = (p, n) => Math.round(p.price * n * 100) / 100;
const price = p => p.quote ? 'По запросу' : money(p.price) + (p.byKg ? '<small> / кг</small>' : '');
const qtyLabel = (p, n) => number(n) + (p.byKg ? ' кг' : ' шт.');
const nameOf = p => names[p.id] || p.title.replace(/\s*\(№.*?\)$/, '');
const panel = $('#panel');
const panelBody = $('#panel-body');
let currentPanel = '';
let parentPanel = '';
let query = '';
let previousScroll = 0;
let category = 'all';
let subcategory = 'all';
let pageSize = 12;
let shipping = false;
let wishes = '';
let slide = 0;
let noticeTimer;

function loadItems(key) {
  try {
    return JSON.parse(localStorage.getItem('gd.' + key)) || {};
  } catch {
    return {};
  }
}
const saved = loadItems('saved');
const cart = loadItems('cart');
for (const [id, n] of Object.entries(cart)) {
  const p = product(id);
  if (!p || p.quote || !Number.isFinite(n) || n < (p.min || 0.1)) delete cart[id];
}
const selected = items => Object.keys(items).map(product).filter(Boolean);
const subtotal = () => selected(cart).reduce((sum, p) => sum + linePrice(p, cart[p.id]), 0);
const finalTotal = () => subtotal() + (shipping ? 500 : 0);

function updateHeader() {
  const count = selected(saved).length;
  $('#saved-count').textContent = count;
  $('#saved-count').hidden = !count;
  $('#basket-total').textContent = money(subtotal());
  $('#basket-total').dataset.count = selected(cart).reduce((n,p) => n + (p.byKg ? 1 : cart[p.id]), 0);
  $('.basket').classList.toggle('has-items', selected(cart).length > 0);
  $('.basket').setAttribute('aria-label', 'Корзина, ' + money(subtotal()));
  try {
    localStorage.setItem('gd.cart', JSON.stringify(cart));
    localStorage.setItem('gd.saved', JSON.stringify(saved));
  } catch { /* При запрете хранилища списки работают до перезагрузки. */ }
}
function notify(message) {
  const notice = $('.notification');
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.add('visible');
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), 2300);
}

// Витрина
function favorite(p) {
  return '<button class="favorite circle" data-heart="' + p.id + '" aria-pressed="' + !!saved[p.id] +
    '" aria-label="В избранное — ' + p.title + '">' + icon('heart') + '</button>';
}
function controls(p) {
  const id = p.id;
  if (p.quote) return '<a class="add quote" href="tel:+78636268761">Уточнить</a>';
  if (!cart[id]) {
    return '<button class="add" data-add="' + id + '" aria-label="В корзину — ' + p.title +
      '"><span>В корзину</span>' + icon('plus') + '</button>';
  }
  return '<div class="stepper"><button aria-label="Уменьшить" data-minus="' + id + '">' + icon('minus') +
    '</button><span>' + number(cart[id]) + (p.byKg ? ' кг' : '') +
    '</span><button aria-label="Увеличить" data-add="' + id + '">' + icon('plus') + '</button></div>';
}
function productCard(p, pick = false) {
  const classes = pick ? ' feature feature-' + p.id : '';
  const file = 'assets/' + (pick ? 'featured' : 'products') + '/' + p.id + '.webp';
  return '<article class="product' + classes + '">' +
    '<button class="preview" data-product="' + p.id + '"><span class="photo"><img src="' + file +
    '" alt="" ' + (pick ? '' : 'loading="lazy"') + '></span><span class="product-title">' + nameOf(p) +
    '</span></button>' + favorite(p) + '<p class="meta">' + weight(p) + (p.order ? ' · Под заказ' : '') +
    '</p><div class="product-bottom"><span class="price">' + price(p) + '</span><div data-control="' +
    p.id + '">' + controls(p) + '</div></div></article>';
}
function filterButtons(options, kind, current) {
  return Object.entries(options).map(([key, label]) =>
    '<button data-' + kind + '="' + key + '" aria-pressed="' + (key === current) + '">' + label + '</button>'
  ).join('');
}
function renderCatalog() {
  let items = catalog.filter(p => (category === 'all' || category === p.cat) &&
    (subcategory === 'all' || p.url.includes('-' + subcategory + '/')));
  const sort = $('#sort').value;
  if (sort === 'stock') items.sort((a,b) => Number(!!a.order) - Number(!!b.order));
  if (sort === 'asc' || sort === 'desc') {
    items.sort((a,b) => Number(!!a.quote) - Number(!!b.quote) || (a.price - b.price) * (sort === 'asc' ? 1 : -1));
  }
  $('#listing').innerHTML = items.slice(0, pageSize).map(p => productCard(p)).join('');
  $('#more').hidden = items.length <= pageSize;
  $('#more').textContent = 'Показать ещё ' + Math.max(0, Math.min(12, items.length - pageSize));
}
function chooseCategory(key, type = 'all') {
  category = key;
  subcategory = type;
  pageSize = 12;
  $('#filters').innerHTML = filterButtons(sections, 'filter', key);
  $('#subfilters').hidden = key !== 'custom';
  $('#subfilters').innerHTML = filterButtons(types, 'type', type);
  renderCatalog();
}
function toggleFavorite(id) {
  if (saved[id]) delete saved[id];
  else saved[id] = true;
  $$('[data-heart="' + id + '"]').forEach(b => b.setAttribute('aria-pressed', !!saved[id]));
  if (currentPanel === 'saved') renderList();
  updateHeader();
}
function changeAmount(id, diff) {
  const p = product(id);
  const step = p.byKg ? 0.5 : 1;
  const next = cart[id] ? cart[id] + diff * step : startAmount(p);
  if (diff === 0 || next < (p.min || step)) delete cart[id];
  else cart[id] = next;
  if (!selected(cart).length) {
    wishes = '';
    shipping = false;
  }
  $$('[data-control="' + id + '"]').forEach(el => {
    const active = el.contains(document.activeElement);
    el.innerHTML = controls(p);
    if (active) ($(diff < 0 ? '[data-minus]' : '[data-add]', el) || $('button', el)).focus({preventScroll: true});
  });
  updateHeader();
  if (currentPanel === 'cart') {
    const top = panelBody.scrollTop;
    panelBody.innerHTML = cartContent();
    panelBody.scrollTop = top;
  } else if (!panel.open && next === startAmount(p) && diff > 0) notify('Добавлено в корзину');
}

// Панели товара, поиска и заказа
function empty(message) {
  return '<div class="empty"><p>' + message + '</p><a class="primary" href="#catalog" data-cat="all">В каталог ' + icon('arrow') + '</a></div>';
}
const normalize = value => value.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\d]+/gu, ' ').trim();
function renderList() {
  const isSearch = currentPanel === 'search';
  const words = normalize(query).split(' ').map(w => w.length > 4 ? w.replace(/[ыяийауе]$/, '') : w);
  const items = isSearch ? catalog.filter(p => {
    const text = normalize([p.title, nameOf(p), sections[p.cat], p.note, p.grams].join(' '));
    return words.every(word => text.includes(word));
  }) : selected(saved).reverse();
  const list = $('.panel-list');
  list.innerHTML = items.length ? items.map(p => productCard(p)).join('') :
    empty(isSearch ? 'Ничего не нашли. Попробуйте другое название или вкус.' : 'Здесь появятся десерты, которые вы отметите сердечком.');
  if (isSearch) {
    $('#matches').textContent = 'Найдено · ' + items.length;
    panelBody.scrollTop = 0;
  }
}
function productInfo(p) {
  const custom = p.cat === 'custom';
  const details = p.note || 'Начинку, надпись и дату готовности согласуем при подтверждении заказа.';
  return '<div class="detail-photo"><img src="assets/products/' + p.id + '.webp" alt="' + p.title + '">' +
    favorite(p) + '</div><div class="details"><div class="meta">' + weight(p) + ' · ' + (p.order ? 'Под заказ' : 'В наличии') +
    '</div><p>' + details + '</p><div class="between"><b class="price">' + price(p) +
    '</b><div data-control="' + p.id + '">' + controls(p) + '</div>' +
    '</div>' + (custom ? '<p class="fine">' + (p.quote ? 'Стоимость уточните в столе заказов.' :
    'От ' + money(linePrice(p, p.min)) + ' за торт. Итоговую цену подтвердит кондитер.') + '</p>' : '') +
    '<div class="detail-links"><a href="' + site + p.url + '" target="_blank" rel="noopener">На сайте кондитерской ↗</a>' +
    '<button data-open="cart">К корзине ' + icon('arrow') + '</button></div></div>';
}
function cartContent() {
  const items = selected(cart);
  if (!items.length) return empty('В корзине пока нет десертов.');
  return items.map(p => '<article class="cart-item"><button data-product="' + p.id +
    '"><img src="assets/products/' + p.id + '.webp" alt=""><span>' + nameOf(p) +
    '</span></button><button class="remove" aria-label="Убрать из корзины" data-remove="' + p.id + '">' +
    icon('close') + '</button><div class="fine">' + (p.byKg ? price(p) : weight(p)) + (p.order ? ' · Под заказ' : '') +
    '</div><div class="between">' + controls(p) + '<strong>' + money(linePrice(p, cart[p.id])) +
    '</strong></div></article>').join('') +
    '<div class="total between"><span>Сумма заказа</span><strong>' + money(subtotal()) +
    '</strong></div><button class="primary wide" data-open="checkout">Оформить заказ ' + icon('arrow') +
    '</button><a class="continue" href="#catalog" data-action="continue">Продолжить покупки</a>';
}
function checkoutContent() {
  return '<div class="checkout"><h3>Как получить заказ?</h3><div class="filters">' +
    filterButtons({pickup:'Самовывоз', delivery:'Доставка · 500 ₽'}, 'method', shipping ? 'delivery' : 'pickup') +
    '</div><p>' + (shipping ? 'По Шахтам с 9:00 до 17:00. Оплата наличными курьеру.' :
    'Шахты, ул. Красинская, 20. Ежедневно с 8:00 до 20:00. Оплата наличными или картой.') +
    '</p><div class="between total"><span>Итого</span><strong>' + money(finalTotal()) +
    '</strong></div><h3>Заявка в кондитерскую</h3>' +
    '<p>Проверьте список и добавьте дату и контактный телефон. Затем отправьте заявку в почтовом приложении или скопируйте её для сообщения. Заказ подтвердит сотрудник кондитерской.</p>' +
    '<textarea rows="7" aria-label="Текст заявки" id="order-text" readonly></textarea>' +
    '<label>Пожелания к заказу<textarea rows="3" id="wishes" placeholder="' +
    (shipping ? 'Адрес, дата, телефон и комментарий' : 'Дата, телефон и комментарий') +
    '"></textarea></label><a id="mail" class="primary wide">Открыть почту ' + icon('arrow') +
    '</a><button class="outline wide" data-action="copy">Скопировать заявку</button>' +
    '<p class="fine">Можно также позвонить по телефону <a href="tel:+78636268761">+7 (8636) 26-87-61</a>.</p></div>';
}
function updateOrderText() {
  wishes = $('#wishes').value;
  const lines = selected(cart).map(p => p.title + (p.grams ? ' ' + weight(p) : '') + ' × ' +
    qtyLabel(p, cart[p.id]) + ' — ' + money(linePrice(p, cart[p.id])));
  const text = ['Здравствуйте! Хочу заказать', ...lines, shipping ? 'Доставка по Шахтам — 500 ₽' :
    'Самовывоз с Красинской, 20', 'Итого ' + money(finalTotal()), wishes].join('\n');
  $('#order-text').value = text;
  $('#mail').href = 'mailto:vdohnovenie_sh@mail.ru?subject=' + encodeURIComponent('Заказ десертов') +
    '&body=' + encodeURIComponent(text);
  $('[data-action="copy"]').textContent = 'Скопировать заявку';
}
async function copyOrder(button) {
  const field = $('#order-text');
  try {
    await navigator.clipboard.writeText(field.value);
    button.textContent = 'Заявка скопирована';
  } catch {
    field.focus();
    field.select();
    button.textContent = document.execCommand('copy') ? 'Заявка скопирована' : 'Скопируйте выделенный текст';
  }
}
function shopsContent() {
  const places = [
    ['Шахты', 'ул. Красинская, 20', '20:00'], ['Шахты', 'ул. Советская, 170', '20:00'],
    ['Шахты', 'пр-т Победа Революции, 130В', '20:00'], ['Шахты', 'ул. Текстильная, 29Б', '19:00', '«Панчо»'],
    ['Шахты', 'ул. Чернокозова, ТЦ «Рассвет»', '19:00'], ['Шахты', 'пер. Татаркина, 15', '18:00'],
    ['Новочеркасск', 'ул. Будённовская, 133', '20:00']
  ];
  return '<p>Заказы из интернет-магазина можно забрать на Красинской, 20. Доставка работает в городе Шахты.</p>' +
    places.map(([city, address, end, title], i) => '<a class="place" target="_blank" rel="noopener" href="https://yandex.ru/maps/?text=' +
    encodeURIComponent(city + ', ' + address) + '"><b>' + city + ', ' + address + ' ↗</b><span class="fine">Ежедневно с 8:00 до ' +
    end + (title ? ' · ' + title : '') + (i === 0 ? ' · Самовывоз' : '') + '</span></a>').join('');
}
function deliveryContent() {
  return '<div class="info"><h3>Доставка по Шахтам · 500 ₽</h3><p>Привозим с 9:00 до 17:00. Если оформить заказ до 12:00, возможна доставка в тот же день. После полудня время согласуем по телефону. Курьер принимает наличные.</p>' +
    '<h3>Самовывоз</h3><p>Забрать заказ можно в магазине на ул. Красинской, 20, ежедневно с 8:00 до 20:00. Принимаем наличные и карты.</p>' +
    '<h3>Торты на заказ</h3><p>Дату, вес и оформление можно обсудить со столом заказов ежедневно с 8:00 до 19:30.</p>' +
    '<a class="primary wide" href="tel:+78636268761">+7 (8636) 26-87-61</a></div>';
}
function menuContent() {
  return '<div class="menu-links"><a href="#catalog" data-cat="all">Каталог</a><a href="#catalog" data-cat="custom">Торты на заказ</a>' +
    '<button data-open="delivery">Доставка и оплата</button><button data-open="shops">Наши магазины</button>' +
    '<a href="#about">О кондитерской</a><a href="#contacts">Контакты</a><a href="tel:+78636268761">+7 (8636) 26-87-61</a></div>';
}
const titles = {menu:'Меню', shops:'Наши магазины', delivery:'Доставка и оплата', cart:'Корзина', checkout:'Оформление', saved:'Избранное', search:'Поиск'};
function showPanel(key, p, back = false) {
  if (key === 'product' || (currentPanel === 'menu' && key !== 'menu')) {
    parentPanel = currentPanel;
    previousScroll = panelBody.scrollTop;
  } else parentPanel = key === 'checkout' ? 'cart' : '';
  currentPanel = key;
  $('.back').hidden = !parentPanel;
  $('#panel-title').textContent = p ? p.title : titles[key];
  panel.className = key === 'product' ? 'detail' : key;
  if (!panel.open) panel.showModal();
  panelBody.scrollTop = 0;
  if (key === 'search' || key === 'saved') {
    if (!back) query = '';
    panelBody.innerHTML = (key === 'search' ? '<input id="query" type="search" placeholder="Название или начинка" aria-label="Найти десерт"><p class="fine" id="matches" aria-live="polite"></p>' : '') + '<div class="panel-list products"></div>';
    if (key === 'search') {
      $('#query').value = query;
      $('#query').focus();
      $('#query').oninput = event => { query = event.target.value; renderList(); };
    }
    renderList();
  } else {
    const content = {cart:cartContent, delivery:deliveryContent, shops:shopsContent, menu:menuContent, checkout:checkoutContent, product:productInfo};
    panelBody.innerHTML = content[key](p);
    if (key === 'checkout') {
      $('#wishes').value = wishes;
      updateOrderText();
      $('#wishes').oninput = updateOrderText;
    }
  }
  if (back) panelBody.scrollTop = previousScroll;
}
function toggleDropdown(open) {
  $('#categories').hidden = !open;
  $('#catalog-toggle').setAttribute('aria-expanded', String(open));
}
function showSlide(next) {
  const slides = $$('.slide');
  slide = (next + slides.length) % slides.length;
  slides.forEach((item, i) => { item.hidden = i !== slide; });
  $$('[data-index]').forEach((button, i) => button.setAttribute('aria-current', String(i === slide)));
}

// Общие события для динамически обновляемых карточек
document.addEventListener('click', event => {
  const target = event.target.closest('button, a');
  if (!event.target.closest('.catalog-nav')) toggleDropdown(false);
  if (!target) return;
  const d = target.dataset;
  if (target.id === 'catalog-toggle') toggleDropdown($('#categories').hidden);
  if (d.cat) {
    toggleDropdown(false);
    chooseCategory(d.cat);
  }
  if (target.hash && panel.open) panel.close();
  if (d.filter) chooseCategory(d.filter);
  if (d.type) chooseCategory('custom', d.type);
  if (d.open) showPanel(d.open);
  if (d.product) showPanel('product', product(d.product));
  if (d.heart) toggleFavorite(d.heart);
  if (d.add) changeAmount(d.add, 1);
  if (d.minus) changeAmount(d.minus, -1);
  if (d.remove) changeAmount(d.remove, 0);
  if (d.slide) showSlide(slide + Number(d.slide));
  if (d.index !== undefined) showSlide(Number(d.index));
  if (d.action === 'close') panel.close();
  if (d.action === 'back') showPanel(parentPanel, null, true);
  if (d.action === 'copy') copyOrder(target);
  if (d.method) {
    shipping = d.method === 'delivery';
    showPanel('checkout');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleDropdown(false);
  if (!panel.open && event.target.closest('.hero')) {
    if (event.key === 'ArrowRight') showSlide(slide + 1);
    if (event.key === 'ArrowLeft') showSlide(slide - 1);
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.catalog-nav')) toggleDropdown(false);
});
panel.addEventListener('click', event => {
  if (event.target === panel && event.clientX < panel.getBoundingClientRect().left) panel.close();
});
panel.addEventListener('close', () => {
  currentPanel = '';
  panelBody.replaceChildren();
});
let touch;
$('.hero').addEventListener('touchstart', e => { touch = e.touches[0]; }, {passive:true});
$('.hero').addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) showSlide(slide + (dx < 0 ? 1 : -1));
  touch = null;
}, {passive:true});
$('#sort').onchange = () => { pageSize = 12; renderCatalog(); };
$('#more').onclick = () => { pageSize += 12; renderCatalog(); };
$('#categories').innerHTML = Object.entries(sections).map(([key, label]) =>
  '<a href="#catalog" data-cat="' + key + '">' + label + '</a>').join('');
$('#picks').innerHTML = picks.map(id => productCard(product(id), true)).join('');
updateHeader();
chooseCategory('all');
