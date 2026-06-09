const pId = new URLSearchParams(location.search).get('product');
const loading = document.getElementById('loading');
const content = document.getElementById('co-content');

let product = null;
let qty = 1;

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

function validPhone(p) {
  return /^(\+?7|8)\d{10}$/.test(p.replace(/[\s\-()]/g, ''));
}

function showErr(msg) {
  const el = document.getElementById('co-error');
  if (el) {
    el.textContent = msg;
    el.style.display = 'block';
  }
}

function hideErr() {
  const el = document.getElementById('co-error');
  if (el) el.style.display = 'none';
}

function updateTotal() {
  const totalEl = document.getElementById('co-total-val');
  const qtyEl = document.getElementById('qty-num');

  if (totalEl && product) totalEl.textContent = fmt(Number(product.price) * qty);
  if (qtyEl) qtyEl.textContent = qty;
}

function buildForm() {
  const image = esc(product.image_url || ph());
  const out = Number(product.stock) <= 0;
  const safeName = esc(product.name);
  const gender = esc(GL[product.gender] || product.gender || '');
  const id = encodeURIComponent(product.id);

  if (out) {
    content.innerHTML = `
      <div style="text-align:center;padding:48px 16px;">
        <p style="color:#aaa;margin-bottom:20px;">К сожалению, эта модель уже распродана.</p>
        <a href="index.html" class="btn-order" style="display:inline-block;width:auto;padding:14px 28px;">
          Выбрать другую модель
        </a>
      </div>
    `;
    content.style.display = 'block';
    return;
  }

  content.innerHTML = `
    <a href="product.html?id=${id}" class="back-link">← Назад к товару</a>

    <div class="checkout-wrap">
      <div class="co-product">
        <img src="${image}" alt="${safeName}" onerror="this.src='${ph()}'">
        <div>
          <div class="co-pname">${safeName}</div>
          <div class="co-pgender">${gender}</div>
          <div class="co-pprice">${fmt(product.price)} / шт.</div>
          <div class="co-pstock">В наличии: ${Number(product.stock)} шт.</div>
        </div>
      </div>

      <div class="co-form">
        <div class="co-title">Оформление заказа</div>

        <div class="fg">
          <label for="co-name">ФИО *</label>
          <input id="co-name" type="text" placeholder="Иванов Иван Иванович" autocomplete="name" maxlength="120">
          <span class="ferr" id="err-name"></span>
        </div>

        <div class="fg">
          <label for="co-phone">Телефон *</label>
          <input id="co-phone" type="tel" placeholder="+7 777 123 45 67" autocomplete="tel" maxlength="30">
          <span class="ferr" id="err-phone"></span>
        </div>

        <div class="fg">
          <label for="co-addr">Адрес *</label>
          <input id="co-addr" type="text" placeholder="г. Астана, ул. Примерная, д. 1" maxlength="250">
          <span class="ferr" id="err-addr"></span>
        </div>

        <div class="fg">
          <label>Количество *</label>
          <div class="qty-row">
            <button class="qty-btn" id="qty-minus" type="button">−</button>
            <span class="qty-num" id="qty-num">1</span>
            <button class="qty-btn" id="qty-plus" type="button">+</button>
            <span class="qty-max">макс. ${Number(product.stock)} шт.</span>
          </div>
        </div>

        <div class="fg">
          <label for="co-comment">Комментарий</label>
          <textarea id="co-comment" placeholder="Удобное время звонка, пожелания..." maxlength="500"></textarea>
        </div>

        <div class="co-total">
          <span>Итого:</span>
          <span id="co-total-val">${fmt(product.price)}</span>
        </div>

        <div class="co-paynote">💳 Оплата на месте или при получении — предоплата не нужна</div>
        <div class="co-error" id="co-error"></div>
        <button class="btn-order" id="submit-btn" type="button">Оформить заказ</button>
      </div>
    </div>
  `;

  content.style.display = 'block';

  document.getElementById('qty-minus').addEventListener('click', () => {
    if (qty > 1) {
      qty--;
      updateTotal();
    }
  });

  document.getElementById('qty-plus').addEventListener('click', () => {
    if (qty < Number(product.stock)) {
      qty++;
      updateTotal();
    }
  });

  document.getElementById('submit-btn').addEventListener('click', submit);
}

async function submit() {
  const nameEl = document.getElementById('co-name');
  const phoneEl = document.getElementById('co-phone');
  const addrEl = document.getElementById('co-addr');
  const btn = document.getElementById('submit-btn');

  ['err-name', 'err-phone', 'err-addr'].forEach(id => {
    document.getElementById(id).textContent = '';
  });

  [nameEl, phoneEl, addrEl].forEach(el => el.classList.remove('err'));
  hideErr();

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const address = addrEl.value.trim();
  const comment = document.getElementById('co-comment').value.trim();

  let ok = true;

  if (!name) {
    document.getElementById('err-name').textContent = 'Укажите ФИО';
    nameEl.classList.add('err');
    ok = false;
  }

  if (!phone) {
    document.getElementById('err-phone').textContent = 'Укажите номер телефона';
    phoneEl.classList.add('err');
    ok = false;
  } else if (!validPhone(phone)) {
    document.getElementById('err-phone').textContent = 'Неверный формат номера';
    phoneEl.classList.add('err');
    ok = false;
  }

  if (!address) {
    document.getElementById('err-addr').textContent = 'Укажите адрес';
    addrEl.classList.add('err');
    ok = false;
  }

  if (!ok) return;

  btn.disabled = true;
  btn.textContent = 'Оформляем...';

  const { data, error } = await supabaseClient.rpc('create_order', {
    p_product_id: product.id,
    p_quantity: qty,
    p_customer_name: name,
    p_phone: phone,
    p_address: address,
    p_comment: comment || null
  });

  btn.disabled = false;
  btn.textContent = 'Оформить заказ';

  if (error) {
    showErr('Ошибка соединения. Попробуйте ещё раз.');
    return;
  }

  if (data && data.success) {
    location.href = `success.html?order=${encodeURIComponent(data.order_number)}`;
    return;
  }

  if (data && data.error === 'out_of_stock') {
    showErr('К сожалению, эта модель уже распродана. Выберите другую.');
  } else if (data && data.error === 'insufficient_stock') {
    showErr(`Осталось ${Number(data.available) || 0} шт. Уменьшите количество.`);
    if (Number(data.available) > 0 && qty > Number(data.available)) {
      qty = Number(data.available);
      updateTotal();
    }
  } else {
    showErr('Произошла ошибка. Попробуйте ещё раз.');
  }
}

async function load() {
  if (!pId) {
    location.href = 'index.html';
    return;
  }

  const { data, error } = await supabaseClient
    .from('products')
    .select('id,name,gender,price,description,image_url,stock')
    .eq('id', pId)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .single();

  loading.style.display = 'none';

  if (error || !data) {
    content.innerHTML = '<p style="text-align:center;padding:48px;color:#aaa;">Товар не найден.</p>';
    content.style.display = 'block';
    return;
  }

  product = data;
  buildForm();
}

load();
