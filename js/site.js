/* Deuce Cellars — page behaviour: age check, menu, and the wine cards built from wines.js */
(function () {
  var D = window.DEUCE || { wines: [], verticals: [] };

  function byYear(y) {
    for (var i = 0; i < D.wines.length; i++) if (D.wines[i].year === +y) return D.wines[i];
    return null;
  }
  function money(n) { return n == null ? '' : '$' + n; }
  function priceTag(item) {
    if (item.price) return '<span class="price">' + money(item.price) + '</span>';
    return '<span class="price price--soon">' + (item.status === 'coming' ? 'Coming soon' : 'Ask for price') + '</span>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function mailto(subject, body) {
    return 'mailto:' + D.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function wineName(w) { return w.year + ' Reserve Syrah'; }

  // One button per wine, depending on purchaseMode and whether a Square link exists.
  function buyButton(item, isVertical) {
    var label = isVertical ? item.name + ' (' + item.years.join(', ') + ')' : wineName(item);
    if (!isVertical && item.status === 'coming') {
      return '<a class="btn btn-ghost" href="' + esc(mailto('Notify me: ' + label,
        "Hi Deuce Cellars,\n\nPlease let me know when the " + label + " is released.\n\nName:\n")) +
        '" data-notify="' + esc(label) + '">Notify me</a>';
    }
    if (D.purchaseMode === 'square' && item.squareLink) {
      return '<a class="btn" href="' + esc(item.squareLink) + '" target="_blank" rel="noopener">Buy now</a>';
    }
    var body = "Hi Deuce Cellars,\n\nI'd like to order:\n" + label + (item.price ? ' — ' + money(item.price) : '') +
      '\nQuantity: 1\n\nShip to (city, state) or pickup:\nName:\nPhone:\n\nThank you!';
    return '<a class="btn" href="' + esc(mailto('Order: ' + label, body)) + '" data-order="' + esc(label) + '"' +
      (item.price ? ' data-price="' + item.price + '"' : '') + (item.limit ? ' data-limit="1"' : '') +
      (isVertical ? ' data-set=""' : '') + '>Order</a>';
  }

  // Bottle pictures have a large twin named *-lg.webp that opens on tap
  function largeImage(src) { return src.replace(/\.webp$/, '-lg.webp'); }
  // Tapping a bottle opens a close-up of its label (images/bottles/label-YYYY.webp)
  function labelImage(src) { return src.replace('/bottle-', '/label-'); }

  function tile(w) {
    var chip = '<span class="tile-chip">' + w.year + '</span>';
    // The vintage, set large and faint behind the bottle like a printed plate number
    var big = '<span class="tile-vintage" aria-hidden="true">' + w.year + '</span>';
    // Medals sit on the bottle like the stickers on a real one; awards without a medal picture show as a tag
    var list = w.awards || [];
    // An award with a published review links straight to it
    var award = list.length ? '<span class="tile-awards">' + list.map(function (a) {
      // A medal picture, a small round seal (for awards without artwork), or a plain tag
      var round = a.medal || a.seal;
      var badge = a.medal
        ? '<img class="tile-medal" src="' + esc(a.medal) + '" alt="' + esc(a.name + ', ' + a.source) + '" width="500" height="500" loading="lazy">'
        : a.seal
          ? '<span class="tile-seal" role="img" aria-label="' + esc(a.name + ', ' + a.source) + '"><span class="tile-seal-num">' + esc(a.seal[0]) +
            '</span><span class="tile-seal-sub">' + esc(a.seal[1] || '') + '</span></span>'
          : esc(a.name) + (a.link ? ' <span aria-hidden="true">\u2197</span>' : '');
      if (a.link) {
        return '<a class="' + (round ? 'tile-medal-link' : 'tile-award tile-award--link') + '" href="' + esc(a.link) +
          '" target="_blank" rel="noopener" title="' + esc(a.name + ' \u00b7 ' + a.source) + '">' + badge + '</a>';
      }
      return round ? badge : '<span class="tile-award">' + badge + '</span>';
    }).join('') + '</span>' : '';
    if (w.image && w.image.indexOf('/bottles/') > -1) {
      return '<div class="tile-holder"><button type="button" class="tile tile--bottle" data-zoom="' + esc(labelImage(w.image)) +
        '" data-caption="' + esc(wineName(w) + ' · ' + w.region) + '" aria-label="See the ' + esc(wineName(w)) + ' label up close">' +
        chip + big + '<span class="glass">' +
        '<img src="' + esc(w.image) + '" alt="' + esc(wineName(w)) + ' bottle" loading="lazy"></span></button>' + award + '</div>';
    }
    if (w.image) {
      return '<div class="tile">' + chip + award +
        '<img src="' + esc(w.image) + '" alt="' + esc(wineName(w)) + ' label" loading="lazy"></div>';
    }
    // No label photo on file for this vintage yet: a typeset card in the label's colours.
    return '<div class="tile tile--type">' + chip + award +
      '<div class="tile-frame"><img class="tile-logo" src="images/logo.webp" alt="" loading="lazy">' +
      '<span class="tile-year">' + w.year + '</span><span class="tile-sub">Reserve Syrah</span>' +
      '<span class="tile-region">' + esc(w.region) + '</span></div></div>';
  }

  function card(w, full) {
    var meta = [w.region, w.cases ? w.cases + ' cases' : ''].filter(Boolean).join(' · ');
    return '<article class="wine-card" id="v' + w.year + '">' + tile(w) +
      '<div class="wine-card__body">' +
      '<h3 class="wine-name">' + esc(wineName(w)) + '</h3>' +
      '<p class="wine-meta">' + esc(meta) + '</p>' +
      (w.awards || []).map(function (a) {
        var text = esc(a.name + ' · ' + a.source);
        return '<p class="wine-award">' + (a.link ? '<a href="' + esc(a.link) + '" target="_blank" rel="noopener">' + text + '</a>' : text) + '</p>';
      }).join('') +
      (full && w.note ? '<p class="wine-note">' + esc(w.note) + '</p>' : '') +
      (w.limit ? '<p class="wine-limit">' + esc(w.limit) + '</p>' : '') +
      '<div class="wine-buy">' + priceTag(w) + buyButton(w) + '</div>' +
      '</div></article>';
  }

  // A set costs what its bottles add up to, so it follows any bottle price change.
  // If a bottle in the set has no price yet, the set shows "Ask for price".
  function setPrice(v) {
    var total = 0;
    for (var i = 0; i < v.years.length; i++) {
      var w = byYear(v.years[i]);
      if (!w || !w.price) return null;
      total += w.price;
    }
    return total;
  }

  function verticalCard(v) {
    v.price = setPrice(v);
    // A lineup of the actual bottles in the set, each labelled with its year
    var bottles = v.years.map(function (y) {
      var w = byYear(y);
      return '<figure class="vt-bottle"><img src="' + esc(w && w.image ? w.image : '') + '" alt="' + y + ' Reserve Syrah bottle" loading="lazy">' +
        '<figcaption>' + y + '</figcaption></figure>';
    }).join('');
    return '<article class="vertical-card">' +
      '<div class="vt-tile vt-tile--' + v.years.length + '"><div class="vt-lineup">' + bottles + '</div>' +
      '<span class="vt-count">' + v.years.length + ' bottles</span></div>' +
      '<div class="wine-card__body"><h3 class="wine-name">' + esc(v.name) + '</h3>' +
      '<p class="wine-meta">' + esc(v.years.join(' · ')) + '</p>' +
      '<p class="wine-note">' + esc(v.note) + '</p>' +
      (v.limit ? '<p class="wine-limit">' + esc(v.limit) + '</p>' : '') +
      '<div class="wine-buy">' + priceTag(v) + buyButton(v, true) + '</div>' +
      '</div></article>';
  }

  function renderWines() {
    document.querySelectorAll('[data-wines]').forEach(function (el) {
      var list;
      if (el.getAttribute('data-years')) {
        list = el.getAttribute('data-years').split(',').map(byYear).filter(Boolean);
      } else {
        var status = el.getAttribute('data-wines');
        list = D.wines.filter(function (w) { return w.status === status; });
      }
      var full = el.hasAttribute('data-full');
      el.innerHTML = list.map(function (w) { return card(w, full); }).join('');
    });
    document.querySelectorAll('[data-verticals]').forEach(function (el) {
      el.innerHTML = D.verticals.map(verticalCard).join('');
    });
    // Single fields, e.g. <span data-wine="2019" data-field="price">
    document.querySelectorAll('[data-wine][data-field]').forEach(function (el) {
      var w = byYear(el.getAttribute('data-wine'));
      if (!w) return;
      var f = el.getAttribute('data-field');
      if (f === 'buy') el.innerHTML = buyButton(w);
      else if (f === 'price') el.textContent = money(w.price);
      else if (f === 'cases') el.textContent = w.cases ? w.cases + ' cases' : '';
      else el.textContent = w[f] || '';
    });
    document.querySelectorAll('[data-purchase-note]').forEach(function (el) {
      el.textContent = D.purchaseMode === 'square'
        ? 'The current release can be purchased through our secure Square checkout. To reserve library vintages and verticals, tap Reserve and we will reply by email to confirm availability. You must be 21 or older to purchase.'
        : 'To buy, tap Order or call ' + D.phone + '. We confirm availability by email or phone and take payment, then ship to you or set up a pickup. We ship to any state where it is legal to ship wine, and an adult 21 or older must sign for the delivery.';
    });
    document.querySelectorAll('[data-email]').forEach(function (el) {
      el.textContent = D.email;
      if (el.tagName === 'A') el.href = 'mailto:' + D.email;
    });
  }

  function nav() {
    var header = document.querySelector('.site-header');
    var toggle = document.querySelector('.nav-toggle');
    if (toggle && header) {
      toggle.addEventListener('click', function () {
        var open = header.classList.toggle('nav-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('no-scroll', open);
      });
      // Close the menu when a link inside it is tapped (e.g. Contact on the same page)
      document.querySelectorAll('.site-nav a').forEach(function (a) {
        a.addEventListener('click', function () {
          header.classList.remove('nav-open');
          toggle.setAttribute('aria-expanded', 'false');
          document.body.classList.remove('no-scroll');
        });
      });
    }
    var here = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
    });
    var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    document.querySelectorAll('[data-year-now]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  // Hero video: plays as soon as the page opens, with a pause button
  function heroVideo() {
    var v = document.querySelector('.hero-video'), b = document.querySelector('.video-toggle');
    if (!v || !b) return;
    var pausedByVisitor = false;
    function show(paused) {
      b.setAttribute('aria-pressed', paused ? 'true' : 'false');
      b.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    }
    // Cover photo: stays up while the video loads (and while a phone holds autoplay), then fades into the
    // footage once it is playing, at least 1.2 seconds after the page opens so it is seen.
    var cover = document.querySelector('.hero-cover');
    if (cover) {
      var lift = function () {
        setTimeout(function () {
          cover.classList.add('is-off');
          setTimeout(function () { if (cover.parentNode) cover.parentNode.removeChild(cover); }, 1600);
        }, Math.max(0, 1200 - performance.now()));
      };
      if (!v.paused && v.readyState > 2) lift(); else v.addEventListener('playing', lift, { once: true });
    }
    function play() {
      v.muted = true;
      var p = v.play();
      if (p && p.then) p.then(function () { show(false); }, function () { show(true); });
    }
    play();
    // Phones in battery-saver mode block autoplay; start it on the first tap or scroll instead
    var kick = function () { if (v.paused && !pausedByVisitor) play(); };
    ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, kick, { once: true, passive: true });
    });
    v.addEventListener('playing', function () { show(false); });

    // Scene captions: a short line under the footage that changes with each scene.
    // The times (seconds into the video) and lines live in data-scenes on the video.
    var cap = document.querySelector('.hero-scene span'), scenes = [];
    try { scenes = JSON.parse(v.getAttribute('data-scenes') || '[]'); } catch (e) { scenes = []; }

    // Scene counter in the corner ("02 — 05"), with a hairline that fills as the film plays
    var countNow = document.querySelector('.hero-count-now'), countAll = document.querySelector('.hero-count-all'),
        bar = document.querySelector('.hero-count b'), lines = [];
    scenes.forEach(function (s) { if (lines.indexOf(s[1]) < 0) lines.push(s[1]); });
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    if (countAll && lines.length) countAll.textContent = two(lines.length);
    var count = function () {
      if (!countNow || !scenes.length) return;
      var t = v.currentTime, line = scenes[0][1];
      scenes.forEach(function (s) { if (t >= s[0]) line = s[1]; });
      var n = two(lines.indexOf(line) + 1);
      if (countNow.textContent !== n) countNow.textContent = n;
    };
    var fillRaf = 0;
    var fill = function () {
      fillRaf = 0;
      if (bar && v.duration) bar.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration).toFixed(4) + ')';
      if (!v.paused) fillRaf = requestAnimationFrame(fill);
    };
    v.addEventListener('timeupdate', count);
    v.addEventListener('playing', function () { if (!fillRaf) fillRaf = requestAnimationFrame(fill); });
    v.addEventListener('seeked', function () { count(); fill(); });
    if (cap && scenes.length) {
      var current = cap.textContent, swap = 0;
      var pick = function () {
        if (cover && cover.parentNode && !cover.classList.contains('is-off')) return;   // keep the cover's line until it fades
        var t = v.currentTime, line = scenes[0][1];
        scenes.forEach(function (s) { if (t >= s[0]) line = s[1]; });
        if (line === current) return;
        current = line;
        clearTimeout(swap);
        cap.parentNode.classList.add('is-out');
        swap = setTimeout(function () { cap.textContent = line; cap.parentNode.classList.remove('is-out'); }, 400);
      };
      v.addEventListener('timeupdate', pick);
      v.addEventListener('seeked', pick);
    }
    b.addEventListener('click', function () {
      if (v.paused) { pausedByVisitor = false; play(); }
      else { pausedByVisitor = true; v.pause(); show(true); }
    });
  }

  // Tap a bottle to see it large, with the label readable
  function lightbox() {
    var box = null, lastFocus = null;
    function close() {
      if (!box) return;
      box.remove(); box = null;
      document.body.classList.remove('no-scroll');
      if (lastFocus) lastFocus.focus();
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-zoom]');
      if (!t) return;
      lastFocus = t;
      box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', t.getAttribute('data-caption'));
      box.innerHTML = '<figure><img src="' + esc(t.getAttribute('data-zoom')) + '" alt="' + esc(t.getAttribute('data-caption')) + '">' +
        '<figcaption>' + esc(t.getAttribute('data-caption')) + '</figcaption></figure>' +
        '<button type="button" class="lightbox-close" aria-label="Close">×</button>';
      box.addEventListener('click', function (ev) { if (ev.target === box || ev.target.closest('.lightbox-close')) close(); });
      document.body.appendChild(box);
      document.body.classList.add('no-scroll');
      box.querySelector('.lightbox-close').focus();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  // Around the world: photos drift edge to edge. Hover to stop them, drag or swipe
  // to push them, tap one to see it larger.
  function drift() {
    // Visitors who ask for less motion get a slower drift; everyone gets the pause button
    var pace = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : 1;

    document.querySelectorAll('[data-drift]').forEach(function (box) {
      var toggle = box.querySelector('.drift-toggle');
      var paused = false, hovering = false, started = false, raf = 0, last = 0;

      var rows = [].map.call(box.querySelectorAll('.drift-row'), function (el) {
        var track = el.querySelector('.drift-track');
        return {
          el: el, track: track, items: [].slice.call(track.children),
          speed: +el.getAttribute('data-speed') || 30, dir: -1, x: 0, v: 0, w: 0,
          press: null, dragging: false, justDragged: false, lastSl: 0, userT: 0
        };
      });

      // Repeat the photos so there is always another set waiting off-screen
      function fill(r) {
        var copies = Math.round(r.track.children.length / r.items.length);
        r.w = r.track.getBoundingClientRect().width / copies;
        if (!r.w) return;
        var need = Math.ceil(r.el.clientWidth / r.w) + 3;
        for (; copies < need; copies++) {
          r.items.forEach(function (item) {
            var c = item.cloneNode(true), img = c.querySelector('img');
            c.setAttribute('aria-hidden', 'true');
            img.alt = '';
            img.loading = 'eager';
            r.track.appendChild(c);
          });
        }
      }

      // Each row is a real sideways-scrolling box, so a trackpad swipe or Shift + wheel scrolls
      // it like any other page element (and the browser doesn't read the swipe as Back/Forward).
      // The drift moves the same scroll position; a small transform keeps it smooth between pixels.
      function place(r) {
        if (!r.w) return;
        r.x = ((r.x % r.w) + r.w) % r.w - 2 * r.w;
        var pos = -r.x;
        r.el.scrollLeft = Math.floor(pos);
        r.lastSl = r.el.scrollLeft;
        r.track.style.transform = 'translate3d(' + (r.lastSl - pos).toFixed(2) + 'px,0,0)';
      }

      // The visitor scrolled the row themselves: follow it, and hold the drift for a moment
      function took(r, now) {
        var d = r.el.scrollLeft - r.lastSl;
        if (!r.w || r.dragging || Math.abs(d) < 0.01) return false;
        r.x -= d;
        r.v = 0;
        r.dir = d > 0 ? -1 : 1;
        r.userT = now;
        place(r);
        return true;
      }

      function frame(now) {
        var dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
        last = now;
        rows.forEach(function (r) {
          if (r.dragging || took(r, now) || now - r.userT < 300) return;
          var cruise = paused || hovering ? 0 : r.speed * pace * r.dir;
          // Ease towards the cruising speed, so starts and pushes glide. Hovering settles
          // quickly, but a row that has just been pushed still gets to glide first.
          var ease = hovering && Math.abs(r.v) < 80 ? 7 : 1.5;
          r.v += (cruise - r.v) * (1 - Math.exp(-dt * ease));
          r.x += r.v * dt;
          place(r);
        });
        raf = requestAnimationFrame(frame);
      }

      function run(on) {
        if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
        if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
      }

      function show() {
        if (!toggle) return;
        toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
        toggle.setAttribute('aria-label', paused ? 'Play photos' : 'Pause photos');
      }

      rows.forEach(function (r) {
        r.el.addEventListener('pointerdown', function (e) {
          if (e.button) return;
          r.press = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, lastT: e.timeStamp, vel: 0, moved: false };
        });
        r.el.addEventListener('pointermove', function (e) {
          var p = r.press;
          if (!p || e.pointerId !== p.id) return;
          if (!p.moved) {
            if (Math.abs(e.clientX - p.startX) < 6) return;
            p.moved = true;
            r.dragging = true;
            r.el.setPointerCapture(e.pointerId);
            r.el.classList.add('is-dragging');
          }
          var step = e.clientX - p.lastX, ms = Math.max(e.timeStamp - p.lastT, 1);
          r.x += step;
          place(r);
          p.vel = 0.7 * (step / ms * 1000) + 0.3 * p.vel;
          p.lastX = e.clientX;
          p.lastT = e.timeStamp;
        });
        function release(e) {
          var p = r.press;
          if (!p || e.pointerId !== p.id) return;
          r.press = null;
          if (!p.moved) return;
          r.dragging = false;
          r.el.classList.remove('is-dragging');
          // Let go while moving and the row glides on, then keeps drifting that way
          r.v = e.timeStamp - p.lastT > 100 ? 0 : Math.max(-2600, Math.min(2600, p.vel));
          if (Math.abs(r.v) > 60) r.dir = r.v > 0 ? 1 : -1;
          r.justDragged = true;
          setTimeout(function () { r.justDragged = false; }, 60);
        }
        r.el.addEventListener('pointerup', release);
        r.el.addEventListener('pointercancel', release);
        // A drag shouldn't count as tapping a photo
        r.el.addEventListener('click', function (e) {
          if (r.justDragged) { e.stopPropagation(); e.preventDefault(); }
        }, true);
        r.el.addEventListener('dragstart', function (e) { e.preventDefault(); });
        r.el.addEventListener('scroll', function () { took(r, performance.now()); }, { passive: true });
      });

      box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
      box.addEventListener('pointerleave', function () { hovering = false; });
      box.addEventListener('keydown', function (e) {
        var push = e.key === 'ArrowRight' ? -900 : e.key === 'ArrowLeft' ? 900 : 0;
        if (!push || e.target !== box) return;
        e.preventDefault();
        rows.forEach(function (r) { r.v += push; });
      });
      if (toggle) toggle.addEventListener('click', function () { paused = !paused; show(); });
      window.addEventListener('resize', function () { if (started) rows.forEach(fill); }, { passive: true });

      // Only move while on screen, and load the photos just before they're needed
      function nearScreen(on) {
        if (on && !started) {
          started = true;
          box.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
          rows.forEach(fill);
        }
        run(on);
      }
      box.classList.add('is-live');
      show();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (seen) {
          nearScreen(seen[seen.length - 1].isIntersecting);
        }, { rootMargin: '400px 0px' }).observe(box);
      } else {
        nearScreen(true);
      }
    });
  }

  // Photos drift slowly as the page scrolls, like a camera moving across a print.
  // Each photo moves its own way, and the movement trails the scroll a little so it feels physical.
  function camera() {
    var gentle = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var amp = gentle ? 0.35 : 1;
    var ways = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    var shots = [];
    document.querySelectorAll('.page-hero > img, .bigword > img, .split-media img, .release-stage > img.bg, .tile--photo > img').forEach(function (img, i) {
      if (img.closest('.split-media') && !img.parentNode.classList.contains('cam')) {
        var cam = document.createElement('div');
        cam.className = 'cam';
        img.parentNode.insertBefore(cam, img);
        cam.appendChild(img);
      }
      img.classList.add('is-cam');
      shots.push({ img: img, box: img.parentNode, way: ways[i % ways.length], now: null, seen: false, soft: !!img.closest('.page-hero') });
    });
    if (!shots.length) return;

    // -1 when the photo is leaving the top of the screen, 1 when it is coming in at the bottom
    function where(s) {
      var r = s.box.getBoundingClientRect(), half = window.innerHeight / 2;
      return Math.max(-1, Math.min(1, (r.top + r.height / 2 - half) / (half + r.height / 2)));
    }
    function place(s) {
      // Page banners move half as far and are barely enlarged, so the big photo stays sharp
      var k = s.soft ? 0.45 : 1;
      var shift = 3 * amp * k * s.now;
      var zoom = (s.soft ? 1.035 : 1.09) + 0.04 * amp * k * (1 - s.now) / 2;
      s.img.style.transform = 'translate3d(' + (s.way[0] * shift).toFixed(3) + '%,' + (s.way[1] * shift).toFixed(3) + '%,0) scale(' + zoom.toFixed(4) + ')';
    }
    var raf = 0;
    function frame() {
      raf = 0;
      var moving = false;
      shots.forEach(function (s) {
        if (!s.seen) return;
        var to = where(s);
        if (s.now === null) s.now = to;
        s.now += (to - s.now) * 0.1;
        if (Math.abs(to - s.now) > 0.0005) moving = true;
        else s.now = to;
        place(s);
      });
      if (moving) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (seen) {
        seen.forEach(function (e) {
          var s = shots.filter(function (x) { return x.box === e.target; })[0];
          if (s) s.seen = e.isIntersecting;
        });
        wake();
      }, { rootMargin: '120px 0px' });
      shots.forEach(function (s) { io.observe(s.box); });
    } else {
      shots.forEach(function (s) { s.seen = true; });
    }
    shots.forEach(function (s) { s.now = where(s); place(s); });
    wake();
  }

  // Headlines, photos and cards rise gently into place the first time they come on screen
  function reveal() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var sel = [
      '.page-hero .wrap > *', 'main .section .eyebrow', 'main .section .h2', 'main .section .caps-heading',
      'main .section .release-name', 'main .section-head > div > p', 'main .section .lede', '.section-head > .btn',
      '.release-stage', '.facts', '.buy-row', '.award', '.wine-card', '.vertical-card', '.split-media', '.stat-row',
      '.method > div', '.timeline li', '.contact-grid > div', '.quote', '.list-form', '.signup--cork .cork'
    ].join(',');
    var els = [].slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.lightbox, .age-gate, .rv'); });
    var io = new IntersectionObserver(function (seen) {
      seen.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) {
      // Cards in a row follow one another, a beat apart
      var i = 0, s = el.previousElementSibling;
      while (s) { if (s.classList.contains('rv')) i++; s = s.previousElementSibling; }
      el.style.setProperty('--rv-i', i % 4);
      el.classList.add('rv');
      io.observe(el);
    });
  }

  // Story page: a line runs down the timeline as you read through the years
  function timeline() {
    var list = document.querySelector('.timeline');
    if (!list) return;
    var raf = 0;
    function update() {
      raf = 0;
      var r = list.getBoundingClientRect();
      var read = (window.innerHeight * 0.7 - r.top) / r.height;
      list.style.setProperty('--read', Math.max(0, Math.min(1, read)).toFixed(4));
    }
    function wake() { if (!raf) raf = requestAnimationFrame(update); }
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake, { passive: true });
    update();
  }

  // The Deuce list: name and email go to the sign-up sheet, which adds them to the list,
  // emails hello@deucecellars.com and sends the new member a confirmation.
  // Until the sheet is connected (listSignup is empty), the form opens an email to us instead.
  function deuceList() {
    document.querySelectorAll('[data-list-form]').forEach(function (form) {
      var status = form.querySelector('.list-status');
      var button = form.querySelector('button');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.reportValidity()) return;
        if (form.elements.website.value) return;              // a bot filled the hidden field
        var name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
        function byEmail() {
          location.href = mailto('Add me to the Deuce list',
            "Hi Deuce Cellars,\n\nPlease add me to the Deuce list.\n\nName: " + name + "\nEmail: " + email + "\n");
          status.textContent = 'Your email app should open with your details filled in. Send it and we’ll add you to the list.';
        }
        if (!D.listSignup) { byEmail(); return; }
        button.disabled = true;
        status.textContent = 'Adding you to the list…';
        var body = new URLSearchParams({ name: name, email: email, page: location.pathname.split('/').pop() || 'index.html' });
        fetch(D.listSignup, { method: 'POST', mode: 'no-cors', body: body }).then(function () {
          form.classList.add('is-done');
          status.textContent = 'You’re on the Deuce list. We’ve sent a confirmation to ' + email + '.';
        }, function () {
          button.disabled = false;
          byEmail();
        });
      });
    });
  }

  // Order and Notify me open a short form on the page, so nobody needs an email app.
  // Answers go to Netlify Forms, which emails them to hello@deucecellars.com (Reply goes
  // straight to the customer). Netlify only keeps fields listed in the hidden forms named
  // "order" and "notify" at the bottom of wines.html: add any new field there too.
  // If sending fails, the form stays filled in and says to call or email instead.
  function orderForm() {
    var sheet = null, lastFocus = null;

    function close() {
      if (!sheet) return;
      sheet.remove(); sheet = null;
      document.body.classList.remove('no-scroll');
      if (lastFocus) lastFocus.focus();
    }
    function options(max) {
      for (var i = 1, o = ''; i <= max; i++) o += '<option value="' + i + '">' + i + '</option>';
      return o;
    }
    function trap() { return '<input class="list-trap" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">'; }
    function fail(status, button) {
      button.disabled = false;
      status.innerHTML = 'Sorry, that didn’t go through. Please try again, or call <a href="tel:' + esc(D.phone.replace(/[^\d+]/g, '')) +
        '">' + esc(D.phone) + '</a> or email <a href="mailto:' + esc(D.email) + '">' + esc(D.email) + '</a>.';
    }

    function open(t) {
      var notify = t.hasAttribute('data-notify');
      var item = t.getAttribute(notify ? 'data-notify' : 'data-order');
      var price = +t.getAttribute('data-price') || 0, one = t.hasAttribute('data-limit');
      var unit = t.hasAttribute('data-set') ? 'set' : 'bottle';
      lastFocus = t;
      sheet = document.createElement('div');
      sheet.className = 'order-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.setAttribute('aria-labelledby', 'order-title');
      var head = '<button type="button" class="order-close" aria-label="Close">×</button>' +
        '<p class="order-kicker">' + (notify ? 'Notify me' : 'Order') + '</p>' +
        '<h2 id="order-title" class="order-title">' + esc(item) + '</h2>';
      var body = notify
        ? '<p class="order-lede">Leave your email and we’ll let you know when it’s released.</p>' +
          '<label class="order-field"><span>Your name</span><input name="name" type="text" autocomplete="name"></label>' +
          '<label class="order-field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>' +
          trap() + '<button class="btn order-send" type="submit">Notify me</button>'
        : (price ? '<p class="order-lede">' + money(price) + ' a ' + unit + '</p>' : '') +
          '<div class="order-qty">' +
            (one
              ? '<p class="order-one">1 ' + unit + ' <span>(limit one per guest)</span></p><input type="hidden" name="quantity" value="1">'
              : '<label class="order-field order-field--qty"><span>' + (unit === 'set' ? 'Sets' : 'Bottles') + '</span>' +
                '<select name="quantity">' + options(12) + '</select></label>') +
            (price ? '<p class="order-total" aria-live="polite"></p>' : '') +
          '</div>' +
          '<label class="order-field"><span>Your name</span><input name="name" type="text" autocomplete="name" required></label>' +
          '<label class="order-field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>' +
          '<label class="order-field"><span>Phone <em>(optional)</em></span><input name="phone" type="tel" autocomplete="tel"></label>' +
          '<fieldset class="order-choice"><legend>Delivery</legend>' +
            '<label><input type="radio" name="delivery" value="Ship it to me" checked> Ship it to me</label>' +
            '<label><input type="radio" name="delivery" value="I’ll pick it up"> I’ll pick it up</label></fieldset>' +
          '<label class="order-field order-address"><span>Shipping address</span>' +
            '<textarea name="address" rows="3" autocomplete="street-address" placeholder="Street, city, state, ZIP" required></textarea></label>' +
          '<label class="order-field"><span>Anything else? <em>(optional)</em></span>' +
            '<textarea name="notes" rows="2" placeholder="More wines, a gift note, a question"></textarea></label>' +
          '<label class="order-check"><input type="checkbox" name="age" value="21 or older" required> I’m 21 or older</label>' +
          trap() + '<button class="btn order-send" type="submit">Send order</button>' +
          '<p class="order-fine"></p>';
      sheet.innerHTML = '<form class="order-card" novalidate>' + head + body +
        '<p class="order-status" role="status" aria-live="polite"></p></form>';
      document.body.appendChild(sheet);
      document.body.classList.add('no-scroll');

      var form = sheet.querySelector('form'), status = sheet.querySelector('.order-status'), button = sheet.querySelector('.order-send');
      var total = sheet.querySelector('.order-total'), address = sheet.querySelector('.order-address');
      var fine = sheet.querySelector('.order-fine');
      function qty() { return form.elements.quantity ? +form.elements.quantity.value || 1 : 1; }
      function shipping() { return !!form.elements.delivery && form.elements.delivery.value === 'Ship it to me'; }
      // Shipping isn't priced on the site: the total says "+ shipping" and the cost is sent when the order is confirmed
      function sum() {
        if (total) total.innerHTML = 'Total <b>' + money(price * qty()) + '</b>' +
          (shipping() ? ' <span class="order-plus">+ shipping</span>' : '');
      }
      function ship() {
        if (!address) return;
        var on = shipping();
        address.hidden = !on;
        form.elements.address.required = on;
        fine.textContent = on
          ? 'Nothing is charged now. Shipping is extra: we’ll email or call with the shipping cost, confirm your order and take payment, then ship it.'
          : 'Nothing is charged now. We’ll email or call to confirm, take payment and set up your pickup.';
      }
      sum(); ship();
      form.addEventListener('change', function () { sum(); ship(); });
      sheet.querySelector('.order-close').addEventListener('click', close);
      sheet.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        var f = [].filter.call(sheet.querySelectorAll('button, input, select, textarea, a[href]'), function (el) {
          return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
        });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        status.textContent = '';
        if (!form.reportValidity()) return;
        if (form.elements.website.value) return;                  // a bot filled the hidden field
        var el = form.elements, name = el.name.value.trim();
        var data = { 'form-name': notify ? 'notify' : 'order', wine: item, name: name, email: el.email.value.trim(),
          page: location.pathname.split('/').pop() || 'index.html' };
        if (notify) {
          data.subject = 'Notify me: ' + item;
        } else {
          var n = qty(), line = n + ' × ' + item;
          data.subject = 'Order: ' + line + ' from ' + name;
          data.quantity = n;
          data.price = price ? money(price) : 'Ask for price';
          data.total = price ? money(price * n) + (shipping() ? ' + shipping' : '') : '';
          data.phone = el.phone.value.trim();
          data.delivery = el.delivery.value;
          data.address = el.delivery.value === 'Ship it to me' ? el.address.value.trim() : '';
          data.notes = el.notes.value.trim();
          data.age = el.age.checked ? '21 or older' : '';
        }
        button.disabled = true;
        status.textContent = 'Sending…';
        fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(data).toString()
        }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          var first = esc(name.split(' ')[0]);
          form.innerHTML = head +
            '<div class="order-done"><p class="order-thanks">' + (notify ? 'Thank you' + (first ? ', ' + first : '') + '.' : 'Thank you, ' + first + '.') + '</p>' +
            (notify
              ? '<p>We’ll email ' + esc(data.email) + ' when the ' + esc(item) + ' is released.</p>'
              : '<p>Your order for <b>' + esc(line) + '</b>' + (data.total ? ' (' + data.total + ')' : '') + ' is in.</p>' +
                (data.delivery === 'Ship it to me'
                  ? '<p>We’ll email or call you soon with the shipping cost, then confirm, take payment and ship it to you.</p>'
                  : '<p>We’ll email or call you soon to confirm, take payment and set up your pickup.</p>')) +
            '<button type="button" class="btn btn-ghost order-ok">Close</button></div>';
          form.querySelector('.order-close').addEventListener('click', close);
          form.querySelector('.order-ok').addEventListener('click', close);
          form.querySelector('.order-ok').focus();
        }).catch(function () { fail(status, button); });
      });

      var first = sheet.querySelector(notify ? 'input[name="name"]' : 'select, input[name="name"]');
      (first || sheet.querySelector('.order-close')).focus();
    }

    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-order], [data-notify]');
      if (!t) return;
      e.preventDefault();
      if (!sheet) open(t);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function ageGate() {
    var ok = false;
    try { ok = localStorage.getItem('deuce-21') === 'yes'; } catch (e) {}
    if (ok) return;
    var gate = document.createElement('div');
    gate.className = 'age-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'age-title');
    gate.innerHTML = '<div class="age-card"><img src="images/logo.webp" alt="Deuce Cellars" class="age-logo">' +
      '<h2 id="age-title">Welcome</h2><p class="age-copy">Please confirm you are 21 or older to enter.</p>' +
      '<div class="age-actions"><button class="btn" data-age="yes">I am 21 or older</button>' +
      '<button class="btn btn-ghost" data-age="no">I am under 21</button></div></div>';
    document.body.appendChild(gate);
    document.body.classList.add('no-scroll');
    gate.querySelector('[data-age="yes"]').focus();
    gate.addEventListener('click', function (e) {
      var b = e.target.closest('[data-age]');
      if (!b) return;
      if (b.getAttribute('data-age') === 'yes') {
        try { localStorage.setItem('deuce-21', 'yes'); } catch (err) {}
        gate.remove();
        document.body.classList.remove('no-scroll');
      } else {
        gate.querySelector('.age-copy').textContent = 'Sorry — you must be of legal drinking age to visit this site.';
        gate.querySelector('.age-actions').remove();
      }
    });
  }

  // "Why Deuce" on the home page: the number of places to find Deuce, counted from js/locations.js
  function locCount() {
    if (!window.DEUCE_LOCATIONS) return;
    document.querySelectorAll('[data-loc-count]').forEach(function (el) { el.textContent = window.DEUCE_LOCATIONS.length; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderWines();
    locCount();
    nav();
    heroVideo();
    lightbox();
    orderForm();
    drift();
    camera();
    reveal();
    timeline();
    deuceList();
    ageGate();
    // The wine cards are added after the page loads, so re-do any #section jump once they're in
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  });
})();
