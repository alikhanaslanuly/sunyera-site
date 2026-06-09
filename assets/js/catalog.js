let allProducts = [];

let filters = {
  gender: '',
  price: '',
  inStock: false,
  q: ''
};

const grid    = document.getElementById('grid');
const empty   = document.getElementById('empty');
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

function isOut(p) {
  return Number(p.stock) <= 0;
}

function render(list) {
  loading.style.display = 'none';

  if (!list.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');

  grid.innerHTML = list.map(p => {
    const out = isOut(p);
    const img = esc(p.image_url || ph());
    const name = esc(p.name);
    const gender = esc(GL[p.gender] || p.gender || '');
    const id = encodeURIComponent(p.id);

    return `
      <a href="product.html?id=${id}" class="card${out ? ' soldout' : ''}">
        <div class="card-img">
          <img src="${img}" alt="${name}" loading="lazy" onerror="this.src='${ph()}'">
          ${out ? '<span class="sold-badge">Распродано</span>' : ''}
        </div>
        <div class="card-body">
          <div class="card-gender">${gender}</div>
          <div class="card-name">${name}</div>
          <div class="card-price">
            <span class="price-now">${fmt(p.price)}</span>
            ${Number(p.old_price) > 0 ? `<span class="price-old">${fmt(p.old_price)}</span>` : ''}
          </div>
          <div class="card-stock${out ? ' out' : ''}">
            ${out ? 'Нет в наличии' : `В наличии: ${Number(p.stock)} шт.`}
          </div>
          <span class="card-cta">${out ? 'Посмотреть' : 'Заказать'}</span>
        </div>
      </a>
    `;
  }).join('');
}

function matchPrice(productPrice, filterValue) {
  const price = Number(productPrice) || 0;

  if (!filterValue) return true;
  if (filterValue === '10000-20000') return price >= 10000 && price <= 20000;
  if (filterValue === '20000+') return price >= 20000;

  return true;
}

function apply() {
  let result = [...allProducts];

  if (filters.gender) {
    result = result.filter(p => p.gender === filters.gender);
  }

  if (filters.price) {
    result = result.filter(p => matchPrice(p.price, filters.price));
  }

  if (filters.inStock) {
    result = result.filter(p => Number(p.stock) > 0);
  }

  if (filters.q) {
    const q = filters.q.toLowerCase();
    result = result.filter(p =>
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.description || '').toLowerCase().includes(q)
    );
  }

  render(result);
}

async function load() {
  loading.style.display = 'block';

  const { data, error } = await supabaseClient
    .from('products')
    .select('id,name,gender,price,old_price,description,image_url,stock,created_at')
    .eq('is_active', true)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error) {
    loading.style.display = 'none';
    grid.innerHTML = '<p style="padding:32px;color:#aaa;text-align:center;">Ошибка загрузки. Обновите страницу.</p>';
    return;
  }

  allProducts = data || [];
  apply();
}

document.querySelectorAll('.f-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.f-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filters.gender = btn.dataset.g || '';
    apply();
  });
});

let searchTimer;
document.getElementById('search').addEventListener('input', e => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    filters.q = e.target.value.trim();
    apply();
  }, 250);
});

document.getElementById('price-sel').addEventListener('change', e => {
  filters.price = e.target.value;
  apply();
});

document.getElementById('in-stock').addEventListener('change', e => {
  filters.inStock = e.target.checked;
  apply();
});

load();
