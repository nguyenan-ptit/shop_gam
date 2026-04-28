// Admin buy-transactions page: render from backend (/admin/transactions)
(function () {
  globalThis.__ADMIN_TX_BUY_LOADED__ = true;

  var state = {
    categories: [],
    rows: [],
    page: 1,
    pageSize: 15,
  };

  function requireAdminOrRedirect() {
    var role = String(localStorage.getItem("role") || "").toUpperCase();
    if (role !== "ADMIN") {
      alert("Ban khong co quyen truy cap!");
      globalThis.location.href = "../../index.html";
      return false;
    }
    return true;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function toNumber(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    var n = Number(String(value).replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }

  function parseItems(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.data)) return payload.data;
    return [];
  }

  function setError(message) {
    var el = $("tx-buy-error");
    if (!el) return;
    if (!message) {
      el.classList.add("d-none");
      el.textContent = "";
      return;
    }
    el.classList.remove("d-none");
    el.textContent = String(message);
  }

  function setDebug(message) {
    var el = $("tx-debug");
    if (!el) return;
    el.textContent = String(message || "");
  }

  function resolveApiBaseUrl() {
    try {
      if (globalThis.api && typeof globalThis.api.getBaseUrl === "function") {
        var viaApi = String(globalThis.api.getBaseUrl() || "").trim();
        if (viaApi) return viaApi.replace(/\/+$/, "");
      }
    } catch {}

    try {
      var cfg = globalThis.__APP_CONFIG__ || {};
      var fromCfg = String(cfg.API_BASE_URL || "").trim();
      if (fromCfg) return fromCfg.replace(/\/+$/, "");
    } catch {}

    try {
      var fromLs = String(localStorage.getItem("API_BASE_URL") || "").trim();
      if (fromLs) return fromLs.replace(/\/+$/, "");
    } catch {}

    return "http://localhost:8081";
  }

  function apiBaseUrlText() {
    return resolveApiBaseUrl();
  }

  async function apiGet(path, query) {
    if (globalThis.api && typeof globalThis.api.get === "function") {
      return await globalThis.api.get(path, { query: query || {} });
    }

    var base = resolveApiBaseUrl();
    var url = new URL(base + path);
    var q = query || {};
    Object.keys(q).forEach(function (k) {
      var v = q[k];
      if (v == null || v === "") return;
      url.searchParams.set(k, String(v));
    });

    var resp = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    var payload = await resp.json().catch(function () { return null; });
    if (!resp.ok) {
      var err = new Error((payload && payload.message) || ("Request failed: GET " + path + " (" + resp.status + ")"));
      err.status = resp.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  }

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(v) {
    return toNumber(v).toLocaleString("vi-VN") + "đ";
  }

  function formatDateTime(iso) {
    if (!iso) return "---";
    var d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    var date = d.toLocaleDateString("vi-VN");
    var time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    return date + "<br>" + time;
  }

  function categoryLabelBySlug(slug) {
    var s = String(slug || "").toLowerCase();
    if (s === "aov") return "Liên Quân Mobile";
    if (s === "ff" || s === "free-fire" || s === "free_fire") return "Free Fire";
    if (s === "pubg") return "PUBG Mobile";
    if (s === "nro") return "Ngọc Rồng Online";
    return slug || "Khác";
  }

  async function fetchAllTransactions(query) {
    var size = 100;
    var first = await apiGet("/admin/transactions", Object.assign({}, query || {}, { page: 1, size: size }));
    var all = parseItems(first).slice();
    var totalPages = toNumber(first && first.totalPages);

    for (var p = 2; p <= totalPages; p += 1) {
      var payload = await apiGet("/admin/transactions", Object.assign({}, query || {}, { page: p, size: size }));
      all = all.concat(parseItems(payload));
    }

    return all;
  }

  async function loadCategories() {
    try {
      var payload = await apiGet("/categories", {});
      var items = parseItems(payload);
      if (!items.length && Array.isArray(payload)) items = payload;
      state.categories = items;
    } catch {
      state.categories = [];
    }

    var sel = $("tx-game");
    if (!sel) return;

    var opts = ['<option value="">Tất cả Game</option>'];
    state.categories.forEach(function (c) {
      var slug = String(c && c.slug ? c.slug : "").trim();
      var name = escHtml(c && c.name ? c.name : slug || "Khác");
      if (!slug) return;
      opts.push('<option value="' + escHtml(slug) + '">' + name + "</option>");
    });
    sel.innerHTML = opts.join("");
  }

  function renderRows(rows) {
    var tbody = $("tx-buy-tbody");
    if (!tbody) return;

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">Khong co giao dich nao.</td></tr>';
      return;
    }

    var html = rows
      .map(function (r) {
        var orderId = escHtml(r && r.orderId != null ? r.orderId : "");
        var buyer = escHtml(r && r.buyerUsername ? r.buyerUsername : "---");
        var nickCode = escHtml(r && r.nickCode ? r.nickCode : (r && r.productId != null ? r.productId : "---"));
        var accUser = escHtml(r && r.accountUsername ? r.accountUsername : "---");
        var accPass = escHtml(r && r.accountPassword ? r.accountPassword : "---");
        var price = formatMoney(r && r.price);
        var dt = formatDateTime(r && r.createdAt);

        return (
          "<tr>" +
          '<td class="fw-bold text-secondary">#' + orderId + "</td>" +
          '<td class="fw-bold text-primary">' + buyer + "</td>" +
          '<td class="fw-bold text-danger">#' + nickCode + "</td>" +
          '<td class="text-start" style="font-size: 0.85rem;">' +
          '<span class="text-secondary">TK:</span> <span class="fw-bold text-primary">' + accUser + "</span><br>" +
          '<span class="text-secondary">MK:</span> <span class="fw-bold text-danger">' + accPass + "</span>" +
          "</td>" +
          '<td class="fw-bold">- ' + price + "</td>" +
          '<td class="text-secondary" style="font-size: 0.85rem;">' + dt + "</td>" +
          "</tr>"
        );
      })
      .join("");

    tbody.innerHTML = html;
  }

  function applyLocalFilters(rows) {
    var q = String($("tx-search").value || "").trim().toLowerCase();
    if (!q) return rows.slice();

    return rows.filter(function (r) {
      var nickCode = String(
        r && r.nickCode != null
          ? r.nickCode
          : (r && r.productId != null ? r.productId : "")
      ).toLowerCase();
      return nickCode.indexOf(q) >= 0;
    });
  }

  function renderPagination(totalRows, totalPages) {
    var mount = $("tx-buy-pagination");
    if (!mount) return;

    if (!totalRows || totalPages <= 1) {
      mount.innerHTML = "";
      return;
    }

    var current = Number(state.page || 1);
    var tp = Number(totalPages || 1);
    var start = Math.max(1, current - 2);
    var end = Math.min(tp, start + 4);
    start = Math.max(1, end - 4);

    var pages = [];
    for (var i = start; i <= end; i += 1) pages.push(i);

    function li(label, targetPage, disabled, active) {
      return (
        '<li class="page-item ' + (disabled ? "disabled" : "") + " " + (active ? "active" : "") + '">' +
        '<a class="page-link" href="#" data-page="' + String(targetPage) + '">' + label + "</a>" +
        "</li>"
      );
    }

    mount.innerHTML =
      '<nav aria-label="Phan trang giao dich mua nick">' +
      '<ul class="pagination justify-content-center mb-0">' +
      li("&laquo;", current - 1, current <= 1, false) +
      pages.map(function (p) { return li(String(p), p, false, p === current); }).join("") +
      li("&raquo;", current + 1, current >= tp, false) +
      "</ul>" +
      "</nav>";

    mount.querySelectorAll("a.page-link[data-page]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var next = toNumber(a.getAttribute("data-page"));
        if (!next || next < 1 || next > tp || next === state.page) return;
        state.page = next;
        renderFilteredPagedRows();
      });
    });
  }

  function renderFilteredPagedRows() {
    var filtered = applyLocalFilters(state.rows);
    var totalRows = filtered.length;
    var totalPages = Math.max(1, Math.ceil(totalRows / state.pageSize));

    if (state.page > totalPages) {
      state.page = totalPages;
    }
    if (state.page < 1) {
      state.page = 1;
    }

    var start = (state.page - 1) * state.pageSize;
    var pageRows = filtered.slice(start, start + state.pageSize);
    renderRows(pageRows);
    renderPagination(totalRows, totalPages);

    setDebug(
      "Loaded " +
      state.rows.length +
      " rows | Filter " +
      totalRows +
      " | Page " +
      state.page +
      "/" +
      totalPages +
      " | API " +
      apiBaseUrlText()
    );
  }

  async function reload() {
    setError("");
    var tbody = $("tx-buy-tbody");
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">Dang tai giao dich mua nick...</td></tr>';
    }

    var gameSlug = String($("tx-game").value || "").trim();
    var date = String($("tx-date").value || "").trim();
    var query = {};
    if (gameSlug) query.gameSlug = gameSlug;
    if (date) query.date = date;

    try {
      var rows = await fetchAllTransactions(query);
      state.rows = rows;
      state.page = 1;
      renderFilteredPagedRows();
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong tai duoc giao dich mua nick.";
      var base = apiBaseUrlText();
      setError(base ? (msg + " | API_BASE_URL: " + base) : msg);
      setDebug("Load failed | " + (base || ""));
      renderPagination(0, 0);
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">Tai du lieu that bai.</td></tr>';
      }
    }
  }

  function bindEvents() {
    var btn = $("tx-filter-btn");
    if (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        reload();
      });
    }

    var search = $("tx-search");
    if (search) {
      search.addEventListener("input", function () {
        state.page = 1;
        renderFilteredPagedRows();
      });
      search.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          state.page = 1;
          renderFilteredPagedRows();
        }
      });
    }
  }

  async function init() {
    if (!requireAdminOrRedirect()) return;

    bindEvents();
    await loadCategories();

    // Reset persisted browser form state so old filters do not hide all rows.
    var txSearch = $("tx-search");
    var txGame = $("tx-game");
    var txDate = $("tx-date");
    if (txSearch) txSearch.value = "";
    if (txGame) txGame.value = "";
    if (txDate) txDate.value = "";

    setDebug("Initializing... | API " + apiBaseUrlText());
    await reload();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
