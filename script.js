// ===== Shopify connection =====
// The live store stays on Shopify; this site is the storefront.
const SHOP_URL = 'https://tornadocrackfiller.myshopify.com'; // Storefront API calls
// Links shoppers click go straight to the store's primary domain (the myshopify address redirects there).
const SHOP_PUBLIC_URL = 'https://shop.tornadocrackfiller.com';

// When Shopify's web components load, swap the fallback links for live add-to-cart buttons.
if (window.customElements) {
  customElements.whenDefined('shopify-store').then(() => {
    document.documentElement.classList.add('wc-ready');
  });
}

function bumpCartIcon() {
  const btn = document.querySelector('.cart-btn');
  if (!btn) return;
  btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
}

window.addToCart = function (event) {
  const cart = document.getElementById('cart');
  cart.addLine(event).showModal();
  bumpCartIcon();
};

window.openCart = function () {
  const cart = document.getElementById('cart');
  if (document.documentElement.classList.contains('wc-ready') && cart && cart.showModal) {
    cart.showModal();
  } else {
    window.location.href = SHOP_PUBLIC_URL + '/cart';
  }
};

// Fallback buy links + policy links point at the Shopify store
document.querySelectorAll('.fallback-buy').forEach(a => { a.href = SHOP_PUBLIC_URL + '/products/' + a.dataset.handle; });
document.querySelectorAll('.shop-link').forEach(a => { a.href = SHOP_PUBLIC_URL + a.dataset.path; });

// ===== Mobile menu =====
const menuBtn = document.querySelector('.menu-btn');
const mobileNav = document.getElementById('mobile-nav');
if (menuBtn && mobileNav) {
  menuBtn.addEventListener('click', () => {
    const open = mobileNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    mobileNav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));
}

// ===== Video loader =====
// Each video has a local copy (assets/) and a backup copy hosted on the client's Shopify store.
// If the local file is missing or won't play, the backup is used automatically.
const SHOPIFY_VIDEO = 'https://cdn.shopify.com/videos/c/vp/';
const SHOPIFY_POSTER = 'https://cdn.shopify.com/s/files/1/0969/1748/7902/files/preview_images/';
const VIDEO_BACKUPS = {
  'assets/video-tornado.mp4': { id: '015c2a9b730d40c2ae55c21b761686cc', v: '93824980' },
  'assets/video-gator.mp4':   { id: 'f074229df8a34b56b4361a95027b4755', v: '93824981' },
  'assets/video-mix.mp4':     { id: '83ae9a4d4f794f48a378e43c00b5ab76', v: '95227918' }
};
function videoSources(src, poster) {
  const list = [{ src: src, poster: poster }];
  const b = VIDEO_BACKUPS[src];
  if (b) list.push({
    src: SHOPIFY_VIDEO + b.id + '/' + b.id + '.HD-720p-4.5Mbps-' + b.v + '.mp4',
    poster: SHOPIFY_POSTER + b.id + '.thumbnail.0000000000_600x.jpg'
  });
  return list;
}
function loadVideo(video, src, poster) {
  const list = videoSources(src, poster);
  let i = 0;
  const token = String(Math.random());
  video.dataset.token = token;
  video.dataset.src = src;
  video.classList.remove('video-failed');
  const tryNext = () => {
    if (video.dataset.token !== token) return;
    if (i >= list.length) { video.classList.add('video-failed'); return; }
    const s = list[i++];
    video.poster = s.poster;
    video.src = s.src;
    video.load();
    video.play().catch(() => {});
  };
  video.onerror = () => { console.warn('Video source failed, trying backup:', video.currentSrc || video.src); tryNext(); };
  tryNext();
}

// ===== Product gallery: photos + product video =====
document.querySelectorAll('[data-gallery]').forEach(g => {
  const main = g.querySelector('.main-img');
  let vid = null;
  const stopVideo = () => { if (vid) { vid.pause(); vid.remove(); vid = null; } main.hidden = false; };
  g.querySelectorAll('.thumbs button').forEach(b => {
    b.addEventListener('click', () => {
      g.querySelectorAll('.thumbs button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      if (b.dataset.video) {
        stopVideo();
        vid = document.createElement('video');
        vid.className = 'main-video';
        vid.controls = true; vid.playsInline = true; vid.muted = true;
        vid.setAttribute('playsinline', ''); vid.setAttribute('muted', '');
        main.hidden = true;
        main.after(vid);
        loadVideo(vid, b.dataset.video, b.dataset.poster);
      } else {
        stopVideo();
        main.style.opacity = 0;
        setTimeout(() => { main.src = b.dataset.src; main.style.opacity = 1; }, 150);
      }
    });
  });
});

