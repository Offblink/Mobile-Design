// toolbar：模式切换（浮动 / 停靠 / 垂直）+ Vibrant 配色 + toggle 选中态
var screen = document.getElementById('screen');
screen.dataset.mode = 'floating';

document.querySelectorAll('.chip[data-mode]').forEach(function (chip) {
  chip.addEventListener('click', function () {
    document.querySelectorAll('.chip[data-mode]').forEach(function (c) { c.classList.remove('on'); });
    chip.classList.add('on');
    screen.dataset.mode = chip.dataset.mode;
    // 切换用例后滚动回顶部，避免内容被遮
    document.querySelector('.content').scrollTop = 0;
  });
});

document.getElementById('vibrant').addEventListener('click', function () {
  var on = document.body.dataset.vibrant !== '1';
  document.body.dataset.vibrant = on ? '1' : '0';
  this.classList.toggle('on', on);
  ['tbFloating', 'tbDocked', 'tbVertical'].forEach(function (id) {
    document.getElementById(id).classList.toggle('vibrant', on);
  });
});

// toggle tonal：按下翻转 aria-pressed，形状从圆变方（选中态形变）
document.querySelectorAll('.ibtn.tonal').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('on', on);
  });
});
