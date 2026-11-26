/**
 * The Petal Diary — Admin Dashboard Logic
 * Handles authentication, adding/editing/deleting designs, individual INR pricing,
 * image upload & replacement, featured toggles, orders, enquiries, and studio settings.
 */
document.addEventListener("DOMContentLoaded", () => {
  const loginView = document.getElementById("admin-login-view");
  const dashView = document.getElementById("admin-dashboard-view");
  const loginForm = document.getElementById("admin-login-form");
  const logoutBtn = document.getElementById("admin-logout-btn");

  const catSelect = document.getElementById("df-category");
  if (catSelect) {
    catSelect.innerHTML = window.PETAL_CONFIG.categories
      .map((c) => `<option value="${window.PetalUI.escapeHtml(c.name)}">${window.PetalUI.escapeHtml(c.name)}</option>`)
      .join("");
  }

  function syncAuthUI() {
    if (window.PetalStorage.isAdminAuthenticated()) {
      loginView.style.display = "none";
      dashView.style.display = "block";
      loadDashboardData();
    } else {
      loginView.style.display = "block";
      dashView.style.display = "none";
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pwd = document.getElementById("admin-password-input").value;
    const ok = await window.PetalStorage.loginAdmin(pwd);
    if (ok) {
      document.getElementById("admin-password-input").value = "";
      window.PetalUI.showToast("Welcome back to The Petal Diary Studio.", "success");
      syncAuthUI();
    } else {
      window.PetalUI.showToast("Incorrect administrator password.", "error");
    }
  });

  logoutBtn.addEventListener("click", () => {
    window.PetalStorage.logoutAdmin();
    syncAuthUI();
  });

  // Tabs
  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("panel-" + tab.dataset.tab).classList.add("active");
    });
  });

  // Image Preview on file select
  const fileInput = document.getElementById("df-image");
  const previewImg = document.getElementById("df-preview");
  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        previewImg.src = reader.result;
        previewImg.classList.add("has-img");
      };
      reader.readAsDataURL(file);
    }
  });

  function resetDesignForm() {
    document.getElementById("admin-design-form").reset();
    document.getElementById("df-id").value = "";
    document.getElementById("df-existing-image").value = "";
    document.getElementById("design-form-heading").textContent = "Add New Design";
    document.getElementById("df-submit-btn").textContent = "Save Design";
    document.getElementById("df-cancel-btn").style.display = "none";
    previewImg.src = "";
    previewImg.classList.remove("has-img");
  }

  document.getElementById("df-cancel-btn").addEventListener("click", resetDesignForm);

  // Add / Update Design
  document.getElementById("admin-design-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("df-id").value;
    const existingImage = document.getElementById("df-existing-image").value;
    const file = fileInput.files[0];

    if (!id && !file) {
      window.PetalUI.showToast("Please upload a preview image for the new design.", "error");
      return;
    }

    const payload = {
      id: id || undefined,
      name: document.getElementById("df-name").value,
      category: document.getElementById("df-category").value,
      price: Number(document.getElementById("df-price").value),
      description: document.getElementById("df-description").value,
      customisationInfo: document.getElementById("df-custom").value,
      featured: document.getElementById("df-featured").checked,
      image: existingImage
    };

    try {
      await window.PetalStorage.saveDesign(payload, file);
      window.PetalUI.showToast(id ? "Design updated successfully!" : "New design added to catalogue!", "success");
      resetDesignForm();
      await loadDesignsTable();
    } catch (err) {
      window.PetalUI.showToast(err.message || "Error saving design.", "error");
    }
  });

  async function loadDesignsTable() {
    const designs = await window.PetalStorage.getDesigns();
    const tbody = document.getElementById("admin-designs-tbody");
    if (designs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--ink-muted);">No designs yet. Add your first design on the left.</td></tr>`;
      return;
    }

    tbody.innerHTML = designs
      .map(
        (d) => `
      <tr>
        <td><img src="${window.PetalUI.escapeHtml(window.PetalStorage.resolveAssetUrl(d.image))}" class="admin-thumb" alt="${window.PetalUI.escapeHtml(d.name)}" /></td>
        <td>
          <strong>${window.PetalUI.escapeHtml(d.name)}</strong><br/>
          <small style="color:var(--ink-muted);">${window.PetalUI.escapeHtml(d.category)}</small>
        </td>
        <td><strong>${window.PetalUI.formatINR(d.price)}</strong></td>
        <td>
          <button type="button" class="badge ${d.featured ? "badge--featured" : ""}" style="border:1px solid var(--border-subtle); cursor:pointer;" data-toggle-featured="${window.PetalUI.escapeHtml(d.id)}">
            ${d.featured ? "★ Featured" : "Standard"}
          </button>
        </td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn--outline btn--sm" data-edit-id="${window.PetalUI.escapeHtml(d.id)}">Edit</button>
            <button type="button" class="btn btn--danger btn--sm" data-delete-id="${window.PetalUI.escapeHtml(d.id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = designs.find((x) => x.id === btn.dataset.editId);
        if (!target) return;
        document.getElementById("df-id").value = target.id;
        document.getElementById("df-existing-image").value = target.image;
        document.getElementById("df-name").value = target.name;
        document.getElementById("df-category").value = target.category;
        document.getElementById("df-price").value = target.price;
        document.getElementById("df-description").value = target.description;
        document.getElementById("df-custom").value = target.customisationInfo || "";
        document.getElementById("df-featured").checked = Boolean(target.featured);
        previewImg.src = window.PetalStorage.resolveAssetUrl(target.image);
        previewImg.classList.add("has-img");
        document.getElementById("design-form-heading").textContent = "Edit Design";
        document.getElementById("df-submit-btn").textContent = "Update Design";
        document.getElementById("df-cancel-btn").style.display = "inline-flex";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    tbody.querySelectorAll("[data-toggle-featured]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = designs.find((x) => x.id === btn.dataset.toggleFeatured);
        if (!target) return;
        await window.PetalStorage.saveDesign({ ...target, featured: !target.featured }, null);
        window.PetalUI.showToast("Featured status updated.", "success");
        await loadDesignsTable();
      });
    });

    tbody.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this invitation design permanently?")) return;
        await window.PetalStorage.deleteDesign(btn.dataset.deleteId);
        window.PetalUI.showToast("Design deleted.", "success");
        await loadDesignsTable();
      });
    });
  }

  async function loadOrdersTable() {
    const orders = await window.PetalStorage.getOrders();
    document.getElementById("orders-count").textContent = orders.length;
    const tbody = document.getElementById("admin-orders-tbody");
    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--ink-muted);">No customer orders yet.</td></tr>`;
      return;
    }

    const statuses = ["New", "In Progress", "Proof Sent", "Completed", "Cancelled"];
    tbody.innerHTML = orders
      .map(
        (o) => `
      <tr>
        <td>
          <strong>${window.PetalUI.escapeHtml(o.id)}</strong><br/>
          <small style="color:var(--ink-muted);">${new Date(o.createdAt).toLocaleString("en-IN")}</small>
        </td>
        <td>
          <strong>${window.PetalUI.escapeHtml(o.designName)}</strong><br/>
          <small>${window.PetalUI.escapeHtml(o.category)} • ${window.PetalUI.formatINR(o.price)}</small>
        </td>
        <td>
          <strong>${window.PetalUI.escapeHtml(o.customerName)}</strong><br/>
          <small>${window.PetalUI.escapeHtml(o.customerEmail)}</small><br/>
          <small>WA: ${window.PetalUI.escapeHtml(o.customerWhatsApp)}</small>
        </td>
        <td style="max-width:280px;">
          <small><strong>Event:</strong> ${window.PetalUI.escapeHtml(o.eventDetails)}</small><br/>
          <small><strong>Notes:</strong> ${window.PetalUI.escapeHtml(o.customisation)}</small>
        </td>
        <td>
          <select class="form-control" style="padding:0.4rem 0.6rem; font-size:0.84rem;" data-order-status="${window.PetalUI.escapeHtml(o.id)}">
            ${statuses.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
      </tr>
    `
      )
      .join("");

    tbody.querySelectorAll("[data-order-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        await window.PetalStorage.updateOrderStatus(sel.dataset.orderStatus, sel.value);
        window.PetalUI.showToast("Order status updated.", "success");
      });
    });
  }

  async function loadEnquiriesTable() {
    const enquiries = await window.PetalStorage.getEnquiries();
    document.getElementById("enquiries-count").textContent = enquiries.length;
    const tbody = document.getElementById("admin-enquiries-tbody");
    if (enquiries.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:2rem; color:var(--ink-muted);">No general enquiries yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = enquiries
      .map(
        (enq) => `
      <tr>
        <td>
          <strong>${window.PetalUI.escapeHtml(enq.id)}</strong><br/>
          <small style="color:var(--ink-muted);">${new Date(enq.createdAt).toLocaleString("en-IN")}</small>
        </td>
        <td>
          <strong>${window.PetalUI.escapeHtml(enq.name)}</strong><br/>
          <small>${window.PetalUI.escapeHtml(enq.email)}</small><br/>
          <small>WA: ${window.PetalUI.escapeHtml(enq.whatsapp)}</small>
        </td>
        <td>
          ${window.PetalUI.escapeHtml(enq.occasion || "General")}<br/>
          <span class="badge badge--status">${window.PetalUI.escapeHtml(enq.channel || "web")}</span>
        </td>
        <td style="max-width:340px;">${window.PetalUI.escapeHtml(enq.message)}</td>
      </tr>
    `
      )
      .join("");
  }

  async function loadSettingsForm() {
    const s = await window.PetalStorage.getSettings();
    document.getElementById("st-whatsapp").value = s.whatsappNumber || "";
    document.getElementById("st-email").value = s.businessEmail || "";
    document.getElementById("st-instagram").value = s.instagramUrl || "";
    document.getElementById("st-pinterest").value = s.pinterestUrl || "";
    document.getElementById("st-city").value = s.studioCity || "";
  }

  document.getElementById("admin-settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const current = await window.PetalStorage.getSettings();
    await window.PetalStorage.saveSettings({
      ...current,
      whatsappNumber: document.getElementById("st-whatsapp").value.trim(),
      businessEmail: document.getElementById("st-email").value.trim(),
      instagramUrl: document.getElementById("st-instagram").value.trim(),
      pinterestUrl: document.getElementById("st-pinterest").value.trim(),
      studioCity: document.getElementById("st-city").value.trim()
    });
    window.PetalUI.showToast("Studio settings saved!", "success");
    window.PetalUI.init();
  });

  document.getElementById("admin-password-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = document.getElementById("pw-current").value;
    const next = document.getElementById("pw-new").value;
    try {
      await window.PetalStorage.changeAdminPassword(cur, next);
      document.getElementById("admin-password-form").reset();
      window.PetalUI.showToast("Admin password updated successfully.", "success");
    } catch (err) {
      window.PetalUI.showToast(err.message, "error");
    }
  });

  async function loadDashboardData() {
    await Promise.all([
      loadDesignsTable(),
      loadOrdersTable(),
      loadEnquiriesTable(),
      loadSettingsForm()
    ]);
  }

  syncAuthUI();
});