// ===== "What are you fixing?" finder + product demo videos =====
const DEMOS = {
  cracks: {
    video: 'assets/video-tornado.mp4', poster: 'assets/video-tornado-poster.jpg',
    eyebrow: 'For single cracks', title: 'Tornado Crackfiller',
    text: 'Watch it pour straight from the jug into real driveway cracks and level off flush with the asphalt.',
    shop: '/asphalt#single-cracks',
    points: ['Ready to pour, no mixing', 'Matte finish that blends in', '1-gallon jug or 5-gallon bucket']
  },
  gator: {
    video: 'assets/video-gator.mp4', poster: 'assets/video-gator-poster.jpg',
    eyebrow: 'For alligator cracking', title: 'Gator-Nado Crackfiller',
    text: 'See the sand-reinforced formula spread across a webbed, broken-up section and lock it back together.',
    shop: '/asphalt#alligator-cracking',
    points: ['Sand built into the formula', 'Spread with a squeegee or trowel', 'Covers whole damaged areas']
  },
  concrete: {
    video: 'assets/video-mix.mp4', poster: 'assets/video-mix-poster.jpg',
    eyebrow: 'For damaged concrete', title: 'Mix Master Concrete Repair',
    text: 'Watch the two-part mortar get mixed and troweled into a cracked concrete slab.',
    shop: '/concrete',
    points: ['Strong adhesion to concrete', 'Feather edge up to 1", or 4" extended', 'Small, medium and large kits']
  }
};
if (document.getElementById('demo-panel')) {
const tabs = document.querySelectorAll('button.finder-tab');
const cards = document.querySelectorAll('.cat-shop .product-card');
const panel = document.getElementById('demo-panel');
const demoVideo = document.getElementById('demo-video');
function closeDemo() { demoVideo.pause(); panel.hidden = true; }
function openDemo(key) {
  const d = DEMOS[key];
  if (!d) { closeDemo(); return; }
  document.getElementById('demo-eyebrow').textContent = d.eyebrow;
  document.getElementById('demo-title').textContent = d.title;
  document.getElementById('demo-text').textContent = d.text;
  document.getElementById('demo-points').innerHTML = d.points.map(p => '<li>' + p + '</li>').join('');
  // "Shop This Product": jump within the page when the product is here, otherwise go to its category page
  let shopHref = d.shop || '#product-grid';
  const hash = shopHref.split('#')[1];
  if (hash && document.getElementById(hash)) shopHref = '#' + hash;
  document.getElementById('demo-shop').setAttribute('href', shopHref);
  panel.hidden = false;
  if (demoVideo.dataset.src !== d.video) {
    loadVideo(demoVideo, d.video, d.poster);
  } else {
    demoVideo.currentTime = 0;
    demoVideo.play().catch(() => {});
  }
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
tabs.forEach(t => t.addEventListener('click', () => {
  tabs.forEach(x => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
  t.classList.add('active'); t.setAttribute('aria-selected', 'true');
  const f = t.dataset.filter;
  cards.forEach(c => c.classList.toggle('dim', f !== 'all' && c.dataset.cat !== f));
  openDemo(f);
}));
document.getElementById('demo-close').addEventListener('click', () => {
  closeDemo();
  tabs.forEach(x => { const all = x.dataset.filter === 'all'; x.classList.toggle('active', all); x.setAttribute('aria-selected', all); });
  cards.forEach(c => c.classList.remove('dim'));
});
document.getElementById('demo-shop').addEventListener('click', e => {
  demoVideo.pause();
  const href = e.currentTarget.getAttribute('href') || '';
  if (href.charAt(0) !== '#') return; // another page: follow the link
  e.preventDefault();
  const first = document.querySelector('.cat-shop .product-card:not(.dim)');
  (first || document.getElementById(href.slice(1)) || document.getElementById('product-grid')).scrollIntoView({ behavior: 'smooth', block: 'center' });
});
}

// ===== Before / after slider =====
document.querySelectorAll('.ba-slider').forEach(s => {
  const input = s.querySelector('input');
  input.addEventListener('input', () => s.style.setProperty('--pos', input.value + '%'));
});

// ===== Sticky mobile buy bar (shows after hero, hides at shop, the contact form and footer) =====
const sticky = document.querySelector('.sticky-buy');
const hero = document.querySelector('.hero');
const shop = document.getElementById('shop');
if (sticky && hero && shop && 'IntersectionObserver' in window) {
  let heroVisible = true;
  const hideAt = new Set();
  const update = () => sticky.classList.toggle('show', !heroVisible && !hideAt.size);
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; update(); }).observe(hero);
  [shop, document.getElementById('contractors'), document.querySelector('.site-footer')].forEach(el => {
    if (!el) return;
    new IntersectionObserver(([e]) => { e.isIntersecting ? hideAt.add(el) : hideAt.delete(el); update(); }, { threshold: 0.05 }).observe(el);
  });
}

