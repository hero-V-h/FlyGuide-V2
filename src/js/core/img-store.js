// Image store. The build puts every image (map imagery, region photos) in an inert
// <script type="text/plain" data-img="id"> block after the app script, so the JavaScript
// engine never parses it. imgURL(id) turns a block into a Blob URL the first time the
// image is needed and drops the base64 text, so the page holds each image once, as bytes.
var IMG_URLS = {};
function imgURL(id){
  if (IMG_URLS[id]) return IMG_URLS[id];
  var el = document.querySelector('script[data-img="' + id + '"]');
  if (!el) return '';
  var b64 = el.textContent, mime = el.getAttribute('data-mime') || 'image/webp', url;
  try {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  } catch(e) { url = 'data:' + mime + ';base64,' + b64; }   // very old browsers: fall back to a data URL
  el.parentNode.removeChild(el);
  IMG_URLS[id] = url;
  return url;
}
// An object whose properties read through the store: imgStore({dullstroom:'hero-dullstroom'}).dullstroom → URL
function imgStore(map){
  var o = {};
  Object.keys(map).forEach(function(k){ Object.defineProperty(o, k, { enumerable: true, get: function(){ return imgURL(map[k]); } }); });
  return o;
}
