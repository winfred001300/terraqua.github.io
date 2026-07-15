const FREE_SHIPPING_THRESHOLD = 3500;
const FALLBACK_IMAGE = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'><defs><linearGradient id='g' x1='0' x2='1'><stop stop-color='#e9f1e9'/><stop offset='1' stop-color='#d9ebf4'/></linearGradient></defs><rect width='800' height='600' fill='url(#g)'/><circle cx='400' cy='250' r='85' fill='#2e5e3e' opacity='.12'/><path d='M310 330c55-10 75-65 90-110 22 46 52 92 105 108' fill='none' stroke='#2e5e3e' stroke-width='24' stroke-linecap='round'/><text x='400' y='445' text-anchor='middle' font-family='Arial' font-size='34' font-weight='700' fill='#2e5e3e'>Terraqua Gear</text></svg>`);


function icon(name, className = ''){
  const paths = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 00-.1-7.8z"/>',
    heartFill: '<path fill="currentColor" stroke="currentColor" d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 00-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 00-.1-7.8z"/>',
    cart: '<path d="M3 4h2l2.2 10.2a2 2 0 002 1.6h7.9a2 2 0 002-1.6L21 8H7"/><circle cx="10" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
    bag: '<path d="M6 8h12l1 13H5L6 8z"/><path d="M9 9V6a3 3 0 016 0v3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    star: '<path fill="currentColor" stroke="currentColor" d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6-4.4-4.3 6.1-.9z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 15.5A8.5 8.5 0 018.5 4 8.5 8.5 0 1020 15.5z"/>'
  };
  return `<svg class="ui-icon ${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
}

function peso(value){ return Number(value || 0).toLocaleString('en-PH'); }
function productRating(product){ return Math.min(4.9, 4 + ((product.id * 7) % 10) / 10); }
function productReviews(product){ return 18 + ((product.id * 37) % 280); }
function productBadge(product){
  if(product.id % 7 === 0) return 'Best Seller';
  if(product.id % 5 === 0) return 'New';
  if(product.id % 4 === 0) return 'Sale';
  return '';
}
function oldPrice(product){ return productBadge(product) === 'Sale' ? Math.round(product.price * 1.18 / 100) * 100 : null; }
function productStock(product){ return product.id % 9 === 0 ? 4 : 10 + ((product.id * 3) % 36); }

let cart = JSON.parse(localStorage.getItem('terraqua-cart') || '[]');
let wishlist = new Set(JSON.parse(localStorage.getItem('terraqua-wishlist') || '[]'));
let lastFocusedElement = null;

function saveCart(){ localStorage.setItem('terraqua-cart', JSON.stringify(cart)); }
function saveWishlist(){ localStorage.setItem('terraqua-wishlist', JSON.stringify([...wishlist])); }

function handleImageError(img){
  if(!img || img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = 'true';
  img.src = FALLBACK_IMAGE;
}

function openCart(){
  lastFocusedElement = document.activeElement;
  document.getElementById('cartDrawer')?.classList.add('open');
  document.getElementById('cartDrawer')?.setAttribute('aria-hidden','false');
  document.getElementById('drawerBackdrop')?.classList.add('show');
  document.body.classList.add('overlay-open');
}
function closeCart(){
  document.getElementById('cartDrawer')?.classList.remove('open');
  document.getElementById('cartDrawer')?.setAttribute('aria-hidden','true');
  if(!document.getElementById('quickView')?.classList.contains('open')) document.getElementById('drawerBackdrop')?.classList.remove('show');
  document.body.classList.remove('overlay-open');
  lastFocusedElement?.focus?.();
}
function closeAllOverlays(){ closeCart(); closeQuickView(); }

function addToCart(id, quantity = 1){
  const product = products.find(item => item.id === id);
  if(!product) return;
  const existing = cart.find(item => item.id === id);
  if(existing) existing.qty += quantity;
  else cart.push({ id: product.id, qty: quantity });
  saveCart(); renderCart(); showToast(`${product.name} added to cart`);
}
function changeCartQty(id, change){
  const item = cart.find(entry => entry.id === id);
  if(!item) return;
  item.qty += change;
  if(item.qty <= 0) cart = cart.filter(entry => entry.id !== id);
  saveCart(); renderCart();
}
function removeFromCart(id){ cart = cart.filter(item => item.id !== id); saveCart(); renderCart(); }

function renderCart(){
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const wishlistCount = document.getElementById('wishlist-count');
  if(wishlistCount) wishlistCount.textContent = wishlist.size;
  if(!countEl || !itemsEl || !totalEl) return;

  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
  countEl.textContent = count;
  totalEl.textContent = peso(total);

  const shippingMessage = document.getElementById('shippingMessage');
  const shippingBar = document.getElementById('shippingBar');
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
  if(shippingMessage) shippingMessage.textContent = remaining ? `Add ₱${peso(remaining)} more for free delivery.` : 'You unlocked free delivery!';
  if(shippingBar) shippingBar.style.width = `${Math.min(100, total / FREE_SHIPPING_THRESHOLD * 100)}%`;

  if(!cart.length){
    itemsEl.innerHTML = `<div class="empty-cart"><span class="empty-state-icon">${icon('bag')}</span><h3>Your cart is empty</h3><p>Discover outdoor essentials made for your next adventure.</p><button class="btn btn-primary" onclick="closeCart()">Start shopping</button></div>`;
    return;
  }

  itemsEl.innerHTML = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    if(!product) return '';
    return `<article class="cart-row">
      <img src="${product.image}" alt="${product.name}" width="82" height="82" onerror="handleImageError(this)">
      <div class="cart-row-info"><strong>${product.name}</strong><span>${product.category}</span><b>₱${peso(product.price)}</b>
        <div class="qty-control"><button type="button" onclick="changeCartQty(${product.id},-1)" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button type="button" onclick="changeCartQty(${product.id},1)" aria-label="Increase quantity">+</button></div>
      </div>
      <button class="remove-link" type="button" onclick="removeFromCart(${product.id})" aria-label="Remove ${product.name}">${icon('close')}</button>
    </article>`;
  }).join('');
}

function toggleWishlist(id, button){
  const product = products.find(item => item.id === id);
  if(wishlist.has(id)){ wishlist.delete(id); showToast(`${product?.name || 'Item'} removed from wishlist`); }
  else { wishlist.add(id); showToast(`${product?.name || 'Item'} saved to wishlist`); }
  saveWishlist(); renderCart();
  if(button){
    const saved = wishlist.has(id);
    button.classList.toggle('active', saved);
    button.setAttribute('aria-pressed', String(saved));
    if(button.classList.contains('save-item-btn')) button.innerHTML = `${icon(saved ? 'heartFill' : 'heart')}<span>${saved ? 'Saved' : 'Save item'}</span>`;
    else { button.innerHTML = icon(saved ? 'heartFill' : 'heart'); button.setAttribute('aria-label', `${saved ? 'Remove' : 'Save'} ${product?.name || 'item'} ${saved ? 'from' : 'to'} saved products`); }
  }
}

function stars(rating){
  return `<span class="rating-mark" aria-hidden="true">${icon('star')}</span><strong>${rating.toFixed(1)}</strong>`;
}

function localPreviewImages(product){
  const map = {
    Camping: ['./assets/camp-mountain.jpg','./assets/gear-flatlay.jpg'],
    Hiking: ['./assets/hiker-mountain.jpg','./assets/gear-flatlay.jpg'],
    Swimming: ['./assets/swim-gear.jpg','./assets/open-water.jpg']
  };
  const [image, hoverImage] = map[product.category] || [product.image, product.hoverImage || product.image];
  return {...product, image, hoverImage};
}
function isEditorialProductPage(){ return Boolean(document.getElementById('featured-products') || document.getElementById('arrival-products')); }
function productDisplayImage(product){ return isEditorialProductPage() ? localPreviewImages(product).image : product.image; }

function renderProducts(items = products, targetId = 'product-grid'){
  const grid = document.getElementById(targetId);
  if(!grid) return;
  const empty = targetId === 'product-grid' ? document.getElementById('emptyState') : null;
  if(empty) empty.hidden = items.length > 0;
  if(!items.length){ grid.innerHTML = ''; return; }

  grid.innerHTML = items.map(product => {
    const rating = productRating(product), reviews = productReviews(product), badge = productBadge(product), compare = oldPrice(product), stock = productStock(product);
    return `<article class="product-card" data-product-id="${product.id}">
      <div class="product-media">
        ${badge ? `<span class="product-badge ${badge === 'Sale' ? 'sale' : ''}">${badge}</span>` : ''}
        <button class="wishlist-btn ${wishlist.has(product.id) ? 'active' : ''}" type="button" aria-label="Save ${product.name}" aria-pressed="${wishlist.has(product.id)}" onclick="toggleWishlist(${product.id},this)">${icon(wishlist.has(product.id) ? 'heartFill' : 'heart')}</button>
        <img class="product-image product-image--primary" src="${product.image}" alt="${product.name}" width="600" height="500" loading="lazy" decoding="async" onerror="handleImageError(this)">
        <img class="product-image product-image--hover" src="${product.hoverImage || product.image}" alt="" width="600" height="500" loading="lazy" decoding="async" onerror="handleImageError(this)">
        <button class="quick-view-btn" type="button" onclick="openQuickView(${product.id})">Quick view</button>
      </div>
      <div class="product-content">
        <p class="product-category">${product.category} · ${product.level}</p>
        <h3><button type="button" onclick="openQuickView(${product.id})">${product.name}</button></h3>
        <div class="rating-row">${stars(rating)}<span>${reviews} reviews</span></div>
        <p class="product-meta">${product.description}</p>
        <div class="price-row"><strong>₱${peso(product.price)}</strong>${compare ? `<del>₱${peso(compare)}</del>` : ''}</div>
        <p class="stock-text ${stock <= 5 ? 'low' : ''}">${stock <= 5 ? `Only ${stock} left in stock` : 'In stock · Ready to ship'}</p>
        <button class="add-cart-btn" type="button" onclick="addToCart(${product.id})"><span>Add to cart</span><b>₱${peso(product.price)}</b></button>
      </div>
    </article>`;
  }).join('');
}

function openQuickView(id){
  const product = products.find(item => item.id === id);
  const modal = document.getElementById('quickView');
  const content = document.getElementById('quickViewContent');
  if(!product || !modal || !content) return;
  lastFocusedElement = document.activeElement;
  const rating = productRating(product), reviews = productReviews(product), compare = oldPrice(product), stock = productStock(product);
  content.innerHTML = `<div class="quick-grid">
    <div class="quick-image"><img src="${productDisplayImage(product)}" alt="${product.name}" onerror="handleImageError(this)"></div>
    <div class="quick-info">
      <p class="eyebrow">${product.category} · ${product.level}</p>
      <h2 id="quickViewTitle">${product.name}</h2>
      <div class="rating-row">${stars(rating)}<span>${reviews} verified reviews</span></div>
      <div class="price-row quick-price"><strong>₱${peso(product.price)}</strong>${compare ? `<del>₱${peso(compare)}</del>` : ''}</div>
      <p>${product.description}</p>
      <ul class="quick-features"><li>Durable outdoor-ready construction</li><li>Beginner-friendly setup and use</li><li>Covered by Terraqua's 30-day return policy</li></ul>
      <p class="stock-text ${stock <= 5 ? 'low' : ''}">${stock <= 5 ? `Only ${stock} left in stock` : 'In stock and ready to ship'}</p>
      <div class="quick-actions"><button class="btn btn-primary" type="button" onclick="addToCart(${product.id});closeQuickView();openCart();">Add to cart</button><button class="btn btn-secondary save-item-btn ${wishlist.has(product.id) ? 'active' : ''}" type="button" aria-pressed="${wishlist.has(product.id)}" onclick="toggleWishlist(${product.id},this)">${icon(wishlist.has(product.id) ? 'heartFill' : 'heart')}<span>${wishlist.has(product.id) ? 'Saved' : 'Save item'}</span></button></div>
      <div class="quick-shipping"><span>Free delivery over ₱3,500</span><span>30-day returns</span></div>
    </div>
  </div>`;
  modal.classList.add('open'); modal.setAttribute('aria-hidden','false');
  document.getElementById('drawerBackdrop')?.classList.add('show'); document.body.classList.add('overlay-open');
  modal.querySelector('.quick-close')?.focus();
}
function closeQuickView(){
  const modal = document.getElementById('quickView');
  modal?.classList.remove('open'); modal?.setAttribute('aria-hidden','true');
  if(!document.getElementById('cartDrawer')?.classList.contains('open')) document.getElementById('drawerBackdrop')?.classList.remove('show');
  document.body.classList.remove('overlay-open'); lastFocusedElement?.focus?.();
}

function buildShopCategories(){
  const container = document.getElementById('categoryChips');
  if(!container) return;
  const counts = products.reduce((acc,p) => (acc[p.category]=(acc[p.category]||0)+1,acc),{});
  container.innerHTML = ['All',...Object.keys(counts)].map(category => `<button type="button" class="category-chip ${category==='All'?'active':''}" data-category="${category}"><span>${category}</span><b>${category==='All'?products.length:counts[category]}</b></button>`).join('');
  container.querySelectorAll('button').forEach(button => button.addEventListener('click',()=>{
    container.querySelectorAll('button').forEach(item=>item.classList.remove('active')); button.classList.add('active'); applyShopFilters();
  }));
}

function formatPriceRange(min,max){ return `₱${peso(min)} - ₱${peso(max)}`; }
function applyShopFilters(){
  const search = document.getElementById('productSearch');
  const level = document.getElementById('levelFilter');
  const sort = document.getElementById('sortFilter');
  const minPrice = document.getElementById('minPrice');
  const maxPrice = document.getElementById('maxPrice');
  if(!level || !sort || !minPrice || !maxPrice) return;
  const query = (search?.value || '').trim().toLowerCase();
  const category = document.querySelector('.category-chip.active')?.dataset.category || 'All';
  const min = Math.min(Number(minPrice.value),Number(maxPrice.value));
  const max = Math.max(Number(minPrice.value),Number(maxPrice.value));
  document.getElementById('priceValue').textContent = formatPriceRange(min,max);
  let filtered = products.filter(p => (category==='All'||p.category===category) && (level.value==='All'||p.level===level.value) && p.price>=min && p.price<=max && (!query || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query)));
  const sorted=[...filtered];
  if(sort.value==='price-asc') sorted.sort((a,b)=>a.price-b.price);
  else if(sort.value==='price-desc') sorted.sort((a,b)=>b.price-a.price);
  else if(sort.value==='name-asc') sorted.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort.value==='rating-desc') sorted.sort((a,b)=>productRating(b)-productRating(a));
  else sorted.sort((a,b)=>a.id-b.id);
  const resultCount=document.getElementById('resultCount'); if(resultCount) resultCount.textContent=`${sorted.length} product${sorted.length===1?'':'s'}`;
  renderActiveFilters({query,category,level:level.value,min,max,maxCatalog:Number(maxPrice.max)});
  renderProducts(sorted);
}

function renderActiveFilters(state){
  const el=document.getElementById('activeFilters'); if(!el) return;
  const tags=[];
  if(state.query) tags.push(`<span>Search: “${state.query}”</span>`);
  if(state.category!=='All') tags.push(`<span>${state.category}</span>`);
  if(state.level!=='All') tags.push(`<span>${state.level}</span>`);
  if(state.min>0 || state.max<state.maxCatalog) tags.push(`<span>${formatPriceRange(state.min,state.max)}</span>`);
  el.innerHTML=tags.length ? `<strong>Active:</strong>${tags.join('')}<button type="button" onclick="resetShopFilters()">Clear</button>` : '';
}

function resetShopFilters(){
  const search=document.getElementById('productSearch'),level=document.getElementById('levelFilter'),sort=document.getElementById('sortFilter'),min=document.getElementById('minPrice'),max=document.getElementById('maxPrice');
  if(search) search.value=''; if(level) level.value='All'; if(sort) sort.value='featured'; if(min) min.value='0'; if(max) max.value=max.max;
  document.querySelectorAll('.category-chip').forEach(b=>b.classList.toggle('active',b.dataset.category==='All'));
  applyShopFilters();
}


function toggleMobileMenu(){
  const nav = document.querySelector('.main-nav');
  const button = document.querySelector('.mobile-menu-toggle');
  if(!nav || !button) return;
  const open = nav.classList.toggle('mobile-open');
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

function toggleMobileFilters(){ document.getElementById('filterSidebar')?.classList.toggle('mobile-open'); }
function scrollToWishlist(){
  if(!wishlist.size){ showToast('Your saved products list is empty. Select Save on a product to add it.'); return; }
  const first=document.querySelector(`[data-product-id="${[...wishlist][0]}"]`);
  if(!first){ window.location.href='./shop.html'; return; }
  first.scrollIntoView({behavior:'smooth',block:'center'}); first.classList.add('highlight'); setTimeout(()=>first.classList.remove('highlight'),1400);
}

let toastTimer;
function showToast(message){
  const toast=document.getElementById('toast'); if(!toast) return; toast.textContent=message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>toast.classList.remove('show'),2600);
}



const AUTH_STORAGE_KEYS = {
  legacyUser: 'terraqua-user',
  session: 'terraqua-session',
  accounts: 'terraqua-accounts'
};

function safeParseJSON(value, fallback = null){
  try { return value ? JSON.parse(value) : fallback; }
  catch(_error){ return fallback; }
}

function normalizeProfile(profile = {}){
  const displayName = String(profile.displayName || profile.name || '').trim();
  const baseName = displayName || 'Terraqua member';
  return {
    displayName: baseName,
    phone: String(profile.phone || '').trim(),
    location: String(profile.location || '').trim(),
    favoriteActivity: String(profile.favoriteActivity || 'Camping').trim(),
    bio: String(profile.bio || 'Outdoor gear fan exploring land and water adventures.').trim(),
    accentColor: String(profile.accentColor || 'Forest').trim()
  };
}

function normalizeAccount(account = {}){
  const email = String(account.email || '').trim().toLowerCase();
  const name = String(account.name || account.displayName || account.fullName || '').trim() || 'Terraqua member';
  return {
    name,
    email,
    password: String(account.password || ''),
    signedInAt: account.signedInAt || new Date().toISOString(),
    createdAt: account.createdAt || new Date().toISOString(),
    authMode: account.authMode || 'login',
    profile: normalizeProfile({
      ...account.profile,
      displayName: account.profile?.displayName || name,
      name,
    })
  };
}

function readAccounts(){
  const stored = safeParseJSON(localStorage.getItem(AUTH_STORAGE_KEYS.accounts), []);
  return Array.isArray(stored) ? stored.map(normalizeAccount) : [];
}

function saveAccounts(accounts){
  localStorage.setItem(AUTH_STORAGE_KEYS.accounts, JSON.stringify(accounts.map(normalizeAccount)));
}

function getSession(){
  return safeParseJSON(localStorage.getItem(AUTH_STORAGE_KEYS.session), null);
}

function setSession(account){
  const normalized = normalizeAccount(account);
  localStorage.setItem(AUTH_STORAGE_KEYS.session, JSON.stringify({
    email: normalized.email,
    signedInAt: new Date().toISOString()
  }));
  localStorage.setItem(AUTH_STORAGE_KEYS.legacyUser, JSON.stringify(normalized));
  return normalized;
}

function clearSession(){
  localStorage.removeItem(AUTH_STORAGE_KEYS.session);
}

function getCurrentAccount(){
  const session = getSession();
  const accounts = readAccounts();
  if(session?.email){
    const found = accounts.find(account => account.email === String(session.email).toLowerCase());
    if(found) return found;
  }

  const legacy = safeParseJSON(localStorage.getItem(AUTH_STORAGE_KEYS.legacyUser), null);
  if(legacy?.email) return normalizeAccount(legacy);
  return null;
}

function getSignedInName(account = getCurrentAccount()){
  if(!account?.name) return 'Account';
  return account.name.split(' ').filter(Boolean)[0] || account.name;
}

function upsertAccount(account){
  const normalized = normalizeAccount(account);
  if(!normalized.email) return normalized;

  const accounts = readAccounts();
  const index = accounts.findIndex(item => item.email === normalized.email);
  if(index >= 0) accounts[index] = {
    ...accounts[index],
    ...normalized,
    profile: normalizeProfile({ ...accounts[index].profile, ...normalized.profile })
  };
  else accounts.push(normalized);
  saveAccounts(accounts);
  return normalized;
}

function updateAccountLink(){
  const links = document.querySelectorAll('[data-account-link]');
  if(!links.length) return;

  const account = getCurrentAccount();
  const signedIn = Boolean(account?.email);
  links.forEach(link => {
    link.textContent = signedIn ? getSignedInName(account) : 'Account';
    link.title = signedIn ? `View ${account.name}'s profile` : 'Sign in or create an account';
    link.setAttribute('aria-label', signedIn ? `View ${account.name}'s profile` : 'Sign in or create an account');
    link.href = signedIn ? './profile.html' : './login.html';
    link.classList.toggle('account-btn--signed-in', signedIn);
  });
}

