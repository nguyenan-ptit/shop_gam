// Admin users page loader: fetch users from BE and allow real balance top-up.
(function () {
  let usersCache = [];

  function getConfig() {
    return globalThis.__APP_CONFIG__ || {};
  }

  function requireAdminOrRedirect() {
    const role = String(localStorage.getItem("role") || "").toUpperCase();
    if (role !== "ADMIN") {
      alert("Ban khong co quyen vao trang nay!");
      globalThis.location.href = "../../index.html";
      return false;
    }
    return true;
  }

  function unwrapUsersPayload(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    if (payload && Array.isArray(payload.users)) return payload.users;
    if (payload && Array.isArray(payload.items)) return payload.items;
    return null;
  }

  function moneyVnd(value) {
    if (value === undefined || value === null || value === "") return "---";
    const n = Number(String(value).replace(/[^\d.-]/g, ""));
    if (!Number.isFinite(n)) return "---";
    return n.toLocaleString("vi-VN") + "d";
  }

  function parseMoneyVnd(value) {
    const digits = String(value || "").replace(/[^\d]/g, "");
    if (!digits) return 0;
    const n = Number(digits);
    return Number.isFinite(n) ? n : 0;
  }

  function roleBadge(roleRaw) {
    const r = String(roleRaw || "USER").toUpperCase();
    if (r === "ADMIN") {
      return { cls: "bg-danger", label: "Admin", icon: '<i class="fas fa-user-shield me-1"></i>' };
    }
    return { cls: "bg-secondary", label: "User", icon: "" };
  }

  function setTbodyHtml(html) {
    const tbody = document.getElementById("user-table-body");
    if (!tbody) return;
    tbody.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function jsQuote(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  }

  function isNumericId(s) {
    const v = String(s || "").trim();
    return /^[0-9]+$/.test(v);
  }

  function resolveUserId(btn, userIdRaw, usernameRaw) {
    const fromArg = String(userIdRaw || "").trim();
    if (fromArg && isNumericId(fromArg)) return fromArg;

    const row = btn && typeof btn.closest === "function" ? btn.closest("tr") : null;
    const fromAttr = row ? String(row.getAttribute("data-user-id") || "").trim() : "";
    if (fromAttr) return fromAttr;

    const username = String(usernameRaw || "").trim().toLowerCase();
    if (!username) return "";
    const hit = usersCache.find(
      (u) => String((u && u.username) || "").trim().toLowerCase() === username
    );
    return hit && hit.id != null ? String(hit.id) : "";
  }

  async function addBalanceApi(btn, userIdRaw, usernameRaw) {
    if (!globalThis.api || typeof globalThis.api.put !== "function") {
      alert("Thieu module API (assets/js/api.js).");
      return;
    }

    const userId = resolveUserId(btn, userIdRaw, usernameRaw);
    if (!userId) {
      alert("Khong xac dinh duoc userId de cong tien.");
      return;
    }

    const row = btn && typeof btn.closest === "function" ? btn.closest("tr") : null;
    const balanceCell = row ? row.querySelector(".user-balance") : null;
    const cachedUser = usersCache.find((u) => String((u && u.id) || "") === String(userId));
    const cachedBalance = cachedUser ? parseMoneyVnd(cachedUser.balance) : 0;
    const currentBalance = cachedBalance > 0
      ? cachedBalance
      : (balanceCell ? parseMoneyVnd(balanceCell.innerText) : 0);
    const username =
      (row && row.getAttribute("data-username")) ||
      String(usernameRaw || "").trim() ||
      `ID ${userId}`;

    const amountRaw = prompt(`Nhap so tien muon cong cho ${username}:`, "100000");
    if (amountRaw === null) return;

    const amount = parseMoneyVnd(amountRaw);
    if (!Number.isFinite(amount) || amount <= 0) {
      alert("So tien khong hop le.");
      return;
    }

    const newBalance = currentBalance + amount;
    try {
      const updated = await globalThis.api.put(`/users/${encodeURIComponent(String(userId))}`, {
        body: { balance: newBalance },
      });

      const finalBalance =
        updated && updated.balance != null ? parseMoneyVnd(updated.balance) : newBalance;

      if (balanceCell) {
        balanceCell.innerText = finalBalance.toLocaleString("vi-VN") + "d";
      }

      alert("Cong tien thanh cong!");
      await loadUsers();
    } catch (err) {
      console.error("Add balance failed:", err);
      const msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong cong duoc tien.";
      alert(msg);
    }
  }

  async function loadUsers() {
    if (!requireAdminOrRedirect()) return;

    if (!globalThis.api || typeof globalThis.api.get !== "function") {
      setTbodyHtml(
        '<tr><td colspan="6"><div class="alert alert-danger mb-0">Thieu module API (assets/js/api.js).</div></td></tr>'
      );
      return;
    }

    setTbodyHtml(
      '<tr><td colspan="6" class="text-center text-secondary py-4">Dang tai danh sach nguoi dung...</td></tr>'
    );

    const cfg = getConfig();
    const path = cfg.USERS_PATH || "/admin/users";

    try {
      const payload = await globalThis.api.get(path);
      const users = unwrapUsersPayload(payload) || [];
      usersCache = users.slice();

      if (!users.length) {
        setTbodyHtml(
          '<tr><td colspan="6" class="text-center text-secondary py-4">Khong co nguoi dung.</td></tr>'
        );
        return;
      }

      const rows = users
        .map((u) => {
          const userId = u && u.id != null ? String(u.id) : "";
          const username = String((u && u.username) || "");
          const phone = String((u && u.phone) || "");
          const rb = roleBadge(u && u.role);
          const balanceText = moneyVnd(u && (u.balance ?? u.currentBalance ?? u.userBalance));

          return `
            <tr data-user-id="${escapeHtml(userId)}" data-username="${escapeHtml(username)}">
              <td class="fw-bold text-primary">${escapeHtml(username)}</td>
              <td>${escapeHtml(phone)}</td>
              <td><span class="badge ${rb.cls} px-3 py-2 role-label">${rb.icon}${rb.label}</span></td>
              <td class="fw-bold text-success user-balance">${escapeHtml(balanceText)}</td>
              <td><span class="badge bg-success px-3 py-2 status-badge">Hoat dong</span></td>
              <td>
                <button class="btn btn-sm btn-outline-primary fw-bold" title="Cap Admin" onclick="promoteAdmin(this, '${jsQuote(
                  username
                )}')"><i class="fas fa-arrow-up"></i></button>
                <button class="btn btn-sm btn-outline-success fw-bold mx-1" title="Cong tien" onclick="addBalance(this, '${jsQuote(
                  username
                )}')"><i class="fas fa-plus-circle"></i></button>
                <button class="btn btn-sm btn-outline-danger btn-ban" title="Khoa" onclick="toggleBan(this, '${jsQuote(
                  username
                )}')"><i class="fas fa-ban"></i></button>
              </td>
            </tr>
          `;
        })
        .join("");

      setTbodyHtml(rows);
    } catch (err) {
      console.error("Load users failed:", err);
      const msg =
        (err && err.payload && err.payload.message) ||
        (err && err.message) ||
        "Khong tai duoc danh sach nguoi dung.";

      const baseUrl = typeof globalThis.api.getBaseUrl === "function" ? globalThis.api.getBaseUrl() : "";
      setTbodyHtml(
        `<tr><td colspan="6"><div class="alert alert-danger mb-0">
          <div><strong>Loi:</strong> ${escapeHtml(msg)}</div>
          <div class="mt-1"><small>Dang dung API_BASE_URL: <code>${escapeHtml(baseUrl)}</code></small></div>
        </div></td></tr>`
      );
    }
  }

  // Override the local-only function defined in manage-users.html.
  globalThis.addBalance = addBalanceApi;

  document.addEventListener("DOMContentLoaded", loadUsers);
})();
