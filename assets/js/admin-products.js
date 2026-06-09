async function checkAuth() {
  return requireAdmin('login.html');
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  location.href = 'login.html';
});

let products = [];
let editId = null;
let newFile = null;

const GL = { men: 'Мужские', women: 'Женские', unisex: 'Унисекс' };
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function fmt(n) {
  return new Intl.NumberFormat('ru-KZ').format(Number(n) || 0) + ' ₸';
}

function resetSaveButton() {
  const btn = document.getElementById('msave');
  btn.disabled = false;
  btn.textContent = 'Сохранить';
}

async function loadProducts() {
  const { data, error } = await supabaseClient
    .from('products')
    .select('*')
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  if (error) {
    document.getElementById('tbody').innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:32px;color:#aaa;">
          Ошибка загрузки товаров: ${esc(error.message)}
        </td>
      </tr>`;
    return;
  }

  products = data || [];
  renderTable();
}

function renderTable() {
  const tbody = document.getElementById('tbody');

  if (!products.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:40px;color:#aaa;">
          Товаров нет. Нажмите «+ Добавить товар».
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = products.map(p => {
    const id = esc(p.id);
    const image = esc(p.image_url || '');
    const name = esc(p.name);
    const desc = esc(p.description || '');
    const shortDesc = desc.length > 55 ? desc.substring(0, 55) + '…' : desc;
    const gender = esc(GL[p.gender] || p.gender || '');
    const stock = Number(p.stock) || 0;

    return `
      <tr>
        <td>
          <img class="thumb" src="${image}" alt="" style="background:${image ? '' : '#eee'}" onerror="this.src='';this.style.background='#eee'">
        </td>

        <td>
          <div style="font-weight:600;">${name}</div>
          <div style="font-size:12px;color:#aaa;margin-top:2px;">${shortDesc}</div>
        </td>

        <td>${gender}</td>

        <td>
          <div style="font-weight:600;">${fmt(p.price)}</div>
          ${Number(p.old_price) > 0 ? `<div style="font-size:12px;color:#aaa;text-decoration:line-through;">${fmt(p.old_price)}</div>` : ''}
        </td>

        <td>
          ${stock <= 0 ? '<span class="badge b-out">0</span>' : `<span class="badge b-stock">${stock}</span>`}
        </td>

        <td>
          ${p.is_active ? '<span class="badge b-active">Видимый</span>' : '<span class="badge b-hidden">Скрыт</span>'}
        </td>

        <td>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm" onclick="openEdit('${id}')">Изменить</button>
            <button class="btn btn-sm ${p.is_active ? 'btn-outline' : 'btn-green'}" onclick="toggleActive('${id}', ${!p.is_active})">
              ${p.is_active ? 'Скрыть' : 'Показать'}
            </button>
            <button class="btn btn-red btn-sm" onclick="softDeleteProduct('${id}')">Удалить</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openModal(title) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  resetForm();
}

function resetForm() {
  editId = null;
  newFile = null;

  document.getElementById('p-name').value = '';
  document.getElementById('p-gender').value = '';
  document.getElementById('p-stock').value = '';
  document.getElementById('p-price').value = '';
  document.getElementById('p-oldprice').value = '';
  document.getElementById('p-desc').value = '';
  document.getElementById('photo-url').value = '';
  document.getElementById('photo-input').value = '';

  document.getElementById('photo-preview').style.display = 'none';
  document.getElementById('photo-hint').style.display = '';
  resetSaveButton();
}

function fillForm(p) {
  document.getElementById('p-name').value = p.name || '';
  document.getElementById('p-gender').value = p.gender || '';
  document.getElementById('p-stock').value = p.stock ?? '';
  document.getElementById('p-price').value = p.price || '';
  document.getElementById('p-oldprice').value = p.old_price || '';
  document.getElementById('p-desc').value = p.description || '';
  document.getElementById('photo-url').value = p.image_url || '';

  const prev = document.getElementById('photo-preview');
  const hint = document.getElementById('photo-hint');

  if (p.image_url) {
    prev.src = p.image_url;
    prev.style.display = 'block';
    hint.style.display = 'none';
  } else {
    prev.style.display = 'none';
    hint.style.display = '';
  }
}

document.getElementById('add-btn').addEventListener('click', () => {
  resetForm();
  openModal('Добавить товар');
});

function openEdit(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  editId = id;
  fillForm(p);
  openModal('Редактировать товар');
}

document.getElementById('mclose').addEventListener('click', closeModal);
document.getElementById('mcancel').addEventListener('click', closeModal);

document.getElementById('modal').addEventListener('click', e => {
  if (e.target === document.getElementById('modal')) closeModal();
});

document.getElementById('photo-area').addEventListener('click', () => {
  document.getElementById('photo-input').click();
});

document.getElementById('photo-input').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Можно загружать только изображения.');
    e.target.value = '';
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    alert('Фото слишком большое. Максимум 5 МБ.');
    e.target.value = '';
    return;
  }

  newFile = file;

  const prev = document.getElementById('photo-preview');
  const hint = document.getElementById('photo-hint');

  prev.src = URL.createObjectURL(file);
  prev.style.display = 'block';
  hint.style.display = 'none';
});

