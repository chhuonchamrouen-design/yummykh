const CART_KEY = "tastehub_cart";
const FAVORITES_KEY = "tastehub_favorites";
const SELECTED_DISH_KEY = "tastehub_selected_dish";
const AUTH_SESSION_KEY = "tastehub_auth_session";
const AUTH_ACCOUNTS_KEY = "tastehub_auth_accounts";
const DISCOUNTED_DISH_IDS = new Set(["ramen", "sushi"]);
const DISCOUNT_PERCENT = 28;
function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJsonStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
//data A-Z
function normalizeProductName(name) {
  return typeof name === "string"
    ? name.trim().replace(/\s+/g, " ").toLocaleLowerCase()
    : "";
}
//មុខងារនេះប្រើសម្រាប់បញ្ចូលម្ហូបដែលមាន ID ដូចគ្នា ឬឈ្មោះដូចគ្នា។
function mergeCartItems(items) {
  const mergedItems = [];
  items.forEach(item => {
    if (!item || typeof item !== "object") return;
    const nameKey = normalizeProductName(item.name);
    const quantity = Number(item.qty);
    const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
    const matchingItem = mergedItems.find(existing =>
      (item.id && existing.id === item.id) ||
      (nameKey && normalizeProductName(existing.name) === nameKey)
    );

    if (matchingItem) {
      matchingItem.qty += safeQuantity;
    } else {
      mergedItems.push({ ...item, qty: safeQuantity });
    }
  });
  return mergedItems;
}
//cart icon
function getCart() {
  const cart = readJsonStorage(CART_KEY, []);
  return Array.isArray(cart) ? mergeCartItems(cart) : [];
}

function saveCart(cart) {
  writeJsonStorage(CART_KEY, cart);
  updateBadge();
}

function addToCart(item, qty = 1) {
  const safeQty = Math.max(1, Number(qty) || 1);
  const cart = getCart();
  const found = cart.find(existing => existing.id === item.id);
  if (found) found.qty = (Number(found.qty) || 0) + safeQty;
  else cart.push({ ...item, qty: safeQty });
  saveCart(cart);
}
function updateQty(id, delta) {
  const cart = getCart().map(item =>
    item.id === id
      ? { ...item, qty: Math.max(1, (Number(item.qty) || 1) + delta) }
      : item
  );
  saveCart(cart);
}
//removecart 
function removeFromCart(id) {
  saveCart(getCart().filter(item => item.id !== id));
}

function getTotals() {
  const cart = getCart();
  //reduce use for sum al item that have in array 
  const subtotal = cart.reduce((sum, item) =>
    sum + Number(item.price || 0) * Number(item.qty || 0), 0
  );
  const discount = cart.reduce((sum, item) =>
    sum + (Number(item.price || 0) - getUnitPrice(item)) * Number(item.qty || 0), 0
  );
  const delivery = subtotal > 0 ? 1 : 0;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

function updateBadge() {
  const cart = getCart();
  const distinctCount = cart.length;
  const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

  document.querySelectorAll(".cart-link").forEach(link => {
    const badge = link.querySelector(".badge");
    if (badge) badge.textContent = distinctCount;
    link.setAttribute(
      "aria-label",
      `View cart with ${distinctCount} different ${distinctCount === 1 ? "dish" : "dishes"} (${totalQty} total)`
    );
  });
}

function getFavorites() {
  const favorites = readJsonStorage(FAVORITES_KEY, []);
  return Array.isArray(favorites) ? favorites : [];
}

function getDishFromCard(card) {
  if (!card) return null;
  const addButton = card.querySelector("[data-add]");
  const image = card.querySelector("img");
  if (!addButton || !image) return null;

  const price = parseFloat(addButton.dataset.price);
  return {
    id: addButton.dataset.id,
    name: addButton.dataset.name,
    price: Number.isFinite(price) ? price : 0,
    img: addButton.dataset.img || image.getAttribute("src"),
    category: card.dataset.category || ""
  };
}

function getDiscountPercent(dish) {
  return dish && DISCOUNTED_DISH_IDS.has(dish.id) ? DISCOUNT_PERCENT : 0;
}

function getUnitPrice(dish) {
  const basePrice = Number(dish?.price || 0);
  const discountPercent = getDiscountPercent(dish);
  return discountPercent
    ? Math.round(basePrice * (1 - discountPercent / 100) * 100) / 100
    : basePrice;
}

function renderPrice(element, dish) {
  if (!element || !dish) return;
  const basePrice = Number(dish.price || 0);
  const discountPercent = getDiscountPercent(dish);
  if (!discountPercent) {
    element.textContent = `$${basePrice.toFixed(2)}`;
    return;
  }

  const original = document.createElement("span");
  original.className = "old-price";
  original.textContent = `$${basePrice.toFixed(2)}`;
  const discounted = document.createElement("span");
  discounted.className = "sale-price";
  discounted.textContent = `$${getUnitPrice(dish).toFixed(2)}`;
  const badge = document.createElement("span");
  badge.className = "discount-tag";
  badge.textContent = `${discountPercent}% OFF`;
  element.replaceChildren(original, discounted, badge);
}

function updateDishPriceDisplays() {
  document.querySelectorAll(".dish[data-category]").forEach(card => {
    const dish = getDishFromCard(card);
    if (dish) renderPrice(card.querySelector(".price"), dish);
  });
}

function updateFavoriteUI() {
  const favorites = getFavorites();
  const count = document.getElementById("favorite-count");
  if (count) {
    count.textContent = favorites.length;
    count.hidden = favorites.length === 0;
  }

  document.querySelectorAll("[data-favorite]").forEach(button => {
    const card = button.closest(".dish");
    const dish = button.dataset.id
      ? { id: button.dataset.id }
      : card && getDishFromCard(card);
    if (!dish) return;

    const isFavorite = favorites.some(item => item.id === dish.id);
    button.textContent = isFavorite ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(isFavorite));
  });
}