// ===== Reveal on scroll =====
if ('IntersectionObserver' in window) {
  const els = document.querySelectorAll('.section-head, .product-card, .step, .video-card, .ba-slider, .table-wrap, .use-grid figure, .faq-list details, .contact-form');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  els.forEach(el => { el.classList.add('reveal'); io.observe(el); });
}

const yearEl = document.getElementById('year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

// ===== Hero deal badge: flips between the asphalt (red) and Mix Master (blue) deals =====
document.querySelectorAll('[data-deal-flip]').forEach(deal => {
  const faces = deal.querySelectorAll('.deal-face');
  if (faces.length < 2) return;
  let current = 0, paused = false;
  const show = n => {
    current = n;
    deal.classList.toggle('flipped', n === 1);
    faces.forEach((f, k) => { f.setAttribute('aria-hidden', k === n ? 'false' : 'true'); f.tabIndex = k === n ? 0 : -1; });
  };
  show(0);
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  deal.addEventListener('mouseenter', () => { paused = true; });
  deal.addEventListener('mouseleave', () => { paused = false; });
  deal.addEventListener('focusin', () => { paused = true; });
  deal.addEventListener('focusout', () => { paused = false; });
  setInterval(() => { if (!paused && !document.hidden) show(1 - current); }, 4000);
});

// ===== Buy 2, Get 1 Free: auto-add the free item =====
// When a customer has 2 of an eligible item in the cart, a 3rd is added automatically.
// The Shopify discount (in Shopify admin → Discounts) is what makes that 3rd item $0,
// so only turn a product ON here once its Shopify discount is active.
const BOGO_DEALS = [
  {
    name: 'Tornado Crackfiller 1 Gallon',
    on: true,  // Shopify discount: "TCF Buy 2 Get 1 Free" (active)
    handle: 'tornado-crack-filler-acrylic-pavement-crack-sealant-1-gallon',
    size: null, // single size, any variant counts
    note: 'Free jug added: Buy 2, Get 1 Free. It comes off at checkout.'
  },
  {
    name: 'Mix Master Small',
    on: true,  // needs the Mix Master Buy 2 Get 1 discount active in Shopify
    handle: 'mix-master-concrete-repair-mortar',
    size: /small/i, // only the Small size qualifies
    note: 'Free Small Mix Master added: Buy 2, Get 1 Free. It comes off at checkout.'
  }
];
// false = one free item per order. true = repeats (buy 4 get 2, buy 6 get 3...).
// Only set true if the Shopify discount also allows more than one use per order.
const BOGO_REPEAT = false;

(function () {
  if (!window.customElements) return;
  const STORE_KEY = 'tcf-bogo-prev';
  const read = () => { try { return JSON.parse(sessionStorage.getItem(STORE_KEY)) || null; } catch (e) { return null; } };
  const write = v => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) {} };

  const dealFor = line => {
    const m = line && line.merchandise;
    if (!m || !m.product) return null;
    return BOGO_DEALS.find(d => d.on && m.product.handle === d.handle &&
      (!d.size || d.size.test(m.title || '') || (m.selectedOptions || []).some(o => d.size.test(o.value)))) || null;
  };

  // Is a free item "due" at this total? A full set of 2 paid with no free one yet.
  const wantsFree = total => BOGO_REPEAT ? total % 3 === 2 : total === 2;

  customElements.whenDefined('shopify-cart').then(() => {
    const cart = document.getElementById('cart');
    if (!cart || !cart.addCartAction) return;
    let prev = read();      // { variantId: totalQty } from the last settled cart
    let busy = false, timer = null, latest = null, notes = {};

    const noteEl = document.createElement('div');
    noteEl.slot = 'extension';
    noteEl.className = 'bogo-note';
    noteEl.hidden = true;
    cart.appendChild(noteEl);
    const showNotes = () => {
      const msgs = Object.values(notes);
      noteEl.hidden = !msgs.length;
      noteEl.innerHTML = msgs.map(m => '<p>' + m + '</p>').join('');
    };

    const settle = () => {
      const c = latest;
      if (!c || !c.lines || busy) return;
      const lines = c.lines.nodes || [];
      if (lines.some(l => String(l.id).indexOf('__h_pending_') === 0)) return; // still saving
      // Shopify can show one cart line as two rows (paid + discounted) with the same line id,
      // so add quantities up per line id first.
      const totals = {}, byVariant = {};
      lines.forEach(l => {
        const d = dealFor(l);
        if (!d) return;
        const id = l.merchandise.id;
        totals[id] = (totals[id] || 0) + l.quantity;
        const v = (byVariant[id] = byVariant[id] || { deal: d, lines: {} });
        v.lines[l.id] = (v.lines[l.id] || 0) + l.quantity;
      });
      // First cart we see on this visit: just remember it, don't change anything.
      if (prev === null) { prev = totals; write(prev); return; }

      for (const id in byVariant) {
        const now = totals[id], before = prev[id] || 0, info = byVariant[id];
        if (now > before && wantsFree(now)) {
          // Customer just reached 2 (paid): add the free one.
          busy = true;
          prev[id] = now + 1; write(prev);
          notes[id] = info.deal.note; showNotes();
          if (window.tcfMetaSkip) window.tcfMetaSkip(id, 1); // not a shopper add-to-cart
          cart.addLine({ variantId: id, quantity: 1 });
          setTimeout(() => { busy = false; settle(); }, 1500);
          return;
        }
        if (now < before && wantsFree(now)) {
          // Customer removed one from a deal set: drop the free item too.
          busy = true;
          const lineId = Object.keys(info.lines).reduce((a, b) => (info.lines[b] > info.lines[a] ? b : a));
          prev[id] = now - 1; write(prev);
          if (!wantsFree(now - 1) && (now - 1) < 3) delete notes[id];
          showNotes();
          cart.addCartAction({ action: 'updateCart', lines: [{ id: lineId, quantity: info.lines[lineId] - 1 }] });
          setTimeout(() => { busy = false; settle(); }, 1500);
          return;
        }
      }
      // Clear notes for items that are no longer in a deal set.
      Object.keys(notes).forEach(id => { if (!totals[id] || totals[id] < 3) delete notes[id]; });
      showNotes();
      prev = totals; write(prev);
    };

    cart.addEventListener('shopify:cartData', e => {
      latest = e.detail;
      clearTimeout(timer);
      timer = setTimeout(settle, 600);
    });
  });
})();

