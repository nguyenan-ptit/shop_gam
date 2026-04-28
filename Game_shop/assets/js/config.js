// Frontend configuration (checked into repo for easy local dev).
// Set API_BASE_URL to point to your backend, e.g.:
//   http://localhost:3000
// If empty, the site keeps using the current in-browser mock data/localStorage.
globalThis.__APP_CONFIG__ = {
  API_BASE_URL: (() => {
    const env = (globalThis.process && globalThis.process.env) || globalThis.__ENV__ || {};
    return (
      env.VITE_API_URL ||
      env.REACT_APP_API_URL ||
      env.NEXT_PUBLIC_API_URL ||
      "http://localhost:8081"
    );
  })(),
  // Fetch credentials mode: "omit" (default), "same-origin", or "include" (cookie sessions).
  API_CREDENTIALS: "omit",

  // Backend endpoint that returns the list of products (tài khoản game).
  // Response shape: { page, size, totalElements, totalPages, items: Array<product> }
  PRODUCTS_PATH: "/products",
  // Alias used by main.js (legacy naming). If empty, FE falls back to PRODUCTS_PATH.
  ACCOUNTS_PATH: "",

  // Backend endpoint that returns the list of users (người dùng hệ thống).
  // Supported response shapes:
  //   - Array<user>
  //   - { data: Array<user> }
  //   - { users: Array<user> }
  // User object: { id, username, phone, role }
  USERS_PATH: "/admin/users",

  // Backend endpoint for authentication (login).
  // POST { username, password }
  // Response: { id, username, role, ... }
  LOGIN_PATH: "/auth/login",

  // Create order (buy product):
  // POST /users/{userId}/orders { productId }
  // 201: { orderId, status: "SOLD" }
  // 409: product already sold OR user not enough money
  ORDERS_PATH_TEMPLATE: "/users/{userId}/orders",
};
