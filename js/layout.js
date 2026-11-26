/**
 * The Petal Diary — Shared Layout, Navigation, Cards & Customer Ordering Modal
 */
(function () {
  function getPrefix() {
    return window.location.pathname.includes("/collections/") ? "../" : "";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return "₹" + num.toLocaleString("en-IN");
  }

  function showToast(message, type = "success") {
    let toast = document.getElementById("petal-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "petal-toast";
      toast.className = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = `toast toast--${type} show`;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 3600);
  }

  function renderHeader() {
    const headerHost = document.getElementById("site-header-host");
    if (!headerHost) return;
    const prefix = getPrefix();
    const cats = window.PETAL_CONFIG.categories;
    const currentPath = window.location.pathname;

    const catLinksHtml = cats
      .map(
        (c) =>
          `<li><a href="${prefix}collections/${c.slug}.html">${escapeHtml(c.name)}</a></li>`
      )
      .join("");

    headerHost.innerHTML = `
      <div class="top-bar">
        Bespoke Digital Invitations • Crafted with Love • Delivered Worldwide via WhatsApp &amp; Email
      </div>
      <header class="site-header">
        <div class="container nav-wrap">
          <a href="${prefix}index.html" class="brand-logo" aria-label="The Petal Diary Home">
            <span class="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 3c2.5 3.5 5 6 5 9.5a5 5 0 0 1-10 0C7 9 9.5 6.5 12 3z"/>
                <path d="M12 17.5c3.5-1 6-3 7.5-6-3.5-1-6 0-7.5 2.5"/>
                <path d="M12 17.5c-3.5-1-6-3-7.5-6 3.5-1 6 0 7.5 2.5"/>
              </svg>
            </span>
            <span class="brand-text">
              <span class="brand-name">The Petal Diary</span>
              <span class="brand-tagline">Every invitation tells a story</span>
            </span>
          </a>

          <nav aria-label="Main Navigation">
            <ul class="nav-links" id="main-nav-links">
              <li><a href="${prefix}index.html" class="${currentPath.endsWith("index.html") || currentPath.endsWith("/") ? "active" : ""}">Home</a></li>
              <li class="nav-dropdown">
                <a href="${prefix}collections.html" class="${currentPath.includes("collections") ? "active" : ""}">Collections ▾</a>
                <ul class="nav-dropdown-menu">
                  <li><a href="${prefix}collections.html"><strong>All Collections</strong></a></li>
                  ${catLinksHtml}
                </ul>
              </li>
              <li><a href="${prefix}custom-orders.html" class="${currentPath.includes("custom-orders") ? "active" : ""}">Custom Orders</a></li>
              <li><a href="${prefix}about.html" class="${currentPath.includes("about") ? "active" : ""}">About Us</a></li>
              <li><a href="${prefix}faq.html" class="${currentPath.includes("faq") ? "active" : ""}">FAQ</a></li>
              <li><a href="${prefix}contact.html" class="${currentPath.includes("contact") ? "active" : ""}">Contact</a></li>
              <li class="nav-mobile-admin" style="display:none;"><a href="${prefix}admin.html">Studio Admin</a></li>
            </ul>
          </nav>

          <div class="nav-actions">
            <a href="${prefix}admin.html" class="nav-admin-link">Studio Admin</a>
            <button class="mobile-toggle" id="mobile-nav-toggle" aria-label="Toggle menu" aria-expanded="false">
              ☰
            </button>
          </div>
        </div>
      </header>
    `;

    const toggle = document.getElementById("mobile-nav-toggle");
    const navList = document.getElementById("main-nav-links");
    if (toggle && navList) {
      toggle.addEventListener("click", () => {
        const isOpen = navList.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(isOpen));
      });
    }
  }

  async function renderFooter() {
    const footerHost = document.getElementById("site-footer-host");
    if (!footerHost) return;
    const prefix = getPrefix();
    const settings = await window.PetalStorage.getSettings();

    footerHost.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <div class="brand-name" style="font-size: 1.6rem;">The Petal Diary</div>
              <p><em>"Every invitation tells a story."</em><br><br>A bespoke digital invitation studio crafting delicate, minimal, and heartfelt stationery for life's most cherished milestones.</p>
              <div class="social-row">
                <a href="${escapeHtml(settings.instagramUrl)}" target="_blank" rel="noopener" class="social-btn" aria-label="Instagram">IG</a>
                <a href="${escapeHtml(settings.pinterestUrl)}" target="_blank" rel="noopener" class="social-btn" aria-label="Pinterest">Pin</a>
                <a href="https://wa.me/${escapeHtml(settings.whatsappNumber)}" target="_blank" rel="noopener" class="social-btn" aria-label="WhatsApp">WA</a>
              </div>
            </div>

            <div class="footer-col">
              <h4>Collections</h4>
              <ul class="footer-links">
                <li><a href="${prefix}collections/wedding-invitations.html">Wedding Invitations</a></li>
                <li><a href="${prefix}collections/engagement-invitations.html">Engagement Invitations</a></li>
                <li><a href="${prefix}collections/traditional-invitations.html">Traditional Invitations</a></li>
                <li><a href="${prefix}collections/baby-shower-invitations.html">Baby Shower Invitations</a></li>
                <li><a href="${prefix}collections/birthday-invitations.html">Birthday Invitations</a></li>
                <li><a href="${prefix}collections.html">View All Categories →</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Studio</h4>
              <ul class="footer-links">
                <li><a href="${prefix}about.html">About Us</a></li>
                <li><a href="${prefix}custom-orders.html">Custom Orders</a></li>
                <li><a href="${prefix}faq.html">Frequently Asked Questions</a></li>
                <li><a href="${prefix}contact.html">Contact Us</a></li>
                <li><a href="${prefix}admin.html">Admin Dashboard</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Get in Touch</h4>
              <ul class="footer-links">
                <li><strong>Email:</strong> <a href="mailto:${escapeHtml(settings.businessEmail)}">${escapeHtml(settings.businessEmail)}</a></li>
                <li><strong>WhatsApp:</strong> <a href="https://wa.me/${escapeHtml(settings.whatsappNumber)}" target="_blank" rel="noopener">+${escapeHtml(settings.whatsappNumber)}</a></li>
                <li><strong>Studio:</strong> ${escapeHtml(settings.studioCity)}</li>
              </ul>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} The Petal Diary – Invitations. All rights reserved.</span>
            <div style="display:flex; gap:1.5rem;">
              <a href="${prefix}privacy-policy.html">Privacy Policy</a>
              <a href="${prefix}terms-and-conditions.html">Terms &amp; Conditions</a>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function renderDesignCard(design) {
    const imgSrc = window.PetalStorage.resolveAssetUrl(design.image);
    return `
      <article class="design-card" data-id="${escapeHtml(design.id)}">
        <div class="design-card-media">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(design.name)}" loading="lazy" />
          ${design.featured ? '<span class="design-badge">Featured</span>' : ""}
        </div>
        <div class="design-card-body">
          <div class="design-category">${escapeHtml(design.category)}</div>
          <h3 class="design-title">${escapeHtml(design.name)}</h3>
          <p class="design-desc">${escapeHtml(design.description)}</p>
          <div class="design-card-footer">
            <div class="design-price">
              ${formatINR(design.price)}
              <span>Digital Customisation</span>
            </div>
            <button type="button" class="btn btn--primary btn--sm js-order-btn" data-design-id="${escapeHtml(design.id)}">
              Order Design
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function ensureOrderModal() {
    if (document.getElementById("petal-order-modal")) return;
    const modal = document.createElement("div");
    modal.id = "petal-order-modal";
    modal.className = "modal-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="modal-dialog">
        <button type="button" class="modal-close" id="order-modal-close" aria-label="Close modal">×</button>
        <div class="order-modal-layout">
          <div class="order-preview-box">
            <img id="om-image" src="" alt="Invitation Preview" />
            <div>
              <div class="design-category" id="om-category"></div>
              <h2 id="om-title" style="font-size: 1.85rem; margin-bottom: 0.35rem;"></h2>
              <div class="design-price" id="om-price" style="font-size: 1.65rem; margin-bottom: 0.75rem;"></div>
              <p id="om-desc" style="font-size: 0.92rem; color: var(--ink-soft); margin-bottom: 0.9rem;"></p>
              <div class="order-custom-note">
                <strong>Customisation Details:</strong><br/>
                <span id="om-custom"></span>
              </div>
            </div>
          </div>

          <div>
            <span class="eyebrow">Order &amp; Customise</span>
            <h3 style="font-size: 1.75rem; margin-bottom: 0.4rem;">Personalise This Invitation</h3>
            <p style="font-size: 0.9rem; color: var(--ink-muted); margin-bottom: 1.35rem;">
              Share your celebration details below and choose WhatsApp or Email to send your order enquiry directly to our studio.
            </p>
            <form id="petal-order-form" class="form-grid" novalidate>
              <input type="hidden" id="om-design-id" />
              <div class="form-group">
                <label for="om-name">Your Full Name *</label>
                <input type="text" id="om-name" class="form-control" required placeholder="e.g. Ananya Sharma" />
              </div>
              <div class="form-group">
                <label for="om-email">Email Address *</label>
                <input type="email" id="om-email" class="form-control" required placeholder="ananya@example.com" />
              </div>
              <div class="form-group">
                <label for="om-whatsapp">WhatsApp Number *</label>
                <input type="tel" id="om-whatsapp" class="form-control" required placeholder="+91 98765 43210" />
              </div>
              <div class="form-group">
                <label for="om-event">Event Date &amp; Venue/City *</label>
                <input type="text" id="om-event" class="form-control" required placeholder="e.g. 14 Dec 2026, Udaipur" />
              </div>
              <div class="form-group form-group--full">
                <label for="om-notes">Customisation Requirements *</label>
                <textarea id="om-notes" class="form-control" required placeholder="Mention couple/host names, ceremony timings, colour preferences, language, or any special requests..."></textarea>
              </div>
              <div class="form-group form-group--full">
                <div class="enquiry-actions">
                  <button type="button" class="btn btn--whatsapp" id="om-submit-wa" style="flex:1;">
                    WhatsApp Enquiry
                  </button>
                  <button type="button" class="btn btn--primary" id="om-submit-email" style="flex:1;">
                    Email Enquiry
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("order-modal-close").addEventListener("click", closeOrderModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeOrderModal();
    });

    document.getElementById("om-submit-wa").addEventListener("click", () => handleOrderSubmit("whatsapp"));
    document.getElementById("om-submit-email").addEventListener("click", () => handleOrderSubmit("email"));
  }

  let _activeDesign = null;

  async function openOrderModal(designId) {
    ensureOrderModal();
    const design = await window.PetalStorage.getDesignById(designId);
    if (!design) {
      showToast("Design not found.", "error");
      return;
    }
    _activeDesign = design;
    document.getElementById("om-design-id").value = design.id;
    document.getElementById("om-image").src = window.PetalStorage.resolveAssetUrl(design.image);
    document.getElementById("om-image").alt = design.name;
    document.getElementById("om-category").textContent = design.category;
    document.getElementById("om-title").textContent = design.name;
    document.getElementById("om-price").textContent = formatINR(design.price);
    document.getElementById("om-desc").textContent = design.description;
    document.getElementById("om-custom").textContent =
      design.customisationInfo || "Fully customisable wording, names, dates, and venue details.";

    document.getElementById("petal-order-modal").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeOrderModal() {
    const modal = document.getElementById("petal-order-modal");
    if (modal) modal.classList.remove("open");
    document.body.style.overflow = "";
  }

  async function handleOrderSubmit(channel) {
    if (!_activeDesign) return;
    const name = document.getElementById("om-name").value.trim();
    const email = document.getElementById("om-email").value.trim();
    const whatsapp = document.getElementById("om-whatsapp").value.trim();
    const eventDetails = document.getElementById("om-event").value.trim();
    const customisation = document.getElementById("om-notes").value.trim();

    if (!name || !email || !whatsapp || !eventDetails || !customisation) {
      showToast("Please fill in all required celebration and contact details.", "error");
      return;
    }

    const settings = await window.PetalStorage.getSettings();
    const orderPayload = {
      designId: _activeDesign.id,
      designName: _activeDesign.name,
      category: _activeDesign.category,
      price: _activeDesign.price,
      customerName: name,
      customerEmail: email,
      customerWhatsApp: whatsapp,
      eventDetails,
      customisation,
      channel
    };

    try {
      const saved = await window.PetalStorage.submitOrder(orderPayload);
      const formattedPrice = formatINR(_activeDesign.price);

      if (channel === "whatsapp") {
        const msg =
          `Hello The Petal Diary! 🌸\n\n` +
          `I would like to order/enquire about an invitation design:\n` +
          `• *Design:* ${_activeDesign.name}\n` +
          `• *Category:* ${_activeDesign.category}\n` +
          `• *Price:* ${formattedPrice}\n` +
          `• *Order Ref:* ${saved.id}\n\n` +
          `*Customer Details:*\n` +
          `• *Name:* ${name}\n` +
          `• *Email:* ${email}\n` +
          `• *WhatsApp:* ${whatsapp}\n` +
          `• *Event Details:* ${eventDetails}\n` +
          `• *Customisation:* ${customisation}`;

        const waUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(msg)}`;
        window.open(waUrl, "_blank", "noopener");
        showToast("Order saved! Opening WhatsApp with your pre-filled enquiry.", "success");
      } else {
        if (!saved.emailDispatched) {
          const subject = `New Invitation Order (${saved.id}): ${_activeDesign.name}`;
          const body =
            `Hello The Petal Diary,\n\n` +
            `I would like to place an enquiry for:\n` +
            `Design: ${_activeDesign.name}\n` +
            `Category: ${_activeDesign.category}\n` +
            `Price: ${formattedPrice}\n` +
            `Reference: ${saved.id}\n\n` +
            `Customer Name: ${name}\n` +
            `Email: ${email}\n` +
            `WhatsApp: ${whatsapp}\n` +
            `Event Details: ${eventDetails}\n` +
            `Customisation Requirements:\n${customisation}\n`;
          window.location.href = `mailto:${settings.businessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        }
        showToast("Your email enquiry has been recorded! We will reply shortly.", "success");
      }

      document.getElementById("petal-order-form").reset();
      closeOrderModal();
    } catch (err) {
      showToast(err.message || "Unable to submit order.", "error");
    }
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".js-order-btn");
    if (btn) {
      const id = btn.getAttribute("data-design-id");
      if (id) openOrderModal(id);
    }
  });

  window.PetalUI = {
    escapeHtml,
    formatINR,
    showToast,
    renderDesignCard,
    openOrderModal,
    init() {
      renderHeader();
      renderFooter();
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.PetalUI.init();
  });
})();