// ===== Meta Pixel shopping events: ViewContent, AddToCart, InitiateCheckout =====
// The pixel itself (and PageView) is added to every page by Netlify Snippet injection.
// Purchase is NOT fired here: Shopify checkout already sends it, and a second one would double count.
(function () {
  // Product and variant IDs from the Shopify store, with prices.
  const META_PRODUCTS = {
    'tornado-crack-filler-acrylic-pavement-crack-sealant-1-gallon': { product: '10039016325406', variants: { '50698830414110': 69.99 } },
    'tornado-crack-filler-professional-acrylic-pavement-crack-sealant-5-gallon-bucket': { product: '10039015768350', variants: { '50698828546334': 159.99 } },
    'gator-nado-crack-filler-5-gallon-bucket': { product: '10117848858910', variants: { '51911065829662': 259.00 } },
    'mix-master-concrete-repair-mortar': { product: '15842583642398', variants: { '59712301531422': 89.95, '59712301564190': 129.95, '59712301596958': 199.95 } }
  };
  // Must match the "Content ID" column in Facebook Commerce Manager > Catalog > Items.
  // This catalog uses the bare Shopify variant ID (confirmed by the ad team, Oct 29, 2026).
  const contentId = (productId, variantId) => String(variantId);
  window.TCF_PRODUCTS = META_PRODUCTS;

  const byVariant = {};
  Object.keys(META_PRODUCTS).forEach(h => {
    const p = META_PRODUCTS[h];
    Object.keys(p.variants).forEach(v => { byVariant[v] = { product: p.product, price: p.variants[v] }; });
  });
  const numId = gid => String(gid || '').split('/').pop();
  const money = n => Math.round(n * 100) / 100;
  const track = (name, data, opts) => {
    try { if (typeof window.fbq === 'function') window.fbq('track', name, data, opts || {}); } catch (e) {}
  };
  const newEventId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : Date.now() + '-' + Math.random().toString(16).slice(2);

  // --- ViewContent: once per product, when its buy area scrolls into view ---
  const viewed = {};
  const viewProduct = handle => {
    const p = META_PRODUCTS[handle];
    if (!p || viewed[handle]) return;
    viewed[handle] = true;
    const v = Object.keys(p.variants)[0];
    track('ViewContent', { content_ids: [contentId(p.product, v)], content_type: 'product', value: p.variants[v], currency: 'USD' });
  };
  const contexts = document.querySelectorAll('shopify-context[type="product"][handle]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      viewProduct(e.target.dataset.metaHandle);
      io.unobserve(e.target);
    }), { threshold: 0.4 });
    contexts.forEach(c => {
      const box = c.closest('.buy') || c.parentElement;
      if (!box) return;
      box.dataset.metaHandle = c.getAttribute('handle');
      io.observe(box);
    });
  } else {
    contexts.forEach(c => viewProduct(c.getAttribute('handle')));
  }

  if (!window.customElements) return;

  // --- AddToCart: compare the cart before and after, so the exact variant and quantity are sent ---
  let base = null, addRequested = 0, latestCart = null;
  const skip = {}; // items the site adds by itself (the free Buy 2 Get 1 item) are not counted
  window.tcfMetaSkip = (variantGid, qty) => { const id = numId(variantGid); skip[id] = (skip[id] || 0) + (qty || 1); };

  const origAddToCart = window.addToCart;
  window.addToCart = function () { addRequested = Date.now(); return origAddToCart.apply(this, arguments); };

  const cartLines = c => (c && c.lines && c.lines.nodes) || [];

  customElements.whenDefined('shopify-cart').then(() => {
    const cart = document.getElementById('cart');
    if (!cart) return;
    cart.addEventListener('shopify:cartData', e => {
      const c = e.detail;
      if (!c) return;
      latestCart = c;
      const lines = cartLines(c);
      if (lines.some(l => String(l.id).indexOf('__h_pending_') === 0)) return; // still saving
      const now = {}, lineFor = {};
      lines.forEach(l => {
        const id = numId(l.merchandise && l.merchandise.id);
        if (!id) return;
        now[id] = (now[id] || 0) + l.quantity;
        lineFor[id] = l;
      });
      if (base === null) {
        // First cart seen on this page. If the shopper just clicked Add to Cart, the cart was empty before.
        if (Date.now() - addRequested > 15000) { base = now; return; }
        base = {};
      }
      Object.keys(now).forEach(id => {
        let added = now[id] - (base[id] || 0);
        if (added > 0 && skip[id]) { const s = Math.min(skip[id], added); skip[id] -= s; added -= s; }
        if (added <= 0) return;
        const info = byVariant[id];
        const l = lineFor[id] || {};
        const m = l.merchandise || {};
        const productId = info ? info.product : numId(m.product && m.product.id);
        const price = info ? info.price : parseFloat((m.price && m.price.amount) || 0);
        track('AddToCart', {
          content_ids: [contentId(productId, id)],
          content_type: 'product',
          value: money(price * added),
          currency: 'USD',
          num_items: added
        }, { eventID: newEventId() });
        try { window.dispatchEvent(new CustomEvent('tcf:addtocart', { detail: { productId: productId, variantId: id, quantity: added, price: price, cartId: c.id } })); } catch (e) {}
      });
      base = now;
    });

    // --- InitiateCheckout: the Checkout button in the cart popup ---
    document.addEventListener('click', e => {
      const path = e.composedPath ? e.composedPath() : [];
      if (path.indexOf(cart) === -1) return;
      const a = path.find(n => n && n.tagName === 'A' && n.getAttribute('part') === 'primary-button' && n.href);
      if (!a || a.dataset.metaSent) return;
      const lines = cartLines(latestCart);
      const ids = [], seen = {};
      let qty = 0;
      lines.forEach(l => {
        const id = numId(l.merchandise && l.merchandise.id);
        if (!id) return;
        const lineCost = l.cost && l.cost.totalAmount && parseFloat(l.cost.totalAmount.amount);
        if (lineCost !== 0) qty += l.quantity; // the free Buy 2 Get 1 jug is not counted
        if (seen[id]) return;
        seen[id] = true;
        const info = byVariant[id];
        ids.push(contentId(info ? info.product : numId(l.merchandise.product && l.merchandise.product.id), id));
      });
      const sub = latestCart && latestCart.cost && latestCart.cost.subtotalAmount;
      track('InitiateCheckout', {
        content_ids: ids,
        content_type: 'product',
        value: sub ? money(parseFloat(sub.amount)) : 0,
        currency: 'USD',
        num_items: qty
      });
      a.dataset.metaSent = '1';
      // Give the pixel a moment to send before the page leaves for Shopify checkout.
      if (!a.target || a.target === '_self' || a.target === '_top') {
        e.preventDefault();
        setTimeout(() => { delete a.dataset.metaSent; window.location.href = a.href; }, 300);
      } else {
        setTimeout(() => { delete a.dataset.metaSent; }, 1000);
      }
    }, true);
  });
})();

