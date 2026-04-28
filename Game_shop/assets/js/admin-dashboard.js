// Admin dashboard: load real metrics/charts from backend.
(function () {
  function requireAdminOrRedirect() {
    var role = String(localStorage.getItem("role") || "").toUpperCase();
    if (role !== "ADMIN") {
      alert("Ban khong co quyen vao khu vuc nay!");
      globalThis.location.href = "../../index.html";
      return false;
    }
    return true;
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(value == null ? "" : value);
  }

  function setError(message) {
    var el = document.getElementById("dashboard-error");
    if (!el) return;
    if (!message) {
      el.classList.add("d-none");
      el.textContent = "";
      return;
    }
    el.classList.remove("d-none");
    el.textContent = String(message);
  }

  function toNumber(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    var n = Number(String(value).replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }

  function formatCompactMoney(vnd) {
    var n = Math.max(0, toNumber(vnd));
    if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace(/\.0$/, "") + "B";
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(Math.trunc(n));
  }

  function parseItems(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.data)) return payload.data;
    return [];
  }

  async function fetchAllAdminTransactions() {
    if (!globalThis.api || typeof globalThis.api.get !== "function") {
      throw new Error("Thieu module API (assets/js/api.js)");
    }

    var size = 100;
    var first = await globalThis.api.get("/admin/transactions", { query: { page: 1, size: size } });
    var all = parseItems(first).slice();
    var totalPages = toNumber(first && first.totalPages);

    for (var p = 2; p <= totalPages; p += 1) {
      var pagePayload = await globalThis.api.get("/admin/transactions", { query: { page: p, size: size } });
      all = all.concat(parseItems(pagePayload));
    }
    return all;
  }

  function getLast7DayBuckets() {
    var buckets = [];
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    for (var i = 6; i >= 0; i -= 1) {
      var d = new Date(today);
      d.setDate(today.getDate() - i);
      var key = d.toISOString().slice(0, 10);
      var label = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
      buckets.push({ key: key, label: label, count: 0 });
    }
    return buckets;
  }

  function computeRevenueThisMonth(transactions) {
    var now = new Date();
    var year = now.getFullYear();
    var month = now.getMonth();
    var total = 0;

    (transactions || []).forEach(function (t) {
      var createdAt = t && t.createdAt ? new Date(t.createdAt) : null;
      if (!createdAt || Number.isNaN(createdAt.getTime())) return;
      if (createdAt.getFullYear() !== year || createdAt.getMonth() !== month) return;
      total += toNumber(t.price);
    });

    return total;
  }

  function buildChart(transactions) {
    var canvas = document.getElementById("salesChart");
    if (!canvas || !globalThis.Chart) return;

    var buckets = getLast7DayBuckets();
    var map = new Map();
    buckets.forEach(function (b) {
      map.set(b.key, b);
    });

    (transactions || []).forEach(function (t) {
      var createdAt = t && t.createdAt ? new Date(t.createdAt) : null;
      if (!createdAt || Number.isNaN(createdAt.getTime())) return;
      var key = createdAt.toISOString().slice(0, 10);
      var bucket = map.get(key);
      if (bucket) bucket.count += 1;
    });

    var labels = buckets.map(function (b) { return b.label; });
    var data = buckets.map(function (b) { return b.count; });
    var ctx = canvas.getContext("2d");

    new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [{
          label: "So nick ban ra",
          data: data,
          borderColor: "#3ee4db",
          tension: 0.35,
          fill: true,
          backgroundColor: "rgba(62, 228, 219, 0.15)"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
  }

  async function loadDashboard() {
    if (!requireAdminOrRedirect()) return;

    setText("stat-revenue-month", "...");
    setText("stat-sold-count", "...");
    setText("stat-members-count", "...");
    setText("stat-available-count", "...");
    setError("");

    try {
      var result = await Promise.all([
        globalThis.api.get("/products", { query: { includeSold: true, page: 1, size: 1 } }),
        globalThis.api.get("/products", { query: { page: 1, size: 1 } }),
        globalThis.api.get("/admin/users"),
        fetchAllAdminTransactions()
      ]);

      var allProductsPage = result[0] || {};
      var availableProductsPage = result[1] || {};
      var usersPayload = result[2];
      var transactions = result[3] || [];

      var totalProducts = toNumber(allProductsPage.totalElements);
      var availableProducts = toNumber(availableProductsPage.totalElements);
      var soldProducts = Math.max(0, totalProducts - availableProducts);
      var users = parseItems(usersPayload);
      if (!users.length && Array.isArray(usersPayload)) users = usersPayload;
      var memberCount = users.length;
      var revenueMonth = computeRevenueThisMonth(transactions);

      setText("stat-revenue-month", formatCompactMoney(revenueMonth));
      setText("stat-sold-count", soldProducts.toLocaleString("vi-VN"));
      setText("stat-members-count", memberCount.toLocaleString("vi-VN"));
      setText("stat-available-count", availableProducts.toLocaleString("vi-VN"));

      buildChart(transactions);
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong tai duoc thong ke tu backend.";
      setError(msg);
      console.error("Admin dashboard load failed:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", loadDashboard);
})();