document.getElementById('msave').addEventListener('click', save);

async function save() {
  const name = document.getElementById('p-name').value.trim();
  const gender = document.getElementById('p-gender').value;
  const stockRaw = document.getElementById('p-stock').value;
  const priceRaw = document.getElementById('p-price').value;
  const oldRaw = document.getElementById('p-oldprice').value;
  const desc = document.getElementById('p-desc').value.trim();
  let imageUrl = document.getElementById('photo-url').value;

  const stock = Number.parseInt(stockRaw, 10);
  const price = Number.parseFloat(priceRaw);
  const oldPrice = oldRaw ? Number.parseFloat(oldRaw) : null;

  if (!name) {
    alert('Введите название товара');
    return;
  }

  if (!['men', 'women', 'unisex'].includes(gender)) {
    alert('Выберите пол');
    return;
  }

  if (!Number.isInteger(stock) || stock < 0) {
    alert('Количество должно быть целым числом от 0 и выше');
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    alert('Цена должна быть больше 0');
    return;
  }

  if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= 0)) {
    alert('Старая цена должна быть больше 0 или оставьте поле пустым');
    return;
  }

  const btn = document.getElementById('msave');
  btn.disabled = true;
  btn.textContent = 'Сохраняем...';

  if (newFile) {
    const ext = (newFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const fileId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    const path = `${fileId}.${ext}`;

    const { error: upErr } = await supabaseClient.storage
      .from('product-images')
      .upload(path, newFile, {
        cacheControl: '3600',
        upsert: false
      });

    if (upErr) {
      alert('Ошибка загрузки фото: ' + upErr.message);
      resetSaveButton();
      return;
    }

    const { data: urlData } = supabaseClient.storage
      .from('product-images')
      .getPublicUrl(path);

    imageUrl = urlData.publicUrl;
  }

  const payload = {
    name,
    gender,
    stock,
    price,
    old_price: oldPrice,
    description: desc || null,
    image_url: imageUrl || null
  };

  let error;

  if (editId) {
    ({ error } = await supabaseClient
      .from('products')
      .update(payload)
      .eq('id', editId));
  } else {
    ({ error } = await supabaseClient
      .from('products')
      .insert({ ...payload, is_active: true, is_deleted: false }));
  }

  resetSaveButton();

  if (error) {
    alert('Ошибка сохранения: ' + error.message);
    return;
  }

  closeModal();
  loadProducts();
}

async function toggleActive(id, val) {
  const { error } = await supabaseClient
    .from('products')
    .update({ is_active: val })
    .eq('id', id);

  if (!error) loadProducts();
  else alert('Ошибка: ' + error.message);
}

async function softDeleteProduct(id) {
  if (!confirm('Удалить товар из каталога? Это мягкое удаление: старые заказы не сломаются.')) {
    return;
  }

  const { error } = await supabaseClient
    .from('products')
    .update({ is_deleted: true, is_active: false })
    .eq('id', id);

  if (!error) loadProducts();
  else alert('Ошибка удаления: ' + error.message);
}

checkAuth().then(ok => {
  if (ok) {
    document.getElementById('main-content').style.display = 'block';
    loadProducts();
  }
});