// ===== Ad tags on Shopify orders (UTMs + Facebook click ID) =====
// When a visitor lands from an ad link (?utm_source=...&fbclid=...), remember those tags,
// then save them on the Shopify cart so they show on the order under "Additional details".
(function () {
  const KEY = 'tcf-ad-tags';
  const TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  const API = SHOP_URL + '/api/2025-07/graphql.json';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  // 1. On landing: keep the newest set of ad tags (they expire after 30 days).
  let tags = load();
  if (tags && Date.now() - (tags._t || 0) > 30 * 864e5) tags = null;
  try {
    const q = new URLSearchParams(window.location.search);
    const found = {};
    TAGS.forEach(k => { const v = q.get(k); if (v) found[k] = v.slice(0, 250); });
    if (Object.keys(found).length) {
      found.landing_page = window.location.pathname;
      found._t = Date.now();
      tags = found;
      save(tags);
    }
  } catch (e) {}
  if (!tags || !window.customElements) return;

  // 2. When the cart exists: write the tags onto it once (skips if they are already there).
  const wanted = Object.keys(tags).filter(k => k !== '_t').map(k => ({ key: k, value: String(tags[k]) }));
  let sending = false;
  const sig = JSON.stringify(wanted);
  const doneKey = 'tcf-ad-tags-sent';
  const isDone = id => { try { return sessionStorage.getItem(doneKey) === id + sig; } catch (e) { return false; } };
  const markDone = id => { try { sessionStorage.setItem(doneKey, id + sig); } catch (e) {} };
  customElements.whenDefined('shopify-cart').then(() => {
    const cart = document.getElementById('cart');
    if (!cart) return;
    cart.addEventListener('shopify:cartData', e => {
      const c = e.detail;
      if (!c || !c.id || sending || isDone(c.id)) return;
      const have = {};
      (c.attributes || []).forEach(a => { have[a.key] = a.value; });
      const ours = TAGS.concat('landing_page');
      const stale = ours.filter(k => k in have && !wanted.some(a => a.key === k));
      if (!stale.length && wanted.every(a => have[a.key] === a.value)) return;
      // Keep the cart's other attributes. Replace all ad tags with the newest visit's set.
      stale.forEach(k => { delete have[k]; });
      wanted.forEach(a => { have[a.key] = a.value; });
      const attributes = Object.keys(have).map(k => ({ key: k, value: have[k] }));
      sending = true;
      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'mutation($id: ID!, $a: [AttributeInput!]!) { cartAttributesUpdate(cartId: $id, attributes: $a) { userErrors { message } } }',
          variables: { id: c.id, a: attributes }
        })
      }).then(r => r.json()).then(r => {
        const errs = r && r.data && r.data.cartAttributesUpdate && r.data.cartAttributesUpdate.userErrors;
        if (r && r.data && (!errs || !errs.length)) markDone(c.id);
      }).catch(() => {}).then(() => { setTimeout(() => { sending = false; }, 3000); });
    });
  });
})();


