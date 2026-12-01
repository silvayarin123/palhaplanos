(() => {
  'use strict';

  const catalog = JSON.parse(document.getElementById('proposal-catalog').textContent);
  const modeNames = { combo: 'Foto e vídeo', foto: 'Foto', video: 'Vídeo' };
  const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatPrice = value => value === null ? 'Sob consulta' : currency.format(value);
  const selectedExtras = new Set();
  const quantities = new Map();
  const quantityErrors = new Set();
  let mode = catalog.defaultMode;
  let selected = catalog.defaultPlan ?? 'brave';

  const cards = [...document.querySelectorAll('[data-plan]')];
  const options = document.getElementById('extra-options');
  const status = document.getElementById('selection-status');
  const dock = document.querySelector('.quote-dock');

  function availableExtras() {
    return catalog.extras.filter(extra => !extra.modes || extra.modes.includes(mode));
  }

  function quote() {
    const plan = catalog.plans[mode][selected];
    const extras = availableExtras()
      .filter(extra => (extra.quantity ? (quantities.get(extra.id) ?? 0) > 0 : selectedExtras.has(extra.id)) && !plan.included.includes(extra.id))
      .map(extra => extra.quantity ? { ...extra, name: extra.name + ' × ' + quantities.get(extra.id), price: extra.price * quantities.get(extra.id) } : extra);
    const pending = extras.some(extra => extra.price === null);
    const total = plan.price + extras.reduce((sum, extra) => sum + (extra.price ?? 0), 0);
    return { plan, extras, pending, total };
  }

  function create(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function renderPlans() {
    for (const card of cards) {
      const id = card.dataset.plan;
      const plan = catalog.plans[mode][id];
      const active = id === selected;
      card.classList.toggle('selected', active);
      card.querySelector('.plan-price').textContent = formatPrice(plan.price);
      card.querySelector('.guests').textContent = 'Até ' + plan.guests + ' convidados';
      const list = card.querySelector('.plan-items');
      list.replaceChildren(...plan.items.map(text => create('li', '', text)));
      const button = card.querySelector('[data-choose]');
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', plan.name + (active ? ', plano selecionado' : ', escolher plano'));
      button.textContent = active ? 'Plano selecionado' : 'Escolher ' + plan.name;
    }
  }

  function renderExtras() {
    const plan = catalog.plans[mode][selected];
    options.replaceChildren();
    for (const extra of availableExtras()) {
      const included = plan.included.includes(extra.id);
      if (extra.quantity) {
        quantityErrors.delete(extra.id);
        const row = create('div', 'extra quantity-extra');
        const description = create('div', 'quantity-description');
        const label = create('label', 'extra-name', extra.name);
        const controls = create('div', 'quantity-controls');
        const input = create('input', 'extra-quantity');
        input.type = 'number';
        input.id = 'quantity-' + extra.id;
        input.dataset.extra = extra.id;
        input.name = extra.id;
        input.autocomplete = 'off';
        input.min = '0';
        input.step = '1';
        input.inputMode = 'numeric';
        input.value = String(quantities.get(extra.id) ?? 0);
        input.setAttribute('aria-label', 'Quantidade de horas extras');
        input.setAttribute('aria-describedby', 'error-' + extra.id);
        input.setAttribute('aria-invalid', 'false');
        label.htmlFor = input.id;
        const decrease = create('button', 'quantity-button', '−');
        decrease.type = 'button';
        decrease.dataset.quantityAction = 'decrease';
        decrease.setAttribute('aria-label', 'Diminuir horas extras');
        decrease.disabled = Number(input.value) === 0;
        const increase = create('button', 'quantity-button', '+');
        increase.type = 'button';
        increase.dataset.quantityAction = 'increase';
        increase.setAttribute('aria-label', 'Aumentar horas extras');
        description.append(label, create('span', 'extra-price', formatPrice(extra.price) + ' por hora'));
        controls.append(decrease, input, increase);
        const error = create('p', 'quantity-error', 'Use um número inteiro de horas, a partir de 0.');
        error.id = 'error-' + extra.id;
        error.hidden = true;
        row.append(description, controls, error);
        options.append(row);
        continue;
      }
      const label = create('label', 'extra' + (included ? ' included' : ''));
      const checkbox = create('input');
      checkbox.type = 'checkbox';
      checkbox.name = extra.id;
      checkbox.value = extra.id;
      checkbox.checked = included || selectedExtras.has(extra.id);
      checkbox.disabled = included;
      label.append(checkbox, create('span', 'extra-name', extra.name), create('span', 'extra-price', included ? 'Já incluso' : formatPrice(extra.price)));
      options.append(label);
    }
  }

  function message(current) {
    const hasAddedDrone = current.extras.some(extra => extra.id === 'drone');
    const items = current.plan.items.filter(item => item !== 'Sem drone' || !hasAddedDrone);
    const lines = [
      catalog.greeting,
      '',
      '*Cobertura:* ' + modeNames[mode],
      '*Plano:* ' + current.plan.name,
      '*Valor do plano:* ' + formatPrice(current.plan.price),
      '',
      '*O plano inclui:*',
      ...items.map(item => '• ' + item),
      '',
      '*Extras escolhidos:*',
      ...(current.extras.length ? current.extras.map(extra => '• ' + extra.name + ' — ' + formatPrice(extra.price)) : ['Nenhum extra adicionado.']),
      '',
      '*' + (current.pending ? 'Subtotal dos itens com preço' : 'Total') + ':* ' + formatPrice(current.total)
    ];
    if (current.pending) {
      const names = current.extras.filter(extra => extra.price === null).map(extra => extra.name);
      lines.push('Gostaria de consultar o valor de ' + names.join(', ') + '.');
    }
    return lines.join('\n');
  }

  function renderSummary() {
    const current = quote();
    const chosenName = current.plan.name + ' · ' + modeNames[mode];
    document.getElementById('selection-name').textContent = chosenName;
    document.getElementById('selection-base').textContent = formatPrice(current.plan.price);
    document.getElementById('selection-total').textContent = formatPrice(current.total);
    document.getElementById('total-label').textContent = current.pending ? 'Subtotal' : 'Total';
    document.getElementById('dock-plan').textContent = chosenName;
    document.getElementById('dock-total').textContent = formatPrice(current.total);
    document.getElementById('dock-total-label').textContent = current.pending ? 'Subtotal' : 'Total';
    document.getElementById('pending-price').hidden = !current.pending;
    if (current.pending) {
      const names = current.extras.filter(extra => extra.price === null).map(extra => extra.name);
      document.getElementById('pending-price').textContent = 'O valor de ' + names.join(', ') + ' será informado pela Palha.';
    }
    document.getElementById('no-extras').hidden = current.extras.length > 0;
    const rows = current.extras.map(extra => {
      const row = create('li');
      row.append(create('span', '', extra.name), create('span', '', formatPrice(extra.price)));
      return row;
    });
    document.getElementById('selected-extras').replaceChildren(...rows);
    const link = new URL('https://wa.me/5543996769373');
    link.searchParams.set('text', message(current));
    const whatsapp = document.getElementById('whatsapp');
    const invalid = quantityErrors.size > 0;
    whatsapp.setAttribute('aria-disabled', String(invalid));
    if (invalid) whatsapp.removeAttribute('href');
    else whatsapp.href = link.href;
  }

  document.querySelector('.coverage')?.addEventListener('change', event => {
    if (!catalog.plans[event.target.value]) return;
    mode = event.target.value;
    renderPlans();
    renderExtras();
    renderSummary();
    status.textContent = modeNames[mode] + ', plano ' + catalog.plans[mode][selected].name + ' selecionado.';
  });

  document.querySelector('.plans').addEventListener('click', event => {
    const button = event.target.closest('[data-choose]');
    if (!button) return;
    selected = button.dataset.choose;
    renderPlans();
    renderExtras();
    renderSummary();
    status.textContent = 'Plano ' + catalog.plans[mode][selected].name + ' selecionado. O botão do WhatsApp já está atualizado.';
  });

  function updateExtras(event) {
    const input = event.target;
    if (input.disabled) return;
    if (input.type === 'number') {
      const amount = Number(input.value);
      const extra = catalog.extras.find(item => item.id === input.dataset.extra);
      if (!extra) return;
      const valid = !input.validity?.badInput && Number.isSafeInteger(amount) && amount >= 0 &&
        Number.isSafeInteger(amount * extra.price) &&
        Number.isSafeInteger(quote().total - (quantities.get(extra.id) ?? 0) * extra.price + amount * extra.price);
      input.setAttribute('aria-invalid', String(!valid));
      input.closest('.quantity-extra').querySelector('.quantity-error').hidden = valid;
      if (!valid) {
        quantityErrors.add(extra.id);
        renderSummary();
        status.textContent = 'Use um número inteiro de horas, a partir de 0.';
        return;
      }
      quantityErrors.delete(extra.id);
      quantities.set(extra.id, amount);
      input.closest('.quantity-extra').querySelector('[data-quantity-action="decrease"]').disabled = amount === 0;
      if (event.type === 'change') input.value = String(amount);
    } else if (input.type === 'checkbox') {
      if (input.checked) selectedExtras.add(input.value);
      else selectedExtras.delete(input.value);
    } else {
      return;
    }
    renderSummary();
    status.textContent = 'Seleção atualizada. ' + document.getElementById('dock-total-label').textContent + ' ' + document.getElementById('dock-total').textContent;
  }
  options.addEventListener('change', updateExtras);
  options.addEventListener('input', event => {
    if (event.target.type === 'number') updateExtras(event);
  });
  options.addEventListener('click', event => {
    const button = event.target.closest('[data-quantity-action]');
    if (!button || button.disabled) return;
    const input = button.closest('.quantity-extra').querySelector('.extra-quantity');
    const entered = Number(input.value);
    const current = Number.isSafeInteger(entered) && entered >= 0 ? entered : (quantities.get(input.dataset.extra) ?? 0);
    const increment = button.dataset.quantityAction === 'increase' ? 1 : -1;
    input.value = String(Math.max(0, current + increment));
    updateExtras({ target: input, type: 'change' });
  });
  document.getElementById('whatsapp').addEventListener('click', event => {
    if (quantityErrors.size === 0) return;
    event.preventDefault();
    document.getElementById('quantity-' + [...quantityErrors][0]).focus();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--dock-height', dock.getBoundingClientRect().height + 'px');
    }).observe(dock);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('in-view', entry.isIntersecting);
        if (entry.isIntersecting) entry.target.classList.add('has-entered');
      }
    }, { threshold: 0.04 });
    document.querySelectorAll('.plan, .hero, .extras-layout').forEach(node => observer.observe(node));
  }

  renderPlans();
  renderExtras();
  renderSummary();
})();
