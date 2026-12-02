document.addEventListener("DOMContentLoaded", () => {
  const savedHeroGhost = document.querySelector(".pixel-ghost-hero");
  const heroHeadlineWrap = document.querySelector(".hero-headline-wrap");

  let lastSyncedStorageStr = null;
  try {
    lastSyncedStorageStr = localStorage.getItem("portfolio_custom_data");
  } catch(e) {}

  // Broadcast Channel for live synchronization with Admin CMS
  let portfolioChannel = null;
  try {
    portfolioChannel = new BroadcastChannel("portfolio_channel");
    portfolioChannel.onmessage = (e) => {
      if (e.data && e.data.data) {
        try {
          lastSyncedStorageStr = JSON.stringify(e.data.data);
        } catch(err) {}
        applyPortfolioData(e.data.data);
      }
    };
  } catch(e) {
    // BroadcastChannel unsupported fallback
  }

  // Cross-tab storage event listener + focus fallback for file:// tabs
  window.addEventListener("storage", (e) => {
    if (e.key === "portfolio_custom_data" && e.newValue) {
      lastSyncedStorageStr = e.newValue;
      try {
        const data = JSON.parse(e.newValue);
        applyPortfolioData(data);
      } catch(err) {}
    }
  });

  function syncFromStorageIfChanged() {
    try {
      const latest = localStorage.getItem("portfolio_custom_data");
      if (latest && latest !== lastSyncedStorageStr) {
        lastSyncedStorageStr = latest;
        applyPortfolioData(JSON.parse(latest));
      }
    } catch(err) {}
  }

  window.addEventListener("focus", syncFromStorageIfChanged);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncFromStorageIfChanged();
  });

  // Keyboard shortcut Ctrl+Shift+A or Alt+A to jump to Admin CMS
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey && e.shiftKey && (e.key === "A" || e.key === "a")) || (e.altKey && (e.key === "a" || e.key === "A"))) {
      e.preventDefault();
      window.location.href = "admin/index.html";
    }
  });

  // Modern Exhibition Showcase & Archive Deck Data (Declared early so initial localStorage + BroadcastChannel share one path)
  const showcaseNavPills = document.querySelector(".showcase-nav-pills");
  const bentoGrid = document.querySelector(".artworks-bento-grid");

  function escHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  let showcaseAllLabel = "Semua Karya";
  let showcaseCategories = [
    { id: "personal", label: "Proyek Pribadi" },
    { id: "business", label: "Identitas Visual" }
  ];

  const defaultGalleryArtworks = [
    {
      title: "Neo Kinetic",
      sub: "Motion Graphic",
      tag: "Motion",
      category: "personal",
      img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #d8a84e, #9e7426)"
    },
    {
      title: "Aura Identity",
      sub: "Brand System",
      tag: "Branding",
      category: "business",
      img: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #f2c977, #b88b35)"
    },
    {
      title: "Editorial Form",
      sub: "Typography Layout",
      tag: "Editorial",
      category: "business",
      img: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #9e7426, #4b4120)"
    },
    {
      title: "Chromatic Space",
      sub: "Color Exploration",
      tag: "Visual Art",
      category: "personal",
      img: "https://images.unsplash.com/photo-1563089145-599997674d42?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #d8a84e, #55451e)"
    },
    {
      title: "Minimal Modern",
      sub: "Poster Series",
      tag: "Poster",
      category: "personal",
      img: "https://images.unsplash.com/photo-1509281373149-e957c6296406?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #6d5c2a, #262213)"
    },
    {
      title: "Sphere Dimension",
      sub: "3D Digital Art",
      tag: "3D Art",
      category: "business",
      img: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?w=600&auto=format&fit=crop&q=80",
      bg: "linear-gradient(135deg, #f2c977, #6d5c2a)"
    }
  ];

  let showcaseLibrary = {
    all: defaultGalleryArtworks,
    personal: defaultGalleryArtworks.filter(g => g.category === "personal"),
    business: defaultGalleryArtworks.filter(g => g.category === "business")
  };

  function resolveArtAspectRatio(art) {
    if (!art || !art.aspectRatio || art.aspectRatio === "auto") {
      return art && art.naturalRatio ? art.naturalRatio : "";
    }
    if (art.aspectRatio === "custom") {
      const w = Math.max(1, parseInt(art.customWidth, 10) || 4);
      const h = Math.max(1, parseInt(art.customHeight, 10) || 5);
      return `${w} / ${h}`;
    }
    return art.aspectRatio.includes(":") ? art.aspectRatio.replace(":", " / ") : art.aspectRatio;
  }

  function renderShowcaseCards(artworks, animate = true) {
    if (!bentoGrid) return;
    bentoGrid.innerHTML = artworks
      .map((art, idx) => {
        const fit = (art.fitMode === "contain" || art.fitMode === "cover") ? art.fitMode : "contain";
        const focus = art.focusPosition || "center";
        const spanClass = ["small", "medium", "large", "full"].includes(art.gridSpan) ? `span-${art.gridSpan}` : "span-small";
        const aspectCss = resolveArtAspectRatio(art);
        const isAutoNoRatio = (!art.aspectRatio || art.aspectRatio === "auto") && !aspectCss;

        if (art.img) {
          const cardStyle = aspectCss ? `aspect-ratio: ${aspectCss};` : "";
          const autoClass = isAutoNoRatio ? "bento-aspect-auto" : "";
          const imgStyle = isAutoNoRatio
            ? `object-fit: ${fit}; object-position: ${focus};`
            : `width: 100%; height: 100%; object-fit: ${fit}; object-position: ${focus};`;
          return `
            <div class="bento-art-card ${spanClass} ${autoClass}" style="${cardStyle}">
              <img src="${escHtml(art.img)}" alt="${escHtml(art.title || ('Karya ' + (idx + 1)))}" class="bento-art-img" style="${imgStyle}">
            </div>
          `;
        }

        const emptyAspect = aspectCss || "3 / 4";
        const bgVal = art.bg || "linear-gradient(135deg, #d8a84e, #9e7426)";
        return `<div class="bento-art-card bento-empty ${spanClass}" style="aspect-ratio: ${emptyAspect}; background: ${bgVal};"></div>`;
      })
      .join("");

    // Ensure auto-ratio cards adopt CSS aspect-ratio cleanly once image finishes decoding
    bentoGrid.querySelectorAll(".bento-art-card.bento-aspect-auto .bento-art-img").forEach((imgEl) => {
      const syncNatural = () => {
        if (imgEl.naturalWidth && imgEl.naturalHeight) {
          const cardEl = imgEl.closest(".bento-art-card");
          if (cardEl) {
            cardEl.style.aspectRatio = `${imgEl.naturalWidth} / ${imgEl.naturalHeight}`;
            cardEl.classList.remove("bento-aspect-auto");
            imgEl.style.height = "100%";
          }
        }
      };
      if (imgEl.complete) {
        syncNatural();
      } else {
        imgEl.addEventListener("load", syncNatural, { once: true });
      }
    });

    if (animate && typeof gsap !== "undefined") {
      gsap.fromTo(
        ".bento-art-card",
        { opacity: 0, y: 14, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.35, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" }
      );
    }

    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }

  function rebuildShowcaseState(galleryList, categoriesList, allLabel) {
    const items = Array.isArray(galleryList) ? galleryList : defaultGalleryArtworks;
    const cats = Array.isArray(categoriesList) ? categoriesList : showcaseCategories;
    const labelAll = allLabel || showcaseAllLabel || "Semua Karya";

    showcaseAllLabel = labelAll;
    showcaseCategories = cats;
    showcaseLibrary = { all: items };
    cats.forEach(cat => {
      showcaseLibrary[cat.id] = items.filter(g => g.category === cat.id);
    });

    if (showcaseNavPills) {
      const currentActiveBtn = showcaseNavPills.querySelector(".showcase-pill-btn.active");
      let activeTab = currentActiveBtn ? currentActiveBtn.dataset.tab : "all";
      if (activeTab !== "all" && !cats.some(c => c.id === activeTab)) {
        activeTab = "all";
      }

      const pillsHtml = [
        `<button class="showcase-pill-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all"><span>${escHtml(labelAll)}</span><span class="pill-count">${items.length}</span></button>`,
        ...cats.map(cat => `
          <button class="showcase-pill-btn ${activeTab === cat.id ? 'active' : ''}" data-tab="${escHtml(cat.id)}">
            <span>${escHtml(cat.label)}</span>
            <span class="pill-count">${(showcaseLibrary[cat.id] || []).length}</span>
          </button>
        `)
      ].join("");

      showcaseNavPills.innerHTML = pillsHtml;
      return activeTab;
    }
    return "all";
  }

  if (showcaseNavPills) {
    showcaseNavPills.addEventListener("click", (e) => {
      const tab = e.target.closest(".showcase-pill-btn");
      if (!tab) return;
      showcaseNavPills.querySelectorAll(".showcase-pill-btn").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const category = tab.dataset.tab;
      renderShowcaseCards(showcaseLibrary[category] || showcaseLibrary.all, true);
    });
  }

  // Comprehensive function to apply portfolio data to DOM elements
  function applyPortfolioData(data, options = {}) {
    if (!data) return;

    try {
      // 1. Brand & General
      const brandName = (data.brand && data.brand.name) || data.brandName;
      if (brandName) {
        document.querySelectorAll(".nav-brand span, .mobile-nav-brand span").forEach(el => {
          el.innerText = brandName;
        });
      }

      if (data.brand) {
        if (data.brand.logoImg) {
          document.querySelectorAll(".nav-brand-logo").forEach(el => {
            el.innerHTML = `<img src="${data.brand.logoImg}" alt="Logo" style="width:100%; height:100%; object-fit:contain; border-radius:inherit;">`;
          });
        } else if (data.brand.logoIcon) {
          document.querySelectorAll(".nav-brand-logo").forEach(el => {
            el.innerHTML = `<i data-lucide="${data.brand.logoIcon}" style="width:18px;height:18px;"></i>`;
          });
          if (window.lucide) lucide.createIcons();
        }

        if (data.brand.ctaText) {
          document.querySelectorAll(".nav-cta-btn span, .mobile-nav-footer a").forEach(el => {
            el.innerText = data.brand.ctaText;
          });
        }

        if (data.brand.ctaLink) {
          document.querySelectorAll(".nav-cta-btn, .mobile-nav-footer a").forEach(el => {
            el.setAttribute("href", data.brand.ctaLink);
          });
        }

        if (Array.isArray(data.brand.navLinks)) {
          const desktopUl = document.querySelector(".nav-links");
          if (desktopUl) {
            desktopUl.innerHTML = data.brand.navLinks.map(nl => 
              `<li><a href="${nl.link || '#'}">${nl.label}</a></li>`
            ).join("");
          }

          const mobileUl = document.querySelector(".mobile-nav-links");
          if (mobileUl) {
            mobileUl.innerHTML = data.brand.navLinks.map(nl => 
              `<li><a href="${nl.link || '#'}" class="mobile-link">${nl.label}</a></li>`
            ).join("");
          }
        }
      }

      // 2. Hero Section
      if (data.hero) {
        if (data.hero.hudName) {
          const el = document.querySelector(".hud-hanun-badge");
          if (el) el.innerText = data.hero.hudName;
        }
        if (data.hero.editionPill) {
          const el = document.querySelector(".hud-edition-pill");
          if (el) el.innerText = data.hero.editionPill;
        }
        if (data.hero.loadingLabel) {
          const el = document.querySelector(".loading-text");
          if (el) el.innerText = data.hero.loadingLabel;
        }
        if (data.hero.miniIcon) {
          const el = document.querySelector(".hud-mini-pill");
          if (el) el.innerText = data.hero.miniIcon;
        }
        if (data.hero.scrollHint) {
          const el = document.querySelector(".hero-scroll-hint span");
          if (el) el.innerText = data.hero.scrollHint;
        }

        if (data.hero.headline) {
          const heroHl = document.getElementById("hl");
          if (heroHl) {
            let hlValue = data.hero.headline;
            const plainHl = hlValue.replace(/<[^>]*>/g, " ").trim();
            if (/^welcome\s+to\b.*portfolio/i.test(plainHl) || /^han(u+|i)n('?s)?\s+portfolio$/i.test(plainHl)) {
              hlValue = "Portfolio";
            }
            if (savedHeroGhost && savedHeroGhost.parentElement === heroHl) {
              if (heroHeadlineWrap) heroHeadlineWrap.prepend(savedHeroGhost);
            }
            heroHl.innerHTML = hlValue;
            if (typeof setupWordSplit === "function") setupWordSplit();
          }
        }

        if (data.hero.btnPrimaryText) {
          const el = document.querySelector(".hero-ctas a:first-child");
          if (el) {
            const cleanBtnText = data.hero.btnPrimaryText.replace(/\s*↓\s*$/g, "").trim();
            el.innerHTML = `${cleanBtnText} <span class="hero-btn-arrow">↓</span>`;
            if (data.hero.btnPrimaryLink) el.setAttribute("href", data.hero.btnPrimaryLink);
          }
        }

        if (data.hero.btnSecondaryText) {
          const el = document.querySelector(".hero-ctas a:last-child");
          if (el) {
            el.innerText = data.hero.btnSecondaryText;
            if (data.hero.btnSecondaryLink) el.setAttribute("href", data.hero.btnSecondaryLink);
          }
        }

        if (Array.isArray(data.hero.stats)) {
          const bar = document.querySelector(".hero-bottom-bar");
          if (bar) {
            bar.innerHTML = data.hero.stats.map((st, idx) => {
              const sep = idx > 0 ? `<span class="hero-stat-sep">•</span>` : "";
              return `${sep}<div class="hero-stat-item"><span class="hero-stat-num" data-target="${st.num}" data-suffix="${st.suffix || ''}">${st.num}${st.suffix || ""}</span><span class="hero-stat-label">${st.label || ''}</span></div>`;
            }).join("");
          }
        }

        // Dynamic Hero Cards (supports Add/Delete + Image fills or gradients)
        if (Array.isArray(data.hero.cards)) {
          const stage = document.getElementById("stage");
          if (stage) {
            const existingCards = stage.querySelectorAll(".card");
            if (existingCards.length !== data.hero.cards.length) {
              existingCards.forEach(c => c.remove());
              data.hero.cards.forEach((c, idx) => {
                const div = document.createElement("div");
                div.className = `card c${(idx % 5) + 1}`;
                stage.appendChild(div);
              });
            }
            const updatedCards = stage.querySelectorAll(".card");
            data.hero.cards.forEach((c, idx) => {
              const cardEl = updatedCards[idx] || stage.querySelector(`.card.c${c.id}`);
              if (cardEl) {
                if (c.img) {
                  cardEl.style.backgroundImage = `url('${c.img}')`;
                  cardEl.style.backgroundSize = "cover";
                  cardEl.style.backgroundPosition = "center";
                } else if (c.bg) {
                  cardEl.style.backgroundImage = "none";
                  cardEl.style.background = c.bg;
                }
              }
            });
          }
        }
      }

      // 3. Creator Section (About)
      if (data.creator) {
        if (data.creator.eyebrow) {
          const el = document.querySelector(".creator-eyebrow span:last-child");
          if (el) el.innerText = data.creator.eyebrow;
        }
        if (data.creator.keyringTag) {
          const el = document.querySelector(".creator-keyring-tag .tag-badge");
          if (el) el.innerText = data.creator.keyringTag;
        }
        if (data.creator.name || data.creator.greeting) {
          const el = document.querySelector(".creator-headline");
          let creatorName = data.creator.name || "Hanuun Isnaini";
          if (/^your\s+name$/i.test(creatorName.trim())) {
            creatorName = "Hanuun Isnaini";
          }
          const greeting = data.creator.greeting || "Hi, I'm..";
          if (el) el.innerHTML = `${greeting} <span class="highlight">${creatorName}</span>`;
        }
        if (data.creator.bio) {
          const el = document.querySelector(".creator-bio");
          let creatorBio = data.creator.bio;
          if (/^halo!\s*saya\s+seorang\b/i.test(creatorBio.replace(/<[^>]*>/g, " ").trim())) {
            creatorBio = "Merhaba gaess. Salam kenal nama ku Hanuun dobel U lebih akrab dipanggil Anun or Kaneon. Asal kota nya, Malang kabupaten bagian gunung Kawi. Lahir pada tanggal 21 Desember 2003. So enjoy and Adleuu.";
          }
          if (el) el.innerHTML = creatorBio;
        }
        if (data.creator.photo) {
          const el = document.querySelector(".creator-img");
          if (el) el.src = data.creator.photo;
        }
        if (data.creator.toolsLabel) {
          const el = document.querySelector(".tools-label");
          if (el) el.innerText = data.creator.toolsLabel;
        }
        if (Array.isArray(data.creator.tools)) {
          const toolsGrid = document.querySelector(".tools-grid");
          if (toolsGrid) {
            const isLegacyDefault = data.creator.tools.length === 5 && data.creator.tools[0] && data.creator.tools[0].name === "Figma";
            if (!isLegacyDefault) {
              toolsGrid.innerHTML = data.creator.tools.map(t => {
                let badgeInner = "";
                if (t.img) {
                  const cropCls = (t.cls && t.cls.includes("pixellab-crop")) || /pixellab/i.test(t.name) ? " pixellab-crop" : "";
                  badgeInner = `<span class="tool-badge ${t.cls || ''}" aria-hidden="true"><img src="${t.img}" alt="${t.name}" class="tool-logo-img${cropCls}"></span>`;
                } else {
                  badgeInner = `<span class="tool-badge ${t.cls || 'lr-badge'}">${t.badge || (t.name || "?").slice(0, 2)}</span>`;
                }
                return `<div class="tool-chip" title="${t.name}">${badgeInner}<span>${t.name}</span></div>`;
              }).join("");
            }
          }
        }
        if (data.creator.btnPrimaryText) {
          const el = document.querySelector(".creator-ctas a:first-child");
          if (el) {
            const span = el.querySelector("span");
            if (span) span.innerText = data.creator.btnPrimaryText;
            if (data.creator.btnPrimaryLink) el.setAttribute("href", data.creator.btnPrimaryLink);
          }
        }
        if (data.creator.btnSecondaryText) {
          const el = document.querySelector(".creator-ctas a:last-child");
          if (el) {
            const span = el.querySelector("span");
            if (span) span.innerText = data.creator.btnSecondaryText;
            if (data.creator.btnSecondaryLink) el.setAttribute("href", data.creator.btnSecondaryLink);
          }
        }
        if (Array.isArray(data.creator.stats)) {
          const statsBar = document.querySelector(".creator-stats-bottom");
          if (statsBar) {
            statsBar.innerHTML = data.creator.stats.map(st => `
              <div class="stat-item">
                <span class="stat-number" data-target="${st.num}" data-suffix="${st.suffix || ''}">${st.num}${st.suffix || ""}</span>
                <span class="stat-label">${st.label || ''}</span>
              </div>
            `).join("");
          }
        }
      }

      // 4. Cascade Section & Cards
      if (data.cascade) {
        if (data.cascade.badge) {
          const el = document.querySelector(".cascade-header .pill-badge");
          if (el) el.innerHTML = `<span class="nav-dot"></span>${data.cascade.badge}`;
        }
        if (data.cascade.title) {
          const el = document.querySelector(".cascade-title");
          if (el) el.innerHTML = data.cascade.title;
        }
        if (Array.isArray(data.cascade.cards)) {
          const stage = document.querySelector(".cascade-cards-stage");
          if (stage) {
            const existingCards = stage.querySelectorAll(".cascade-card");
            if (existingCards.length !== data.cascade.cards.length) {
              existingCards.forEach(c => c.remove());
              data.cascade.cards.forEach((c, idx) => {
                const slot = (idx % 5) + 1;
                const wrap = document.createElement("div");
                wrap.className = `cascade-card card-item-${slot}`;
                wrap.innerHTML = `<div class="cascade-card-inner c${slot}"></div>`;
                stage.appendChild(wrap);
              });
            }
            const updatedInners = stage.querySelectorAll(".cascade-card-inner");
            data.cascade.cards.forEach((c, idx) => {
              const innerEl = updatedInners[idx] || stage.querySelector(`.card-item-${c.id} .cascade-card-inner`);
              if (innerEl) {
                if (c.img) {
                  innerEl.style.backgroundImage = `url('${c.img}')`;
                  innerEl.style.backgroundSize = "cover";
                  innerEl.style.backgroundPosition = "center";
                } else if (c.bg) {
                  innerEl.style.backgroundImage = "none";
                  innerEl.style.background = c.bg;
                }
              }
            });
          }
        }
      }

      // 5. Vision / Galeri Section
      if (data.vision) {
        if (data.vision.badge) {
          const el = document.querySelector(".vision-badge-row .pill-badge");
          if (el) el.innerHTML = `<span class="nav-dot"></span>${data.vision.badge}`;
        }
        if (data.vision.title) {
          const el = document.querySelector(".vision-title");
          if (el) el.innerHTML = data.vision.title;
        }
        if (data.vision.desc) {
          const el = document.querySelector(".vision-desc");
          if (el) el.innerText = data.vision.desc;
        }
        if (data.vision.archiveTag) {
          const el = document.querySelector(".showcase-archive-tag");
          if (el) el.innerText = data.vision.archiveTag;
        }

        // Dynamic Pillars
        if (Array.isArray(data.vision.pillars)) {
          const pillarsWrap = document.querySelector(".philosophy-pillars");
          if (pillarsWrap) {
            pillarsWrap.innerHTML = data.vision.pillars.map(p => `
              <div class="pillar-item">
                <div class="pillar-icon">
                  <i data-lucide="${p.icon || 'sparkles'}" style="width:18px;height:18px;"></i>
                </div>
                <div class="pillar-content">
                  <h4>${p.title || ''}</h4>
                  <p>${p.desc || ''}</p>
                </div>
              </div>
            `).join("");
            if (window.lucide) lucide.createIcons();
          }
        }

        // Gallery Categories & Bento Cards Sync
        const cats = Array.isArray(data.vision.categories)
          ? data.vision.categories
          : [
              { id: "personal", label: data.vision.tabPersonalLabel || "Proyek Pribadi" },
              { id: "business", label: data.vision.tabBusinessLabel || "Identitas Visual" }
            ];
        const galleryItems = Array.isArray(data.vision.gallery) ? data.vision.gallery : showcaseLibrary.all;
        const activeTab = rebuildShowcaseState(galleryItems, cats, data.vision.tabAllLabel || showcaseAllLabel);
        renderShowcaseCards(showcaseLibrary[activeTab] || showcaseLibrary.all, options.animateShowcase !== false);
      }

      // 6. Services Section
      if (data.services) {
        if (data.services.badge) {
          const el = document.querySelector(".services-section .pill-badge");
          if (el) el.innerHTML = `<span class="nav-dot"></span>${data.services.badge}`;
        }
        if (data.services.title) {
          const el = document.querySelector(".services-section .pricing-title");
          if (el) el.innerHTML = data.services.title;
        }
        if (data.services.desc) {
          const el = document.querySelector(".services-section .pricing-sub");
          if (el) el.innerText = data.services.desc;
        }
        if (Array.isArray(data.services.items)) {
          const grid = document.querySelector(".services-grid");
          if (grid) {
            grid.innerHTML = data.services.items.map((s, idx) => {
              const numStr = s.num || String(idx + 1).padStart(2, "0");
              const chipsHtml = Array.isArray(s.chips) ? s.chips.map(c => `<span class="service-chip">${c}</span>`).join("") : "";
              const btnTxt = s.btnText || "Konsultasi Proyek";
              const btnLnk = s.btnLink || "#footer";
              return `
                <div class="pricing-card service-card">
                  <div class="service-card-top">
                    <span class="service-num-badge">${numStr}</span>
                    <span class="service-tag">${s.tag || ''}</span>
                  </div>
                  <div class="service-card-body">
                    <h3 class="service-title">${s.title || ''}</h3>
                    <p class="service-desc">${s.desc || ''}</p>
                    <div class="service-tags-list">
                      ${chipsHtml}
                    </div>
                  </div>
                  <div class="service-card-bottom">
                    <a href="${btnLnk}" class="service-pill-link">
                      <span>${btnTxt}</span>
                      <i data-lucide="arrow-right" style="width:14px;height:14px;"></i>
                    </a>
                  </div>
                </div>
              `;
            }).join("");
            if (window.lucide) lucide.createIcons();
          }
        }
      }

      // 7. Footer
      if (data.footer) {
        if (data.footer.title) {
          const el = document.querySelector(".footer-brand h2");
          if (el) el.innerText = data.footer.title;
        }
        if (data.footer.desc) {
          const el = document.querySelector(".footer-brand p");
          if (el) el.innerText = data.footer.desc;
        }
        if (data.footer.whatsapp) {
          const waUrl = data.footer.whatsapp.startsWith("http") ? data.footer.whatsapp : `https://wa.me/${data.footer.whatsapp.replace(/\D/g, "")}`;
          document.querySelectorAll("a[href*='wa.me'], a.whatsapp-link").forEach(el => {
            el.href = waUrl;
          });
        }
        if (data.footer.email) {
          document.querySelectorAll("a[href^='mailto:']").forEach(el => {
            el.href = `mailto:${data.footer.email}`;
            if (el.innerText.includes("@")) el.innerText = data.footer.email;
          });
        }

        // Dynamic Social Media Links
        if (Array.isArray(data.footer.socials)) {
          const socialsWrap = document.querySelector(".footer-socials");
          if (socialsWrap) {
            const platformIcons = {
              instagram: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
              dribbble: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M19.13 5.09C15.22 9.14 10 10.44 2.25 10.94"/><path d="M21.75 12.84c-6.62-1.41-12.14 1-16.38 6.32"/><path d="M8.56 2.75c4.37 6 6 9.42 8 17.72"/></svg>`,
              behance: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.107 1.18-.04 1.639h-7.799c.148 2.051 1.498 2.684 2.871 2.684 1.503 0 2.227-.887 2.476-1.579l2.316 1.425zm-7.658-4.5h4.86c-.147-1.464-1.127-2.046-2.338-2.046-1.341 0-2.322.683-2.522 2.046zm-10.068 7.5h-6v-14h6.505c2.428 0 4.495 1.196 4.495 3.738 0 1.488-.737 2.585-1.921 3.208 1.644.606 2.421 2.115 2.421 3.799 0 2.842-2.322 3.255-5.5 3.255zm-3-8h2.678c1.328 0 2.322-.44 2.322-1.588 0-1.077-.879-1.412-2.172-1.412h-2.828v3zm0 5h3.047c1.439 0 2.551-.55 2.551-1.841 0-1.294-1.078-1.659-2.551-1.659h-3.047v3.5z"/></svg>`,
              linkedin: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>`,
              github: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
              twitter: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>`,
              youtube: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><polygon points="10 15 15 12 10 9 10 15"/></svg>`
            };
            const defaultIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

            const socialItemsHtml = data.footer.socials.map(s => {
              const key = (s.platform || "").toLowerCase().trim();
              const iconSvg = platformIcons[key] || defaultIcon;
              return `
                <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="icon-btn" title="${s.platform}" aria-label="${s.platform}">
                  ${iconSvg}
                </a>
              `;
            }).join("");

            const emailLink = data.footer.email ? `
              <a href="mailto:${data.footer.email}" class="icon-btn" title="Email" aria-label="Email">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
              </a>
            ` : "";

            socialsWrap.innerHTML = socialItemsHtml + emailLink;
          }
        } else {
          // Fallback if socials array is not set
          if (data.footer.instagram) {
            const el = document.querySelector(".footer-socials a[title='Instagram']");
            if (el) el.href = data.footer.instagram;
          }
          if (data.footer.dribbble) {
            const el = document.querySelector(".footer-socials a[title='Dribbble']");
            if (el) el.href = data.footer.dribbble;
          }
          if (data.footer.behance) {
            const el = document.querySelector(".footer-socials a[title='Behance']");
            if (el) el.href = data.footer.behance;
          }
        }
        if (data.footer.copyright) {
          const el = document.querySelector(".footer-bottom span:first-child");
          if (el) el.innerText = data.footer.copyright;
        }
        if (data.footer.tagline) {
          const el = document.querySelector(".footer-bottom span:last-child");
          if (el) el.innerText = data.footer.tagline;
        }
        if (Array.isArray(data.footer.columns)) {
          const footerTop = document.querySelector(".footer-top");
          if (footerTop) {
            footerTop.querySelectorAll(".footer-column").forEach(col => col.remove());
            data.footer.columns.forEach(col => {
              const div = document.createElement("div");
              div.className = "footer-column";
              const linksHtml = (col.links || []).map(l => `<li><a href="${l.url || '#'}">${l.label || ''}</a></li>`).join("");
              div.innerHTML = `<h4>${col.title || ''}</h4><ul>${linksHtml}</ul>`;
              footerTop.appendChild(div);
            });
          }
        }
      }

      // Backward compatibility for customCards dictionary
      if (data.customCards) {
        Object.keys(data.customCards).forEach(cardId => {
          const item = data.customCards[cardId];
          if (!item) return;

          if (cardId === "creator-photo") {
            const img = document.getElementById("creator-photo") || document.querySelector(".creator-img");
            if (img && item.img) img.src = item.img;
            return;
          }

          if (cardId.startsWith("hero-")) {
            const idx = parseInt(cardId.split("-")[1], 10);
            const cardEl = document.querySelector(`.stage .card.c${idx}`);
            if (cardEl) {
              if (item.img) {
                cardEl.style.backgroundImage = `url('${item.img}')`;
                cardEl.style.backgroundSize = "cover";
                cardEl.style.backgroundPosition = "center";
              } else if (item.bg) {
                cardEl.style.backgroundImage = "none";
                cardEl.style.background = item.bg;
              }
            }
          }

          if (cardId.startsWith("cascade-")) {
            const idx = parseInt(cardId.split("-")[1], 10);
            const cardEl = document.querySelector(`.card-item-${idx} .cascade-card-inner`) || document.querySelector(`.cascade-card.card-item-${idx}`);
            if (cardEl) {
              if (item.img) {
                cardEl.style.backgroundImage = `url('${item.img}')`;
                cardEl.style.backgroundSize = "cover";
                cardEl.style.backgroundPosition = "center";
              } else if (item.bg) {
                cardEl.style.backgroundImage = "none";
                cardEl.style.background = item.bg;
              }
            }
          }
        });
      }
    } catch(err) {
      console.warn("ApplyPortfolioData error:", err);
    }
  }

  // Load and apply saved portfolio data on initial visit (or render default gallery state)
  let hasInitialSavedVision = false;
  try {
    const saved = localStorage.getItem("portfolio_custom_data");
    if (saved) {
      const parsedSaved = JSON.parse(saved);
      applyPortfolioData(parsedSaved, { animateShowcase: false });
      if (parsedSaved && parsedSaved.vision) hasInitialSavedVision = true;
    }
  } catch(e) {}

  if (!hasInitialSavedVision) {
    rebuildShowcaseState(defaultGalleryArtworks, showcaseCategories, showcaseAllLabel);
    renderShowcaseCards(showcaseLibrary.all, false);
  }

  // 1. Text Splitter for Hero Headline (Reference-Matched "Port" Serif + "folio" Pixel)
  function setupWordSplit() {
    const heroHl = document.getElementById("hl");
    if (heroHl) {
      if (savedHeroGhost && heroHl.contains(savedHeroGhost) && heroHeadlineWrap) {
        heroHeadlineWrap.prepend(savedHeroGhost);
      }
      const parts = heroHl.innerHTML.split(/<br\s*\/?>/i);
      const lineWords = parts.map(part => {
        const temp = document.createElement("div");
        temp.innerHTML = part;
        return temp.innerText.trim().split(/\s+/).filter(Boolean);
      });
      const totalWords = lineWords.reduce((sum, arr) => sum + arr.length, 0);
      let globalIdx = 0;
      heroHl.innerHTML = lineWords
        .map(words =>
          words
            .map(w => {
              globalIdx += 1;
              if (/^portfolio$/i.test(w)) {
                const portPart = w.slice(0, 4);
                const folioPart = w.slice(4);
                return `<span class="w w-portfolio"><span class="w-port">${portPart}</span><span class="w-folio">${folioPart}</span></span>`;
              }
              if (/^han(u+|i)n('?s)?$/i.test(w)) {
                return `<span class="w w-hanun">${w}</span>`;
              }
              const cls = globalIdx === totalWords ? "w w-pixel" : "w";
              return `<span class="${cls}">${w}</span>`;
            })
            .join(" ")
        )
        .join("<br>");

      // Anchor the hero pixel ghost right above the final "o" of "folio" when present
      const folioSpan = heroHl.querySelector(".w-folio");
      if (savedHeroGhost && folioSpan) {
        folioSpan.appendChild(savedHeroGhost);
      } else if (savedHeroGhost && heroHeadlineWrap) {
        heroHeadlineWrap.prepend(savedHeroGhost);
      }
    }
  }

  setupWordSplit();

  // 3. GSAP Animations (GPU-Accelerated & Scroll-Optimized Across All Elements)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof gsap !== "undefined" && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ force3D: true });
    ScrollTrigger.config({ ignoreMobileResize: true });

    // 3A) Global Scroll Progress Trace + Navbar Scroll Elevation
    const progressBar = document.querySelector(".scroll-progress-bar");
    if (progressBar) {
      gsap.to(progressBar, {
        scaleX: 1,
        ease: "none",
        force3D: true,
        scrollTrigger: {
          trigger: document.body,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.2
        }
      });
    }

    const navWrapper = document.querySelector(".nav-wrapper");
    if (navWrapper) {
      ScrollTrigger.create({
        start: "top -40",
        onEnter: () => navWrapper.classList.add("is-scrolled"),
        onLeaveBack: () => navWrapper.classList.remove("is-scrolled")
      });

      gsap.fromTo(".navbar",
        { y: -16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", clearProps: "transform,opacity" }
      );
      gsap.fromTo(".nav-brand, .nav-links li, .nav-cta-btn",
        { y: -8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.04, delay: 0.08, ease: "power2.out", clearProps: "transform,opacity" }
      );
    }

    // 3B) Subtle GPU Background Parallax (Leaf Shadows & HUD Marks)
    const leafShadows = document.querySelector(".bg-leaf-shadows");
    if (leafShadows) {
      gsap.to(leafShadows, {
        yPercent: -5,
        ease: "none",
        force3D: true,
        scrollTrigger: {
          trigger: document.body,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7
        }
      });
    }

    const hudMarks = gsap.utils.toArray(".bg-hud-marks .hud-mark");
    if (hudMarks.length > 0) {
      hudMarks.forEach((mark, idx) => {
        const dir = idx % 2 === 0 ? -1 : 1;
        gsap.to(mark, {
          y: dir * (28 + idx * 8),
          rotation: dir * 65,
          ease: "none",
          force3D: true,
          scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8
          }
        });
      });
    }

    const cards = gsap.utils.toArray('.stage .card');
    const n = cards.length;
    const isMobile = function() { return window.innerWidth <= 768; };
    const k = function() { return Math.min(innerWidth / 1280, 1); };

    // Set initial position: 5 cards neatly stacked
    gsap.set(cards, {
      x: function(i) { 
        return (i - (n - 1) / 2) * (isMobile() ? 25 : 7.5); 
      },
      y: function(i) { 
        return Math.abs(i - (n - 1) / 2) * (isMobile() ? 3.2 : 2); 
      },
      rotation: function(i) { 
        return (i - (n - 1) / 2) * (isMobile() ? 5.8 : 2.8); 
      },
      scale: 1,
      force3D: true
    });

    // Helper: Dynamic Number Counter (Menambah dari 0 ke target angka)
    function animateCounters(elements, duration = 1.6) {
      if (!elements) return;
      const items = elements.length !== undefined ? Array.from(elements) : [elements];
      items.forEach((el) => {
        if (el._hasAnimated) return;
        el._hasAnimated = true;

        const rawText = el.getAttribute('data-target') || el.textContent.trim();
        const match = rawText.match(/(\d+)/);
        if (!match) return;
        const target = parseInt(match[1], 10);
        const suffix = el.getAttribute('data-suffix') || (el.textContent.includes('%') ? '%' : (el.textContent.includes('+') ? '+' : ''));

        el.textContent = `0${suffix}`;
        const counter = { val: 0 };

        gsap.to(counter, {
          val: target,
          duration: duration,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = Math.round(counter.val) + suffix;
          },
          onComplete: () => {
            el.textContent = target + suffix;
          }
        });
      });
    }

    // 1) Hero Entrance animations (all HUD, frame, headline, mascot, CTAs, brackets, cards, stats)
    document.documentElement.classList.remove("hero-pending");
    gsap.fromTo('.hero-hud-frame',
      { opacity: 0.4, scale: 0.985 },
      { opacity: 1, scale: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.hud-side-rail',
      { yPercent: -50, scaleY: 0.15, opacity: 0 },
      { yPercent: -50, scaleY: 1, opacity: 1, duration: 0.75, delay: 0.12, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.hud-top-left, .hud-top-center, .hud-top-right',
      { y: -12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, delay: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.w',
      { yPercent: 60, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.65, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.pixel-ghost-hero',
      { scale: 0.35, y: 10, rotation: -14, opacity: 0 },
      { scale: 1, y: 0, rotation: 0, opacity: 1, duration: 0.6, delay: 0.25, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.hero-ctas .hero-btn',
      { opacity: 0, y: 14, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.08, delay: 0.16, ease: 'back.out(1.3)', clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.stage',
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', delay: 0.18, clearProps: 'transform,opacity' }
    );
    gsap.fromTo('.stage-bracket.left',
      { x: -24, yPercent: -50, opacity: 0 },
      { x: 0, yPercent: -50, opacity: 1, duration: 0.65, delay: 0.24, ease: 'power3.out', clearProps: 'opacity' }
    );
    gsap.fromTo('.stage-bracket.right',
      { x: 24, yPercent: -50, opacity: 0 },
      { x: 0, yPercent: -50, opacity: 1, duration: 0.65, delay: 0.24, ease: 'power3.out', clearProps: 'opacity' }
    );
    gsap.fromTo('.hero-bottom-bar .hero-stat-item, .hero-bottom-bar .hero-stat-sep, .hero-scroll-hint',
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.55,
        stagger: 0.05,
        delay: 0.26,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        onComplete: () => {
          animateCounters(document.querySelectorAll('.hero-stat-num'), 1.5);
        }
      }
    );

    // 2) Hero Scroll: 5 cards fan out symmetrically + brackets open + scroll hint fades
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: '+=90%',
        pin: true,
        anticipatePin: 1,
        scrub: 0.4,
        invalidateOnRefresh: true
      }
    });

    tl.to(cards, {
      x: function(i) { 
        const spread = isMobile() ? 52 : 148 * k();
        return (i - (n - 1) / 2) * spread; 
      },
      y: function(i) { 
        const t = i - (n - 1) / 2; 
        const factor = isMobile() ? 5.0 : 6.2 * k();
        return t * t * factor - (isMobile() ? 4 : 8); 
      },
      rotation: function(i) { 
        return (i - (n - 1) / 2) * (isMobile() ? 5.8 : 4.8); 
      },
      scale: 1.03,
      force3D: true,
      ease: 'none',
      duration: 1
    }, 0)
    .to('.stage-bracket.left', { x: -20, yPercent: -50, ease: 'none', duration: 1 }, 0)
    .to('.stage-bracket.right', { x: 20, yPercent: -50, ease: 'none', duration: 1 }, 0)
    .to('.hud-side-rail', { yPercent: -50, scaleY: 1.08, ease: 'none', duration: 1 }, 0)
    .to('.hero-scroll-hint', { opacity: 0, y: 8, ease: 'none', duration: 0.35 }, 0);

    // 3) Interactive micro-feedback on cards (Click / Tap Toggle)
    cards.forEach((card) => {
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        const isAlreadyPopped = card.classList.contains('card-popped');

        // Reset all cards first so only one card pops out at a time
        cards.forEach((c) => c.classList.remove('card-popped'));

        // Toggle: if it wasn't popped before, pop it out now
        if (!isAlreadyPopped) {
          card.classList.add('card-popped');
        }
      });
    });

    // Reset popped card if user clicks anywhere outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.card')) {
        cards.forEach((c) => c.classList.remove('card-popped'));
      }
    });

    // 3C) Circuit Flow Connectors Animation
    gsap.utils.toArray(".section-connector").forEach((connector) => {
      const isCompact = connector.classList.contains("compact");
      const connTl = gsap.timeline({
        scrollTrigger: {
          trigger: connector,
          start: "top 90%",
          once: true
        }
      });

      if (isCompact) {
        const trace = connector.querySelector(".conn-vertical-trace");
        const dot = connector.querySelector(".conn-center-dot");
        if (trace) {
          connTl.fromTo(trace,
            { scaleY: 0, opacity: 0 },
            { scaleY: 1, opacity: 1, duration: 0.45, ease: "power2.out", transformOrigin: "top center", clearProps: "transform,opacity" }
          );
        }
        if (dot) {
          connTl.fromTo(dot,
            { scale: 0, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2.2)", clearProps: "transform,opacity" },
            "-=0.2"
          );
        }
      } else {
        const leftLine = connector.querySelector(".connector-branch.left .conn-line");
        const rightLine = connector.querySelector(".connector-branch.right .conn-line");
        const nodes = connector.querySelectorAll(".conn-node");
        const medallion = connector.querySelector(".connector-medallion");
        const medallionIcon = connector.querySelector(".connector-medallion span");

        if (medallion) {
          connTl.fromTo(medallion,
            { scale: 0, rotation: -90, opacity: 0 },
            { scale: 1, rotation: 0, opacity: 1, duration: 0.55, ease: "back.out(1.7)", clearProps: "transform,opacity" }
          );
        }
        if (leftLine) {
          connTl.fromTo(leftLine,
            { scaleX: 0, opacity: 0 },
            { scaleX: 1, opacity: 1, duration: 0.55, ease: "power3.out", transformOrigin: "right center", clearProps: "transform,opacity" },
            "-=0.35"
          );
        }
        if (rightLine) {
          connTl.fromTo(rightLine,
            { scaleX: 0, opacity: 0 },
            { scaleX: 1, opacity: 1, duration: 0.55, ease: "power3.out", transformOrigin: "left center", clearProps: "transform,opacity" },
            "<"
          );
        }
        if (nodes.length > 0) {
          connTl.fromTo(nodes,
            { scale: 0, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.35, stagger: 0.08, ease: "back.out(2.2)", clearProps: "transform,opacity" },
            "-=0.2"
          );
        }
        if (medallionIcon) {
          gsap.to(medallionIcon, {
            rotation: 180,
            ease: "none",
            force3D: true,
            scrollTrigger: {
              trigger: connector,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.5
            }
          });
        }
      }
    });

    // 4. Creator Section Scroll Reveal (#about) + Scroll-Scrubbed Halo Orbit
    const creatorSection = document.querySelector("#about");
    if (creatorSection) {
      const creatorTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#about",
          start: "top 82%",
          once: true
        }
      });

      creatorTl
        .fromTo(".creator-dossier-shell",
          { y: 28, opacity: 0, scale: 0.985 },
          { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "power3.out", clearProps: "transform,opacity" }
        )
        .fromTo(".creator-ambient-glow",
          { scale: 0.72, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.7, ease: "power2.out", clearProps: "transform,opacity" },
          "-=0.5"
        )
        .fromTo(".creator-card",
          { scale: 0.88, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.75, ease: "power3.out", clearProps: "transform,opacity" },
          "-=0.6"
        )
        .fromTo(".creator-halo-dot",
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2.2)", clearProps: "transform,opacity" },
          "-=0.45"
        )
        .fromTo(".creator-keyring-tag",
          { y: -14, rotation: -24, opacity: 0 },
          { y: 0, rotation: -10, opacity: 1, duration: 0.55, ease: "back.out(1.6)", clearProps: "transform,opacity" },
          "-=0.45"
        )
        .fromTo(".pixel-ghost-about",
          { scale: 0.4, y: 12, opacity: 0 },
          { scale: 1, y: 0, opacity: 1, duration: 0.55, ease: "back.out(1.8)", clearProps: "transform,opacity" },
          "-=0.4"
        )
        .fromTo(".creator-eyebrow, .creator-headline, .creator-bio",
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity" },
          "-=0.6"
        )
        .fromTo(".creator-tools-wrap .tools-label",
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, ease: "power2.out", clearProps: "transform,opacity" },
          "-=0.38"
        )
        .fromTo(".tools-grid .tool-chip",
          { y: 16, scale: 0.9, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.45, stagger: 0.06, ease: "back.out(1.5)", clearProps: "transform,opacity" },
          "-=0.3"
        )
        .fromTo(".creator-ctas .creator-btn",
          { y: 16, opacity: 0, scale: 0.95 },
          { y: 0, opacity: 1, scale: 1, duration: 0.5, stagger: 0.08, ease: "back.out(1.4)", clearProps: "transform,opacity" },
          "-=0.25"
        )
        .fromTo(".creator-stats-bottom .stat-item",
          { y: 20, opacity: 0, scale: 0.95 },
          { 
            y: 0, 
            opacity: 1, 
            scale: 1, 
            duration: 0.55, 
            stagger: 0.08, 
            ease: "power2.out", 
            clearProps: "transform,opacity",
            onStart: () => {
              animateCounters(document.querySelectorAll('.stat-number'), 1.8);
            }
          },
          "-=0.25"
        );

      // Subtle scroll-linked halo orbit & floating accent depth
      const aboutScrubTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#about",
          start: "top bottom",
          end: "bottom top",
          scrub: 0.55
        }
      });
      aboutScrubTl
        .fromTo(".creator-halo-arc", { rotation: 18 }, { rotation: 198, ease: "none", force3D: true }, 0)
        .to(".creator-halo-dot", { y: -14, ease: "none", force3D: true }, 0)
        .to(".pixel-ghost-about", { y: -18, rotation: 8, ease: "none", force3D: true }, 0);
    }

    // 5. Cascade Section: Header, Brackets & 5+ Cards Dynamic Scroll Motion
    const cascadeSection = document.querySelector(".cascade-section");
    const cascadeCards = gsap.utils.toArray(".cascade-cards-stage .cascade-card");
    if (cascadeSection) {
      const cascadeRevealTl = gsap.timeline({
        scrollTrigger: {
          trigger: ".cascade-section",
          start: "top 84%",
          once: true
        }
      });

      cascadeRevealTl
        .from(".cascade-header .pill-badge, .cascade-header .cascade-title", {
          y: 22,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform,opacity"
        })
        .from(".cascade-bracket.left", {
          x: -28,
          yPercent: -50,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "opacity"
        }, "-=0.4")
        .from(".cascade-bracket.right", {
          x: 28,
          yPercent: -50,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "opacity"
        }, "<")
        .from(".cascade-cards-stage .cascade-card .cascade-card-inner", {
          y: 28,
          scale: 0.9,
          opacity: 0,
          duration: 0.6,
          stagger: 0.07,
          ease: "back.out(1.3)",
          clearProps: "transform,opacity"
        }, "-=0.45");

      if (cascadeCards.length > 0) {
        const cascadePresets = [
          { x: -55, y: -24, rotation: -16, scale: 0.96 },
          { x: -22, y: 32, rotation: 7, scale: 1.04 },
          { x: 8, y: -36, rotation: -6, scale: 1.08 },
          { x: 30, y: 32, rotation: 14, scale: 0.98 },
          { x: 60, y: -24, rotation: 20, scale: 1.05 }
        ];

        const cascadeScrollTl = gsap.timeline({
          scrollTrigger: {
            trigger: ".cascade-section",
            start: "top 80%",
            end: "bottom 20%",
            scrub: 0.45,
            invalidateOnRefresh: true
          }
        });

        cascadeCards.forEach((card, idx) => {
          const preset = cascadePresets[idx % cascadePresets.length];
          cascadeScrollTl.to(card, {
            x: preset.x,
            y: preset.y,
            rotation: preset.rotation,
            scale: preset.scale,
            force3D: true,
            ease: "none"
          }, 0);
        });

        cascadeScrollTl
          .to(".cascade-bracket.left", { x: -22, yPercent: -50, ease: "none", force3D: true }, 0)
          .to(".cascade-bracket.right", { x: 22, yPercent: -50, ease: "none", force3D: true }, 0);
      }
    }

    // 6. Vision Section Scroll Animations (Every Element Staggered + Subtle Deck Float)
    const visionSection = document.querySelector("#vision");
    if (visionSection) {
      const visionRevealTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#vision",
          start: "top 82%",
          once: true
        }
      });

      visionRevealTl
        .from(".vision-badge-row, .vision-title, .vision-desc", {
          y: 22,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity"
        })
        .from(".philosophy-pillars .pillar-item", {
          x: -18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.09,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.4")
        .from(".philosophy-pillars .pillar-icon", {
          scale: 0.65,
          rotation: -14,
          opacity: 0,
          duration: 0.45,
          stagger: 0.09,
          ease: "back.out(1.7)",
          clearProps: "transform,opacity"
        }, "<")
        .from(".vision-showcase-deck", {
          y: 24,
          scale: 0.98,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity"
        }, "-=0.5")
        .from(".showcase-deck-header .showcase-pill-btn, .showcase-deck-header .showcase-archive-tag", {
          y: 10,
          opacity: 0,
          duration: 0.4,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.35")
        .from(".artworks-bento-grid .bento-art-card", {
          y: 18,
          scale: 0.92,
          opacity: 0,
          duration: 0.5,
          stagger: 0.06,
          ease: "back.out(1.2)",
          clearProps: "transform,opacity"
        }, "-=0.3");

      gsap.fromTo(".vision-showcase-deck",
        { y: 12 },
        {
          y: -14,
          ease: "none",
          force3D: true,
          scrollTrigger: {
            trigger: "#vision",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.55
          }
        }
      );
    }

    // 7. Pricing / Services Section Scroll Reveal (#pricing)
    const pricingSection = document.querySelector("#pricing");
    if (pricingSection) {
      const pricingTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#pricing",
          start: "top 82%",
          once: true
        }
      });

      pricingTl
        .from(".pricing-header > *", {
          y: 22,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity"
        })
        .from(".service-card", {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.6,
          stagger: 0.11,
          ease: "power3.out",
          clearProps: "transform,opacity"
        }, "-=0.35")
        .from(".service-card .service-num-badge, .service-card .service-tag, .service-card .service-title, .service-card .service-desc", {
          y: 12,
          opacity: 0,
          duration: 0.45,
          stagger: 0.035,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.4")
        .from(".service-card .service-chip", {
          scale: 0.88,
          y: 8,
          opacity: 0,
          duration: 0.35,
          stagger: 0.03,
          ease: "back.out(1.4)",
          clearProps: "transform,opacity"
        }, "-=0.3")
        .from(".service-card .service-pill-link", {
          x: -10,
          opacity: 0,
          duration: 0.4,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.25");
    }

    // 8. Footer Section Scroll Reveal (#footer)
    const footerSection = document.querySelector("#footer");
    if (footerSection) {
      const footerTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#footer",
          start: "top 90%",
          once: true
        }
      });

      footerTl
        .from(".footer-corner-cutout", {
          scale: 0.45,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "back.out(1.6)",
          clearProps: "transform,opacity"
        })
        .from(".footer-brand > *", {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: "power3.out",
          clearProps: "transform,opacity"
        }, "-=0.4")
        .from(".footer-socials .icon-btn", {
          scale: 0.7,
          y: 10,
          opacity: 0,
          duration: 0.4,
          stagger: 0.06,
          ease: "back.out(1.7)",
          clearProps: "transform,opacity"
        }, "-=0.3")
        .from(".footer-column", {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity"
        }, "-=0.4")
        .from(".footer-column li", {
          x: -8,
          opacity: 0,
          duration: 0.35,
          stagger: 0.025,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.35")
        .from(".footer-bottom span", {
          opacity: 0,
          y: 12,
          duration: 0.45,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity"
        }, "-=0.25");
    }
  } else {
    document.documentElement.classList.remove("hero-pending");
  }

  // 4. Mobile Navigation Drawer Toggle
  const openMenuBtn = document.getElementById("open-menu-btn");
  const closeMenuBtn = document.getElementById("close-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const mobileLinks = document.querySelectorAll(".mobile-link");

  function openDrawer() {
    if (mobileDrawer) {
      mobileDrawer.classList.add("open");
      document.body.style.overflow = "hidden";
    }
  }

  function closeDrawer() {
    if (mobileDrawer) {
      mobileDrawer.classList.remove("open");
      document.body.style.overflow = "";
    }
  }

  if (openMenuBtn) {
    openMenuBtn.addEventListener("click", openDrawer);
  }

  if (closeMenuBtn) {
    closeMenuBtn.addEventListener("click", closeDrawer);
  }

  mobileLinks.forEach(link => {
    link.addEventListener("click", closeDrawer);
  });

  // 7. Smooth Anchor Scroll (Without interfering with GSAP ScrollTrigger scrub)
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // 8. Debounced auto-refresh GSAP ScrollTrigger on viewport resize
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
      }
    }, 150);
  });
  // 9. Continuous Looping HUD Loading Bar (0% -> 100% -> 0%)
  const hudLoadingWidget = document.querySelector(".hud-loading-widget");
  const hudLoadingPct = document.getElementById("hud-loading-pct");
  const hudLoadingBars = document.querySelectorAll(".hud-loading-widget .loading-bars .bar");
  if (hudLoadingWidget && hudLoadingPct && hudLoadingBars.length > 0 && !reduceMotion) {
    let pct = 0;
    let holdTicks = 0;
    let isLoadingVisible = true;
    const totalBars = hudLoadingBars.length;

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        isLoadingVisible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      obs.observe(hudLoadingWidget);
    }

    setInterval(() => {
      if (!isLoadingVisible) return;
      if (pct >= 100) {
        holdTicks += 1;
        if (holdTicks >= 16) {
          pct = 0;
          holdTicks = 0;
        } else {
          return;
        }
      } else {
        pct += 1;
      }

      hudLoadingPct.textContent = `${pct}%`;
      const filledCount = Math.round((pct / 100) * totalBars);
      hudLoadingBars.forEach((bar, idx) => {
        bar.classList.toggle("filled", idx < filledCount);
      });
    }, 35);
  } else if (hudLoadingPct && hudLoadingBars.length > 0) {
    hudLoadingPct.textContent = "100%";
    hudLoadingBars.forEach((bar) => bar.classList.add("filled"));
  }
});
