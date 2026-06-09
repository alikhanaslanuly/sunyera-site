const num = new URLSearchParams(location.search).get('order');
if (num) {
  document.getElementById('order-num').textContent = num;
} else {
  location.href = 'index.html';
}