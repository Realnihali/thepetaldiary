/**
 * Catalogue & Category Collection Page Logic
 */
document.addEventListener("DOMContentLoaded", async () => {
  const mainEl = document.querySelector("main[data-category]");
  const fixedCategory = mainEl ? mainEl.getAttribute("data-category") : "";
  const grid = document.getElementById("catalog-designs-grid");
  const pillsHost = document.getElementById("category-filter-pills");
  const searchInput = document.getElementById("catalog-search");

  let activeCategory = fixedCategory || "";
  let searchTerm = "";
  const allDesigns = await window.PetalStorage.getDesigns();

  function renderPills() {
    if (!pillsHost) return;
    const cats = window.PETAL_CONFIG.categories;
    pillsHost.innerHTML =
      `<button type="button" class="filter-pill ${activeCategory === "" ? "active" : ""}" data-cat="">All Designs</button>` +
      cats
        .map(
          (c) =>
            `<button type="button" class="filter-pill ${activeCategory === c.name ? "active" : ""}" data-cat="${window.PetalUI.escapeHtml(c.name)}">${window.PetalUI.escapeHtml(c.name)}</button>`
        )
        .join("");

    pillsHost.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-cat") || "";
        renderPills();
        renderGrid();
      });
    });
  }

  function renderGrid() {
    if (!grid) return;
    const filtered = allDesigns.filter((d) => {
      const matchCat = !activeCategory || d.category === activeCategory;
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <p style="margin-bottom: 1rem;">No invitation designs found in this collection yet.</p>
          <a href="${fixedCategory ? "../custom-orders.html" : "custom-orders.html"}" class="btn btn--outline btn--sm">Request a Custom Design</a>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(window.PetalUI.renderDesignCard).join("");
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchTerm = e.target.value.trim();
      renderGrid();
    });
  }

  renderPills();
  renderGrid();
});
