// =========================================================
// 0. LOGIC QUẢN LÝ TRẠNG THÁI ĐĂNG NHẬP (HEADER & SIDEBAR ĐỘNG)
// =========================================================
document.addEventListener("DOMContentLoaded", function () {
    const guestMenu = document.getElementById('guest-menu');
    const userMenu = document.getElementById('user-menu');
    const userGreeting = document.getElementById('user-greeting');
    const btnLogout = document.getElementById('btn-logout');

    const isLoggedIn = localStorage.getItem('isLoggedIn');
    const username = localStorage.getItem('username');
    const userRole = localStorage.getItem('role'); // Lấy quyền (user hoặc admin)

    // Xử lý đường dẫn cho nút Admin (để bấm ở trang chủ hay trang con đều không bị lỗi link)
    let adminLink = window.location.pathname.includes('/pages/user/') 
                    ? "../admin/dashboard.html" 
                    : "pages/admin/dashboard.html";

    if (isLoggedIn === 'true') {
        // NẾU ĐÃ ĐĂNG NHẬP
        if (guestMenu) guestMenu.classList.add('d-none');
        if (userMenu) userMenu.classList.remove('d-none');
        if (userGreeting && username) userGreeting.innerText = `Xin chào, ${username}!`;

        // ⚡ NẾU LÀ ADMIN: TỰ ĐỘNG VẼ THÊM NÚT QUẢN TRỊ ⚡
        if (userRole === 'ADMIN') {
            
            // 1. Thêm nút vào Menu ngang (Header)
            const menuList = document.querySelector('.list-unstyled');
            if (menuList && !document.getElementById('header-admin-block')) {
                const adminLi = document.createElement('li');
                adminLi.id = 'header-admin-block';
                adminLi.innerHTML = `
                    <a href="${adminLink}" class="text-decoration-none fw-bold px-3 py-2 rounded shadow-sm" style="background-color: #ffc107; color: #d35400;">
                        <i class="fas fa-cogs me-1"></i>Trang Quản Trị
                    </a>`;
                // Chèn vào trước cụm Đăng xuất/Xin chào
                const logoutItem = document.getElementById('user-menu');
                if (logoutItem && logoutItem.parentElement === menuList) {
                    menuList.insertBefore(adminLi, logoutItem);
                } else {
                    menuList.appendChild(adminLi);
                }
            }

            // 2. Thêm block lớn vào Menu dọc (Sidebar bên trái của trang Profile/History)
            const sidebarNav = document.querySelector('.nav.flex-column.nav-pills');
            if (sidebarNav && !document.getElementById('sidebar-admin-block')) {
                const adminBlock = document.createElement('a');
                adminBlock.id = 'sidebar-admin-block';
                adminBlock.href = adminLink;
                adminBlock.className = "nav-link text-start py-3 text-danger mt-3 fw-bold shadow-sm rounded";
                adminBlock.style.backgroundColor = "#f8d7da";
                adminBlock.style.border = "1px solid #f5c6cb";
                adminBlock.innerHTML = `<i class="fas fa-user-shield me-2 w-25 text-center"></i>VÀO DASHBOARD`;
                
                // Đắp khối này vào dưới cùng của Sidebar
                sidebarNav.appendChild(adminBlock);
            }
        }
    } else {
        // NẾU CHƯA ĐĂNG NHẬP
        if (guestMenu) guestMenu.classList.remove('d-none');
        if (userMenu) userMenu.classList.add('d-none');
    }

    // Logic Đăng xuất
    if (btnLogout) {
        btnLogout.addEventListener('click', function (e) {
            e.preventDefault(); 
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('username');
            localStorage.removeItem('role'); 
            localStorage.removeItem('userId');
            localStorage.removeItem('phone');
            localStorage.removeItem('balance');
            localStorage.removeItem('auth_token');
            
            // Xóa luôn giao diện Admin vừa tạo (nếu có)
            const headerAdmin = document.getElementById('header-admin-block');
            const sidebarAdmin = document.getElementById('sidebar-admin-block');
            if(headerAdmin) headerAdmin.remove();
            if(sidebarAdmin) sidebarAdmin.remove();

            window.location.href = window.location.pathname.includes('/pages/') ? "../../index.html" : "index.html";
        });
    }
});

// =========================================================
// FE <-> BE: OPTIONAL BACKEND DATA (ACCOUNTS)
// =========================================================

// Mock data fallback if backend is not available
const listAccounts = [
    {
        id: "1001",
        gameName: "Liên Quân Mobile",
        image: "assets/img/products/image.png",
        skin: "Nakroth Lôi Quang Sứ",
        champions: 105,
        skinsCount: 250,
        rank: "Cao Thủ",
        price: "500.000đ",
        tk: "nicklq01",
        mk: "123456",
        note: "Full tướng, nhiều skin hiếm."
    },
    {
        id: "1002",
        gameName: "Liên Quân Mobile",
        image: "assets/img/products/image.png",
        skin: "Raz Muay Thái",
        champions: 90,
        skinsCount: 180,
        rank: "Tinh Anh",
        price: "350.000đ",
        tk: "nicklq02",
        mk: "123456",
        note: "Acc sạch, thông tin trắng."
    },
    {
        id: "2001",
        gameName: "Ngọc Rồng Online",
        image: "assets/img/products/image copy 3.png",
        skin: "Cải trang Yardrat",
        champions: 0,
        skinsCount: 0,
        rank: "Sơ sinh",
        price: "100.000đ",
        tk: "nro_acc01",
        mk: "123456",
        note: "Sever 1, đệ tử ngon."
    },
    {
        id: "3001",
        gameName: "Free Fire",
        image: "assets/img/products/image copy 2.png",
        skin: "MP40 Mãng Xà",
        champions: 0,
        skinsCount: 0,
        rank: "Huyền Thoại",
        price: "450.000đ",
        tk: "ff_nick01",
        mk: "123456",
        note: "Nhiều súng nâng cấp."
    },
    {
        id: "4001",
        gameName: "PUBG Mobile",
        image: "assets/img/products/image copy.png",
        skin: "M416 Băng Cơ",
        champions: 0,
        skinsCount: 0,
        rank: "Chí Tôn",
        price: "800.000đ",
        tk: "pubg_nick01",
        mk: "123456",
        note: "Acc tâm huyết, full skin súng."
    }
];