function setupPasswordFields(){
  document.querySelectorAll('[data-password-toggle]').forEach(button => {
    const targetId = button.getAttribute('data-password-toggle');
    const input = targetId ? document.getElementById(targetId) : null;
    if(!input) return;
    button.addEventListener('click', () => {
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      button.textContent = isHidden ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(isHidden));
    });
  });
}

function initAuthPage(){
  const form = document.querySelector('[data-auth-form]');
  if(!form) return;
  setupPasswordFields();
  updateAccountLink();
  const mode = form.dataset.authForm;
  const titleEl = document.querySelector('[data-auth-title]');
  const hintEl = document.querySelector('[data-auth-hint]');
  const account = getCurrentAccount();

  if(mode === 'signup' && titleEl) titleEl.textContent = 'Create your account';
  if(mode === 'signup' && hintEl) hintEl.textContent = 'Get faster checkout, saved favorites, and order updates in one place.';
  if(mode === 'login' && titleEl) titleEl.textContent = 'Welcome back';
  if(mode === 'login' && hintEl) hintEl.textContent = 'Sign in to continue shopping, view saved gear, and track your cart.';
  if(account?.email && hintEl) hintEl.textContent = `You are signed in as ${account.name}. Open your profile to update your details.`;

  form.addEventListener('submit', event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const firstName = form.querySelector('[name="firstName"]');
    const lastName = form.querySelector('[name="lastName"]');
    const fullName = form.querySelector('[name="fullName"]');
    const email = form.querySelector('[name="email"]');
    const password = form.querySelector('[name="password"]');
    const confirm = form.querySelector('[name="confirmPassword"]');

    const normalizedEmail = String(email?.value || '').trim().toLowerCase();
    const displayName = String(fullName?.value || [firstName?.value, lastName?.value].filter(Boolean).join(' ') || '').trim() || 'Terraqua member';

    if(mode === 'signup' && confirm && password && confirm.value !== password.value){
      showToast('Passwords do not match.');
      confirm.focus();
      return;
    }

    if(!normalizedEmail){
      showToast('Please add a valid email address.');
      email?.focus?.();
      return;
    }

    const accounts = readAccounts();
    const existing = accounts.find(item => item.email === normalizedEmail);

    if(mode === 'signup'){
      if(existing){
        showToast('An account already exists with that email.');
        email?.focus?.();
        return;
      }

      const accountData = upsertAccount({
        name: displayName,
        email: normalizedEmail,
        password: String(password?.value || ''),
        authMode: 'signup',
        profile: {
          displayName,
          phone: '',
          location: '',
          favoriteActivity: 'Camping',
          bio: 'Outdoor gear fan exploring land and water adventures.',
          accentColor: 'Forest'
        }
      });

      setSession(accountData);
      updateAccountLink();
      if(submit){
        submit.disabled = true;
        submit.textContent = 'Creating account...';
      }
      showToast('Account created successfully.');
      window.setTimeout(() => { window.location.href = './profile.html'; }, 850);
      return;
    }

    if(!existing || existing.password !== String(password?.value || '')){
      showToast('Incorrect email or password.');
      password?.focus?.();
      return;
    }

    const accountData = upsertAccount({
      ...existing,
      name: existing.name || displayName,
      authMode: 'login',
      signedInAt: new Date().toISOString()
    });
    setSession(accountData);
    updateAccountLink();
    if(submit){
      submit.disabled = true;
      submit.textContent = 'Signing in...';
    }
    showToast('Signed in successfully.');
    window.setTimeout(() => { window.location.href = './profile.html'; }, 850);
  });
}

