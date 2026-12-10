/* Deuce Cellars — Where to Buy: search, filters, "near me", and a zoomable map.
   The map uses Leaflet (vendor/leaflet). Street map tiles come from OpenStreetMap; if they can't load,
   a plain outline of Oregon and Washington (js/map-shapes.js) stands in, so the map always works. */
(function () {
  var LOCS = (window.DEUCE_LOCATIONS || []).map(function (l, i) { l.i = i; return l; });
  var REGIONS = ['Portland', 'Portland suburbs & SW Washington', 'Willamette Valley', 'Oregon coast', 'Columbia Gorge', 'Central Oregon'];

  // Rough centre of each 3-digit ZIP area, used when a ZIP isn't on our list and online lookup isn't available
  var ZIP3 = {
    '970': [45.40, -122.75], '971': [45.25, -123.20], '972': [45.52, -122.67], '973': [44.94, -123.03],
    '974': [44.05, -123.09], '975': [42.33, -122.87], '976': [42.22, -121.78], '977': [44.06, -121.31],
    '978': [45.67, -118.79], '979': [44.03, -116.96], '980': [47.61, -122.33], '981': [47.61, -122.33],
    '982': [48.00, -122.20], '983': [47.25, -122.44], '984': [47.25, -122.44], '985': [47.04, -122.90],
    '986': [45.64, -122.60], '988': [47.42, -120.31], '989': [46.60, -120.51], '990': [47.66, -117.43],
    '991': [47.66, -117.43], '992': [47.66, -117.43], '993': [46.23, -119.10], '994': [46.42, -117.04]
  };

  var state = { q: '', cat: 'all', origin: null, originLabel: '', selected: null };
  var lastShown = [];
  var $ = function (id) { return document.getElementById(id); };
  var list = $('loc-list'), status = $('loc-status'), mapEl = $('loc-map');
  if (!list || !mapEl || !window.L) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' '); }
  function miles(a, b) {
    var R = 3958.8, toR = Math.PI / 180, dLat = (b[0] - a[0]) * toR, dLng = (b[1] - a[1]) * toR;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function fmtMiles(m) { return m < 0.1 ? 'Under 0.1 mi' : (m < 10 ? m.toFixed(1) : Math.round(m)) + ' mi'; }
  function directions(l) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(l.name + ', ' + l.street + ', ' + l.city + ', ' + l.state + ' ' + l.zip);
  }

  function tel(l) { return 'tel:+1' + l.phone.replace(/\D/g, ''); }

  // ---- Filtering ---------------------------------------------------------
  function visible() {
    var words = norm(state.q).split(/\s+/).filter(Boolean);
    var isZip = /^\d{5}$/.test(state.q.trim());
    return LOCS.filter(function (l) {
      if (state.cat !== 'all' && l.cat !== state.cat) return false;
      if (!words.length || isZip || state.origin) return true;
      var hay = norm([l.name, l.city, l.street, l.type, l.zip, l.region].join(' '));
      return words.every(function (w) { return hay.indexOf(w) > -1; });
    });
  }

  // ---- List --------------------------------------------------------------
  function card(l, dist) {
    return '<article class="loc' + (l.i === state.selected ? ' is-on' : '') + '" data-i="' + l.i + '" id="loc-' + l.i + '">' +
      '<div class="loc-head"><h3>' + esc(l.name) + '</h3>' +
      '<span class="loc-type loc-type--' + l.cat + '">' + esc(l.type) + '</span></div>' +
      '<p class="loc-addr">' + esc(l.street) + '<br>' + esc(l.city + ', ' + l.state + ' ' + l.zip) + '</p>' +
      '<div class="loc-foot"><a class="loc-phone" href="' + tel(l) + '">' + esc(l.phone) + '</a>' +
      (dist != null ? '<span class="loc-dist">' + fmtMiles(dist) + '</span>' : '') +
      '<a class="loc-dir" href="' + esc(directions(l)) + '" target="_blank" rel="noopener">Directions</a></div>' +
      '</article>';
  }

  function render() {
    var items = visible(), html = '';
    if (state.origin) {
      items = items.map(function (l) { return { l: l, d: miles(state.origin, [l.lat, l.lng]) }; })
        .sort(function (a, b) { return a.d - b.d; });
      html = items.map(function (x) { return card(x.l, x.d); }).join('');
      status.innerHTML = 'Nearest to ' + esc(state.originLabel) + ' · <button type="button" class="loc-clear">Show all</button>';
    } else {
      REGIONS.forEach(function (r) {
        var inR = items.filter(function (l) { return l.region === r; })
          .sort(function (a, b) { return (a.city + a.name).localeCompare(b.city + b.name); });
        if (!inR.length) return;
        html += '<h3 class="loc-region">' + esc(r) + ' <span>' + inR.length + '</span></h3>' + inR.map(function (l) { return card(l); }).join('');
      });
      var label = state.cat === 'store' ? 'Shops' : state.cat === 'restaurant' ? 'Restaurants and bars' : 'Locations';
      status.textContent = items.length ? label + (state.q ? ' matching “' + state.q + '”' : '') : '';
    }
    if (!items.length) {
      html = '<p class="loc-empty">No matches for “' + esc(state.q) + '”. Try a city name, a ZIP code, or ' +
        '<button type="button" class="loc-clear">show all locations</button>.</p>';
      status.textContent = '';
    }
    list.innerHTML = html;
    lastShown = items.map(function (x) { return x.l || x; });
    drawDots(lastShown);
  }

  // ---- Search ------------------------------------------------------------
  function geocodeZip(zip) {
    var mine = LOCS.filter(function (l) { return l.zip === zip; });
    var fallback = mine.length
      ? [mine.reduce(function (s, l) { return s + l.lat; }, 0) / mine.length, mine.reduce(function (s, l) { return s + l.lng; }, 0) / mine.length]
      : ZIP3[zip.slice(0, 3)] || null;
    // On the live site this asks OpenStreetMap for the ZIP's exact spot; if that isn't reachable, use the estimate
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 3500);
    return fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&postalcode=' + zip, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(timer); return j && j[0] ? [+j[0].lat, +j[0].lon] : fallback; })
      .catch(function () { clearTimeout(timer); return fallback; });
  }

  function search(q) {
    state.q = q.trim(); state.origin = null; state.selected = null;
    if (/^\d{5}$/.test(state.q)) {
      status.textContent = 'Finding ' + state.q + '…';
      geocodeZip(state.q).then(function (pt) {
        if (pt) { state.origin = pt; state.originLabel = 'ZIP ' + state.q; }
        else { status.textContent = 'We don’t recognize that ZIP. Try a city name instead.'; }
        render(); if (pt) fitTo(pt);
      });
      return;
    }
    render();
  }

  $('loc-form').addEventListener('submit', function (e) { e.preventDefault(); search($('loc-q').value); });
  $('loc-q').addEventListener('input', function () {
    var v = this.value.trim();
    if (!/^\d+$/.test(v)) search(v);         // filter as you type (ZIPs wait for Search)
  });

  document.querySelectorAll('[data-cat]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.cat = b.getAttribute('data-cat');
      document.querySelectorAll('[data-cat]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      render();
    });
  });

  $('loc-near').addEventListener('click', function () {
    if (!navigator.geolocation) { status.textContent = 'Your browser can’t share its location. Search by city or ZIP instead.'; return; }
    status.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(function (p) {
      state.q = ''; $('loc-q').value = '';
      state.origin = [p.coords.latitude, p.coords.longitude]; state.originLabel = 'your location';
      render(); fitTo(state.origin);
    }, function () {
      status.textContent = 'We couldn’t get your location. Search by city or ZIP instead.';
    }, { timeout: 9000, maximumAge: 600000 });
  });

  list.addEventListener('click', function (e) {
    if (e.target.closest('.loc-clear')) { state.q = ''; state.origin = null; $('loc-q').value = ''; render(); return; }
    if (e.target.closest('a')) return;
    var c = e.target.closest('.loc'); if (c) select(+c.getAttribute('data-i'), false);
  });
  status.addEventListener('click', function (e) {
    if (e.target.closest('.loc-clear')) { state.q = ''; state.origin = null; $('loc-q').value = ''; render(); }
  });
  list.addEventListener('mouseover', function (e) {
    var c = e.target.closest('.loc'); highlight(c ? +c.getAttribute('data-i') : null);
  });
  list.addEventListener('mouseleave', function () { highlight(null); });

  // ---- Map ---------------------------------------------------------------
  var PORTLAND = L.latLngBounds([45.25, -123.12], [45.68, -122.40]);
  // City names for the plain outline map (the street map has its own labels)
  var CITIES = [['Portland', 45.52, -122.68], ['Vancouver, WA', 45.64, -122.66], ['Salem', 44.94, -123.03], ['Eugene', 44.05, -123.09],
    ['Bend', 44.06, -121.31], ['Hood River', 45.71, -121.52], ['Cannon Beach', 45.89, -123.96], ['Pacific City', 45.20, -123.96],
    ['McMinnville', 45.21, -123.20]];

  // Whole zoom steps keep the street map crisp (half steps show faint seams between tiles)
  var map = L.map(mapEl, { scrollWheelZoom: false, minZoom: 5, maxZoom: 18 });
  map.attributionControl.setPrefix(false);

  var outline = L.layerGroup([
    L.geoJSON(window.DEUCE_MAP_SHAPES || null, {
      interactive: false,
      style: { color: '#7a1f2b', weight: 1.2, opacity: .7, fillColor: '#f8f2e4', fillOpacity: 1 }
    }),
    L.layerGroup(CITIES.map(function (c) {
      return L.marker([c[1], c[2]], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'map-city', html: '<span>' + esc(c[0]) + '</span>', iconSize: null })
      });
    }))
  ]).addTo(map);

  var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  });
  // Once the street map arrives, the plain outline steps aside
  tiles.once('tileload', function () { mapEl.classList.add('has-tiles'); map.removeLayer(outline); });
  tiles.addTo(map);

  // Every spot gets its own pin (no grouping): a wine glass for shops, a knife and fork for restaurants
  var dots = L.featureGroup().addTo(map);
  var GLYPH = {
    store: '<path d="M10.1 8.2h7.8c.3 3.9-1.3 6.3-3.9 6.3s-4.2-2.4-3.9-6.3z" fill="#fffdf8"/>' +
      '<path d="M14 14.5v4.4M11.3 19.2h5.4" stroke="#fffdf8" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
    restaurant: '<path d="M9.6 8v3.4c0 1.2.8 2 1.9 2s1.9-.8 1.9-2V8M11.5 8v11.6" stroke="#fffdf8" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
      '<path d="M17.4 19.6V8c1.8.8 2.6 3.3 2.4 6.6h-2.4" stroke="#fffdf8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="#fffdf8"/>'
  };
  function pin(l, on) {
    var w = on ? 34 : 26, h = Math.round(w * 36 / 28);
    return L.divIcon({
      className: 'map-pin map-pin--' + l.cat + (on ? ' is-on' : ''),
      html: '<svg viewBox="0 0 28 36" width="' + w + '" height="' + h + '" aria-hidden="true">' +
        '<path class="map-pin-body" d="M14 34.6S3.4 22.6 3.4 14a10.6 10.6 0 0 1 21.2 0c0 8.6-10.6 20.6-10.6 20.6z"/>' +
        GLYPH[l.cat] + '</svg>',
      iconSize: [w, h], iconAnchor: [w / 2, h - 1], popupAnchor: [0, -h + 4]
    });
  }
  function popup(l) {
    return '<strong class="pop-name">' + esc(l.name) + '</strong><span class="pop-type">' + esc(l.type) + '</span>' +
      esc(l.street) + '<br>' + esc(l.city + ', ' + l.state + ' ' + l.zip) +
      '<span class="pop-links"><a href="' + tel(l) + '">' + esc(l.phone) + '</a>' +
      '<a href="' + esc(directions(l)) + '" target="_blank" rel="noopener">Directions</a></span>';
  }

  var markers = {};
  LOCS.forEach(function (l) {
    var m = L.marker([l.lat, l.lng], { icon: pin(l, false), title: l.name + ' · ' + l.city, riseOnHover: true });
    m.bindPopup(popup(l), { maxWidth: 260, autoPanPadding: [24, 24] });
    m.on('click', function () { select(l.i, true); });
    markers[l.i] = m;
  });

  var here = null, firstFit = true;
  function drawDots(shown) {
    dots.clearLayers();
    shown.forEach(function (l) { dots.addLayer(markers[l.i]); });
    if (!state.origin && here) { map.removeLayer(here); here = null; }
    if (!state.origin) fitShown(shown);
  }
  function fitShown(shown) {
    if (!shown.length) return;
    map.fitBounds(L.latLngBounds(shown.map(function (l) { return [l.lat, l.lng]; })), {
      padding: [28, 28], maxZoom: 13, animate: !firstFit
    });
    firstFit = false;
    pressView(state.q || state.cat !== 'all' ? null : 'all');
  }
  function fitTo(pt) {
    if (here) map.removeLayer(here);
    here = L.circleMarker(pt, { radius: 8, color: '#fffdf8', weight: 3, fillColor: '#2f6f8f', fillOpacity: 1, interactive: false }).addTo(map);
    var near = lastShown.slice(0, 5).map(function (l) { return [l.lat, l.lng]; });
    map.fitBounds(L.latLngBounds(near.concat([pt])), { padding: [36, 36], maxZoom: 13 });
    pressView(null);
  }

  var hovered = null;
  function highlight(i) {
    var old = hovered != null && markers[hovered] && markers[hovered].getElement();
    if (old) old.classList.remove('is-hover');
    hovered = i;
    var el = i != null && markers[i] && markers[i].getElement();
    if (el) el.classList.add('is-hover');
  }
  function select(i, fromMap) {
    var prev = state.selected;
    state.selected = i;
    if (prev != null && prev !== i && markers[prev]) markers[prev].setIcon(pin(LOCS[prev], false)).setZIndexOffset(0);
    markers[i].setIcon(pin(LOCS[i], true)).setZIndexOffset(1000);
    list.querySelectorAll('.loc').forEach(function (c) { c.classList.toggle('is-on', +c.getAttribute('data-i') === i); });
    if (fromMap) {
      var c = document.getElementById('loc-' + i);
      if (c) {
        // keep the list panel scrolling inside itself on desktop
        if (list.scrollHeight > list.clientHeight + 4) list.scrollTo({ top: c.offsetTop - list.offsetTop - 12, behavior: 'smooth' });
        else c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      // On phones the map sits above the list, so bring it into view first
      if (window.matchMedia('(max-width: 900px)').matches) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Zoom in to street level on the spot, then open its details
      var ll = markers[i].getLatLng(), z = Math.max(map.getZoom(), 15);
      if (map.getZoom() === z && map.getBounds().pad(-0.2).contains(ll)) markers[i].openPopup();
      else { map.once('moveend', function () { markers[i].openPopup(); }); map.setView(ll, z); }
      pressView(null);
    }
  }

  // View buttons
  function pressView(v) {
    document.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-view') === v ? 'true' : 'false'); });
  }
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-view');
      if (v === 'portland') { map.fitBounds(PORTLAND, { padding: [12, 12] }); pressView('portland'); }
      else fitShown(lastShown);
    });
  });

  // Scroll-wheel zoom only once someone clicks into the map, so the page still scrolls past it
  map.on('click focus', function () { map.scrollWheelZoom.enable(); });
  map.on('mouseout blur', function () { map.scrollWheelZoom.disable(); });

  document.querySelectorAll('[data-loc-count]').forEach(function (n) { n.textContent = LOCS.length; });
  render();
})();