function getAppConfig() {
    return globalThis.__APP_CONFIG__ || {};
}

function unwrapAccountsPayload(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    if (payload && Array.isArray(payload.accounts)) return payload.accounts;
    // /products returns a paginated shape: { page, size, totalElements, totalPages, items: [] }
    if (payload && Array.isArray(payload.items)) return payload.items;
    return null;
}

function resolveRemoteAssetUrl(assetPath, baseUrl) {
    if (!assetPath || typeof assetPath !== 'string') return "";
    if (/^https?:\/\//i.test(assetPath)) return assetPath;
    if (assetPath.startsWith('/') && baseUrl) return baseUrl.replace(/\/+$/, '') + assetPath;
    return assetPath;
}

function categoryIdToGameName(categoryId) {
    const id = Number(categoryId);
    if (id === 1) return "Liên Quân Mobile";
    // Backend category mapping (observed from /products?categoryId=...):
    // 2: Free Fire, 3: PUBG Mobile, 4: Ngọc Rồng Online
    if (id === 2) return "Free Fire";
    if (id === 3) return "PUBG Mobile";
    if (id === 4) return "Ngọc Rồng Online";
    return "";
}

function categoryIdToDetailPage(categoryId) {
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

function inferCategoryIdForPage() {
    const path = (globalThis.location && globalThis.location.pathname) ? String(globalThis.location.pathname).toLowerCase() : "";
    if (path.endsWith("aov.html")) return 1;
    if (path.endsWith("ff.html")) return 2;
    if (path.endsWith("pubg.html")) return 3;
    if (path.endsWith("nro.html")) return 4;
    if (path.endsWith("acc-detail.html")) return 1;
    if (path.endsWith("acc-ff-detail.html")) return 2;
    if (path.endsWith("acc-pubg-detail.html")) return 3;
    if (path.endsWith("nro-detail.html")) return 4;
    return null;
}

function normalizeAccount(raw, baseUrl) {
    if (!raw || typeof raw !== 'object') return null;

    const id = raw.id || raw._id || raw.code;
    if (!id) return null;

    const attributes = raw.attributes && typeof raw.attributes === 'object' ? raw.attributes : {};

    const priceRaw = (raw.price ?? raw.priceText ?? raw.price_text ?? "");
    const priceText = (typeof priceRaw === 'number')
        ? (priceRaw.toLocaleString('vi-VN') + "đ")
        : String(priceRaw || "");

    const detailImagesRaw = raw.detailImages || raw.images || raw.detail_images || [];
    const detailImages = Array.isArray(detailImagesRaw)
        ? detailImagesRaw
        : (typeof detailImagesRaw === 'string' ? detailImagesRaw.split(',').map(s => s.trim()).filter(Boolean) : []);

    const thumbImage = raw.thumbImage || raw.thumb_image || raw.thumbnail || raw.thumb || raw.image || "";
    const detailImagesResolved = (detailImages.length > 0 ? detailImages : (thumbImage ? [thumbImage] : []))
        .map(p => resolveRemoteAssetUrl(p, baseUrl))
        .filter(Boolean);

    const categoryId = raw.categoryId ?? raw.category_id ?? raw.category?.id ?? null;
    const gameName = raw.gameName || raw.game_name || raw.game || categoryIdToGameName(categoryId);

    const title = raw.title || raw.name || "";

    return {
        id: String(id),
        title,
        categoryId,
        paid: raw.paid === true,
        createdAt: raw.createdAt || raw.created_at || "",
        gameName,
        attributes,
        image: resolveRemoteAssetUrl((raw.image || raw.thumbImage || raw.thumb_image || raw.thumbnail || raw.thumb || ""), baseUrl),
        // Highlight text shown prominently on listing/detail pages.
        skin: raw.skin || raw.featuredSkin || raw.featured_skin || attributes.featured_skin || attributes.featuredSkin || attributes.skin_sung || attributes.suc_manh || "",
        champions: Number(raw.champions ?? raw.championCount ?? raw.champion_count ?? attributes.tuong ?? 0),
        skinsCount: Number(raw.skinsCount ?? raw.skinCount ?? raw.skins_count ?? raw.skin_count ?? attributes.skin ?? 0),
        rank: raw.rank || attributes.rank || "",
        price: priceText,
        tk: raw.tk || raw.accUsername || raw.username || raw.accountUsername || "",
        mk: raw.mk || raw.accPassword || raw.password || raw.accountPassword || "",
        note: raw.note || raw.description || "",
        detailImages: detailImagesResolved,
    };
}

let remoteAccountsCache = null;
let remoteAccountsPromise = null;

async function ensureAccountsLoaded() {
    if (remoteAccountsPromise) return remoteAccountsPromise;

    remoteAccountsPromise = (async () => {
        if (!globalThis.api || typeof globalThis.api.get !== 'function') return null;
        const baseUrl = (typeof globalThis.api.getBaseUrl === 'function') ? globalThis.api.getBaseUrl() : "";
        if (!baseUrl) return null;

        const cfg = getAppConfig();
        // Support both legacy "/accounts" and "products" naming from config.
        const path = cfg.ACCOUNTS_PATH || cfg.PRODUCTS_PATH || "/accounts";

        try {
            const isProductsEndpoint =
                (cfg.PRODUCTS_PATH && path === cfg.PRODUCTS_PATH) ||
                /\/products$/i.test(path);
            const pageCategoryId = inferCategoryIdForPage();
            const productsQuery = { page: 1, size: 15 };
            if (pageCategoryId != null) productsQuery.categoryId = pageCategoryId;

            const payload = await globalThis.api.get(
                path,
                isProductsEndpoint ? { query: productsQuery } : undefined
            );
            let list = unwrapAccountsPayload(payload);
            if (!list) return null;

            // If /products is paginated, load more pages when needed:
            // - Index page: load all pages (so "related" blocks and navigation are stable).
            // - Detail pages: load more pages until the requested id is found (even with categoryId present),
            //   so deep links from page 2+ never show "Nick không tồn tại".
            if (isProductsEndpoint && payload && Number(payload.totalPages) > 1) {
                const totalPages = Math.min(Number(payload.totalPages) || 1, 20);
                const pathLower = String(window.location.pathname || "").toLowerCase();
                const isDetailPage = pathLower.endsWith("detail.html") || pathLower.endsWith("-detail.html") || pathLower.includes("acc-");
                let detailId = null;
                try { detailId = new URLSearchParams(window.location.search).get("id"); } catch { }

                const shouldLoadAll = !productsQuery.categoryId; // index page
                const shouldLoadUntilFound = !!(productsQuery.categoryId && isDetailPage && detailId);

                for (let p = 2; p <= totalPages; p++) {
                    if (!shouldLoadAll && !shouldLoadUntilFound) break;
                    const nextPayload = await globalThis.api.get(path, { query: { ...productsQuery, page: p } });
                    const nextItems = unwrapAccountsPayload(nextPayload);
                    if (nextItems && nextItems.length) list = list.concat(nextItems);

                    if (shouldLoadUntilFound && nextItems && nextItems.some(it => String((it && (it.id || it._id || it.code)) || "") === String(detailId))) {
                        break;
                    }
                }
            }

            // De-dup by id
            const byId = new Map();
            list.forEach((it) => {
                const id = it && (it.id || it._id || it.code);
                if (id == null) return;
                byId.set(String(id), it);
            });
            list = Array.from(byId.values());
            remoteAccountsCache = list.map(item => normalizeAccount(item, baseUrl)).filter(Boolean);
        } catch (err) {
            console.warn("Failed to load accounts from backend; falling back to mock data.", err);
        }

        return remoteAccountsCache;
    })();

    return remoteAccountsPromise;
}

function getAccountsData() {
    return remoteAccountsCache || listAccounts;
}

// =========================================================
// USER PROFILE CACHE (FE <-> BE)
// =========================================================

function getCurrentUserId() {
    const id = localStorage.getItem("userId");
    return id == null || String(id).trim() === "" ? null : String(id).trim();
}

function getBuyHistoryStorageKey(userId) {
    const id = userId == null ? "" : String(userId).trim();
    return id ? `buy_history_user_${id}` : "";
}

function readCurrentUserBuyHistory() {
    try {
        const key = getBuyHistoryStorageKey(getCurrentUserId());
        if (!key) return [];
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeCurrentUserBuyHistory(items) {
    const key = getBuyHistoryStorageKey(getCurrentUserId());
    if (!key) return;
    const arr = Array.isArray(items) ? items : [];
    localStorage.setItem(key, JSON.stringify(arr));
}

function toNumberLike(value) {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const n = Number(String(value).replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : null;
}

function formatVnd(value) {
    const n = toNumberLike(value) || 0;
    return n.toLocaleString("vi-VN") + "đ";
}

async function fetchUserProfileById(userId) {
    if (!globalThis.api || typeof globalThis.api.get !== "function") {
        throw new Error("API module not loaded");
    }

    const id = encodeURIComponent(String(userId));
    try {
        return await globalThis.api.get(`/users/${id}`);
    } catch (err) {
        // Backward-compat: some older BE builds only have /admin/users/{id}.
        if (err && err.status === 404) {
            return await globalThis.api.get(`/admin/users/${id}`);
        }
        throw err;
    }
}

async function refreshCurrentUserCache() {
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    const userId = localStorage.getItem("userId");
    if (!isLoggedIn || !userId) return null;

    try {
        let u = await fetchUserProfileById(userId);
        if (!u || typeof u !== "object") return null;

        // Legacy sync: if FE already has phone/balance but BE row is missing them, push once.
        // This keeps "mock/localStorage" data usable after switching to BE.
        const localPhone = String(localStorage.getItem("phone") || "").trim();
        const localBalance = toNumberLike(localStorage.getItem("balance"));

        const remotePhone = u.phone == null ? "" : String(u.phone).trim();
        const remoteBalance = toNumberLike(u.balance) || 0;

        const patch = {};
        if (!remotePhone && localPhone) patch.phone = localPhone;
        if (remoteBalance === 0 && localBalance != null && localBalance > 0) patch.balance = localBalance;

        if (Object.keys(patch).length) {
            try {
                u = await globalThis.api.put(`/users/${encodeURIComponent(String(userId))}`, { body: patch });
            } catch (err) {
                console.warn("Failed to sync legacy FE fields to backend.", err);
            }
        }

        if (u.username) localStorage.setItem("username", String(u.username));
        if (u.role) localStorage.setItem("role", String(u.role).toUpperCase());
        if (u.phone !== undefined && (u.phone != null || !localPhone)) {
            // Avoid wiping an existing local phone if backend still returns null.
            localStorage.setItem("phone", u.phone == null ? "" : String(u.phone));
        }

        if (u.balance !== undefined) {
            const n = toNumberLike(u.balance);
            if (n !== null) localStorage.setItem("balance", String(Math.trunc(n)));
        }

        return u;
    } catch (err) {
        console.warn("Failed to refresh current user from backend.", err);
        return null;
    }
}

// =========================================================
// 2. HÀM CÔNG CỤ LỌC VÀ IN DANH SÁCH NICK
// =========================================================
function getAvailableAccounts() {
    const history = readCurrentUserBuyHistory();
    const soldIds = history.map(item => String(item.id));
    const isPaid = (v) => v === true || String(v).toLowerCase() === "true";
    return getAccountsData().filter(acc => !soldIds.includes(String(acc.id)) && !isPaid(acc.paid));
}

function renderAccounts() {
    const container = document.getElementById('account-list') || document.getElementById('related-accounts-list');
    if (!container) return;

    let availableAccounts = getAvailableAccounts();
    const isRelated = container.id === 'related-accounts-list';
    if (isRelated) {
        const inferredCategoryId = inferCategoryIdForPage();
        if (inferredCategoryId != null) {
            availableAccounts = availableAccounts.filter(a => Number(a.categoryId) === Number(inferredCategoryId));
        }
        try {
            const currentId = new URLSearchParams(window.location.search).get('id');
            if (currentId) availableAccounts = availableAccounts.filter(a => String(a.id) !== String(currentId));
        } catch { }
    }

    if (availableAccounts.length === 0) {
        container.innerHTML = `<div class='col-12 text-center py-5'><h5 class='text-secondary'>Shop hiện đang hết nick. Vui lòng quay lại sau!</h5></div>`;
        return;
    }

    let htmlContent = '';
    const limit = container.id === 'related-accounts-list' ? 4 : availableAccounts.length;
    
    availableAccounts.slice(0, limit).forEach(acc => {
        const attrs = (acc.attributes && typeof acc.attributes === "object") ? acc.attributes : {};
        const catId = Number(acc.categoryId);
        const featuredTheme = categoryIdToFeaturedTheme(catId);
        const yesNo = (v) => (v === true || String(v).toLowerCase() === "true") ? "Có" : "Không";

        let featuredInfo = String(attrs.featured_skin || attrs.featuredSkin || acc.skin || "").trim();
        let line1Label = "Số Tướng:";
        let line1Value = acc.champions;
        let line2Label = "Số Skin:";
        let line2Value = acc.skinsCount;
        let line3Label = "Mức Rank:";
        let line3Value = acc.rank;

        if (catId === 2) {
            if (!featuredInfo) featuredInfo = String(attrs.rank || acc.rank || "");
            line1Label = "Pet:";
            line1Value = yesNo(attrs.pet);
            line2Label = "Thẻ vô cực:";
            line2Value = yesNo(attrs.the_vo_cuc);
            line3Label = "Rank:";
            line3Value = String(attrs.rank || acc.rank || "");
        } else if (catId === 3) {
            if (!featuredInfo) featuredInfo = String(attrs.skin_sung ?? "");
            line1Label = "Level:";
            line1Value = (attrs.rp_level ?? attrs.level ?? "");
            line2Label = "Skin súng:";
            line2Value = (attrs.skin_sung ?? "");
            line3Label = "Rank:";
            line3Value = String(attrs.rank || acc.rank || "");
        } else if (catId === 4) {
            if (!featuredInfo) featuredInfo = String(attrs.suc_manh ?? "");
            line1Label = "Sức mạnh:";
            line1Value = String(attrs.suc_manh || "");
            line2Label = "Đệ tử:";
            line2Value = yesNo(attrs.de_tu);
            line3Label = "Hành tinh/Server:";
            const ht = String(attrs.hanh_tinh || "");
            const sv = String((attrs.server ?? attrs.sever ?? ""));
            line3Value = ht && sv ? `${ht} (S${sv})` : (ht || (sv ? `S${sv}` : ""));
        }

        // Xử lý link "Chi tiết" để hoạt động đúng từ cả trang chủ và trang con
        const detailPage = categoryIdToDetailPage(acc.categoryId);
        const detailLink = window.location.pathname.includes('/pages/') 
                           ? `../../${detailPage}?id=${acc.id}` 
                           : `${detailPage}?id=${acc.id}`;

        htmlContent += `
            <div class="col-12 col-sm-6 col-md-4 col-lg-3">
                <div class="card acc-card h-100 shadow-sm rounded-0">
                    <div class="position-relative">
                        <img src="${acc.image}" class="card-img-top rounded-0" alt="${acc.gameName || "Acc"}">
                        <span class="position-absolute top-0 start-0 text-white fw-bold px-2 py-1" style="background: rgba(0,0,0,0.5); font-size: 0.9rem;">MS: ${acc.id}</span>
                    </div>
                    <div class="card-body p-3" style="font-size: 0.9rem;">
                        ${featuredInfo ? `<div class="featured-callout featured-callout--${featuredTheme}"><div class="featured-callout__label"><i class="fas fa-star text-warning"></i>Nổi bật</div><div class="featured-callout__value">${featuredInfo}</div></div>` : ""}
                        <div class="d-flex justify-content-between mb-1"><span class="text-dark">${line1Label}</span><span class="fw-bold">${line1Value}</span></div>
                        <div class="d-flex justify-content-between mb-1"><span class="text-dark">${line2Label}</span><span class="fw-bold">${line2Value}</span></div>
                        <div class="d-flex justify-content-between mb-3"><span class="text-dark">${line3Label}</span><span class="fw-bold">${line3Value}</span></div>
                        <div class="border border-danger text-danger text-center fw-bold py-2 mb-3 fs-6">${acc.price}</div>
                        <a href="${detailLink}" class="btn w-100 fw-bold text-dark rounded-0 button-hover" style="background-color: #3ee4db;">Chi tiết</a>
                    </div>
                </div>
            </div>
        `;
    });
    container.innerHTML = htmlContent;
}

// Chạy hàm in danh sách



// =========================================================
// 3. LOGIC TRANG CHI TIẾT (acc-detail.html)
// =========================================================
function initDetailPage() {
    const detailIdElement = document.getElementById('detail-id');
    
    if (detailIdElement) {
        const urlParams = new URLSearchParams(window.location.search);
        const accountId = urlParams.get('id');

        if (accountId) {
            const acc = getAvailableAccounts().find(item => item.id === accountId);

            if (acc) {
                const attrs = (acc.attributes && typeof acc.attributes === "object") ? acc.attributes : {};
                const catId = Number(acc.categoryId);

                const yesNo = (v) => (v === true || String(v).toLowerCase() === "true") ? "Có" : "Không";
                const getRowEls = (valueId) => {
                    const valueEl = document.getElementById(valueId);
                    const rowEl = valueEl ? valueEl.closest("div.d-flex") : null;
                    const labelEl = rowEl ? rowEl.querySelector("span.text-secondary") : null;
                    return { valueEl, rowEl, labelEl };
                };
                const setRow = (valueId, labelHtml, valueText) => {
                    const { valueEl, labelEl } = getRowEls(valueId);
                    if (labelEl && labelHtml) labelEl.innerHTML = labelHtml;
                    if (valueEl) valueEl.innerText = (valueText == null ? "" : String(valueText));
                };
                const setFeaturedInfo = (valueText, theme) => {
                    const priceEl = document.getElementById("detail-price");
                    if (!priceEl) return;

                    let featuredEl = document.getElementById("detail-featured-info");
                    if (!featuredEl) {
                        featuredEl = document.createElement("div");
                        featuredEl.id = "detail-featured-info";
                        featuredEl.className = "featured-callout mb-3";
                        priceEl.insertAdjacentElement("afterend", featuredEl);
                    }

                    const text = String(valueText == null ? "" : valueText).trim();
                    if (!text) {
                        featuredEl.classList.add("d-none");
                        featuredEl.innerHTML = "";
                        return;
                    }

                    featuredEl.classList.remove("d-none");
                    featuredEl.className = `featured-callout featured-callout--${theme || "aov"} mb-3`;
                    featuredEl.innerHTML = `<div class="featured-callout__label"><i class="fas fa-star text-warning"></i>Nổi bật</div><div class="featured-callout__value">${text}</div>`;
                };

                // Đổ dữ liệu text
                const breadcrumb = document.getElementById('detail-breadcrumb');
                if(breadcrumb) breadcrumb.innerText = `Acc ${acc.gameName} #${acc.id}`;
                detailIdElement.innerText = `MÃ SỐ: ${acc.id}`;
                document.getElementById('detail-price').innerText = acc.price;
                const featuredText = String(attrs.featured_skin || attrs.featuredSkin || acc.skin || attrs.skin_sung || attrs.suc_manh || "").trim();
                setFeaturedInfo(featuredText, categoryIdToFeaturedTheme(catId));

                if (catId === 2) {
                    // Free Fire: { pet: boolean, rank: string, the_vo_cuc: boolean }
                    setRow("detail-champs", `<i class="fas fa-paw me-2"></i>Pet:`, yesNo(attrs.pet));
                    setRow("detail-skins", `<i class="fas fa-ticket-alt me-2"></i>Thẻ vô cực:`, yesNo(attrs.the_vo_cuc));
                    setRow("detail-rank", `<i class="fas fa-medal me-2 text-warning"></i>Rank:`, (attrs.rank || acc.rank || ""));
                } else if (catId === 3) {
                    // PUBG Mobile: { rank, rp_level, skin_sung }
                    setRow("detail-champs", `<i class="fas fa-level-up-alt me-2"></i>Level:`, (attrs.rp_level ?? attrs.level ?? ""));
                    setRow("detail-skins", `<i class="fas fa-crosshairs me-2"></i>Skin súng:`, (attrs.skin_sung ?? ""));
                    setRow("detail-rank", `<i class="fas fa-medal me-2 text-warning"></i>Rank:`, (attrs.rank || acc.rank || ""));
                } else if (catId === 4) {
                    // Ngọc Rồng Online: { de_tu, hanh_tinh, server }
                    setRow("detail-champs", `<i class="fas fa-bolt me-2"></i>Sức mạnh:`, (attrs.suc_manh || ""));
                    setRow("detail-skins", `<i class="fas fa-user-friends me-2"></i>Đệ tử:`, yesNo(attrs.de_tu));
                    setRow("detail-rank", `<i class="fas fa-globe-asia me-2"></i>Hành tinh:`, (attrs.hanh_tinh || ""));
                    setRow("detail-server", `<i class="fas fa-server me-2"></i>Server:`, (attrs.server ?? attrs.sever ?? ""));
                } else {
                    // Default (AOV + others): prefer AOV-style keys if present.
                    const tuong = (attrs.tuong ?? acc.champions);
                    const skinCount = (attrs.skin ?? acc.skinsCount);
                    const rank = (attrs.rank ?? acc.rank ?? "");
                    setRow("detail-champs", `<i class="fas fa-user-shield me-2"></i>Tướng:`, tuong);
                    setRow("detail-skins", `<i class="fas fa-tshirt me-2"></i>Skin:`, skinCount);
                    setRow("detail-rank", `<i class="fas fa-medal me-2 text-warning"></i>Rank:`, rank);
                }

                const noteEl = document.getElementById('detail-note');
                if (noteEl) noteEl.innerText = acc.note || "Không có ghi chú thêm.";

                // Đổ dữ liệu Slider
                const carouselInner = document.getElementById('detail-carousel-inner');
                if (carouselInner) {
                    let slideHTML = '';
                    const imagesToLoad = (acc.detailImages && acc.detailImages.length > 0) ? acc.detailImages : [acc.image];
                    imagesToLoad.forEach((imgSrc, index) => {
                        slideHTML += `<div class="carousel-item ${index === 0 ? 'active' : ''}"><img src="${imgSrc}" class="d-block w-100 rounded shadow-sm" alt="Ảnh chi tiết"></div>`;
                    });
                    carouselInner.innerHTML = slideHTML;
                }

                // NÚT MUA NGAY
                const btnBuyNow = document.getElementById('btn-buy-now');
                if (btnBuyNow) {
                    btnBuyNow.addEventListener('click', async function (e) {
                        e.preventDefault();
                        const isUserLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
                        
                        if (!isUserLoggedIn) {
                            alert("Bạn cần đăng nhập tài khoản để thực hiện giao dịch này nhé!");
                            const loginPage = window.location.pathname.includes('/pages/') 
                                              ? "auth/login.html" 
                                              : "pages/auth/login.html";
                            window.location.href = loginPage; 
                            return;
                        }

                        // Keep FE display in sync with BE (BE is source of truth for balance).
                        await refreshCurrentUserCache();

                        // Đổ dữ liệu vào Modal
                        const modalAccId = document.getElementById('modal-acc-id');
                        const modalAccPrice = document.getElementById('modal-acc-price');
                        const modalBalanceElem = document.getElementById('modal-user-balance');
                        
                        if (modalAccId) modalAccId.innerText = "#" + acc.id;
                        if (modalAccPrice) modalAccPrice.innerText = acc.price;
                        if (modalBalanceElem) {
                            // Balance is validated on backend during order creation.
                            const rawBalance = localStorage.getItem('balance') || "";
                            const userBalance = parseInt(rawBalance.toString().replace(/\D/g, '')) || 0;
                            modalBalanceElem.innerText = userBalance ? formatVnd(userBalance) : "---";
                        }

                        const alertBox = document.querySelector('#buyAccountModal .alert-danger');
                        const modalFooter = document.querySelector('#buyAccountModal .modal-footer');

                        if (alertBox) {
                            alertBox.classList.add('d-none');
                            alertBox.textContent = "Giao dịch thất bại. Vui lòng thử lại.";
                        }
                        if (modalFooter) {
                            modalFooter.innerHTML =
                                `<button type="button" class="btn btn-secondary px-4 fw-bold" data-bs-dismiss="modal">Hủy bỏ</button>` +
                                `<a href="pages/user/deposit.html" class="btn px-4 fw-bold text-dark" style="background-color: #ffc107;">Nạp tiền</a>` +
                                `<button id="btn-confirm-buy-real" class="btn px-4 fw-bold text-dark" style="background-color: #3ee4db;">XÁC NHẬN MUA</button>`;
                        }

                        const confirmBtn = document.getElementById('btn-confirm-buy-real');
                        if (confirmBtn) {
                            confirmBtn.onclick = async function () {
                                confirmBtn.disabled = true;
                                const oldText = confirmBtn.innerText;
                                confirmBtn.innerText = "ĐANG XỬ LÝ...";

                                try {
                                    await processPurchase(acc.id);
                                    // processPurchase will redirect on success.
                                } catch (err) {
                                    const status = err && err.status;
                                    if (status === 409) {
                                        if (alertBox) {
                                            alertBox.classList.remove('d-none');
                                            alertBox.textContent = "Nick đã bán hoặc bạn không đủ tiền.";
                                        } else {
                                            alert("Nick đã bán hoặc bạn không đủ tiền.");
                                        }
                                    } else {
                                        console.error("Create order failed:", err);
                                        const serverMsg =
                                            (err && err.payload && err.payload.message) ? String(err.payload.message) :
                                            (err && err.message) ? String(err.message) :
                                            "";
                                        if (alertBox) {
                                            alertBox.classList.remove('d-none');
                                            alertBox.textContent = serverMsg
                                                ? `Không mua được: ${serverMsg}`
                                                : "Không kết nối được server hoặc có lỗi hệ thống.";
                                        } else {
                                            alert(serverMsg
                                                ? `Không mua được: ${serverMsg}`
                                                : "Không kết nối được server hoặc có lỗi hệ thống.");
                                        }
                                    }
                                } finally {
                                    confirmBtn.disabled = false;
                                    confirmBtn.innerText = oldText;
                                }
                            };
                        }

                        const buyModal = new bootstrap.Modal(document.getElementById('buyAccountModal'));
                        buyModal.show();
                    });
                }
            } else {
                alert("Nick này không tồn tại hoặc đã được bán!");
                const homePage = window.location.pathname.includes('/pages/') ? "../../index.html" : "index.html";
                window.location.href = homePage; 
            }
        }
    }
}

// =========================================================
// 4. HÀM XỬ LÝ THANH TOÁN (MUA HÀNG)
// =========================================================
async function processPurchase(accId) {
    const userId = getCurrentUserId();
    if (!userId) {
        throw new Error("Missing userId. Please login again.");
    }
    if (!globalThis.api || typeof globalThis.api.post !== 'function') {
        throw new Error("API module not loaded");
    }

    const account = getAccountsData().find(item => String(item.id) === String(accId));
    if (!account) {
        const err = new Error("Product not found");
        err.status = 404;
        throw err;
    }

    const cfg = getAppConfig();
    const tmpl = (cfg && cfg.ORDERS_PATH_TEMPLATE) ? String(cfg.ORDERS_PATH_TEMPLATE) : "/users/{userId}/orders";
    const ordersPath = tmpl.replace("{userId}", encodeURIComponent(String(userId)));

    // Call backend to create order (backend validates balance + sold state).
    const res = await globalThis.api.post(ordersPath, { body: { productId: Number(accId) } });

    // Fetch delivered game credentials from backend (source of truth).
    let deliveredUsername = "";
    let deliveredPassword = "";
    try {
        const orderId = res && res.orderId;
        if (orderId != null) {
            const credsPath = `/users/${encodeURIComponent(String(userId))}/transactions/${encodeURIComponent(String(orderId))}/account`;
            const creds = await globalThis.api.get(credsPath);
            deliveredUsername = String((creds && (creds.username || creds.accUsername || creds.accountUsername)) || "");
            deliveredPassword = String((creds && (creds.password || creds.accPassword || creds.accountPassword)) || "");
        }
    } catch (err) {
        console.warn("Could not fetch delivered account credentials; fallback to cached fields.", err);
    }

    // Persist to local history so FE hides this item immediately on other pages.
    try {
        let history = readCurrentUserBuyHistory();
        const newRecord = {
            id: account.id,
            gameName: account.gameName,
            skin: account.skin,
            price: account.price,
            date: new Date().toLocaleString('vi-VN'),
            tk: deliveredUsername || account.tk || "",
            mk: deliveredPassword || account.mk || "",
            orderId: res && res.orderId,
            status: res && res.status,
            buyerUserId: String(userId),
        };
        history.unshift(newRecord);
        writeCurrentUserBuyHistory(history);
    } catch { }

    alert("Mua thành công! Chuyển hướng đến Lịch sử...");
    window.location.href = (window.location.pathname.includes('/pages/') ? '' : 'pages/user/') + "history.html";
}

// =========================================================
// AUTHENTICATION: LOGIN & LOGOUT
// =========================================================

/**
 * Đăng nhập người dùng bằng cách gọi backend
 * @param {string} username
 * @param {string} password
 * @returns {Promise<Object>} User data: { id, username, role }
 */
async function loginUser(username, password) {
    if (!globalThis.api || typeof globalThis.api.post !== 'function') {
        throw new Error("API module not loaded");
    }

    const cfg = getAppConfig();
    const loginPath = cfg.LOGIN_PATH || "/auth/login";

    try {
        const response = await globalThis.api.post(loginPath, {
            body: { username, password }
        });

        // Lưu user data vào localStorage
        if (response && response.id != null) {
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userId', String(response.id));
            localStorage.setItem('username', response.username || username);
            const normalizedRole = String(response.role || 'USER').toUpperCase();
            localStorage.setItem('role', normalizedRole);
            if (response.phone !== undefined && response.phone != null && String(response.phone).trim() !== "") {
                localStorage.setItem("phone", String(response.phone));
            }
            if (response.balance !== undefined) {
                const n = toNumberLike(response.balance);
                if (n !== null) localStorage.setItem("balance", String(Math.trunc(n)));
            }
            // Có thể lưu thêm token nếu backend trả về
            if (response.token) {
                localStorage.setItem('auth_token', response.token);
            }
            // Best-effort refresh to get the latest profile/balance.
            await refreshCurrentUserCache();
            return response;
        } else {
            throw new Error("Invalid response from server");
        }
    } catch (err) {
        console.error("Login failed:", err);
        throw err;
    }
}

/**
 * Kiểm tra xem user hiện tại có phải admin không
 */
function isUserAdmin() {
    return String(localStorage.getItem('role') || "").toUpperCase() === 'ADMIN';
}

// =========================================================
// USER PROFILE PAGE (profile.html)
// =========================================================

async function initUserProfilePage() {
    const balanceInput = document.getElementById("input-balance");
    const phoneInput = document.getElementById("input-phone");
    const currentPasswordInput = document.getElementById("input-current-password");
    const newPasswordInput = document.getElementById("input-new-password");
    const confirmPasswordInput = document.getElementById("input-confirm-password");
    const sidebarBalance = document.getElementById("sidebar-balance");
    const usernameInput = document.getElementById("input-username");
    const displayUsername = document.getElementById("display-username");
    const saveBtn = document.getElementById("btn-save-profile");
    const currentPasswordError = document.getElementById("error-current-password");
    const newPasswordError = document.getElementById("error-new-password");
    const confirmPasswordError = document.getElementById("error-confirm-password");
    const passwordUpdateMessage = document.getElementById("password-update-message");

    // Not on profile page.
    if (!balanceInput && !phoneInput && !sidebarBalance) return;

    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    if (!isLoggedIn) {
        alert("Vui lòng đăng nhập để xem thông tin!");
        globalThis.location.href = "../auth/login.html";
        return;
    }

    await refreshCurrentUserCache();

    const username = localStorage.getItem("username") || "Khách hàng";
    const phone = localStorage.getItem("phone") || "";
    const balance = localStorage.getItem("balance") || "0";

    if (displayUsername) displayUsername.innerText = username;
    if (usernameInput) usernameInput.value = username;

    const balText = formatVnd(balance);
    if (sidebarBalance) sidebarBalance.innerText = balText;
    if (balanceInput) balanceInput.value = balText;

    if (phoneInput) phoneInput.value = phone;

    function clearFieldError(inputEl, errorEl) {
        if (inputEl) inputEl.classList.remove("is-invalid");
        if (errorEl) {
            errorEl.innerText = "";
            errorEl.classList.add("d-none");
        }
    }

    function showFieldError(inputEl, errorEl, message) {
        if (inputEl) inputEl.classList.add("is-invalid");
        if (errorEl) {
            errorEl.innerText = String(message || "Dữ liệu không hợp lệ.");
            errorEl.classList.remove("d-none");
        }
    }

    function clearPasswordMessage() {
        if (!passwordUpdateMessage) return;
        passwordUpdateMessage.innerText = "";
        passwordUpdateMessage.classList.add("d-none");
        passwordUpdateMessage.classList.remove("text-danger", "text-success");
    }

    function showPasswordMessage(message, isError) {
        if (!passwordUpdateMessage) return;
        passwordUpdateMessage.innerText = String(message || "");
        passwordUpdateMessage.classList.remove("d-none", "text-danger", "text-success");
        passwordUpdateMessage.classList.add(isError ? "text-danger" : "text-success");
    }

    function clearPasswordValidationUi() {
        clearFieldError(currentPasswordInput, currentPasswordError);
        clearFieldError(newPasswordInput, newPasswordError);
        clearFieldError(confirmPasswordInput, confirmPasswordError);
        clearPasswordMessage();
    }

    if (currentPasswordInput) {
        currentPasswordInput.addEventListener("input", function () {
            clearFieldError(currentPasswordInput, currentPasswordError);
            clearPasswordMessage();
        });
    }
    if (newPasswordInput) {
        newPasswordInput.addEventListener("input", function () {
            clearFieldError(newPasswordInput, newPasswordError);
            clearPasswordMessage();
        });
    }
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener("input", function () {
            clearFieldError(confirmPasswordInput, confirmPasswordError);
            clearPasswordMessage();
        });
    }

    if (saveBtn && phoneInput) {
        saveBtn.onclick = async function () {
            const userId = localStorage.getItem("userId");
            if (!userId) {
                alert("Thiếu userId. Vui lòng đăng nhập lại.");
                globalThis.location.href = "../auth/login.html";
                return;
            }

            const newPhone = String(phoneInput.value || "").trim();
            const currentPassword = String((currentPasswordInput && currentPasswordInput.value) || "");
            const newPassword = String((newPasswordInput && newPasswordInput.value) || "");
            const confirmPassword = String((confirmPasswordInput && confirmPasswordInput.value) || "");
            const wantsPasswordChange = !!(currentPassword || newPassword || confirmPassword);

            clearPasswordValidationUi();

            if (wantsPasswordChange) {
                let firstInvalidInput = null;

                if (!currentPassword) {
                    showFieldError(currentPasswordInput, currentPasswordError, "Vui lòng nhập mật khẩu hiện tại.");
                    firstInvalidInput = firstInvalidInput || currentPasswordInput;
                }
                if (!newPassword) {
                    showFieldError(newPasswordInput, newPasswordError, "Vui lòng nhập mật khẩu mới.");
                    firstInvalidInput = firstInvalidInput || newPasswordInput;
                }
                if (!confirmPassword) {
                    showFieldError(confirmPasswordInput, confirmPasswordError, "Vui lòng nhập lại mật khẩu mới.");
                    firstInvalidInput = firstInvalidInput || confirmPasswordInput;
                }
                if (newPassword && newPassword.length < 6) {
                    showFieldError(newPasswordInput, newPasswordError, "Mật khẩu mới phải có ít nhất 6 ký tự.");
                    firstInvalidInput = firstInvalidInput || newPasswordInput;
                }
                if (newPassword && confirmPassword && newPassword !== confirmPassword) {
                    showFieldError(confirmPasswordInput, confirmPasswordError, "Mật khẩu mới và nhập lại mật khẩu chưa khớp.");
                    firstInvalidInput = firstInvalidInput || confirmPasswordInput;
                }

                if (firstInvalidInput) {
                    firstInvalidInput.focus();
                    return;
                }
            }

            const requestBody = { phone: newPhone };
            if (wantsPasswordChange) {
                requestBody.currentPassword = currentPassword;
                requestBody.newPassword = newPassword;
                requestBody.confirmNewPassword = confirmPassword;
            }

            try {
                const res = await globalThis.api.put(`/users/${encodeURIComponent(String(userId))}`, {
                    body: requestBody
                });

                if (wantsPasswordChange) {
                    const loginPath = (getAppConfig().LOGIN_PATH || "/auth/login");
                    const verifyRes = await globalThis.api.post(loginPath, {
                        body: { username, password: newPassword }
                    });
                    if (!verifyRes || verifyRes.id == null) {
                        const verifyErr = new Error("Mật khẩu chưa được cập nhật trên server.");
                        verifyErr.code = "PASSWORD_NOT_UPDATED";
                        throw verifyErr;
                    }
                }

                if (res && res.phone !== undefined) {
                    localStorage.setItem("phone", res.phone == null ? "" : String(res.phone));
                } else {
                    localStorage.setItem("phone", newPhone);
                }

                if (currentPasswordInput) currentPasswordInput.value = "";
                if (newPasswordInput) newPasswordInput.value = "";
                if (confirmPasswordInput) confirmPasswordInput.value = "";
                clearPasswordValidationUi();

                if (wantsPasswordChange) {
                    showPasswordMessage("Cập nhật thông tin và đổi mật khẩu thành công!", false);
                } else {
                    alert("Cập nhật thành công!");
                }
            } catch (err) {
                console.error("Update profile failed:", err);
                let msg =
                    (err && err.payload && err.payload.message) ||
                    (err && err.message) ||
                    "Không cập nhật được thông tin.";

                if (wantsPasswordChange && (err && (err.status === 401 || err.code === "PASSWORD_NOT_UPDATED"))) {
                    msg = "Đổi mật khẩu chưa thành công. Vui lòng kiểm tra lại mật khẩu hiện tại hoặc khởi động lại backend bản mới.";
                }
                if (wantsPasswordChange) {
                    const normalized = String(msg).toLowerCase();
                    if (normalized.includes("current password")) {
                        showFieldError(currentPasswordInput, currentPasswordError, "Mật khẩu hiện tại không đúng.");
                    } else if (normalized.includes("confirm password") || normalized.includes("khớp") || normalized.includes("do not match")) {
                        showFieldError(confirmPasswordInput, confirmPasswordError, "Nhập lại mật khẩu mới chưa khớp.");
                    } else if (normalized.includes("at least 6") || normalized.includes("ít nhất 6")) {
                        showFieldError(newPasswordInput, newPasswordError, "Mật khẩu mới phải có ít nhất 6 ký tự.");
                    }
                    showPasswordMessage(msg, true);
                } else {
                    alert(msg);
                }
            }
        };
    }
}

document.addEventListener("DOMContentLoaded", initUserProfilePage);

// =========================================================
// 5. INIT (LOAD BACKEND DATA FIRST, THEN RENDER)
// =========================================================
document.addEventListener("DOMContentLoaded", async function () {
    // Some pages (e.g. aov.html) have their own data loader and must disable the default list init
    // to avoid duplicate API calls and flicker.
    if (globalThis.__APP_PAGE__ && globalThis.__APP_PAGE__.disableAutoListInit) {
        return;
    }
    await ensureAccountsLoaded();
    renderAccounts();
    initDetailPage();
});
