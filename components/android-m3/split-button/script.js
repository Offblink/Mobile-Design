// split-button：尾部按钮开合菜单；主按钮只是「发送」的回执
var split = document.getElementById('split');
var trail = document.getElementById('trail');
var menu = document.getElementById('menu');
var lead = document.getElementById('lead');

function setOpen(open) {
  split.classList.toggle('open', open);
  menu.classList.toggle('open', open);
  trail.setAttribute('aria-expanded', String(open));
}

trail.addEventListener('click', function (e) {
  e.stopPropagation();
  setOpen(!split.classList.contains('open'));
});

// 点菜单项 → 关闭并回执
menu.addEventListener('click', function (e) {
  var item = e.target.closest('.split-item');
  if (!item) return;
  setOpen(false);
  lead.querySelector('span').textContent = item.textContent.trim();
  setTimeout(function () { lead.querySelector('span').textContent = '发送'; }, 1200);
});

// 点空白 / Esc 关闭
document.addEventListener('click', function (e) {
  if (!e.target.closest('#splitWrap')) setOpen(false);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') setOpen(false);
});
