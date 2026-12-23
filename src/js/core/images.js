// Fly photos. They travel inside the app (see src/data/fly-photos.json and scripts/fetch-photos.py),
// so they work offline and in viewers that block other sites. Each is unpacked when it nears the screen.
// Flies without a photo of their own pattern show a plate with the pattern name.

function makeFlyImg(key, name, type, height) {
  var ph = FLY_PHOTOS[key];
  if (!ph) return '<div class="fly-img-wrap" style="height:' + (height || 130) + 'px"><div class="fly-ph">' + ic('fly') + '<b>' + name + '</b></div></div>';
  var c = FLY_PHOTO_CREDITS[ph[0]];
  setTimeout(watchFlyPhotos, 0);
  return '<figure class="fly-photo"><img data-photo="' + ph[0] + '" alt="' + esc((ph[1] ? ph[1] + ', shown for ' : '') + name) + '" width="560" height="280"/>'
    + '<figcaption>' + (ph[1] ? '<b>' + esc(ph[1]) + '</b>' : '')
    + '<a href="' + esc(c[2]) + '" target="_blank" rel="noopener">Photo: ' + esc(c[0]) + ', ' + esc(c[1]) + '<span class="sr-only"> (cropped; opens Wikimedia Commons)</span></a></figcaption></figure>';
}

var _photoWatch = null;
function showFlyPhoto(img){ var id = img.getAttribute('data-photo'); if (id){ img.removeAttribute('data-photo'); img.src = imgURL(id); } }
function watchFlyPhotos(){
  var list = document.querySelectorAll('img[data-photo]:not([data-watched])');
  if (!_photoWatch && 'IntersectionObserver' in window) _photoWatch = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ _photoWatch.unobserve(e.target); showFlyPhoto(e.target); } });
  }, { rootMargin: '300px' });
  for (var i = 0; i < list.length; i++){ list[i].setAttribute('data-watched', ''); if (_photoWatch) _photoWatch.observe(list[i]); else showFlyPhoto(list[i]); }
}
