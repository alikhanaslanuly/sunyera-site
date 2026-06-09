const pId = new URLSearchParams(location.search).get('id');
const wrap = document.getElementById('product-wrap');
const loading = document.getElementById('loading');

const GL = { men: 'Мужские', women: 'Женские', unisex: 'Унисекс' };

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function fmt(n) {
  return new Intl.NumberFormat('ru-KZ').format(Number(n) || 0) + ' ₸';
}

function ph() {
  return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect width='400' height='400' fill='%23F0F0F0'/%3E%3C/svg%3E";
}

async function load() {
  if (!pId) {
    location.href = 'index.html';
    return;
  }

  const { data: p, error } = await supabaseClient
    .from('products')
    .select('id,name,gender,price,old_price,description,image_url,stock')
    .eq('id', pId)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .single();

  loading.style.display = 'none';

  if (error || !p) {
    wrap.innerHTML = '<p style="padding:40px;text-align:center;color:#aaa;">Товар не найден.</p>';
    return;
  }

  const safeName = esc(p.name);
  document.title = `${safeName} — Sunyera`;

  const out = Number(p.stock) <= 0;
  const image = esc(p.image_url || ph());
  const gender = esc(GL[p.gender] || p.gender || '');
  const desc = esc(p.description || '');
  const id = encodeURIComponent(p.id);

  wrap.innerHTML = `
    <div class="product-wrap">
      <div class="product-inner">
        <div class="product-img">
          <img src="${image}" alt="${safeName}" onerror="this.src='${ph()}'">
        </div>
        <div class="product-info">
          <span class="gender-tag">${gender}</span>
          <h1 class="product-title">${safeName}</h1>
          <div class="product-prices">
            <span class="p-price">${fmt(p.price)}</span>
            ${Number(p.old_price) > 0 ? `<span class="p-old">${fmt(p.old_price)}</span>` : ''}
          </div>
          ${desc ? `<p class="product-desc">${desc}</p>` : ''}
          <div class="p-stock${out ? ' out' : ''}">
            ${out ? '✕ Нет в наличии' : `✓ В наличии: ${Number(p.stock)} шт.`}
          </div>
          <div class="pay-note">💳 Оплата на месте или при получении — предоплата не нужна</div>
          ${out
            ? '<button class="btn-order dis" disabled>Распродано</button>'
            : `<a href="checkout.html?product=${id}" class="btn-order">Заказать</a>`
          }
        </div>
      </div>
    </div>
  `;
}

load();
