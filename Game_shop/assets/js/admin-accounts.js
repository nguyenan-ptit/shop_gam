// Admin manage accounts: list/filter/create/update/delete via backend APIs.
(function () {
  var state = {
    categories: [],
    accounts: [],
    mode: "list", // list | add | edit
  };

  var GAME_DETAIL_SCHEMA = {
    aov: [
      { key: "tuong", label: "So Tuong", type: "number", required: true, min: 0, aliases: ["champions", "heroes"] },
      { key: "skin", label: "So Skin", type: "number", required: true, min: 0, aliases: ["skinsCount", "skinCount", "skins"] },
      { key: "rank", label: "Muc Rank", type: "text", required: true, aliases: ["bac", "hang", "tier"] },
    ],
    ff: [
      { key: "rank", label: "Muc Rank", type: "text", required: true },
      { key: "pet", label: "Co Pet", type: "boolean", required: true },
      { key: "the_vo_cuc", label: "The vo cuc", type: "boolean", required: true, aliases: ["theVoCuc"] },
    ],
    pubg: [
      { key: "rank", label: "Muc Rank", type: "text", required: true },
      { key: "rp_level", label: "RP Level", type: "number", required: true, min: 0, aliases: ["level"] },
      { key: "skin_sung", label: "Skin sung noi bat", type: "text", required: true },
    ],
    nro: [
      { key: "suc_manh", label: "Suc manh", type: "text", required: true },
      { key: "de_tu", label: "Co de tu", type: "boolean", required: true },
      { key: "hanh_tinh", label: "Hanh tinh", type: "text", required: true },
      { key: "server", label: "Server", type: "text", required: true, aliases: ["sever"] },
    ],
  };

  function requireAdminOrRedirect() {
    var role = String(localStorage.getItem("role") || "").toUpperCase();
    if (role !== "ADMIN") {
      alert("Ban khong co quyen vao khu vuc nay!");
      globalThis.location.href = "../../index.html";
      return false;
    }
    return true;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function setError(boxId, message) {
    var el = $(boxId);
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

  function parseNumberStrict(value) {
    if (value == null) return null;
    var raw = String(value).trim();
    if (!raw) return null;
    var cleaned = raw.replace(/[^\d.-]/g, "");
    if (!cleaned) return null;
    var n = Number(cleaned);
    if (!Number.isFinite(n)) return null;
    return Math.trunc(n);
  }

  function parseBooleanStrict(value) {
    if (value === true || value === false) return value;
    if (value == null) return null;
    var s = String(value).trim().toLowerCase();
    if (!s) return null;
    if (s === "true" || s === "1" || s === "yes" || s === "co") return true;
    if (s === "false" || s === "0" || s === "no" || s === "khong") return false;
    return null;
  }

  function parseItems(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.data)) return payload.data;
    return [];
  }

  function formatMoney(v) {
    return toNumber(v).toLocaleString("vi-VN") + "d";
  }

  function escHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeCategoryName(categoryId, categoryName) {
    if (categoryName) return String(categoryName);
    var id = Number(categoryId);
    if (id === 1) return "Lien Quan Mobile";
    if (id === 2) return "Free Fire";
    if (id === 3) return "PUBG Mobile";
    if (id === 4) return "Ngoc Rong Online";
    return "Khac";
  }

  function normalizeToken(value) {
    return String(value == null ? "" : value).trim().toLowerCase();
  }

  function categoryById(categoryId) {
    var id = Number(categoryId);
    if (!id) return null;
    for (var i = 0; i < state.categories.length; i += 1) {
      var c = state.categories[i];
      if (Number(c && c.id) === id) return c;
    }
    return null;
  }

  function resolveGameType(categoryId) {
    var id = Number(categoryId);
    var c = categoryById(id);
    var slug = normalizeToken(c && c.slug);
    var name = normalizeToken(c && c.name);

    if (slug.indexOf("aov") >= 0 || name.indexOf("lien quan") >= 0 || id === 1) return "aov";
    if (slug.indexOf("ff") >= 0 || name.indexOf("free fire") >= 0 || id === 2) return "ff";
    if (slug.indexOf("pubg") >= 0 || name.indexOf("pubg") >= 0 || id === 3) return "pubg";
    if (slug.indexOf("nro") >= 0 || slug.indexOf("ngoc-rong") >= 0 || name.indexOf("ngoc rong") >= 0 || id === 4) return "nro";
    return "";
  }

  function getSchemaForCategory(categoryId) {
    var gameType = resolveGameType(categoryId);
    var schema = GAME_DETAIL_SCHEMA[gameType];
    return Array.isArray(schema) ? schema : [];
  }

  function getAttributeValue(attrs, def) {
    var source = attrs && typeof attrs === "object" ? attrs : {};
    var keys = [def.key].concat(Array.isArray(def.aliases) ? def.aliases : []);

    for (var i = 0; i < keys.length; i += 1) {
      var v = source[keys[i]];
      if (v == null) continue;

      if (def.type === "number") {
        var n = parseNumberStrict(v);
        if (n == null) continue;
        return String(n);
      }

      if (def.type === "boolean") {
        var b = parseBooleanStrict(v);
        if (b == null) continue;
        return b ? "true" : "false";
      }

      var s = String(v).trim();
      if (s) return s;
    }
    return "";
  }

  function inferFeaturedInfo(attrs, gameType) {
    var a = attrs && typeof attrs === "object" ? attrs : {};
    var featured = String(a.featured_skin || a.featuredSkin || "").trim();
    if (featured) return featured;

    var skin = String(a.skin || "").trim();
    if (skin && parseNumberStrict(skin) == null) return skin;

    if (gameType === "pubg") {
      var skinSung = String(a.skin_sung || "").trim();
      if (skinSung) return skinSung;
    }

    if (gameType === "nro") {
      var sucManh = String(a.suc_manh || "").trim();
      if (sucManh) return sucManh;
    }

    return "";
  }

  function renderGameDetailFields(categoryId, attrs) {
    var container = $("acc-game-detail-fields");
    if (!container) return;

    var schema = getSchemaForCategory(categoryId);
    if (!Number(categoryId)) {
      container.innerHTML = '<div class="col-12 text-secondary">Vui long chon game de hien thi thong tin chi tiet.</div>';
      return;
    }
    if (!schema.length) {
      container.innerHTML = '<div class="col-12 text-secondary">Game nay chua co cau hinh truong chi tiet.</div>';
      return;
    }

    var html = schema
      .map(function (def) {
        var label = escHtml(def.label || def.key);
        var required = def.required ? ' <span class="text-danger">*</span>' : "";
        var id = "game-field-" + def.key;
        var requiredAttr = def.required ? "required" : "";
        var colClass = def.type === "boolean" ? "col-md-4" : "col-md-4";

        if (def.type === "boolean") {
          return (
            '<div class="' + colClass + '">' +
            '<label class="fw-bold text-secondary mb-1" for="' + id + '">' + label + required + "</label>" +
            '<select id="' + id + '" class="form-select" data-attr-key="' + escHtml(def.key) + '" data-attr-type="boolean" ' + requiredAttr + ">" +
            '<option value="">Chon</option>' +
            '<option value="true">Co</option>' +
            '<option value="false">Khong</option>' +
            "</select>" +
            "</div>"
          );
        }

        if (def.type === "number") {
          var minAttr = def.min != null ? ('min="' + String(def.min) + '"') : "";
          return (
            '<div class="' + colClass + '">' +
            '<label class="fw-bold text-secondary mb-1" for="' + id + '">' + label + required + "</label>" +
            '<input id="' + id + '" type="number" class="form-control" data-attr-key="' + escHtml(def.key) + '" data-attr-type="number" ' + minAttr + " " + requiredAttr + ">" +
            "</div>"
          );
        }

        return (
          '<div class="' + colClass + '">' +
          '<label class="fw-bold text-secondary mb-1" for="' + id + '">' + label + required + "</label>" +
          '<input id="' + id + '" type="text" class="form-control" data-attr-key="' + escHtml(def.key) + '" data-attr-type="text" ' + requiredAttr + ">" +
          "</div>"
        );
      })
      .join("");

    container.innerHTML = html;

    var sourceAttrs = attrs && typeof attrs === "object" ? attrs : {};
    schema.forEach(function (def) {
      var el = $("game-field-" + def.key);
      if (!el) return;
      var value = getAttributeValue(sourceAttrs, def);
      if (value !== "") {
        el.value = value;
      }
    });
  }

  function buildAttributesFromForm(categoryId) {
    var schema = getSchemaForCategory(categoryId);
    var gameType = resolveGameType(categoryId);
    var attrs = {};

    var featured = String(($("acc-featured-info") && $("acc-featured-info").value) || "").trim();
    if (featured) {
      attrs.featured_skin = featured;
    }

    for (var i = 0; i < schema.length; i += 1) {
      var def = schema[i];
      var el = $("game-field-" + def.key);
      var raw = String((el && el.value) || "").trim();

      if (!raw) {
        if (def.required) {
          return { ok: false, error: "Vui long nhap " + def.label + "." };
        }
        continue;
      }

      if (def.type === "number") {
        var n = parseNumberStrict(raw);
        if (n == null) {
          return { ok: false, error: def.label + " phai la so hop le." };
        }
        if (def.min != null && n < def.min) {
          return { ok: false, error: def.label + " phai >= " + def.min + "." };
        }
        attrs[def.key] = n;
        continue;
      }

      if (def.type === "boolean") {
        var b = parseBooleanStrict(raw);
        if (b == null) {
          return { ok: false, error: "Vui long chon " + def.label + "." };
        }
        attrs[def.key] = b;
        continue;
      }

      attrs[def.key] = raw;
    }

    // Compatibility aliases so existing FE pages keep reading old/new keys.
    if (gameType === "aov") {
      if (attrs.tuong != null) {
        attrs.champions = attrs.tuong;
        attrs.heroes = attrs.tuong;
      }
      if (attrs.skin != null) {
        attrs.skinsCount = attrs.skin;
        attrs.skinCount = attrs.skin;
        attrs.skins = attrs.skin;
      }
    } else if (gameType === "pubg") {
      if (attrs.rp_level != null && attrs.level == null) {
        attrs.level = attrs.rp_level;
      }
    } else if (gameType === "nro") {
      if (attrs.server && !attrs.sever) {
        attrs.sever = attrs.server;
      }
    }

    return { ok: true, attributes: attrs };
  }

  async function fetchAllProductsForAdmin() {
    var size = 100;
    var first = await globalThis.api.get("/products", {
      query: { includeSold: true, page: 1, size: size },
    });
    var all = parseItems(first).slice();
    var totalPages = toNumber(first && first.totalPages);

    for (var p = 2; p <= totalPages; p += 1) {
      var payload = await globalThis.api.get("/products", {
        query: { includeSold: true, page: p, size: size },
      });
      all = all.concat(parseItems(payload));
    }
    return all;
  }

  async function findCredentialsFromAdminTransactions(productId) {
    var pid = Number(productId);
    if (!pid || !globalThis.api || typeof globalThis.api.get !== "function") return null;

    var size = 100;
    var first = await globalThis.api.get("/admin/transactions", {
      query: { page: 1, size: size },
    });
    var totalPages = toNumber(first && first.totalPages);
    var pages = [first];

    for (var p = 2; p <= totalPages; p += 1) {
      var payload = await globalThis.api.get("/admin/transactions", {
        query: { page: p, size: size },
      });
      pages.push(payload);
    }

    for (var i = 0; i < pages.length; i += 1) {
      var items = parseItems(pages[i]);
      for (var j = 0; j < items.length; j += 1) {
        var row = items[j];
        if (Number(row && row.productId) !== pid) continue;
        var u = String((row && (row.accountUsername || row.accUsername || row.username)) || "").trim();
        var pw = String((row && (row.accountPassword || row.accPassword || row.password)) || "").trim();
        if (u || pw) {
          return { username: u, password: pw };
        }
      }
    }

    return null;
  }

  async function loadCategories() {
    var payload = await globalThis.api.get("/categories");
    var categories = parseItems(payload);
    if (!categories.length && Array.isArray(payload)) {
      categories = payload;
    }
    state.categories = categories;

    var filterGame = $("filter-game");
    var accGame = $("acc-game");
    if (!filterGame || !accGame) return;

    var optionsFilter = ['<option value="">Tat ca Game</option>'];
    var optionsForm = ['<option value="">Chon game</option>'];
    categories.forEach(function (c) {
      var id = Number(c && c.id);
      if (!Number.isFinite(id)) return;
      var name = escHtml(c.name || ("Game " + id));
      optionsFilter.push('<option value="' + id + '">' + name + "</option>");
      optionsForm.push('<option value="' + id + '">' + name + "</option>");
    });

    filterGame.innerHTML = optionsFilter.join("");
    accGame.innerHTML = optionsForm.join("");
    renderGameDetailFields(toNumber(accGame.value), {});
  }

  function parseCredentials(raw) {
    var text = String(raw || "").trim();
    var idx = text.indexOf("|");
    if (idx < 0) {
      return { username: text, password: "" };
    }
    return {
      username: text.slice(0, idx).trim(),
      password: text.slice(idx + 1).trim(),
    };
  }

  function parseDetailImages(raw) {
    var parts = String(raw || "")
      .split(/[\n,]+/)
      .map(function (x) { return x.trim(); })
      .filter(Boolean);
    return Array.from(new Set(parts));
  }

  function getStatusFromProduct(item) {
    if (item && item.status) {
      var s = String(item.status).toUpperCase();
      if (s === "SOLD") return "SOLD";
      if (s === "AVAILABLE") return "AVAILABLE";
    }
    return item && item.paid ? "SOLD" : "AVAILABLE";
  }

  function renderAccounts() {
    var tbody = $("accounts-table-body");
    if (!tbody) return;

    var codeFilter = String(($("filter-code") && $("filter-code").value) || "").trim().toLowerCase();
    var gameFilter = toNumber(($("filter-game") && $("filter-game").value) || 0);
    var statusFilter = String(($("filter-status") && $("filter-status").value) || "").toUpperCase();

    var rows = state.accounts.filter(function (a) {
      var code = String(a && a.id != null ? a.id : "").toLowerCase();
      var byCode = !codeFilter || code.indexOf(codeFilter) >= 0;
      var byGame = !gameFilter || Number(a && a.categoryId) === gameFilter;
      var status = getStatusFromProduct(a);
      var byStatus = !statusFilter || status === statusFilter;
      return byCode && byGame && byStatus;
    });

    if (!rows.length) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center text-secondary py-4">Khong co tai khoan nao phu hop.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map(function (a) {
        var id = Number(a && a.id);
        var code = escHtml(String(id));
        var game = escHtml(normalizeCategoryName(a && a.categoryId, a && a.categoryName));
        var price = formatMoney(a && a.price);
        var status = getStatusFromProduct(a);
        var badge = status === "SOLD"
          ? '<span class="badge bg-secondary px-3 py-2">Da ban</span>'
          : '<span class="badge bg-success px-3 py-2">Dang ban</span>';
        var img = escHtml(a && a.thumbImage ? a.thumbImage : "../../assets/img/products/image.png");

        return (
          "<tr>" +
          '<td><img src="' + img + '" width="60" class="rounded shadow-sm"></td>' +
          '<td class="fw-bold text-danger">' + code + "</td>" +
          '<td class="fw-bold text-dark">' + game + "</td>" +
          '<td class="fw-bold">' + price + "</td>" +
          "<td>" + badge + "</td>" +
          '<td>' +
          '<button class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="' + id + '"><i class="fas fa-edit"></i> Sua</button>' +
          '<button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="' + id + '"><i class="fas fa-trash-alt"></i></button>' +
          "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function setFormMode(mode) {
    state.mode = mode;

    var viewList = $("view-list");
    var viewAdd = $("view-add");
    var formTitle = $("form-title");
    var submitBtn = $("submit-btn");
    if (!viewList || !viewAdd || !formTitle || !submitBtn) return;

    if (mode === "add") {
      formTitle.innerHTML = '<i class="fas fa-plus-circle me-2"></i>DANG BAN NICK MOI';
      formTitle.className = "fw-bold text-success m-0";
      submitBtn.innerHTML = '<i class="fas fa-upload me-2"></i>LUU LEN HE THONG';
      submitBtn.className = "btn btn-success fw-bold px-5 py-3 shadow-sm w-50";
      $("acc-form").reset();
      $("acc-edit-id").value = "";
      if ($("acc-display-id")) {
        $("acc-display-id").value = "Tu tang sau khi luu";
      }
      $("acc-status").value = "AVAILABLE";
      setError("acc-form-error", "");
      renderGameDetailFields(toNumber(($("acc-game") && $("acc-game").value) || 0), {});
      viewList.classList.add("d-none");
      viewAdd.classList.remove("d-none");
      return;
    }

    if (mode === "edit") {
      formTitle.innerHTML = '<i class="fas fa-edit me-2"></i>CAP NHAT THONG TIN NICK';
      formTitle.className = "fw-bold text-primary m-0";
      submitBtn.innerHTML = '<i class="fas fa-save me-2"></i>LUU THAY DOI';
      submitBtn.className = "btn btn-primary fw-bold px-5 py-3 shadow-sm w-50";
      setError("acc-form-error", "");
      viewList.classList.add("d-none");
      viewAdd.classList.remove("d-none");
      return;
    }

    viewAdd.classList.add("d-none");
    viewList.classList.remove("d-none");
  }

  async function reloadAccounts() {
    setError("accounts-error", "");
    var tbody = $("accounts-table-body");
    if (tbody) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center text-secondary py-4">Dang tai danh sach nick...</td></tr>';
    }
    try {
      state.accounts = await fetchAllProductsForAdmin();
      renderAccounts();
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong tai duoc danh sach nick.";
      setError("accounts-error", msg);
      if (tbody) {
        tbody.innerHTML =
          '<tr><td colspan="6" class="text-center text-danger py-4">Tai du lieu that bai.</td></tr>';
      }
    }
  }

  async function openEditForm(productId) {
    setError("acc-form-error", "");
    try {
      var d;
      var usedFallback = false;
      try {
        d = await globalThis.api.get("/admin/products/" + encodeURIComponent(String(productId)));
      } catch (err) {
        if (err && err.status === 404) {
          // Backward-compat: older BE versions do not expose /admin/products/{id}.
          d = await globalThis.api.get("/products/" + encodeURIComponent(String(productId)));
          usedFallback = true;
        } else {
          throw err;
        }
      }

      var attrs = d && d.attributes && typeof d.attributes === "object" ? d.attributes : {};
      var detailImages = Array.isArray(d && d.images) ? d.images.map(function (x) { return x && x.imageUrl; }).filter(Boolean) : [];
      var credUser = String(d && d.accUsername ? d.accUsername : "").trim();
      var credPass = String(d && d.accPassword ? d.accPassword : "").trim();

      if ((!credUser || !credPass) && d && d.paid) {
        try {
          var fromTx = await findCredentialsFromAdminTransactions(d.id);
          if (fromTx) {
            credUser = String(fromTx.username || credUser || "").trim();
            credPass = String(fromTx.password || credPass || "").trim();
          }
        } catch (err) {
          console.warn("Fallback credentials lookup from /admin/transactions failed:", err);
        }
      }

      $("acc-edit-id").value = String(d.id);
      if ($("acc-display-id")) {
        $("acc-display-id").value = String(d.id || "");
      }
      $("acc-game").value = String(d.categoryId || "");
      $("acc-price").value = String(toNumber(d.price || 0));
      $("acc-credentials").value = credUser + "|" + credPass;
      $("acc-thumb-image").value = String(d.thumbImage || "");
      $("acc-detail-images").value = detailImages.join(", ");
      $("acc-note").value = String(d.description || "");
      $("acc-status").value = String(d.status || (d.paid ? "SOLD" : "AVAILABLE")).toUpperCase();

      var gameType = resolveGameType(d.categoryId);
      $("acc-featured-info").value = inferFeaturedInfo(attrs, gameType);
      renderGameDetailFields(d.categoryId, attrs);
      setFormMode("edit");

      if (usedFallback) {
        setError(
          "acc-form-error",
          "Backend chua co endpoint /admin/products/{id}. Dang dung fallback /products/{id}, truong Tai khoan|Mat khau co the bi trong."
        );
      } else if (!credUser || !credPass) {
        setError(
          "acc-form-error",
          "Nick nay chua co day du Tai khoan|Mat khau tu backend."
        );
      }
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong tai duoc chi tiet nick.";
      setError("accounts-error", msg);
    }
  }

  async function deleteAccount(productId) {
    if (!confirm("Xac nhan xoa nick nay?")) return;

    try {
      await globalThis.api.del("/admin/products/" + encodeURIComponent(String(productId)));
      await reloadAccounts();
      alert("Da xoa thanh cong.");
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong xoa duoc nick.";
      setError("accounts-error", msg);
    }
  }

  async function onSubmitForm(e) {
    e.preventDefault();
    setError("acc-form-error", "");

    var editId = String(($("acc-edit-id") && $("acc-edit-id").value) || "").trim();
    var categoryId = toNumber(($("acc-game") && $("acc-game").value) || 0);
    var price = toNumber(($("acc-price") && $("acc-price").value) || 0);
    var credentials = parseCredentials(($("acc-credentials") && $("acc-credentials").value) || "");
    var thumbImage = String(($("acc-thumb-image") && $("acc-thumb-image").value) || "").trim();
    var detailImages = parseDetailImages(($("acc-detail-images") && $("acc-detail-images").value) || "");
    var note = String(($("acc-note") && $("acc-note").value) || "").trim();
    var status = String(($("acc-status") && $("acc-status").value) || "AVAILABLE").toUpperCase();

    if (!categoryId || !price || !credentials.username || !credentials.password || !thumbImage) {
      setError("acc-form-error", "Vui long nhap day du thong tin bat buoc.");
      return;
    }

    var attrsResult = buildAttributesFromForm(categoryId);
    if (!attrsResult.ok) {
      setError("acc-form-error", attrsResult.error || "Thong tin chi tiet theo game chua hop le.");
      return;
    }

    var body = {
      categoryId: categoryId,
      price: Math.trunc(price),
      description: note,
      thumbImage: thumbImage,
      accUsername: credentials.username,
      accPassword: credentials.password,
      status: status,
      attributes: attrsResult.attributes,
      detailImages: detailImages,
    };
    if (editId) {
      body.title = editId;
    }

    var submitBtn = $("submit-btn");
    var oldHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>DANG XU LY...';
    }

    try {
      if (editId) {
        await globalThis.api.put("/admin/products/" + encodeURIComponent(editId), { body: body });
      } else {
        await globalThis.api.post("/admin/products", { body: body });
      }

      await reloadAccounts();
      setFormMode("list");
      alert("Luu thanh cong!");
    } catch (err) {
      var msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong luu duoc du lieu.";
      if (err && err.status === 404) {
        msg =
          "Backend chua co endpoint POST/PUT /admin/products (404). Hay restart backend ban moi trong thu muc 'Shop 3'.";
      }
      setError("acc-form-error", msg);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = oldHtml;
      }
    }
  }

  function bindEvents() {
    var filterBtn = $("btn-filter-accounts");
    if (filterBtn) {
      filterBtn.addEventListener("click", function (e) {
        e.preventDefault();
        renderAccounts();
      });
    }

    var codeFilter = $("filter-code");
    if (codeFilter) {
      codeFilter.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          renderAccounts();
        }
      });
    }

    var accGame = $("acc-game");
    if (accGame) {
      accGame.addEventListener("change", function () {
        setError("acc-form-error", "");
        renderGameDetailFields(toNumber(accGame.value), {});
      });
    }

    var tbody = $("accounts-table-body");
    if (tbody) {
      tbody.addEventListener("click", function (e) {
        var target = e.target;
        if (!(target instanceof Element)) return;
        var btn = target.closest("button[data-action]");
        if (!btn) return;
        var action = btn.getAttribute("data-action");
        var id = toNumber(btn.getAttribute("data-id"));
        if (!id) return;

        if (action === "edit") {
          openEditForm(id);
        } else if (action === "delete") {
          deleteAccount(id);
        }
      });
    }

    var form = $("acc-form");
    if (form) {
      form.addEventListener("submit", onSubmitForm);
    }
  }

  async function init() {
    if (!requireAdminOrRedirect()) return;
    if (!globalThis.api || typeof globalThis.api.get !== "function") {
      alert("Thieu module API (assets/js/api.js).");
      return;
    }

    bindEvents();
    await loadCategories();
    await reloadAccounts();
    setFormMode("list");
  }

  // Kept global because HTML already uses onclick="toggleView(...)"
  globalThis.toggleView = function (mode) {
    if (mode === "add") {
      setFormMode("add");
      return;
    }
    if (mode === "edit") {
      setFormMode("edit");
      return;
    }
    setFormMode("list");
  };

  document.addEventListener("DOMContentLoaded", init);
})();
