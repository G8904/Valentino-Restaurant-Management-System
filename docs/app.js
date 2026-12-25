const STORAGE_KEY = "valentinoRestaurantV1";

const defaultMenu = [
  { id: 101, name: "Pizza", price: 7, category: "Main" },
  { id: 102, name: "Mushroom pasta", price: 5.95, category: "Main" },
  { id: 103, name: "Meatball pasta", price: 6.5, category: "Main" },
  { id: 104, name: "Cheese Ravioli", price: 5.95, category: "Main" },
  { id: 200, name: "Milk", price: 3.5, category: "Drink" },
  { id: 201, name: "Coke", price: 3.5, category: "Drink" },
  { id: 202, name: "Sprite", price: 3.5, category: "Drink" },
  { id: 203, name: "Tea", price: 4, category: "Drink" },
  { id: 302, name: "Glass wine red", price: 7, category: "Alcohol" },
  { id: 303, name: "Bottle wine white", price: 30, category: "Alcohol" },
  { id: 304, name: "Bottle wine red", price: 30, category: "Alcohol" },
  { id: 401, name: "Tiramisu", price: 6, category: "Dessert" },
  { id: 402, name: "Ice cream", price: 5, category: "Dessert" }
];

const defaultUsers = [
  { id: "1000", password: "Java", name: "Demo Manager", role: "manager" },
  { id: "1111", password: "password", name: "Tesuton Testole", role: "employee" },
  { id: "3333", password: "david", name: "David Gatta", role: "employee" }
];

const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
let state = saved || {
  users: defaultUsers,
  menu: defaultMenu,
  orders: [],
  cart: [],
  currentUser: null
};

if(!state.guestId) {
  state.guestId = "guest-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  save();
}

let activeCategory = "All";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (value) => "$" + Number(value).toFixed(2);
const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("show"), 2400);
}

function setView(viewName) {
  $$(".view").forEach((view) => view.classList.remove("active"));
  $$(".nav-button").forEach((button) => button.classList.remove("active"));
  $("#" + viewName + "View").classList.add("active");
  const navButton = document.querySelector('[data-view="' + viewName + '"]');
  if(navButton) navButton.classList.add("active");

  if(viewName === "menu") renderMenu();
  if(viewName === "orders") renderCustomerOrders();
  if(viewName === "admin") renderAdmin();
}

function renderAccount() {
  const user = state.currentUser;
  $("#userLabel").textContent = user ? user.name : "Guest";
  $("#loginButton").hidden = Boolean(user);
  $("#logoutButton").hidden = !user;
  $$(".admin-only").forEach((button) => button.hidden = !user || user.role !== "manager");
  if(user && user.role !== "manager" && $("#adminView").classList.contains("active"))
    setView("menu");
}

function renderFilters() {
  const categories = ["All", "Main", "Drink", "Alcohol", "Dessert"];
  $("#menuFilters").innerHTML = categories.map((category) =>
    '<button class="filter-button ' + (category === activeCategory ? "active" : "") +
    '" data-category="' + category + '">' + category + "</button>"
  ).join("");
}

function renderMenu() {
  renderFilters();
  const visible = activeCategory === "All"
    ? state.menu
    : state.menu.filter((item) => item.category === activeCategory);

  $("#menuGrid").innerHTML = visible.map((item) => `
    <article class="menu-card">
      <div>
        <p class="eyebrow">${escapeHtml(item.category)}</p>
        <h3>${escapeHtml(item.name)}</h3>
      </div>
      <div class="card-footer">
        <span class="price">${money(item.price)}</span>
        <button class="button" data-add="${item.id}">Add</button>
      </div>
    </article>
  `).join("");
}

function addToCart(itemId) {
  const item = state.menu.find((menuItem) => menuItem.id === Number(itemId));
  if(!item) return;
  const existing = state.cart.find((cartItem) => cartItem.id === item.id);
  if(existing) existing.quantity++;
  else state.cart.push({ ...item, quantity: 1 });
  renderCart();
  toast(item.name + " added");
}

function updateCart(itemId, change) {
  const item = state.cart.find((cartItem) => cartItem.id === Number(itemId));
  if(!item) return;
  item.quantity += change;
  if(item.quantity <= 0) state.cart = state.cart.filter((cartItem) => cartItem.id !== item.id);
  renderCart();
}

