(function () {
  const resources = Array.isArray(window.COMMONCARE_RESOURCES) ? window.COMMONCARE_RESOURCES : [];
  const meta = window.COMMONCARE_META || {};
  const savedKey = "commoncare_saved_resources";
  const page = document.body.dataset.page;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stats = {
    resourceCount: resources.length,
    freeCount: resources.filter((item) => item.cost === "free").length,
    usCount: resources.filter((item) => item.r === "us").length,
    globalCount: resources.filter((item) => item.r === "global" || item.r === "both").length
  };

  const categoryMap = {
    clinic: { label: "Clinics & Care", tone: "clinic", rank: 0 },
    pharma: { label: "Manufacturer Help", tone: "pharma", rank: 1 },
    generic: { label: "Pharmacy Savings", tone: "generic", rank: 2 },
    state: { label: "Coverage & Benefits", tone: "state", rank: 3 },
    mental: { label: "Mental Health", tone: "mental", rank: 4 }
  };

  const featuredIds = [2, 20, 24, 50, 80, 83];
  const costRank = { free: 0, income: 1, low: 2, varies: 3 };
  const revealObserver = prefersReducedMotion ? null : new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -6% 0px" });

  function getSaved() {
    try {
      return JSON.parse(localStorage.getItem(savedKey) || "[]");
    } catch (error) {
      return [];
    }
  }

  function setSaved(ids) {
    localStorage.setItem(savedKey, JSON.stringify(ids));
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function formatVerifiedDate(value) {
    if (!value) return "March 29, 2026";
    const parts = String(value).split("-");
    if (parts.length !== 3) return value;
    const date = new Date(`${parts[0]}-${parts[1]}-${parts[2]}T12:00:00`);
    return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  function getResourceHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (error) {
      return "official resource";
    }
  }

  function getResourceLogo(url) {
    const host = getResourceHost(url);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  }

  function syncSharedMeta() {
    document.querySelectorAll("[data-current-year]").forEach((node) => {
      node.textContent = new Date().getFullYear();
    });

    document.querySelectorAll("[data-resource-count]").forEach((node) => {
      node.textContent = String(stats.resourceCount || meta.resourceCount || 0);
    });

    document.querySelectorAll("[data-stat-free]").forEach((node) => {
      node.textContent = String(stats.freeCount);
    });

    document.querySelectorAll("[data-stat-us]").forEach((node) => {
      node.textContent = String(stats.usCount);
    });

    document.querySelectorAll("[data-stat-global]").forEach((node) => {
      node.textContent = String(stats.globalCount);
    });

    document.querySelectorAll("[data-verified-date]").forEach((node) => {
      node.textContent = formatVerifiedDate(meta.verifiedOn);
    });
  }

  function registerRevealNodes(nodes) {
    nodes.forEach((node, index) => {
      if (!node || node.dataset.revealReady === "1") return;
      node.dataset.revealReady = "1";
      node.classList.add("reveal-on-scroll");
      if (node.dataset.revealStyle) node.classList.add(`reveal-${node.dataset.revealStyle}`);
      const step = node.dataset.revealStyle === "premium" ? 88 : 65;
      node.style.setProperty("--reveal-delay", `${(index % 4) * step}ms`);
      if (revealObserver) {
        revealObserver.observe(node);
      } else {
        node.classList.add("is-visible");
      }
    });
  }

  function bindSparkTargets(root = document) {
    const selector = [
      ".button",
      ".chip-button",
      ".route-chip",
      ".save-button",
      ".page-button",
      ".site-nav a",
      ".path-card",
      ".modal-close",
      ".resource-card",
      ".card-linkout"
    ].join(",");

    root.querySelectorAll(selector).forEach((node) => {
      if (node.dataset.sparkReady === "1") return;
      node.dataset.sparkReady = "1";

      node.addEventListener("click", (event) => {
        if (prefersReducedMotion) return;
        if (node.classList.contains("resource-card") && event.target.closest(".save-button, .card-linkout")) return;
        const rect = node.getBoundingClientRect();
        const x = event.clientX ? event.clientX - rect.left : rect.width / 2;
        const y = event.clientY ? event.clientY - rect.top : rect.height / 2;
        const burst = document.createElement("span");
        burst.className = "spark-burst";
        burst.style.setProperty("--spark-x", `${x}px`);
        burst.style.setProperty("--spark-y", `${y}px`);

        [-94, -42, 0, 38, 86].forEach((rotation, index) => {
          const line = document.createElement("span");
          line.className = "spark-line";
          line.style.setProperty("--spark-rotate", `${rotation}deg`);
          line.style.setProperty("--spark-delay", `${index * 36}ms`);
          burst.appendChild(line);
        });

        node.appendChild(burst);
        window.setTimeout(() => burst.remove(), 960);
      });
    });
  }

  function resourceVisualMarkup(item, category, includeLinkOut = false) {
    const host = getResourceHost(item.url);
    const linkOut = includeLinkOut
      ? `<a class="card-linkout" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open official site for ${escapeHtml(item.n)}">&#8599;</a>`
      : "";

    return `
      <div class="resource-media">
        <div class="resource-media-top">
          <span class="resource-media-badge">${escapeHtml(category.label)}</span>
          ${linkOut}
        </div>
        <div class="resource-brand-lockup">
          <span class="resource-logo-wrap">
            <img class="resource-logo" src="${escapeHtml(getResourceLogo(item.url))}" alt="" loading="lazy" referrerpolicy="no-referrer">
          </span>
          <div class="resource-media-bottom">
            <span class="resource-domain-chip">${escapeHtml(host)}</span>
            <span class="resource-subtype">${escapeHtml(item.tl || category.label)}</span>
          </div>
        </div>
        <span class="resource-accent-line is-long"></span>
        <span class="resource-accent-line is-short"></span>
      </div>
    `;
  }

  function renderFeaturedCards() {
    const grid = document.getElementById("featured-grid");
    if (!grid) return;

    const picked = featuredIds
      .map((id) => resources.find((item) => item.id === id))
      .filter(Boolean);

    grid.innerHTML = picked.map((item) => {
      const category = categoryMap[item.t];
      return `
        <article class="preview-card tone-${category.tone}">
          ${resourceVisualMarkup(item, category)}
          <div class="preview-head">
            <span class="pill">${category.label}</span>
            <span class="preview-meta">${escapeHtml(item.cl)}</span>
          </div>
          <h3>${escapeHtml(item.n)}</h3>
          <p>${escapeHtml(item.d)}</p>
          <a class="text-link" href="./directory.html?resource=${item.id}">Open in directory</a>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".preview-card").forEach((card, index) => {
      if (index < 3) card.dataset.revealStyle = "premium";
    });

    bindSparkTargets(grid);
    registerRevealNodes(Array.from(grid.children));
  }

  function initDirectoryPage() {
    if (page !== "directory") return;

    const searchInput = document.getElementById("search-input");
    const locationInput = document.getElementById("location-input");
    const costSelect = document.getElementById("cost-select");
    const sortSelect = document.getElementById("sort-select");
    const savedOnly = document.getElementById("saved-only");
    const categoryFilters = document.getElementById("category-filters");
    const resultCount = document.getElementById("result-count");
    const resourceGrid = document.getElementById("resource-grid");
    const emptyState = document.getElementById("empty-state");
    const activeFilters = document.getElementById("active-filters");
    const pagination = document.getElementById("pagination");
    const clearFilters = document.getElementById("clear-filters");
    const modal = document.getElementById("resource-modal");
    const modalClose = document.getElementById("modal-close");
    const modalSave = document.getElementById("modal-save");
    const routeButtons = document.querySelectorAll(".route-chip");
    const params = new URLSearchParams(window.location.search);

    const state = {
      page: 1,
      perPage: 12,
      query: params.get("search") || "",
      location: params.get("location") || "",
      cost: params.get("cost") || "all",
      sort: params.get("sort") || "recommended",
      category: params.get("category") || "all",
      savedOnly: params.get("saved") === "1",
      openResource: params.get("resource") ? Number(params.get("resource")) : null
    };

    let savedIds = getSaved();
    let modalResourceId = null;

    searchInput.value = state.query;
    locationInput.value = state.location;
    costSelect.value = state.cost;
    sortSelect.value = state.sort;
    savedOnly.checked = state.savedOnly;

    const categories = Object.entries(categoryMap);
    categoryFilters.innerHTML = [
      `<button class="chip-button ${state.category === "all" ? "is-active" : ""}" type="button" data-category="all">All</button>`,
      ...categories.map(([key, value]) => `
        <button class="chip-button ${state.category === key ? "is-active" : ""}" type="button" data-category="${key}">
          ${value.label}
        </button>
      `)
    ].join("");

    function syncCategoryButtons() {
      categoryFilters.querySelectorAll("[data-category]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.category === state.category);
      });
    }

    function recommendedScore(item) {
      let score = 0;
      const category = categoryMap[item.t];
      score += (category ? category.rank : 9) * 10;
      score += costRank[item.cost] || 4;
      if (item.cost === "free") score -= 1;
      if ((item.kw || "").toLowerCase().includes("nationwide")) score -= 0.25;
      return score;
    }

    function getFilteredResources() {
      const queryTokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const location = state.location.trim().toLowerCase();
      return resources
        .filter((item) => {
          const categoryMatch = state.category === "all" || item.t === state.category;
          const costMatch = state.cost === "all" || item.cost === state.cost;
          const savedMatch = !state.savedOnly || savedIds.includes(item.id);
          const haystack = [item.n, item.d, item.kw, item.loc, ...(item.tags || [])]
            .join(" ")
            .toLowerCase();
          const queryMatch = !queryTokens.length || queryTokens.some((token) => haystack.includes(token));
          const locationMatch = !location || item.loc.toLowerCase().includes(location);
          return categoryMatch && costMatch && savedMatch && queryMatch && locationMatch;
        })
        .sort((left, right) => {
          if (state.sort === "az") return left.n.localeCompare(right.n);
          if (state.sort === "free") return (costRank[left.cost] || 9) - (costRank[right.cost] || 9) || left.n.localeCompare(right.n);
          return recommendedScore(left) - recommendedScore(right) || left.n.localeCompare(right.n);
        });
    }

    function updateActiveFilters() {
      const chips = [];
      if (state.category !== "all" && categoryMap[state.category]) chips.push(categoryMap[state.category].label);
      if (state.cost !== "all") chips.push(costSelect.options[costSelect.selectedIndex].text);
      if (state.query) chips.push(`Search: ${state.query}`);
      if (state.location) chips.push(`Location: ${state.location}`);
      if (state.savedOnly) chips.push("Saved only");
      activeFilters.innerHTML = chips.map((label) => `<span class="active-chip">${escapeHtml(label)}</span>`).join("");
    }

    function cardMarkup(item) {
      const category = categoryMap[item.t];
      const isSaved = savedIds.includes(item.id);
      return `
        <article class="resource-card tone-${category.tone}" data-open-resource="${item.id}" tabindex="0" role="button" aria-label="Open details for ${escapeHtml(item.n)}">
          ${resourceVisualMarkup(item, category, true)}
          <div class="card-head">
            <div>
              <span class="pill">${category.label}</span>
              <h3 class="resource-title">${escapeHtml(item.n)}</h3>
              <p class="resource-location">${escapeHtml(item.loc)}</p>
            </div>
          </div>
          <p class="resource-description">${escapeHtml(item.d)}</p>
          <div class="tag-row">
            ${(item.tags || []).slice(0, 3).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
          </div>
          <div class="resource-footer">
            <span class="resource-hint">Open details</span>
            <button class="save-button ${isSaved ? "is-saved" : ""}" type="button" data-save-resource="${item.id}">
              ${isSaved ? "Saved" : "Save"}
            </button>
          </div>
        </article>
      `;
    }

    function renderPagination(totalItems) {
      const totalPages = Math.max(1, Math.ceil(totalItems / state.perPage));
      if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
      }

      const buttons = [];
      for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
        buttons.push(`
          <button class="page-button" type="button" data-page-number="${pageNumber}" ${pageNumber === state.page ? 'aria-current="page"' : ""}>
            ${pageNumber}
          </button>
        `);
      }
      pagination.innerHTML = buttons.join("");
    }

    function render() {
      const filtered = getFilteredResources();
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / state.perPage));
      if (state.page > totalPages) state.page = totalPages;
      const offset = (state.page - 1) * state.perPage;
      const visible = filtered.slice(offset, offset + state.perPage);

      resultCount.textContent = String(total);
      resourceGrid.innerHTML = visible.map(cardMarkup).join("");
      emptyState.hidden = total !== 0;
      updateActiveFilters();
      renderPagination(total);

      resourceGrid.querySelectorAll("[data-save-resource]").forEach((button) => {
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          const id = Number(button.dataset.saveResource);
          savedIds = savedIds.includes(id) ? savedIds.filter((entry) => entry !== id) : [...savedIds, id];
          setSaved(savedIds);
          render();
          if (modalResourceId === id) populateModal(id);
        });
      });

      resourceGrid.querySelectorAll("[data-open-resource]").forEach((card) => {
        const id = Number(card.dataset.openResource);

        card.addEventListener("click", (event) => {
          if (event.target.closest(".save-button, .card-linkout")) return;
          populateModal(id);
        });

        card.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          if (event.target.closest(".save-button, .card-linkout")) return;
          event.preventDefault();
          populateModal(id);
        });
      });

      pagination.querySelectorAll("[data-page-number]").forEach((button) => {
        button.addEventListener("click", () => {
          state.page = Number(button.dataset.pageNumber);
          render();
          window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
        });
      });

      bindSparkTargets(resourceGrid);
      bindSparkTargets(pagination);
      registerRevealNodes(Array.from(resourceGrid.children));
    }

    function populateModal(id) {
      const item = resources.find((resource) => resource.id === id);
      if (!item) return;
      modalResourceId = id;
      const category = categoryMap[item.t];

      document.getElementById("modal-type").textContent = category.label;
      document.getElementById("modal-title").textContent = item.n;
      document.getElementById("modal-location").textContent = item.loc;
      document.getElementById("modal-description").textContent = item.d;
      document.getElementById("modal-how").textContent = item.hw || "Use the official page for full steps and eligibility details.";
      document.getElementById("modal-link").href = item.url;
      document.getElementById("modal-tags").innerHTML = (item.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
      document.getElementById("modal-details").innerHTML = Object.entries(item.el || {}).map(([label, value]) => `
        <div class="detail-card">
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(value)}</span>
        </div>
      `).join("");
      modalSave.textContent = savedIds.includes(id) ? "Saved Resource" : "Save Resource";
      modalSave.dataset.saveResource = String(id);
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }

    function applyPreset(preset) {
      state.page = 1;

      if (preset === "uninsured") {
        state.category = "clinic";
        state.cost = "free";
        state.query = "";
      } else if (preset === "brand") {
        state.category = "pharma";
        state.cost = "all";
        state.query = "";
      } else if (preset === "insulin") {
        state.category = "all";
        state.cost = "all";
        state.query = "insulin";
      } else if (preset === "children") {
        state.category = "all";
        state.cost = "all";
        state.query = "children pediatrics family prenatal";
      } else if (preset === "seniors") {
        state.category = "all";
        state.cost = "all";
        state.query = "senior medicare 65+";
      } else if (preset === "mental") {
        state.category = "mental";
        state.cost = "all";
        state.query = "";
      }

      searchInput.value = state.query;
      costSelect.value = state.cost;
      syncCategoryButtons();
      render();
    }

    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      state.page = 1;
      render();
    });

    locationInput.addEventListener("input", () => {
      state.location = locationInput.value;
      state.page = 1;
      render();
    });

    costSelect.addEventListener("change", () => {
      state.cost = costSelect.value;
      state.page = 1;
      render();
    });

    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value;
      state.page = 1;
      render();
    });

    savedOnly.addEventListener("change", () => {
      state.savedOnly = savedOnly.checked;
      state.page = 1;
      render();
    });

    categoryFilters.querySelectorAll("[data-category]").forEach((button) => {
      button.addEventListener("click", () => {
        state.category = button.dataset.category;
        state.page = 1;
        syncCategoryButtons();
        render();
      });
    });

    clearFilters.addEventListener("click", () => {
      state.page = 1;
      state.query = "";
      state.location = "";
      state.cost = "all";
      state.sort = "recommended";
      state.category = "all";
      state.savedOnly = false;
      searchInput.value = "";
      locationInput.value = "";
      costSelect.value = "all";
      sortSelect.value = "recommended";
      savedOnly.checked = false;
      syncCategoryButtons();
      render();
    });

    routeButtons.forEach((button) => {
      button.addEventListener("click", () => applyPreset(button.dataset.preset));
    });

    modal.addEventListener("click", (event) => {
      if (event.target.dataset.closeModal === "true") closeModal();
    });

    modalClose.addEventListener("click", closeModal);
    modalSave.addEventListener("click", () => {
      if (!modalResourceId) return;
      savedIds = savedIds.includes(modalResourceId)
        ? savedIds.filter((entry) => entry !== modalResourceId)
        : [...savedIds, modalResourceId];
      setSaved(savedIds);
      populateModal(modalResourceId);
      render();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });

    render();

    if (state.openResource) populateModal(state.openResource);
  }

  syncSharedMeta();
  registerRevealNodes(Array.from(document.querySelectorAll(".hero-copy, .hero-panel, .kpi, .path-card, .section-head, .story-card, .feature-card, .stat-card, .content-card, .guide-card, .panel-card, .faq-item, .cta-band")));
  bindSparkTargets();
  renderFeaturedCards();
  initDirectoryPage();
}());
