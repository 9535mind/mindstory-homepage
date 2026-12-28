/* 첫 화면의 「수업 이야기」. 실린 글이 있을 때만 보인다. */
(function () {
  'use strict';
  var box = document.getElementById('class-stories');
  if (!box || !window.fetch) return;
  fetch('/stories/latest').then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
    if (!list.length) return;
    var ul = box.querySelector('ul');
    list.forEach(function (x) {
      var li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('strong');
      a.href = '/stories/' + encodeURIComponent(x.id);
      if (x.cover) {
        var img = document.createElement('img');
        img.src = '/stories/photo/' + encodeURIComponent(x.cover); img.alt = ''; img.loading = 'lazy';
        a.appendChild(img);
      }
      b.textContent = x.title;
      a.appendChild(b); li.appendChild(a); ul.appendChild(li);
    });
    box.hidden = false;
  }).catch(function () {});
})();
