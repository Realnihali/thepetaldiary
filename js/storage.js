/**
 * The Petal Diary — Dual-Mode Storage & Auth Layer
 * 1. If the Node.js backend (/api/health) is running, uses REST API + server DB + /uploads/.
 * 2. Otherwise, seamlessly uses IndexedDB (persistent across refreshes, supports large images)
 *    with Web Crypto SHA-256 admin authentication.
 */
(function () {
  const DB_NAME = "ThePetalDiaryDB";
  const DB_VERSION = 1;
  const DEFAULT_ADMIN_HASH =
    "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9"; // SHA-256 of "admin123" (change in Admin Settings!)
  const SESSION_KEY = "tpd_admin_token";

  let _useServer = null;

  function resolveAssetUrl(path) {
    if (!path) return "";
    if (path.startsWith("data:") || path.startsWith("http") || path.startsWith("/")) {
      return path;
    }
    const depth = window.location.pathname.includes("/collections/") ? "../" : "";
    return depth + path;
  }

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function detectBackend() {
    if (_useServer !== null) return _useServer;
    if (window.location.protocol === "file:") {
      _useServer = false;
      return false;
    }
    try {
      const res = await fetch("/api/health", { method: "GET" });
      _useServer = res.ok;
    } catch {
      _useServer = false;
    }
    return _useServer;
  }

  /* ---------------- IndexedDB Helpers ---------------- */
  function openIDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("designs")) {
          db.createObjectStore("designs", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("orders")) {
          db.createObjectStore("orders", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("enquiries")) {
          db.createObjectStore("enquiries", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetAll(storeName) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, item) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGetMeta(key) {
    const db = await openIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("meta", "readonly");
      const req = tx.objectStore("meta").get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => reject(req.error);
    });
  }

  async function ensureSeededIDB() {
    const seeded = await idbGetMeta("seeded_v1");
    if (!seeded) {
      const seeds = window.PETAL_SEED_DESIGNS || [];
      for (const item of seeds) {
        await idbPut("designs", item);
      }
      await idbPut("meta", { key: "seeded_v1", value: true });
      await idbPut("meta", {
        key: "settings",
        value: { ...window.PETAL_CONFIG.defaultSettings }
      });
      await idbPut("meta", { key: "adminPasswordHash", value: DEFAULT_ADMIN_HASH });
    }
  }

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  function getAuthHeaders() {
    const token = sessionStorage.getItem(SESSION_KEY);
    return token ? { Authorization: "Bearer " + token } : {};
  }

  /* ---------------- Public API ---------------- */
  window.PetalStorage = {
    resolveAssetUrl,

    async getDesigns({ category = "", featuredOnly = false } = {}) {
      const useServer = await detectBackend();
      let list = [];
      if (useServer) {
        const res = await fetch("/api/designs");
        list = await res.json();
      } else {
        await ensureSeededIDB();
        list = await idbGetAll("designs");
      }
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      if (category) {
        list = list.filter((d) => d.category === category);
      }
      if (featuredOnly) {
        list = list.filter((d) => Boolean(d.featured));
      }
      return list;
    },

    async getDesignById(id) {
      const all = await this.getDesigns();
      return all.find((d) => d.id === id) || null;
    },

    async saveDesign(designData, imageFile) {
      const useServer = await detectBackend();
      if (useServer) {
        const form = new FormData();
        Object.entries(designData).forEach(([k, v]) => {
          if (v !== undefined && v !== null) form.append(k, String(v));
        });
        if (imageFile) form.append("image", imageFile);

        const isEdit = Boolean(designData.id);
        const url = isEdit ? `/api/designs/${encodeURIComponent(designData.id)}` : "/api/designs";
        const res = await fetch(url, {
          method: isEdit ? "PUT" : "POST",
          headers: getAuthHeaders(),
          body: form
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to save design");
        }
        return await res.json();
      } else {
        await ensureSeededIDB();
        let imageUrl = designData.image || "";
        if (imageFile) {
          imageUrl = await fileToDataURL(imageFile);
        }
        const existing = designData.id ? await this.getDesignById(designData.id) : null;
        const record = {
          id: designData.id || "tpd-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          name: designData.name.trim(),
          category: designData.category,
          price: Number(designData.price),
          featured: Boolean(designData.featured),
          description: designData.description.trim(),
          customisationInfo: designData.customisationInfo.trim(),
          image: imageUrl || (existing ? existing.image : ""),
          createdAt: existing ? existing.createdAt : new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        await idbPut("designs", record);
        return record;
      }
    },

    async deleteDesign(id) {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch(`/api/designs/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error("Failed to delete design");
        return true;
      } else {
        await idbDelete("designs", id);
        return true;
      }
    },

    async submitOrder(orderPayload) {
      const useServer = await detectBackend();
      const record = {
        id: "ORD-" + Date.now().toString().slice(-6),
        ...orderPayload,
        status: "New",
        createdAt: new Date().toISOString()
      };
      if (useServer) {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record)
        });
        if (!res.ok) throw new Error("Could not submit order");
        return await res.json();
      } else {
        await ensureSeededIDB();
        await idbPut("orders", record);
        return record;
      }
    },

    async getOrders() {
      const useServer = await detectBackend();
      let list = [];
      if (useServer) {
        const res = await fetch("/api/orders", { headers: getAuthHeaders() });
        if (!res.ok) throw new Error("Unauthorized");
        list = await res.json();
      } else {
        await ensureSeededIDB();
        list = await idbGetAll("orders");
      }
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    async updateOrderStatus(id, status) {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({ status })
        });
        if (!res.ok) throw new Error("Failed to update order");
        return await res.json();
      } else {
        const orders = await idbGetAll("orders");
        const target = orders.find((o) => o.id === id);
        if (target) {
          target.status = status;
          await idbPut("orders", target);
        }
        return target;
      }
    },

    async submitEnquiry(payload) {
      const useServer = await detectBackend();
      const record = {
        id: "ENQ-" + Date.now().toString().slice(-6),
        ...payload,
        createdAt: new Date().toISOString()
      };
      if (useServer) {
        const res = await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record)
        });
        if (!res.ok) throw new Error("Failed to submit enquiry");
        return await res.json();
      } else {
        await ensureSeededIDB();
        await idbPut("enquiries", record);
        return record;
      }
    },

    async getEnquiries() {
      const useServer = await detectBackend();
      let list = [];
      if (useServer) {
        const res = await fetch("/api/enquiries", { headers: getAuthHeaders() });
        if (!res.ok) throw new Error("Unauthorized");
        list = await res.json();
      } else {
        await ensureSeededIDB();
        list = await idbGetAll("enquiries");
      }
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    async getSettings() {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch("/api/settings");
        if (res.ok) return await res.json();
      }
      await ensureSeededIDB();
      const saved = await idbGetMeta("settings");
      const merged = { ...window.PETAL_CONFIG.defaultSettings, ...(saved || {}) };
      if (merged.whatsappNumber === "919876543210") {
        merged.whatsappNumber = window.PETAL_CONFIG.defaultSettings.whatsappNumber;
      }
      if (merged.businessEmail === "hello@thepetaldiary.in") {
        merged.businessEmail = window.PETAL_CONFIG.defaultSettings.businessEmail;
      }
      return merged;
    },

    async saveSettings(newSettings) {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify(newSettings)
        });
        if (!res.ok) throw new Error("Failed to save settings");
        return await res.json();
      } else {
        await ensureSeededIDB();
        await idbPut("meta", { key: "settings", value: newSettings });
        return newSettings;
      }
    },

    async loginAdmin(password) {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password })
        });
        if (!res.ok) return false;
        const data = await res.json();
        sessionStorage.setItem(SESSION_KEY, data.token);
        return true;
      } else {
        await ensureSeededIDB();
        const storedHash = (await idbGetMeta("adminPasswordHash")) || DEFAULT_ADMIN_HASH;
        const inputHash = await sha256(password);
        if (inputHash === storedHash) {
          sessionStorage.setItem(SESSION_KEY, "local-admin-" + inputHash.slice(0, 12));
          return true;
        }
        return false;
      }
    },

    async changeAdminPassword(currentPassword, newPassword) {
      const useServer = await detectBackend();
      if (useServer) {
        const res = await fetch("/api/auth/change-password", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
          body: JSON.stringify({ currentPassword, newPassword })
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Password update failed");
        }
        return true;
      } else {
        const storedHash = (await idbGetMeta("adminPasswordHash")) || DEFAULT_ADMIN_HASH;
        const curHash = await sha256(currentPassword);
        if (curHash !== storedHash) {
          throw new Error("Current password is incorrect.");
        }
        const newHash = await sha256(newPassword);
        await idbPut("meta", { key: "adminPasswordHash", value: newHash });
        return true;
      }
    },

    isAdminAuthenticated() {
      return Boolean(sessionStorage.getItem(SESSION_KEY));
    },

    logoutAdmin() {
      sessionStorage.removeItem(SESSION_KEY);
    }
  };
})();
