async function checkAuth() {
  return requireAdmin('login.html');
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  location.href = 'login.html';
});

let orders = [];
let curFilter = '';

const LABELS = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  delivered: 'Доставлен',
  cancelled: 'Отменён'
};

const BADGE_CLASS = {
  new: 'b-new',
  confirmed: 'b-confirm',
  delivered: 'b-deliver',
  cancelled: 'b-cancel'
};

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function fmt(n) {
  return new Intl.NumberFormat('ru-KZ').format(Number(n) || 0) + ' ₸';
}

function fmtDate(dt) {
  return new Date(dt).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function phoneHref(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

function renderStats(all) {
  document.getElementById('sn-new').textContent = all.filter(o => o.status === 'new').length;
  document.getElementById('sn-conf').textContent = all.filter(o => o.status === 'confirmed').length;
  document.getElementById('sn-del').textContent = all.filter(o => o.status === 'delivered').length;

  const revenue = all
    .filter(o => o.status === 'delivered' || o.status === 'confirmed')
    .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

  document.getElementById('sn-rev').textContent = fmt(revenue);
}

async function loadOrders() {
  document.getElementById('loading').style.display = 'block';
  document.getElementById('orders-list').innerHTML = '';

  let q = supabaseClient
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false });

  if (curFilter) q = q.eq('status', curFilter);

  const { data, error } = await q;
  document.getElementById('loading').style.display = 'none';

  if (error) {
    document.getElementById('orders-list').innerHTML =
      `<p style="padding:24px;color:#aaa;text-align:center;">Ошибка загрузки: ${esc(error.message)}</p>`;
    return;
  }

  const { data: allOrders, error: statError } = await supabaseClient
    .from('orders')
    .select('status,total_amount');

  if (!statError) renderStats(allOrders || []);

  orders = data || [];
  renderOrders();
}

function renderOrders() {
  const container = document.getElementById('orders-list');

  if (!orders.length) {
    container.innerHTML = '<p style="padding:40px;text-align:center;color:#aaa;">Заказов нет</p>';
    return;
  }

  container.innerHTML = orders.map(o => {
    const items = o.order_items || [];
    const status = o.status || 'new';
    const badgeClass = BADGE_CLASS[status] || 'b-new';
    const label = LABELS[status] || esc(status);

    const itemsHtml = items.length
      ? `<div class="oi-list">
          ${items.map(it => {
            const image = esc(it.image_snapshot || '');
            const name = esc(it.product_name_snapshot || 'Товар');
            const quantity = Number(it.quantity) || 0;
            const price = Number(it.product_price_snapshot) || 0;

            return `
              <div class="oi-row">
                <img class="oi-img" src="${image}" alt="" onerror="this.src='';this.style.background='#eee'">
                <div>
                  <div style="font-weight:600;font-size:14px;">${name}</div>
                  <div style="font-size:12px;color:#aaa;">${quantity} шт. × ${fmt(price)}</div>
                </div>
                <span class="oi-price">${fmt(price * quantity)}</span>
              </div>
            `;
          }).join('')}
        </div>`
      : '<p style="color:#aaa;font-size:14px;">Позиции не найдены</p>';

    const actions = [];

    if (o.status === 'new') {
      actions.push(`
        <button class="btn btn-green btn-sm" onclick="changeStatus('${esc(o.id)}', 'confirmed')">
          ✓ Подтвердить
        </button>`);
      actions.push(`
        <button class="btn btn-red btn-sm" onclick="doCancel('${esc(o.id)}')">
          ✕ Отменить
        </button>`);
    }

    if (o.status === 'confirmed') {
      actions.push(`
        <button class="btn btn-blue btn-sm" onclick="changeStatus('${esc(o.id)}', 'delivered')">
          ✓ Доставлен
        </button>`);
      actions.push(`
        <button class="btn btn-red btn-sm" onclick="doCancel('${esc(o.id)}')">
          ✕ Отменить
        </button>`);
    }

    actions.push(`
      <button class="btn btn-danger-outline btn-sm" onclick="deleteOrder('${esc(o.id)}', '${esc(o.status)}')">
        🗑 Удалить
      </button>`);

    const phone = esc(o.phone);
    const phoneLink = esc(phoneHref(o.phone));

    return `
      <div class="order-card">
        <div class="oc-head">
          <div>
            <span style="font-weight:700;font-size:15px;">${esc(o.order_number)}</span>
            <span style="color:#aaa;font-size:13px;margin-left:8px;">${fmtDate(o.created_at)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="badge ${badgeClass}">${label}</span>
            <span style="font-weight:700;">${fmt(o.total_amount)}</span>
          </div>
        </div>

        <div class="oc-body">
          <div class="info-box">
            <div><b>ФИО:</b> ${esc(o.customer_name)}</div>
            <div><b>Телефон:</b> <a href="tel:${phoneLink}">${phone}</a></div>
            <div><b>Адрес:</b> ${esc(o.address)}</div>
            ${o.comment ? `<div><b>Комментарий:</b> ${esc(o.comment)}</div>` : ''}
          </div>

          ${itemsHtml}

          ${actions.length ? `<div class="oc-actions">${actions.join('')}</div>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function changeStatus(id, status) {
  const { data, error } = await supabaseClient.rpc('set_order_status', {
    p_order_id: id,
    p_status: status
  });

  if (error) {
    alert('Ошибка: ' + error.message);
    return;
  }

  if (data && data.success === false) {
    alert('Ошибка: ' + data.error);
    return;
  }

  loadOrders();
}

async function doCancel(id) {
  if (!confirm('Отменить заказ? Товар вернётся на склад.')) return;

  const { data, error } = await supabaseClient.rpc('cancel_order', {
    p_order_id: id
  });

  if (error) {
    alert('Ошибка: ' + error.message);
    return;
  }

  if (data && data.success === false) {
    alert('Ошибка: ' + data.error);
    return;
  }

  loadOrders();
}

async function deleteOrder(id, status) {
  let message = 'Удалить заказ из базы? Запись исчезнет из админки и таблицы orders.';

  if (status === 'new' || status === 'confirmed') {
    message = 'Удалить активный заказ? Товар вернётся на склад, а запись будет удалена из базы.';
  }

  if (status === 'delivered') {
    message = 'Удалить доставленный заказ? Товар НЕ вернётся на склад, а заказ исчезнет из базы.';
  }

  if (!confirm(message)) return;
  if (!confirm('Точно удалить? Это действие нельзя отменить.')) return;

  const { data, error } = await supabaseClient.rpc('delete_order', {
    p_order_id: id
  });

  if (error) {
    alert('Ошибка удаления: ' + error.message);
    return;
  }

  if (data && data.success === false) {
    alert('Ошибка удаления: ' + data.error);
    return;
  }

  loadOrders();
}

document.querySelectorAll('.sf-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sf-btn').forEach(b => b.classList.remove('on'));
    btn.classList.add('on');
    curFilter = btn.dataset.s || '';
    loadOrders();
  });
});

checkAuth().then(ok => {
  if (ok) {
    document.getElementById('main-content').style.display = 'block';
    loadOrders();
  }
});
