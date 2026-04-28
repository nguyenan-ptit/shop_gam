// Generic loader for category listing pages (aov.html / ff.html / pubg.html / nro.html).
// Keeps existing UI; wires filters + pagination + loading/error; aborts in-flight request.
(function () {
  globalThis.__PRODUCTS_PAGE_LOADER__ = { loadedAt: Date.now() };

  const DEFAULT_SIZE = 15;

  function normalizePriceRange(v) {
    const x = String(v || "").trim();
    if (x === "duoi100k" || x === "100k200k" || x === "200k500k" || x === "tren500k") return x;
    if (x === "1") return "duoi100k";
    if (x === "2") return "100k200k";
    if (x === "3") return "200k500k";
    if (x === "4") return "tren500k";
    const upper = x.toUpperCase();
    if (upper === "UNDER_100K" || upper === "DUOI_100K" || upper === "DUOI100K") return "duoi100k";
    if (upper === "100K_200K" || upper === "FROM_100K_TO_200K") return "100k200k";
    if (upper === "200K_500K" || upper === "FROM_200K_TO_500K") return "200k500k";
    if (upper === "OVER_500K" || upper === "TREN_500K" || upper === "TREN500K") return "tren500k";
    return "";
  }

  function normalizeSortPrice(v) {
    const x = String(v || "").trim();
    if (x === "asc" || x === "desc") return x;
    if (x === "1") return "asc";
    if (x === "2") return "desc";
    const lower = x.toLowerCase();
    if (lower === "low_to_high") return "asc";
    if (lower === "high_to_low") return "desc";
    return "";
  }

  function pageToCategoryId(pathname) {
    const p = String(pathname || "").toLowerCase();
    if (p.endsWith("aov.html")) return 1;
    if (p.endsWith("ff.html")) return 2;
    if (p.endsWith("pubg.html")) return 3;
    if (p.endsWith("nro.html")) return 4;
    return null;
  }

  function getApiBaseUrl() {
    const env = (globalThis.process && globalThis.process.env) || globalThis.__ENV__ || {};
    const fromEnv = env.VITE_API_URL || env.REACT_APP_API_URL || env.NEXT_PUBLIC_API_URL || "";
    const fromConfig = globalThis.__APP_CONFIG__ && globalThis.__APP_CONFIG__.API_BASE_URL;
    const fromStorage = (() => {
      try {
        return localStorage.getItem("API_BASE_URL");
      } catch {
        return "";
      }
    })();
    return String(fromEnv || fromConfig || fromStorage || "http://localhost:8081").replace(/\/+$/, "");
  }

  function getCredentialsMode() {
    const cfg = globalThis.__APP_CONFIG__ || {};
    return cfg.API_CREDENTIALS || "omit";
  }

  async function httpGetJson(path, query, signal) {
    const baseUrl = getApiBaseUrl();
    const url = new URL(baseUrl + path);
    if (query && typeof query === "object") {
      Object.entries(query).forEach(([k, v]) => {
        if (v === undefined || v === null || v === "") return;
        url.searchParams.set(k, String(v));
      });
    }

    const resp = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: getCredentialsMode(),
      signal,
    });

    const contentType = resp.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await resp.json().catch(() => null) : await resp.text().catch(() => "");

    if (!resp.ok) {
      const err = new Error((payload && payload.message) || `Request failed: GET ${path} (${resp.status})`);
      err.status = resp.status;
      err.payload = payload;
      throw err;
    }

    return payload;
  }

  function resolveRemoteAssetUrl(assetPath) {
    const baseUrl = getApiBaseUrl();
    if (!assetPath || typeof assetPath !== "string") return "";
    if (/^https?:\/\//i.test(assetPath)) return assetPath;
    if (assetPath.startsWith("/") && baseUrl) return baseUrl.replace(/\/+$/, "") + assetPath;
    return assetPath;
  }

  function isNetworkOrCorsError(err) {
    return !!(err && typeof err.message === "string" && /failed to fetch|networkerror|cors/i.test(err.message));
  }

  function isPaid(v) {
    return v === true || String(v).toLowerCase() === "true";
  }

  function yesNo(v) {
    return v === true || String(v).toLowerCase() === "true" ? "Co" : "Khong";
  }

  function detailPageForCategoryId(categoryId) {
    const id = Number(categoryId);
    if (id === 2) return "acc-ff-detail.html";
    if (id === 3) return "acc-pubg-detail.html";
    if (id === 4) return "nro-detail.html";
    return "acc-detail.html";
  }

  function categoryIdToFeaturedTheme(categoryId) {
    const id = Number(categoryId);
    if (id === 2) return "ff";
    if (id === 3) return "pubg";
    if (id === 4) return "nro";
    return "aov";
  }

  function soldIdsFromLocal() {
    try {
      const userIdRaw = localStorage.getItem("userId");
      const userId = userIdRaw == null ? "" : String(userIdRaw).trim();
      if (!userId) return new Set();
      const key = `buy_history_user_${userId}`;
      const history = JSON.parse(localStorage.getItem(key) || "[]") || [];
      return new Set(history.map((h) => String(h && h.id)));
    } catch {
      return new Set();
    }
  }

  function buildCardHtml(raw) {
    const attributes = raw && raw.attributes && typeof raw.attributes === "object" ? raw.attributes : {};
    const id = raw.id;
    const title = raw.title || "";
    const priceText = typeof raw.price === "number" ? raw.price.toLocaleString("vi-VN") + "đ" : String(raw.price || "");
    const img = resolveRemoteAssetUrl(raw.thumbImage || raw.thumbnail || "");

    const detailPage = detailPageForCategoryId(raw.categoryId);
    const detailLink = globalThis.location && String(globalThis.location.pathname || "").includes("/pages/")
      ? `../../${detailPage}?id=${id}`
      : `${detailPage}?id=${id}`;

    const categoryId = Number(raw.categoryId);
    const featuredTheme = categoryIdToFeaturedTheme(categoryId);
    const champions = Number(attributes.tuong ?? attributes.champions ?? 0);
    const skinsCount = Number(attributes.skinCount ?? attributes.skin ?? attributes.skinsCount ?? 0);
    const rank = String(attributes.rank || "");

    let featuredInfo = String(
      attributes.featured_skin ||
      attributes.featuredSkin ||
      attributes.skin ||
      attributes.skin_sung ||
      attributes.suc_manh ||
      ""
    ).trim();

    let line1Label = "So Tuong:";
    let line1Value = champions;
    let line2Label = "So Skin:";
    let line2Value = skinsCount;
    let line3Label = "Muc Rank:";
    let line3Value = rank;

    if (categoryId === 2) {
      if (!featuredInfo) featuredInfo = String(attributes.rank || "");
      line1Label = "Pet:";
      line1Value = yesNo(attributes.pet);
      line2Label = "The vo cuc:";
      line2Value = yesNo(attributes.the_vo_cuc);
      line3Label = "Muc Rank:";
      line3Value = String(attributes.rank || "");
    } else if (categoryId === 3) {
      if (!featuredInfo) featuredInfo = String(attributes.skin_sung ?? "");
      line1Label = "Level:";
      line1Value = attributes.rp_level ?? attributes.level ?? "";
      line2Label = "Skin sung:";
      line2Value = attributes.skin_sung ?? "";
      line3Label = "Rank:";
      line3Value = String(attributes.rank || "");
    } else if (categoryId === 4) {
      if (!featuredInfo) featuredInfo = String(attributes.suc_manh ?? "");
      line1Label = "Suc manh:";
      line1Value = String(attributes.suc_manh || "");
      line2Label = "De tu:";
      line2Value = yesNo(attributes.de_tu);
      line3Label = "Hanh tinh/Server:";
      const ht = String(attributes.hanh_tinh || "");
      const sv = String(attributes.server ?? attributes.sever ?? "");
      line3Value = ht && sv ? `${ht} (S${sv})` : (ht || (sv ? `S${sv}` : ""));
    }

    return `
      <div class="col-12 col-sm-6 col-md-4 col-lg-3">
        <div class="card acc-card h-100 shadow-sm rounded-0">
          <div class="position-relative">
            <img src="${img}" class="card-img-top rounded-0" alt="${title || "Acc"}">
            <span class="position-absolute top-0 start-0 text-white fw-bold px-2 py-1" style="background: rgba(0,0,0,0.5); font-size: 0.9rem;">MS: ${id}</span>
          </div>
          <div class="card-body p-3" style="font-size: 0.9rem;">
            ${featuredInfo ? `<div class="featured-callout featured-callout--${featuredTheme}"><div class="featured-callout__label"><i class="fas fa-star text-warning"></i>Noi bat</div><div class="featured-callout__value">${featuredInfo}</div></div>` : ""}
            <div class="d-flex justify-content-between mb-1"><span class="text-dark">${line1Label}</span><span class="fw-bold">${line1Value}</span></div>
            <div class="d-flex justify-content-between mb-1"><span class="text-dark">${line2Label}</span><span class="fw-bold">${line2Value}</span></div>
            <div class="d-flex justify-content-between mb-3"><span class="text-dark">${line3Label}</span><span class="fw-bold">${line3Value}</span></div>
            <div class="border border-danger text-danger text-center fw-bold py-2 mb-3 fs-6">${priceText}</div>
            <a href="${detailLink}" class="btn w-100 fw-bold text-dark rounded-0 button-hover" style="background-color: #3ee4db;">Chi tiet</a>
          </div>
        </div>
      </div>
    `;
  }

  function init() {
    const listEl = document.getElementById("account-list");
    if (!listEl) return;

    globalThis.__APP_PAGE__ = Object.assign({}, globalThis.__APP_PAGE__, { disableAutoListInit: true });

    const filterCard = document.querySelector(".card-shadow-sm");
    const nickInput = filterCard ? filterCard.querySelector('input[type="text"]') : null;
    const selects = filterCard ? filterCard.querySelectorAll("select.form-select") : [];
    const priceSelect = selects && selects.length > 0 ? selects[0] : null;
    const sortSelect = selects && selects.length > 1 ? selects[1] : null;
    const btnSearch = filterCard ? filterCard.querySelector("button.btn-success") : null;
    const btnClear = filterCard ? filterCard.querySelector("button.btn-warning") : null;

    const paginationMount = document.createElement("div");
    paginationMount.id = "products-pagination";
    paginationMount.className = "container mb-5";
    paginationMount.style.maxWidth = "1500px";
    paginationMount.style.margin = "0 auto";
    if (listEl.parentElement) {
      listEl.parentElement.insertAdjacentElement("afterend", paginationMount);
    }

    const state = {
      page: 1,
      size: DEFAULT_SIZE,
      categoryId: null,
      sortPrice: "",
      priceRange: "",
      includeSold: false,
      nick: "",
    };

    function navigateWithQuery(next) {
      const url = new URL(globalThis.location && globalThis.location.href ? globalThis.location.href : "");
      const merged = Object.assign(
        {
          categoryId: state.categoryId,
          page: 1,
          size: state.size,
          includeSold: state.includeSold ? true : "",
          sortPrice: state.sortPrice,
          priceRange: state.priceRange,
          nick: state.nick,
        },
        next || {}
      );

      Object.entries(merged).forEach(([k, v]) => {
        if (v === undefined || v === null || v === "") url.searchParams.delete(k);
        else url.searchParams.set(k, String(v));
      });

      globalThis.location.assign(url.toString());
    }

    let inflightController = null;
    let inflightSeq = 0;

    function uiSetLoading() {
      listEl.innerHTML = `
        <div class="col-12 text-center py-5">
          <div class="spinner-border text-info" role="status" aria-label="Loading"></div>
          <div class="text-secondary mt-3 fw-bold">Dang tai du lieu...</div>
        </div>
      `;
      paginationMount.innerHTML = "";
    }

    function uiSetError(message) {
      listEl.innerHTML = `
        <div class="col-12 py-4">
          <div class="alert alert-danger mb-0">
            <strong>Loi:</strong> ${message}
          </div>
        </div>
      `;
      paginationMount.innerHTML = "";
    }

    function uiRenderItems(items) {
      const soldIds = soldIdsFromLocal();
      const visibleItems = (items || []).filter((it) => it && !isPaid(it.paid) && !soldIds.has(String(it.id)));

      if (!visibleItems.length) {
        listEl.innerHTML = `<div class='col-12 text-center py-5'><h5 class='text-secondary'>Khong co nick phu hop.</h5></div>`;
        return;
      }

      listEl.innerHTML = visibleItems.map(buildCardHtml).join("");
    }

    function uiRenderPagination(page, totalPages) {
      const p = Number(page || 1);
      const tp = Number(totalPages || 1);
      if (!Number.isFinite(tp) || tp <= 1) {
        paginationMount.innerHTML = "";
        return;
      }

      const windowSize = 5;
      const half = Math.floor(windowSize / 2);
      let start = Math.max(1, p - half);
      let end = Math.min(tp, start + windowSize - 1);
      start = Math.max(1, end - windowSize + 1);

      const pages = [];
      for (let i = start; i <= end; i++) pages.push(i);

      const li = (label, targetPage, disabled, active) => `
        <li class="page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}">
          <a class="page-link" href="#" data-page="${targetPage}">${label}</a>
        </li>
      `;

      paginationMount.innerHTML = `
        <nav aria-label="Pagination">
          <ul class="pagination justify-content-center">
            ${li("«", p - 1, p <= 1, false)}
            ${pages.map((x) => li(String(x), x, false, x === p)).join("")}
            ${li("»", p + 1, p >= tp, false)}
          </ul>
        </nav>
      `;

      paginationMount.querySelectorAll("a.page-link[data-page]").forEach((a) => {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          const next = Number(a.getAttribute("data-page"));
          if (!Number.isFinite(next) || next < 1 || next > tp || next === state.page) return;
          navigateWithQuery({ page: next });
        });
      });
    }

    function applyFiltersFromUi({ navigate } = {}) {
      state.nick = nickInput ? String(nickInput.value || "").trim() : "";
      state.priceRange = priceSelect ? normalizePriceRange(priceSelect.value) : "";
      state.sortPrice = sortSelect ? normalizeSortPrice(sortSelect.value) : "";
      state.page = 1;

      if (navigate) {
        navigateWithQuery({
          page: 1,
          size: state.size,
          sortPrice: state.sortPrice || "",
          priceRange: state.priceRange || "",
          nick: state.nick || "",
        });
        return;
      }
      load();
    }

    async function load() {
      inflightSeq += 1;
      const seq = inflightSeq;

      if (inflightController) inflightController.abort();
      inflightController = new AbortController();
      const signal = inflightController.signal;

      uiSetLoading();

      try {
        const payload = await httpGetJson(
          "/products",
          {
            categoryId: state.categoryId,
            page: state.page,
            size: state.size,
            includeSold: state.includeSold,
            sortPrice: state.sortPrice || undefined,
            priceRange: state.priceRange || undefined,
            nick: state.nick || undefined,
          },
          signal
        );
        if (seq !== inflightSeq) return;

        const items = payload && Array.isArray(payload.items) ? payload.items : [];
        uiRenderItems(items);
        uiRenderPagination(
          payload && payload.page ? payload.page : state.page,
          payload && payload.totalPages ? payload.totalPages : 1
        );
      } catch (err) {
        if (err && err.name === "AbortError") return;
        if (isNetworkOrCorsError(err)) {
          uiSetError("Khong ket noi duoc server");
          return;
        }

        const msg =
          (err && err.payload && err.payload.message) ? String(err.payload.message) :
          (err && err.message) ? String(err.message) :
          "Co loi xay ra";
        uiSetError(msg);
      }
    }

    try {
      const qs = new URLSearchParams(globalThis.location && globalThis.location.search ? globalThis.location.search : "");
      const fromQs = Number(qs.get("categoryId") || "");
      const inferred = pageToCategoryId(globalThis.location && globalThis.location.pathname);
      state.categoryId = Number.isFinite(fromQs) && fromQs > 0 ? fromQs : inferred;

      const pageRaw = Number(qs.get("page") || "");
      if (Number.isFinite(pageRaw) && pageRaw > 0) state.page = pageRaw;
      const sizeRaw = Number(qs.get("size") || "");
      if (Number.isFinite(sizeRaw) && sizeRaw > 0) state.size = sizeRaw;

      state.nick = String(qs.get("nick") || "").trim();
      state.priceRange = normalizePriceRange(qs.get("priceRange"));
      state.sortPrice = normalizeSortPrice(qs.get("sortPrice"));
      const includeSoldRaw = String(qs.get("includeSold") || "").trim().toLowerCase();
      if (includeSoldRaw === "true" || includeSoldRaw === "1") state.includeSold = true;
    } catch {
      state.categoryId = pageToCategoryId(globalThis.location && globalThis.location.pathname);
    }

    if (!state.categoryId) {
      uiSetError("Thieu categoryId");
      return;
    }

    if (nickInput && state.nick) nickInput.value = state.nick;
    if (priceSelect && state.priceRange) priceSelect.value = state.priceRange;
    if (sortSelect && state.sortPrice) sortSelect.value = state.sortPrice;

    if (btnSearch) {
      btnSearch.addEventListener("click", (e) => {
        e.preventDefault();
        applyFiltersFromUi({ navigate: true });
      });
    }

    if (btnClear) {
      btnClear.addEventListener("click", (e) => {
        e.preventDefault();
        if (nickInput) nickInput.value = "";
        if (priceSelect) priceSelect.selectedIndex = 0;
        if (sortSelect) sortSelect.selectedIndex = 0;
        state.nick = "";
        state.priceRange = "";
        state.sortPrice = "";
        state.page = 1;
        navigateWithQuery({ page: 1, nick: "", priceRange: "", sortPrice: "", includeSold: "" });
      });
    }

    if (nickInput) {
      nickInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyFiltersFromUi({ navigate: true });
        }
      });
    }

    load();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