// ===== Shopify Analytics (sessions, add-to-carts and conversion rate in Shopify admin) =====
// The old Shopify theme sent these automatically. This custom site sends them with
// Shopify's official tool (@shopify/hydrogen-react) through the Headless sales channel.
(function () {
  const SHOP_ID = 'gid://shopify/Shop/96917487902';
  const STOREFRONT_ID = '413162'; // Shopify admin > Headless > storefront > Storefront ID
  const LIB = 'https://cdn.jsdelivr.net/npm/@shopify/hydrogen-react@2025.7.0/+esm';
  const NAMES = {
    '10039016325406': 'Tornado Crackfiller 1 Gallon',
    '10039015768350': 'Tornado Crackfiller 5 Gallon',
    '10117848858910': 'Gator-Nado Crackfiller 4.75 Gallon',
    '15842583642398': 'Mix Master Concrete Repair Mortar'
  };
  const VARIANT_NAMES = { '59712301531422': 'Small', '59712301564190': 'Medium', '59712301596958': 'Large' };

  // Shopify's visitor cookies: _shopify_y (returning visitor, 1 year) and _shopify_s (session, 30 min).
  const uuid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  const getCookie = n => { const m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; };
  const setCookie = (n, v, secs) => { document.cookie = n + '=' + encodeURIComponent(v) + '; max-age=' + secs + '; path=/; SameSite=Lax; Secure'; };
  const visitor = getCookie('_shopify_y') || uuid();
  const session = getCookie('_shopify_s') || uuid();
  setCookie('_shopify_y', visitor, 365 * 86400);
  setCookie('_shopify_s', session, 30 * 60); // renewed on every page view

  // What kind of page is this?
  const contexts = document.querySelectorAll('shopify-context[type="product"][handle]');
  const pdp = document.querySelector('.pdp-buy shopify-context[type="product"][handle]');
  const path = window.location.pathname.replace(/\.html$/, '');
  const pageType = pdp ? 'product' : (path === '/' || path === '/index') ? 'home' : 'page';
  const products = window.TCF_PRODUCTS || {};

  const productPayload = (productId, variantId, price, qty) => ({
    productGid: 'gid://shopify/Product/' + productId,
    variantGid: 'gid://shopify/ProductVariant/' + variantId,
    name: NAMES[productId] || 'Product',
    variantName: VARIANT_NAMES[variantId] || '',
    brand: 'Tornado Crackfiller',
    price: String(price),
    quantity: qty || 1
  });

  if (STOREFRONT_ID.indexOf('PASTE') === 0) return; // not set up yet

  import(LIB).then(lib => {
    const base = () => Object.assign({
      hasUserConsent: true, // no cookie banner on this site
      analyticsAllowed: true,
      marketingAllowed: true,
      saleOfDataAllowed: true,
      shopId: SHOP_ID,
      currency: 'USD',
      acceptedLanguage: 'EN',
      shopifySalesChannel: 'headless',
      storefrontId: STOREFRONT_ID,
      uniqueToken: visitor,
      visitToken: session
    }, lib.getClientBrowserParameters());
    const send = (eventName, extra) => {
      try { lib.sendShopifyAnalytics({ eventName: eventName, payload: Object.assign(base(), extra || {}) }).catch(() => {}); } catch (e) {}
    };

    // Page view on every page
    const view = { pageType: pageType };
    let pdpProduct = null;
    if (pdp) {
      const p = products[pdp.getAttribute('handle')];
      if (p) {
        const v = Object.keys(p.variants)[0];
        pdpProduct = productPayload(p.product, v, p.variants[v], 1);
        view.resourceId = pdpProduct.productGid;
      }
    }
    send(lib.AnalyticsEventName.PAGE_VIEW_2, view);
    if (pdpProduct) send(lib.AnalyticsEventName.PRODUCT_VIEW, { pageType: 'product', resourceId: pdpProduct.productGid, products: [pdpProduct], totalValue: parseFloat(pdpProduct.price) });

    // Add to cart (announced by the Meta code above once the cart really changes)
    window.addEventListener('tcf:addtocart', e => {
      const d = e.detail || {};
      const item = productPayload(d.productId, d.variantId, d.price, d.quantity);
      setCookie('_shopify_s', session, 30 * 60);
      send(lib.AnalyticsEventName.ADD_TO_CART, { pageType: pageType, cartId: d.cartId, products: [item], totalValue: Math.round(d.price * d.quantity * 100) / 100 });
    });
  }).catch(() => {});
})();