function syncProfileSummary(account){
  const elements = {
    name: document.querySelector('[data-profile-name]'),
    email: document.querySelector('[data-profile-email]'),
    joined: document.querySelector('[data-profile-joined]'),
    initials: document.querySelector('[data-profile-initials]'),
    badge: document.querySelector('[data-profile-badge]'),
    saved: document.querySelector('[data-profile-saved]'),
    cart: document.querySelector('[data-profile-cart]')
  };
  if(!account) return;
  const profile = normalizeProfile({ ...account.profile, displayName: account.name });
  if(elements.name) elements.name.textContent = profile.displayName;
  if(elements.email) elements.email.textContent = account.email || 'No email saved';
  if(elements.initials) elements.initials.textContent = profile.displayName.split(' ').map(part => part[0]).join('').slice(0,2).toUpperCase();
  if(elements.badge) elements.badge.textContent = profile.favoriteActivity;
  if(elements.joined){
    const joined = new Date(account.createdAt || account.signedInAt || new Date().toISOString());
    elements.joined.textContent = joined.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  if(elements.saved) elements.saved.textContent = String(wishlist.size);
  if(elements.cart) elements.cart.textContent = String(cart.reduce((sum, item) => sum + item.qty, 0));
}

function initProfilePage(){
  const page = document.querySelector('[data-profile-page]');
  if(!page) return;

  const account = getCurrentAccount();
  if(!account){
    window.location.href = './login.html';
    return;
  }

  const form = page.querySelector('[data-profile-form]');
  const signOutButton = page.querySelector('[data-signout-button]');
  const profile = normalizeProfile({ ...account.profile, displayName: account.name });

  const fields = {
    displayName: form?.querySelector('[name="displayName"]'),
    email: form?.querySelector('[name="email"]'),
    phone: form?.querySelector('[name="phone"]'),
    location: form?.querySelector('[name="location"]'),
    favoriteActivity: form?.querySelector('[name="favoriteActivity"]'),
    bio: form?.querySelector('[name="bio"]'),
    accentColor: form?.querySelector('[name="accentColor"]')
  };

  if(fields.displayName) fields.displayName.value = profile.displayName;
  if(fields.email) fields.email.value = account.email;
  if(fields.phone) fields.phone.value = profile.phone;
  if(fields.location) fields.location.value = profile.location;
  if(fields.favoriteActivity) fields.favoriteActivity.value = profile.favoriteActivity;
  if(fields.bio) fields.bio.value = profile.bio;
  if(fields.accentColor) fields.accentColor.value = profile.accentColor;

  const summarySubtitle = page.querySelector('[data-profile-subtitle]');
  if(summarySubtitle) summarySubtitle.textContent = `Signed in as ${account.name}. Update your profile details and preferences here.`;

  syncProfileSummary(account);
  updateAccountLink();

  form?.addEventListener('submit', event => {
    event.preventDefault();
    const updatedAccount = upsertAccount({
      ...account,
      name: String(fields.displayName?.value || account.name || '').trim() || account.name,
      email: String(fields.email?.value || account.email || '').trim().toLowerCase(),
      profile: {
        displayName: String(fields.displayName?.value || account.name || '').trim() || account.name,
        phone: String(fields.phone?.value || '').trim(),
        location: String(fields.location?.value || '').trim(),
        favoriteActivity: String(fields.favoriteActivity?.value || 'Camping').trim(),
        bio: String(fields.bio?.value || '').trim(),
        accentColor: String(fields.accentColor?.value || 'Forest').trim()
      },
      signedInAt: account.signedInAt,
      createdAt: account.createdAt
    });

    setSession(updatedAccount);
    syncProfileSummary(updatedAccount);
    updateAccountLink();
    showToast('Profile updated successfully.');
  });

  signOutButton?.addEventListener('click', () => {
    clearSession();
    updateAccountLink();
    showToast('Signed out.');
    window.setTimeout(() => { window.location.href = './login.html'; }, 650);
  });
}

function signOut(){
  clearSession();
  updateAccountLink();
  window.location.href = './login.html';
}

(function themeSetup(){
  const root=document.documentElement, toggle=document.querySelector('[data-theme-toggle]');
  let mode=localStorage.getItem('terraqua-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  root.setAttribute('data-theme',mode);
  if(toggle){ const updateToggle=()=>{ toggle.innerHTML=icon(mode==='dark'?'moon':'sun'); toggle.setAttribute('aria-label',mode==='dark'?'Switch to light theme':'Switch to dark theme'); }; updateToggle(); toggle.addEventListener('click',()=>{ mode=mode==='dark'?'light':'dark'; root.setAttribute('data-theme',mode); localStorage.setItem('terraqua-theme',mode); updateToggle(); }); }
})();

function initHomePage(){
  const grid=document.getElementById('featured-products'); if(!grid) return;
  const ids=[2,7,9,14,24,40,29,42];
  renderProducts(ids.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(localPreviewImages),'featured-products');
}

function initNewArrivalsPage(){
  const grid=document.getElementById('arrival-products'); if(!grid) return;
  const ids=[13,14,23,24,33,34,39,42];
  renderProducts(ids.map(id=>products.find(p=>p.id===id)).filter(Boolean).map(localPreviewImages),'arrival-products');
}

function setMeasurementUnit(unit){
  document.querySelectorAll('[data-unit]').forEach(button=>button.classList.toggle('active',button.dataset.unit===unit));
  document.querySelectorAll('.measurement[data-cm]').forEach(el=>{
    const cm=Number(el.dataset.cm);
    el.textContent=unit==='in' ? `${(cm/2.54).toFixed(1)} in` : `${Number.isInteger(cm)?cm:cm.toFixed(1)} cm`;
  });
}

function initSizeGuide(){
  const tabs=document.querySelectorAll('[data-size-tab]'); if(!tabs.length) return;
  tabs.forEach(tab=>tab.addEventListener('click',()=>{
    tabs.forEach(item=>{ const active=item===tab; item.classList.toggle('active',active); item.setAttribute('aria-selected',String(active)); });
    document.querySelectorAll('[data-size-panel]').forEach(panel=>panel.classList.toggle('active',panel.dataset.sizePanel===tab.dataset.sizeTab));
  }));
  document.querySelectorAll('[data-unit]').forEach(button=>button.addEventListener('click',()=>setMeasurementUnit(button.dataset.unit)));
  setMeasurementUnit('cm');
}

function initShopPage(){
  if(!document.getElementById('product-grid')) return;
  const maxCatalog=Math.ceil(Math.max(...products.map(p=>p.price))/100)*100;
  const min=document.getElementById('minPrice'),max=document.getElementById('maxPrice');
  if(min){min.max=maxCatalog;min.value=0;min.addEventListener('input',applyShopFilters);}
  if(max){max.max=maxCatalog;max.value=maxCatalog;max.addEventListener('input',applyShopFilters);}
  document.getElementById('levelFilter')?.addEventListener('change',applyShopFilters);
  document.getElementById('sortFilter')?.addEventListener('change',applyShopFilters);
  document.getElementById('productSearch')?.addEventListener('input',applyShopFilters);
  document.getElementById('resetFilters')?.addEventListener('click',resetShopFilters);
  buildShopCategories(); applyShopFilters();
}

document.addEventListener('keydown',event=>{ if(event.key==='Escape') closeAllOverlays(); });
document.addEventListener('DOMContentLoaded',()=>{ document.querySelectorAll('.main-nav a').forEach(link=>link.addEventListener('click',()=>{ document.querySelector('.main-nav')?.classList.remove('mobile-open'); document.querySelector('.mobile-menu-toggle')?.setAttribute('aria-expanded','false'); })); renderCart(); initShopPage(); initHomePage(); initNewArrivalsPage(); initSizeGuide(); initAuthPage(); initProfilePage(); updateAccountLink(); document.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>handleImageError(img),{once:true})); });
