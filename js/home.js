/**
 * Homepage Logic — Featured Designs, Categories Grid, and Quick Enquiry
 */
document.addEventListener("DOMContentLoaded", async () => {
  const featuredGrid = document.getElementById("featured-designs-grid");
  const categoriesGrid = document.getElementById("home-categories-grid");
  const occasionSelect = document.getElementById("hq-occasion");

  // Populate occasion dropdown
  if (occasionSelect) {
    occasionSelect.innerHTML = window.PETAL_CONFIG.categories
      .map((c) => `<option value="${window.PetalUI.escapeHtml(c.name)}">${window.PetalUI.escapeHtml(c.name)}</option>`)
      .join("");
  }

  // Render Featured Designs
  if (featuredGrid) {
    const featured = await window.PetalStorage.getDesigns({ featuredOnly: true });
    if (featured.length === 0) {
      featuredGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">No featured designs yet. Mark designs as Featured in the Studio Admin Dashboard.</div>`;
    } else {
      featuredGrid.innerHTML = featured.slice(0, 6).map(window.PetalUI.renderDesignCard).join("");
    }
  }

  // Render All 9 Categories
  if (categoriesGrid) {
    categoriesGrid.innerHTML = window.PETAL_CONFIG.categories
      .map(
        (cat) => `
        <a href="collections/${cat.slug}.html" class="category-card">
          <div class="category-icon" aria-hidden="true">❀</div>
          <h3>${window.PetalUI.escapeHtml(cat.name)}</h3>
          <p>${window.PetalUI.escapeHtml(cat.subtitle)}</p>
          <span class="category-link">Explore Collection →</span>
        </a>
      `
      )
      .join("");
  }

  // Homepage Enquiry Form
  async function submitHomeEnquiry(channel) {
    const name = document.getElementById("hq-name").value.trim();
    const email = document.getElementById("hq-email").value.trim();
    const whatsapp = document.getElementById("hq-whatsapp").value.trim();
    const occasion = document.getElementById("hq-occasion").value;
    const message = document.getElementById("hq-message").value.trim();

    if (!name || !email || !whatsapp || !message) {
      window.PetalUI.showToast("Please complete your name, email, WhatsApp number, and message.", "error");
      return;
    }

    const settings = await window.PetalStorage.getSettings();
    const saved = await window.PetalStorage.submitEnquiry({
      name,
      email,
      whatsapp,
      occasion,
      message,
      channel
    });

    if (channel === "whatsapp") {
      const text =
        `Hello The Petal Diary! 🌸\n\n` +
        `I have a studio enquiry (${saved.id}):\n` +
        `• *Name:* ${name}\n` +
        `• *Email:* ${email}\n` +
        `• *WhatsApp:* ${whatsapp}\n` +
        `• *Occasion:* ${occasion}\n` +
        `• *Message:* ${message}`;
      window.open(`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      window.PetalUI.showToast("Enquiry saved! Opening WhatsApp...", "success");
    } else {
      if (!saved.emailDispatched) {
        const subject = `Studio Enquiry (${saved.id}) — ${occasion}`;
        const body = `Name: ${name}\nEmail: ${email}\nWhatsApp: ${whatsapp}\nOccasion: ${occasion}\n\nMessage:\n${message}`;
        window.location.href = `mailto:${settings.businessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      }
      window.PetalUI.showToast("Thank you! Your enquiry has been sent to our studio.", "success");
    }
    document.getElementById("home-enquiry-form").reset();
  }

  document.getElementById("hq-btn-wa")?.addEventListener("click", () => submitHomeEnquiry("whatsapp"));
  document.getElementById("hq-btn-email")?.addEventListener("click", () => submitHomeEnquiry("email"));
});