function resolveAuthApiBase() {
  if (window.TASTEHUB_AUTH_API_BASE) {
    return String(window.TASTEHUB_AUTH_API_BASE).replace(/\/+$/, "");
  }
  if (window.location.protocol === "file:" || !window.location.hostname) {
    return "http://127.0.0.1:5501";
  }
  return `${window.location.protocol}//${window.location.hostname}:5501`;
}

const AUTH_API_BASE = resolveAuthApiBase();

function getStoredAccounts() {
  const accounts = readJsonStorage(AUTH_ACCOUNTS_KEY, []);
  return Array.isArray(accounts) ? accounts : [];
}

function getLocalSession() {
  const session = readJsonStorage(AUTH_SESSION_KEY, null);
  return session && typeof session === "object" && session.email ? session : null;
}

function setLocalSession(user) {
  if (!user) {
    localStorage.removeItem(AUTH_SESSION_KEY);
    return;
  }
  writeJsonStorage(AUTH_SESSION_KEY, {
    name: user.name || String(user.email).split("@")[0],
    email: String(user.email).trim().toLowerCase(),
    picture: user.picture || "",
    role: user.role === "admin" ? "admin" : "customer"
  });
}

function registerAccountLocal({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = getStoredAccounts();
  if (accounts.some(account => account.email.toLowerCase() === normalizedEmail)) {
    throw new Error("An account with this email already exists. Please switch to Log in.");
  }
  const account = {
    id: `acc_${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    password,
    picture: "",
    role: "customer"
  };
  accounts.push(account);
  writeJsonStorage(AUTH_ACCOUNTS_KEY, accounts);
  const publicUser = { name: account.name, email: account.email, picture: "", role: "customer" };
  setLocalSession(publicUser);
  return publicUser;
}

function loginAccountLocal({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const account = getStoredAccounts().find(item =>
    item.email.toLowerCase() === normalizedEmail && item.password === password
  );
  if (!account) throw new Error("Invalid email or password.");
  const publicUser = {
    name: account.name,
    email: account.email,
    picture: account.picture || "",
    role: account.role === "admin" ? "admin" : "customer"
  };
  setLocalSession(publicUser);
  return publicUser;
}

function logoutAccountLocal() {
  setLocalSession(null);
}

async function getAuthSession() {
  try {
    const response = await fetch(`${AUTH_API_BASE}/api/auth/session`, {
      credentials: "include",
      headers: { Accept: "application/json" }
    });
    if (response.status === 401) return getLocalSession();
    if (!response.ok) throw new Error(`Authentication service returned ${response.status}.`);
    const result = await response.json();
    if (result.user) setLocalSession(result.user);
    return result.user || getLocalSession();
  } catch {
    return getLocalSession();
  }
}

async function updateAccountProfile(user, name) {
  try {
    const response = await fetch(`${AUTH_API_BASE}/api/auth/profile`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Your profile could not be updated.");
    if (!result.user) throw new Error("The profile service did not return an updated profile.");
    setLocalSession(result.user);
    return result.user;
  } catch (error) {
    if (error instanceof TypeError) {
      const accounts = getStoredAccounts();
      const account = accounts.find(item =>
        item.email.toLowerCase() === String(user.email).toLowerCase()
      );
      if (account) {
        account.name = name;
        writeJsonStorage(AUTH_ACCOUNTS_KEY, accounts);
      }
      const updatedUser = { ...user, name };
      setLocalSession(updatedUser);
      return updatedUser;
    }
    throw error;
  }
}

function updateProfileUI(user) {
  document.querySelectorAll(".avatar").forEach(profile => {
    profile.replaceChildren();
    if (user?.picture) {
      const image = document.createElement("img");
      image.src = user.picture;
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      profile.append(image);
    } else {
      profile.textContent = "👤";
    }
    profile.href = user ? "Profilepage.html" : "Loginpage.html?next=Profilepage.html";
    profile.title = user ? `${user.name} (${user.email})` : "Log in";
  });
}

window.TasteHubAuth = {
  apiBase: AUTH_API_BASE,
  getSession: getAuthSession,
  registerLocal: registerAccountLocal,
  loginLocal: loginAccountLocal,
  updateProfile: updateAccountProfile,
  logoutLocal: logoutAccountLocal,
  setSessionLocal: setLocalSession
};

async function initializeAuthentication() {
  const protectedPages = ["Checkoutpage.html", "Paymentpage.html", "Orderpage.html", "Profilepage.html"];
  const page = window.location.pathname.split("/").pop();
  const user = await getAuthSession();
  updateProfileUI(user);
  if (protectedPages.includes(page) && !user) {
    window.location.replace(`Loginpage.html?next=${encodeURIComponent(page)}`);
  }
}

if (window.location.pathname.split("/").pop() !== "Loginpage.html") {
  initializeAuthentication();
}

function saveSelectedDish(dish) {
  writeJsonStorage(SELECTED_DISH_KEY, dish);
}

document.addEventListener("click", event => {
  const addButton = event.target.closest("[data-add]");
  if (!addButton) return;
  event.preventDefault();
  addToCart({
    id: addButton.dataset.id,
    name: addButton.dataset.name,
    price: parseFloat(addButton.dataset.price),
    img: addButton.dataset.img
  });
  const original = addButton.textContent;
  addButton.textContent = "Added ✓";
  window.setTimeout(() => { addButton.textContent = original; }, 1200);
});

document.addEventListener("click", event => {
  const promoLink = event.target.closest("[data-promo-dish]");
  if (promoLink) {
    const card = [...document.querySelectorAll(".dish[data-category]")].find(item =>
      getDishFromCard(item)?.id === promoLink.dataset.promoDish
    );
    const dish = card && getDishFromCard(card);
    if (dish) saveSelectedDish(dish);
  }

  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    const card = favoriteButton.closest(".dish");
    const dish = favoriteButton.dataset.id
      ? {
          id: favoriteButton.dataset.id,
          name: favoriteButton.dataset.name,
          price: parseFloat(favoriteButton.dataset.price),
          img: favoriteButton.dataset.img
        }
      : card && getDishFromCard(card);
    if (!dish) return;

    const favorites = getFavorites();
    const existingIndex = favorites.findIndex(item => item.id === dish.id);
    if (existingIndex === -1) favorites.push(dish);
    else favorites.splice(existingIndex, 1);
    writeJsonStorage(FAVORITES_KEY, favorites);
    updateFavoriteUI();
    if (typeof renderFavorites === "function") renderFavorites();
    event.preventDefault();
    event.stopPropagation();
  }

  const detailLink = event.target.closest("[data-open-dish]");
  if (detailLink) {
    const card = detailLink.closest(".dish");
    const dish = card && getDishFromCard(card);
    if (dish) saveSelectedDish(dish);
  }

  const dishCard = event.target.closest(".dish[data-category]");
  if (dishCard && !event.target.closest("button, a")) {
    const dish = getDishFromCard(dishCard);
    if (!dish) return;
    saveSelectedDish(dish);
    window.location.href = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
  }
});

document.addEventListener("DOMContentLoaded", updateBadge);

document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.querySelector(".home-navbar");
  if (!navbar) return;
  const toggle = navbar.querySelector(".home-nav-toggle");
  const panel = navbar.querySelector(".home-nav-panel");
  if (!toggle || !panel) return;

  function closeMenu() {
    navbar.dataset.menuOpen = "false";
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", () => {
    const isOpen = navbar.dataset.menuOpen === "true";
    navbar.dataset.menuOpen = String(!isOpen);
    toggle.setAttribute("aria-expanded", String(!isOpen));
  });
  panel.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("click", event => {
    if (!navbar.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && navbar.dataset.menuOpen === "true") {
      closeMenu();
      toggle.focus();
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1100) closeMenu();
  });
});