function cartTotal() {
  return state.cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function renderCart() {
  const count = state.cart.reduce((total, item) => total + item.quantity, 0);
  $("#cartCount").textContent = count;
  $("#cartTotal").textContent = money(cartTotal());
  $("#cartItems").innerHTML = state.cart.length ? state.cart.map((item) => `
    <div class="cart-row">
      <div><strong>${escapeHtml(item.name)}</strong><span>${money(item.price)} each</span></div>
      <div class="quantity">
        <button data-cart-change="-1" data-cart-id="${item.id}" aria-label="Decrease">-</button>
        <span>${item.quantity}</span>
        <button data-cart-change="1" data-cart-id="${item.id}" aria-label="Increase">+</button>
      </div>
    </div>
  `).join("") : '<div class="empty">Your cart is empty</div>';
  save();
}

function openCart(open) {
  $("#cartBackdrop").hidden = !open;
  $("#cartDrawer").classList.toggle("open", open);
  $("#cartDrawer").setAttribute("aria-hidden", String(!open));
}

function placeOrder() {
  if(!state.cart.length) {
    toast("Add an item before placing an order");
    return;
  }
  const customerName = $("#customerName").value.trim() || "Guest";
  const order = {
    id: state.orders.length ? Math.max(...state.orders.map((item) => item.id)) + 1 : 1,
    customerName,
    userId: state.currentUser ? state.currentUser.id : null,
    guestId: state.currentUser ? null : state.guestId,
    status: "Open",
    createdAt: new Date().toISOString(),
    items: state.cart.map((item) => ({ ...item })),
    total: cartTotal()
  };
  state.orders.unshift(order);
  state.cart = [];
  $("#customerName").value = "";
  save();
  renderCart();
  openCart(false);
  setView("orders");
  toast("Order #" + order.id + " placed");
}

function orderCard(order, admin = false) {
  const items = order.items.map((item) =>
    '<div class="order-item"><span>' + escapeHtml(item.name) +
    '</span><span>x' + item.quantity + '</span><strong>' + money(item.price * item.quantity) + '</strong></div>'
  ).join("");

  const actions = admin ? `
    <button class="button ghost" data-status="${order.id}" data-status-value="Paid" ${order.status !== "Open" ? "disabled" : ""}>Mark paid</button>
    <button class="button ghost" data-status="${order.id}" data-status-value="Canceled" ${order.status !== "Open" ? "disabled" : ""}>Cancel</button>
  ` : "";

  return `
    <article class="order-card">
      <div class="order-header">
        <div><h3>Order #${order.id}</h3><span class="order-meta">${escapeHtml(order.customerName)} · ${new Date(order.createdAt).toLocaleString()}</span></div>
        <span class="status ${order.status}">${order.status}</span>
      </div>
      <div class="order-items">${items}</div>
      <div class="order-actions">
        <strong>${money(order.total)}</strong>
        <button class="button ghost" data-receipt="${order.id}">Receipt</button>
        ${actions}
      </div>
    </article>
  `;
}

function renderCustomerOrders() {
  let orders = state.orders;
  if(state.currentUser)
    orders = orders.filter((order) => order.userId === state.currentUser.id);
  else
    orders = orders.filter((order) => order.guestId === state.guestId);

  $("#customerOrders").innerHTML = orders.length
    ? orders.map((order) => orderCard(order)).join("")
    : '<div class="empty">No orders in this browser session yet. Add items to the cart and place an order.</div>';
}

function renderAdmin() {
  const user = state.currentUser;
  if(!user || user.role !== "manager") {
    setView("menu");
    return;
  }
  const paid = state.orders.filter((order) => order.status === "Paid");
  const sales = paid.reduce((total, order) => total + order.total, 0);
  const openCount = state.orders.filter((order) => order.status === "Open").length;
  $("#adminStats").innerHTML = `
    <div class="stat-card"><span>Total orders</span><strong>${state.orders.length}</strong></div>
    <div class="stat-card"><span>Open orders</span><strong>${openCount}</strong></div>
    <div class="stat-card"><span>Paid sales</span><strong>${money(sales)}</strong></div>
  `;
  $("#adminOrders").innerHTML = state.orders.length
    ? state.orders.map((order) => orderCard(order, true)).join("")
    : '<div class="empty">No orders yet</div>';
  $("#adminUsers").innerHTML = state.users.map((userItem) => `
    <div class="user-card">
      <div><strong>${escapeHtml(userItem.name)}</strong><br><span class="order-meta">ID ${escapeHtml(userItem.id)} · ${escapeHtml(userItem.role)}</span></div>
    </div>
  `).join("");
}

function setOrderStatus(orderId, status) {
  const order = state.orders.find((item) => item.id === Number(orderId));
  if(!order || order.status !== "Open") return;
  order.status = status;
  save();
  renderAdmin();
  renderCustomerOrders();
  toast("Order #" + order.id + " marked " + status.toLowerCase());
}

function showReceipt(orderId) {
  const order = state.orders.find((item) => item.id === Number(orderId));
  if(!order) return;
  $("#receiptContent").innerHTML = `
    <h2>VALENTINO</h2>
    <p style="text-align:center">Restaurant Receipt</p>
    <div class="receipt-line"><span>Order</span><strong>#${order.id}</strong></div>
    <div class="receipt-line"><span>Customer</span><span>${escapeHtml(order.customerName)}</span></div>
    <div class="receipt-line"><span>Date</span><span>${new Date(order.createdAt).toLocaleString()}</span></div>
    <hr>
    ${order.items.map((item) =>
      '<div class="receipt-line"><span>' + escapeHtml(item.name) + ' x' + item.quantity +
      '</span><span>' + money(item.price * item.quantity) + '</span></div>'
    ).join("")}
    <div class="receipt-line receipt-total"><span>TOTAL</span><span>${money(order.total)}</span></div>
    <p style="text-align:center;margin-top:18px">Thank you!</p>
  `;
  $("#receiptDialog").showModal();
}

function login(event) {
  event.preventDefault();
  const id = $("#loginId").value.trim();
  const password = $("#loginPassword").value;
  const user = state.users.find((item) => item.id === id && item.password === password);
  if(!user) {
    $("#loginError").textContent = "Incorrect ID or password.";
    return;
  }
  state.currentUser = user;
  save();
  $("#loginDialog").close();
  $("#loginId").value = "";
  $("#loginPassword").value = "";
  $("#loginError").textContent = "";
  renderAccount();
  setView(user.role === "manager" ? "admin" : "menu");
  toast("Welcome, " + user.name);
}

function logout() {
  state.currentUser = null;
  save();
  renderAccount();
  setView("menu");
  toast("Logged out");
}

function addUser(event) {
  event.preventDefault();
  const id = $("#newUserId").value.trim();
  const name = $("#newUserName").value.trim();
  const password = $("#newUserPassword").value;
  const manager = $("#newUserManager").checked;
  if(state.users.some((user) => user.id === id)) {
    $("#userError").textContent = "This user ID already exists.";
    return;
  }
  state.users.push({ id, name, password, role: manager ? "manager" : "employee" });
  save();
  $("#userDialog").close();
  $("#newUserId").value = "";
  $("#newUserName").value = "";
  $("#newUserPassword").value = "";
  $("#newUserManager").checked = false;
  $("#userError").textContent = "";
  renderAdmin();
  toast("User added");
}

$$(".nav-button").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
$("#brandButton").addEventListener("click", () => setView("menu"));
$("#openCartButton").addEventListener("click", () => openCart(true));
$("#closeCartButton").addEventListener("click", () => openCart(false));
$("#cartBackdrop").addEventListener("click", () => openCart(false));
$("#checkoutButton").addEventListener("click", placeOrder);
$("#loginButton").addEventListener("click", () => $("#loginDialog").showModal());
$("#logoutButton").addEventListener("click", logout);
$("#loginForm").addEventListener("submit", login);
$("#addUserButton").addEventListener("click", () => $("#userDialog").showModal());
$("#userForm").addEventListener("submit", addUser);
$("#closeReceiptButton").addEventListener("click", () => $("#receiptDialog").close());
$("#printReceiptButton").addEventListener("click", () => window.print());

$("#menuFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if(!button) return;
  activeCategory = button.dataset.category;
  renderMenu();
});
$("#menuGrid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if(button) addToCart(button.dataset.add);
});
$("#cartItems").addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-change]");
  if(button) updateCart(button.dataset.cartId, Number(button.dataset.cartChange));
});
document.addEventListener("click", (event) => {
  const receiptButton = event.target.closest("[data-receipt]");
  if(receiptButton) showReceipt(receiptButton.dataset.receipt);
  const statusButton = event.target.closest("[data-status]");
  if(statusButton) setOrderStatus(statusButton.dataset.status, statusButton.dataset.statusValue);
});

renderAccount();
renderCart();
renderMenu();
setView("menu");
