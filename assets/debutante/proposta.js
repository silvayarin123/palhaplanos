'use strict';

const formats = {
  combo: { name: 'Foto e vídeo', photo: true, film: true },
  foto: { name: 'Só foto', photo: true, film: false },
  video: { name: 'Só vídeo', photo: false, film: true }
};
const collections = {
  anchor: { name: 'Anchor', guests: 75, filmGuests: 60, people: 1, photos: '500', film: '5 minutos', reels: 1, session: false, album: false },
  brave: { name: 'Brave', guests: 100, filmGuests: 100, people: 2, photos: '800', film: '8 a 10 minutos', reels: 2, session: true, album: false },
  love: { name: 'Love', guests: 150, filmGuests: 150, people: 2, photos: '1.000', film: '15 minutos', reels: 2, session: true, album: true }
};
const options = [
  { id: 'ensaio', name: 'Ensaio pré-15' },
  { id: 'album', name: 'Álbum de fotos', requires: 'photo' },
  { id: 'valsa', name: 'Valsa e homenagens na íntegra', requires: 'film' },
  { id: 'pendrive', name: 'Pendrive com caixa de madeira' }
];

let formatId = 'combo';
let collectionId = 'brave';
const requested = new Set();
const cards = document.getElementById('cards');
const extras = document.getElementById('extras');
const form = document.getElementById('formulario');
const notices = document.getElementById('avisos');

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text) item.textContent = text;
  return item;
}
function details(plan, mode) {
  const crew = [];
  if (mode.photo) crew.push(plan.people === 1 ? '1 fotógrafo' : '2 fotógrafos');
  if (mode.film) crew.push(plan.people === 1 ? '1 videomaker' : '2 videomakers');
  const list = [crew.join(' e '), 'Making of da debutante, entrada, valsa e festa'];
  if (mode.photo) list.push(plan.photos + ' fotos em alta resolução');
  if (mode.film) {
    list.push('Filme de ' + plan.film + (plan.album ? ' em 4K' : ''));
    list.push(plan.reels === 1 ? '1 reel de 1 minuto' : '2 reels de 1 minuto');
    if (plan.session) list.push('Imagens com drone');
  }
  if (plan.session) list.push('Ensaio pré-15');
  if (mode.photo && plan.album) list.push('Álbum de fotos');
  list.push('Entrega por link');
  return list;
}
function renderCards() {
  const mode = formats[formatId];
  cards.replaceChildren();
  for (const [id, plan] of Object.entries(collections)) {
    const card = element('article', 'card');
    const heading = element('div', 'card-head');
    const mark = element('img');
    mark.src = '/assets/debutante/' + id + '.webp';
    mark.alt = '';
    mark.width = mark.height = 49;
    heading.append(element('h3', '', plan.name), mark);
    const guests = formatId === 'video' ? plan.filmGuests : plan.guests;
    const list = element('ul', 'features');
    for (const text of details(plan, mode)) list.append(element('li', '', text));
    const button = element('button', 'choose');
    button.dataset.collection = id;
    button.type = 'button';
    card.append(heading, element('p', 'guests', 'Até ' + guests + ' convidados'), list, button);
    cards.append(card);
  }
  markSelection();
}
function markSelection() {
  for (const button of cards.querySelectorAll('button')) {
    const id = button.dataset.collection;
    const selected = id === collectionId;
    button.closest('article').classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    button.textContent = selected ? 'Coleção selecionada' : 'Escolher ' + collections[id].name;
    button.setAttribute('aria-label', collections[id].name + (selected ? ', coleção selecionada' : ', escolher coleção'));
  }
}
function availableOptions() {
  return options.filter(option => !option.requires || formats[formatId][option.requires]);
}
function included(option) {
  const plan = collections[collectionId];
  return (option.id === 'ensaio' && plan.session) || (option.id === 'album' && plan.album);
}
function chosenOptions() {
  return availableOptions().filter(option => !included(option) && requested.has(option.id));
}
function renderExtras() {
  extras.replaceChildren();
  for (const option of availableOptions()) {
    const fixed = included(option);
    const label = element('label');
    const control = element('input');
    control.type = 'checkbox';
    control.value = option.id;
    control.disabled = fixed;
    control.checked = fixed || requested.has(option.id);
    label.append(control, element('span', '', option.name));
    if (fixed) label.append(element('span', 'included', 'Já incluso'));
    extras.append(label);
  }
}
function refreshSummary() {
  const names = chosenOptions().map(option => option.name);
  document.getElementById('resumo-nome').textContent = collections[collectionId].name;
  document.getElementById('resumo-formato').textContent = formats[formatId].name;
  document.getElementById('resumo-extras').textContent = names.join(' · ') || 'Nenhum selecionado';
}
document.querySelector('.formats').addEventListener('change', event => {
  formatId = event.target.value;
  renderCards();
  renderExtras();
  refreshSummary();
  notices.textContent = 'Coleções atualizadas para ' + formats[formatId].name + '.';
});
cards.addEventListener('click', event => {
  const button = event.target.closest('[data-collection]');
  if (!button) return;
  collectionId = button.dataset.collection;
  markSelection();
  renderExtras();
  refreshSummary();
  const heading = document.getElementById('proposta-titulo');
  heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
  document.getElementById('personalizar').scrollIntoView();
  notices.textContent = 'Coleção ' + collections[collectionId].name + ' selecionada.';
});
extras.addEventListener('change', event => {
  const input = event.target;
  if (input.checked) requested.add(input.value);
  else requested.delete(input.value);
  refreshSummary();
  notices.textContent = input.closest('label').textContent + (input.checked ? ' adicionado.' : ' removido.');
});
form.addEventListener('input', event => event.target.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const input of form.querySelectorAll('input[type="text"]')) {
    if (!input.value.trim()) input.setCustomValidity('Preencha este campo.');
  }
  if (!form.reportValidity()) return;
  const fields = new FormData(form);
  const [year, month, day] = fields.get('data').split('-');
  const chosen = chosenOptions();
  const lines = [
    'Olá, Palha! Gostaria de um orçamento para uma festa de 15 anos.',
    '',
    '*Debutante:* ' + fields.get('debutante').trim(),
    '*Data da festa:* ' + [day, month, year].join('/'),
    '*Local ou cidade:* ' + fields.get('local').trim(),
    '*Convidados:* ' + fields.get('convidados'),
    '*Cobertura:* ' + formats[formatId].name,
    '*Coleção:* ' + collections[collectionId].name,
    '*Adicionais:* ' + (chosen.map(option => option.name).join(', ') || 'Nenhum'),
    '*Investimento:* ' + document.getElementById('resumo-preco').textContent
  ];
  const url = new URL('https://wa.me/5543996769373');
  url.searchParams.set('text', lines.join('\n'));
  window.open(url.href, '_blank', 'noopener,noreferrer');
});

renderCards();
renderExtras();
refreshSummary();
