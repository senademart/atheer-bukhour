/* ==========================================================================
   ATHEER BUKHOUR (أثير للبخور) — Bilingual Storefront & COD Order Engine
   ========================================================================== */

(function () {
  "use strict";

  const CONFIG = window.ATHEER_CONFIG;
  const PRODUCTS = window.ATHEER_PRODUCTS;
  const FAQS = window.ATHEER_FAQS;
  const WILAYAS = window.ATHEER_WILAYAS;
  const I18N = window.ATHEER_I18N;

  const STORAGE_KEYS = {
    lang: "atheer_lang_v1",
    cart: "atheer_cart_v1",
    orders: "atheer_orders_v1"
  };

  let state = {
    lang: loadLang(),
    cart: loadCart(),
    wilayaCode: "",
    deliveryType: "home",
    lastOrderText: ""
  };

  let toastTimer = null;

  /* ---------- Helpers ---------- */
  function loadLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      if (saved === "ar" || saved === "fr") return saved;
    } catch (_) {}
    return CONFIG.defaultLang || "ar";
  }

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "null");
      if (Array.isArray(raw) && raw.length > 0) {
        const valid = raw.filter(
          (item) => PRODUCTS.some((p) => p.id === item.id) && Number(item.qty) > 0
        );
        if (valid.length > 0) return valid;
      }
    } catch (_) {}
    // Default to 1 flagship item so the COD checkout form is ready out of the box
    return [{ id: PRODUCTS[0].id, qty: 1 }];
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
    } catch (_) {}
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.ar[key] || key;
  }

  function formatPrice(amount) {
    const num = Math.round(Number(amount) || 0)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    return `\u2066${num}\u2069\u00A0${CONFIG.currencyLabel[state.lang]}`;
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function getWilaya(code) {
    return WILAYAS.find((w) => w.code === code) || null;
  }

  function getSubtotal() {
    return state.cart.reduce((sum, item) => {
      const prod = getProduct(item.id);
      return sum + (prod ? prod.price * item.qty : 0);
    }, 0);
  }

  function getItemCount() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function getDeliveryFee() {
    const subtotal = getSubtotal();
    const threshold = CONFIG.freeDeliveryThreshold;
    if (threshold && subtotal >= threshold) return 0;
    const wilaya = getWilaya(state.wilayaCode);
    if (!wilaya) return null;
    return state.deliveryType === "desk" ? wilaya.desk : wilaya.home;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------- Rendering ---------- */
  function applyLanguage() {
    const lang = state.lang;
    const dir = lang === "ar" ? "rtl" : "ltr";

    document.documentElement.lang = lang;
    document.documentElement.dir = dir;

    const titleEl = document.getElementById("page-title");
    if (titleEl) titleEl.textContent = t("pageTitle");

    const metaEl = document.getElementById("meta-desc");
    if (metaEl) metaEl.setAttribute("content", t("metaDesc"));

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && I18N[lang][key] !== undefined) {
        el.textContent = I18N[lang][key];
      }
    });

    // Brand names in header & footer
    const headerBrand = document.getElementById("header-brand-name");
    const footerBrand = document.getElementById("footer-brand-name");
    const brandText = lang === "ar" ? CONFIG.brandNameAr : CONFIG.brandNameFr;
    if (headerBrand) headerBrand.textContent = brandText;
    if (footerBrand) footerBrand.textContent = brandText;

    // Language button & aria
    const langBtn = document.getElementById("lang-toggle-btn");
    if (langBtn) {
      langBtn.textContent = t("langToggle");
      langBtn.setAttribute("aria-label", t("langAria"));
    }
    const cartOpenBtn = document.getElementById("cart-open-btn");
    if (cartOpenBtn) cartOpenBtn.setAttribute("aria-label", t("cartAria"));
    const cartCloseBtn = document.getElementById("cart-close-btn");
    if (cartCloseBtn) cartCloseBtn.setAttribute("aria-label", t("cartCloseAria"));

    // Form placeholders
    const nameInput = document.getElementById("customer-name");
    const phoneInput = document.getElementById("customer-phone");
    const communeInput = document.getElementById("customer-commune");
    const notesInput = document.getElementById("customer-notes");
    if (nameInput) nameInput.placeholder = t("formFullNamePh");
    if (phoneInput) phoneInput.placeholder = t("formPhonePh");
    if (communeInput) communeInput.placeholder = t("formCommunePh");
    if (notesInput) notesInput.placeholder = t("formNotesPh");

    // Clear stale validation messages on switch
    clearErrors();

    renderProducts();
    renderWilayas();
    renderFaqs();
    renderCartAndSummary();
    bindFooterLinks();
  }

  function bindFooterLinks() {
    const wa = document.getElementById("footer-whatsapp-link");
    const ig = document.getElementById("footer-instagram-link");
    const tt = document.getElementById("footer-tiktok-link");
    const em = document.getElementById("footer-email-link");
    const waMsg = encodeURIComponent(
      state.lang === "ar"
        ? "السلام عليكم، أود الاستفسار عن بخور أثير."
        : "Bonjour, je souhaite avoir plus d'informations sur Atheer Bukhour."
    );
    if (wa) wa.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${waMsg}`;
    if (ig) ig.href = CONFIG.instagramUrl;
    if (tt) tt.href = CONFIG.tiktokUrl;
    if (em) {
      em.href = `mailto:${CONFIG.email}`;
      em.textContent = CONFIG.email;
    }
  }

  function renderProducts() {
    const grid = document.getElementById("products-grid");
    if (!grid) return;

    const isAr = state.lang === "ar";
    grid.innerHTML = PRODUCTS.map((p) => {
      const title = isAr ? p.titleAr : p.titleFr;
      const desc = isAr ? p.descAr : p.descFr;
      const badge = isAr ? p.badgeAr : p.badgeFr;
      const weight = isAr ? p.weightAr : p.weightFr;
      const notes = isAr ? p.notesAr : p.notesFr;

      return `
        <article class="product-card reveal visible">
          <div class="product-media">
            <img src="${p.image}" alt="${title}" loading="lazy" />
            <span class="product-tag">${badge}</span>
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span class="product-weight">${weight}</span>
              <span class="product-price">${formatPrice(p.price)}</span>
            </div>
            <h3 class="product-title">${title}</h3>
            <p class="product-desc">${desc}</p>
            <div class="product-notes">
              ${notes.map((n) => `<span class="note-chip">${n}</span>`).join("")}
            </div>
            <div class="product-actions">
              <button type="button" class="btn btn-outline-dark btn-sm" data-add-id="${p.id}">
                ${t("addToCart")}
              </button>
              <button type="button" class="btn btn-burgundy btn-sm" data-buy-id="${p.id}">
                ${t("orderNowQuick")}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-add-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        addToCart(btn.getAttribute("data-add-id"), 1);
        showToast(t("addedToast"));
      });
    });

    grid.querySelectorAll("[data-buy-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-buy-id");
        addToCart(id, 1);
        const checkout = document.getElementById("checkout");
        if (checkout) checkout.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderWilayas() {
    const select = document.getElementById("customer-wilaya");
    if (!select) return;

    const current = state.wilayaCode;
    const isAr = state.lang === "ar";

    select.innerHTML =
      `<option value="">${t("formWilayaPh")}</option>` +
      WILAYAS.map((w) => {
        const label = isAr ? `${w.code} — ${w.ar}` : `${w.code} — ${w.fr}`;
        return `<option value="${w.code}" ${w.code === current ? "selected" : ""}>${label}</option>`;
      }).join("");
  }

  function renderFaqs() {
    const list = document.getElementById("faq-list");
    if (!list) return;
    const isAr = state.lang === "ar";

    list.innerHTML = FAQS.map((item, idx) => {
      const q = isAr ? item.qAr : item.qFr;
      const a = isAr ? item.aAr : item.aFr;
      const openClass = idx === 0 ? "open" : "";
      return `
        <div class="faq-item ${openClass}">
          <button type="button" class="faq-question" aria-expanded="${idx === 0 ? "true" : "false"}">
            <span>${q}</span>
            <span class="faq-icon" aria-hidden="true">+</span>
          </button>
          <div class="faq-answer">
            <div class="faq-answer-inner"><p>${a}</p></div>
          </div>
        </div>
      `;
    }).join("");

    list.querySelectorAll(".faq-question").forEach((btn) => {
      btn.addEventListener("click", () => {
        const parent = btn.closest(".faq-item");
        const isOpen = parent.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  function renderCartAndSummary() {
    const isAr = state.lang === "ar";
    const subtotal = getSubtotal();
    const count = getItemCount();
    const deliveryFee = getDeliveryFee();
    const wilaya = getWilaya(state.wilayaCode);
    const threshold = CONFIG.freeDeliveryThreshold;

    // Header badge & mobile sticky total
    const badge = document.getElementById("cart-count-badge");
    if (badge) badge.textContent = count;

    const mobileTotal = document.getElementById("mobile-bar-total-val");
    if (mobileTotal) mobileTotal.textContent = formatPrice(subtotal);

    // Free shipping progress box
    const fsBox = document.getElementById("free-ship-box");
    if (fsBox) {
      if (!threshold) {
        fsBox.style.display = "none";
      } else {
        fsBox.style.display = "block";
        const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
        if (subtotal >= threshold) {
          fsBox.innerHTML = `
            <div>${t("freeShipUnlocked")}</div>
            <div class="free-ship-bar"><div class="free-ship-fill" style="width:100%"></div></div>
          `;
        } else {
          const remaining = formatPrice(threshold - subtotal);
          fsBox.innerHTML = `
            <div>${t("freeShipProgress").replace("{amount}", remaining)}</div>
            <div class="free-ship-bar"><div class="free-ship-fill" style="width:${pct}%"></div></div>
          `;
        }
      }
    }

    // Delivery option fees on radio cards
    const feeHome = document.getElementById("fee-home");
    const feeDesk = document.getElementById("fee-desk");
    if (threshold && subtotal >= threshold) {
      if (feeHome) feeHome.textContent = t("deliveryFree");
      if (feeDesk) feeDesk.textContent = t("deliveryFree");
    } else if (wilaya) {
      if (feeHome) feeHome.textContent = formatPrice(wilaya.home);
      if (feeDesk) feeDesk.textContent = formatPrice(wilaya.desk);
    } else {
      if (feeHome) feeHome.textContent = "—";
      if (feeDesk) feeDesk.textContent = "—";
    }

    const optHomeLabel = document.getElementById("opt-home-label");
    const optDeskLabel = document.getElementById("opt-desk-label");
    if (optHomeLabel) optHomeLabel.classList.toggle("selected", state.deliveryType === "home");
    if (optDeskLabel) optDeskLabel.classList.toggle("selected", state.deliveryType === "desk");
    const isDesk = state.deliveryType === "desk";
    const communeLbl = document.getElementById("customer-commune-label");
    const communeInp = document.getElementById("customer-commune");
    if (communeLbl) communeLbl.textContent = t(isDesk ? "formCommuneOpt" : "formCommune");
    if (communeInp) {
      communeInp.placeholder = t(isDesk ? "formCommuneOptPh" : "formCommunePh");
      communeInp.required = !isDesk;
      if (isDesk) {
        communeInp.classList.remove("invalid");
        const errCom = document.getElementById("err-commune");
        if (errCom) errCom.textContent = "";
      }
    }

    // Checkout Summary items
    const summaryItems = document.getElementById("summary-items");
    if (summaryItems) {
      if (state.cart.length === 0) {
        summaryItems.innerHTML = `
          <div class="empty-summary">
            <p>${t("emptyCartText")}</p>
            <a href="#collection" class="btn btn-outline-light btn-sm">${t("emptyCartCta")}</a>
          </div>
        `;
      } else {
        summaryItems.innerHTML = state.cart
          .map((item) => {
            const p = getProduct(item.id);
            if (!p) return "";
            const title = isAr ? p.titleAr : p.titleFr;
            return `
              <div class="summary-item">
                <img src="${p.image}" alt="${title}" />
                <div class="summary-item-info">
                  <div class="summary-item-title">${title}</div>
                  <div class="summary-item-price">${formatPrice(p.price)}</div>
                </div>
                <div class="qty-control">
                  <button type="button" class="qty-btn" data-qty-id="${p.id}" data-delta="-1" aria-label="Decrease">−</button>
                  <span class="qty-val">${item.qty}</span>
                  <button type="button" class="qty-btn" data-qty-id="${p.id}" data-delta="1" aria-label="Increase">+</button>
                </div>
              </div>
            `;
          })
          .join("");

        summaryItems.querySelectorAll("[data-qty-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            updateQty(btn.getAttribute("data-qty-id"), Number(btn.getAttribute("data-delta")));
          });
        });
      }
    }

    // Checkout totals
    const sumSub = document.getElementById("summary-subtotal");
    const sumDel = document.getElementById("summary-delivery");
    const sumTot = document.getElementById("summary-total");
    if (sumSub) sumSub.textContent = formatPrice(subtotal);
    if (sumDel) {
      if (deliveryFee === null) {
        sumDel.textContent = t("deliverySelectHint");
      } else if (deliveryFee === 0) {
        sumDel.textContent = t("deliveryFree");
      } else {
        sumDel.textContent = formatPrice(deliveryFee);
      }
    }
    if (sumTot) {
      const grandTotal = subtotal + (deliveryFee === null ? 0 : deliveryFee);
      sumTot.textContent = formatPrice(grandTotal);
    }

    // Cart Drawer items
    const drawerItems = document.getElementById("drawer-items");
    const drawerSub = document.getElementById("drawer-subtotal");
    if (drawerSub) drawerSub.textContent = formatPrice(subtotal);

    if (drawerItems) {
      if (state.cart.length === 0) {
        drawerItems.innerHTML = `
          <div style="text-align:center;padding:2.5rem 1rem;color:var(--ink-500);">
            <p style="margin-bottom:1rem;">${t("emptyCartText")}</p>
            <a href="#collection" class="btn btn-burgundy btn-sm" id="drawer-browse-btn">${t("emptyCartCta")}</a>
          </div>
        `;
        const browse = document.getElementById("drawer-browse-btn");
        if (browse) browse.addEventListener("click", closeDrawer);
      } else {
        drawerItems.innerHTML = state.cart
          .map((item) => {
            const p = getProduct(item.id);
            if (!p) return "";
            const title = isAr ? p.titleAr : p.titleFr;
            return `
              <div class="drawer-item">
                <img src="${p.image}" alt="${title}" />
                <div class="drawer-item-info">
                  <div class="drawer-item-title">${title}</div>
                  <div class="drawer-item-price">${formatPrice(p.price)}</div>
                  <div class="drawer-item-actions">
                    <div class="drawer-qty">
                      <button type="button" data-dqty-id="${p.id}" data-delta="-1" aria-label="Decrease">−</button>
                      <span>${item.qty}</span>
                      <button type="button" data-dqty-id="${p.id}" data-delta="1" aria-label="Increase">+</button>
                    </div>
                    <button type="button" class="remove-btn" data-remove-id="${p.id}">${t("removeItem")}</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join("");

        drawerItems.querySelectorAll("[data-dqty-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            updateQty(btn.getAttribute("data-dqty-id"), Number(btn.getAttribute("data-delta")));
          });
        });

        drawerItems.querySelectorAll("[data-remove-id]").forEach((btn) => {
          btn.addEventListener("click", () => {
            removeFromCart(btn.getAttribute("data-remove-id"));
          });
        });
      }
    }
  }

  /* ---------- Cart Mutations ---------- */
  function addToCart(id, qty) {
    const existing = state.cart.find((i) => i.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ id, qty });
    }
    saveCart();
    renderCartAndSummary();
  }

  function updateQty(id, delta) {
    const item = state.cart.find((i) => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.id !== id);
    }
    saveCart();
    renderCartAndSummary();
  }

  function removeFromCart(id) {
    state.cart = state.cart.filter((i) => i.id !== id);
    saveCart();
    renderCartAndSummary();
  }

  /* ---------- Drawer & Modal ---------- */
  function openDrawer() {
    document.getElementById("cart-drawer").classList.add("open");
    document.getElementById("drawer-backdrop").classList.add("open");
    document.getElementById("cart-drawer").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    document.getElementById("cart-drawer").classList.remove("open");
    document.getElementById("drawer-backdrop").classList.remove("open");
    document.getElementById("cart-drawer").setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function openModal(order) {
    const isAr = state.lang === "ar";
    const wilaya = getWilaya(order.wilayaCode);
    const wilayaName = wilaya
      ? `${wilaya.code} — ${isAr ? wilaya.ar : wilaya.fr}`
      : order.wilayaCode;
    const deliveryLabel =
      order.deliveryType === "desk" ? t("deliveryDesk") : t("deliveryHome");
    const itemsLines = order.items
      .map((i) => {
        const p = getProduct(i.id);
        const name = isAr ? p.titleAr : p.titleFr;
        return `• ${name} × ${i.qty} = ${formatPrice(p.price * i.qty)}`;
      })
      .join("\n");

    const feeStr = order.deliveryFee === 0 ? t("deliveryFree") : formatPrice(order.deliveryFee);

    const receiptText = isAr
      ? [
          `طلب جديد — بخور أثير (${order.ref})`,
          `الاسم: ${order.fullName}`,
          `الهاتف: ${order.phone}`,
          `الولاية: ${wilayaName}`,
          order.commune ? `البلدية / العنوان: ${order.commune}` : null,
          `التوصيل: ${deliveryLabel}`,
          order.notes ? `ملاحظة: ${order.notes}` : null,
          `----------------`,
          itemsLines,
          `----------------`,
          `المجموع الفرعي: ${formatPrice(order.subtotal)}`,
          `تكلفة التوصيل: ${feeStr}`,
          `الإجمالي للدفع عند الاستلام: ${formatPrice(order.total)}`
        ]
          .filter(Boolean)
          .join("\n")
      : [
          `Nouvelle commande — ATHEER Bukhour (${order.ref})`,
          `Nom : ${order.fullName}`,
          `Téléphone : ${order.phone}`,
          `Wilaya : ${wilayaName}`,
          order.commune ? `Commune / Adresse : ${order.commune}` : null,
          `Livraison : ${deliveryLabel}`,
          order.notes ? `Note : ${order.notes}` : null,
          `----------------`,
          itemsLines,
          `----------------`,
          `Sous-total : ${formatPrice(order.subtotal)}`,
          `Livraison : ${feeStr}`,
          `Total à payer (COD) : ${formatPrice(order.total)}`
        ]
          .filter(Boolean)
          .join("\n");

    state.lastOrderText = receiptText;

    const receiptBox = document.getElementById("receipt-content");
    if (receiptBox) receiptBox.textContent = receiptText;

    const waBtn = document.getElementById("modal-whatsapp-btn");
    if (waBtn) {
      waBtn.href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(receiptText)}`;
    }

    const modal = document.getElementById("confirm-modal");
    const toastEl = document.getElementById("toast");
    if (toastEl) toastEl.classList.remove("show");
    clearTimeout(toastTimer);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    const modal = document.getElementById("confirm-modal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  /* ---------- Validation & Order Submit ---------- */
  function clearErrors() {
    ["err-name", "err-phone", "err-wilaya", "err-commune"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = "";
    });
    document.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    const alert = document.getElementById("form-global-alert");
    if (alert) {
      alert.textContent = "";
      alert.classList.remove("show");
    }
  }

  function normalizeDzPhone(raw) {
    return (raw || "").replace(/[\s.\-()]/g, "").replace(/^\+213/, "0").replace(/^00213/, "0");
  }

  async function handleOrderSubmit(e) {
    e.preventDefault();
    clearErrors();

    const nameEl = document.getElementById("customer-name");
    const phoneEl = document.getElementById("customer-phone");
    const wilayaEl = document.getElementById("customer-wilaya");
    const communeEl = document.getElementById("customer-commune");
    const notesEl = document.getElementById("customer-notes");
    const alertEl = document.getElementById("form-global-alert");
    const submitBtn = document.getElementById("submit-order-btn");

    const fullName = nameEl.value.trim();
    const rawPhone = phoneEl.value.trim();
    const phone = normalizeDzPhone(rawPhone);
    const wilayaCode = wilayaEl.value;
    const commune = communeEl.value.trim();
    const notes = notesEl.value.trim();

    let valid = true;

    if (state.cart.length === 0) {
      alertEl.textContent = t("errCart");
      alertEl.classList.add("show");
      valid = false;
    }

    if (fullName.length < 3) {
      document.getElementById("err-name").textContent = t("errName");
      nameEl.classList.add("invalid");
      valid = false;
    }

    if (!/^0[567]\d{8}$/.test(phone)) {
      document.getElementById("err-phone").textContent = t("errPhone");
      phoneEl.classList.add("invalid");
      valid = false;
    }

    if (!wilayaCode || !getWilaya(wilayaCode)) {
      document.getElementById("err-wilaya").textContent = t("errWilaya");
      wilayaEl.classList.add("invalid");
      valid = false;
    }

    if (state.deliveryType !== "desk" && commune.length < 2) {
      document.getElementById("err-commune").textContent = t("errCommune");
      communeEl.classList.add("invalid");
      valid = false;
    }

    if (!valid) return;

    const subtotal = getSubtotal();
    const deliveryFee = getDeliveryFee() || 0;
    const ref = `ATH-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = {
      ref,
      createdAt: new Date().toISOString(),
      lang: state.lang,
      fullName,
      phone,
      wilayaCode,
      commune,
      deliveryType: state.deliveryType,
      notes,
      items: state.cart.map((i) => ({ id: i.id, qty: i.qty })),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee
    };

    submitBtn.disabled = true;
    submitBtn.textContent = t("submittingOrder");

    // Save locally for history
    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_KEYS.orders) || "[]");
      prev.unshift(order);
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(prev.slice(0, 20)));
    } catch (_) {}

    // Optional Google Sheets (Apps Script) / Formspree webhook
    if (CONFIG.orderWebhookUrl) {
      const wilaya = getWilaya(wilayaCode);
      const isAppsScript = CONFIG.orderWebhookUrl.includes("script.google.com");
      const itemsText = order.items
        .map((i) => {
          const p = getProduct(i.id);
          return `${p ? p.titleFr : i.id} x${i.qty}`;
        })
        .join(" | ");
      const payload = {
        date: new Date().toLocaleString("fr-DZ", { timeZone: "Africa/Algiers" }),
        ref: order.ref,
        fullName: order.fullName,
        phone: `'${order.phone}`, // leading apostrophe preserves leading 0 in Google Sheets
        wilaya: wilaya ? `${wilaya.code} - ${wilaya.fr} (${wilaya.ar})` : order.wilayaCode,
        commune: order.commune,
        deliveryType: order.deliveryType === "desk" ? "Stop Desk" : "À domicile",
        items: itemsText,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        notes: order.notes,
        lang: order.lang,
        status: "Nouvelle"
      };
      try {
        if (isAppsScript) {
          // Use text/plain + no-cors to avoid CORS preflight rejection on Google Apps Script Web Apps
          await fetch(CONFIG.orderWebhookUrl, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
          });
        } else {
          await fetch(CONFIG.orderWebhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
          });
        }
      } catch (_) {
        // Still proceed to show confirmation + WhatsApp button
      }
    }

    submitBtn.disabled = false;
    submitBtn.textContent = t("submitOrder");

    openModal(order);
  }

  /* ---------- Event Listeners ---------- */
  function initEvents() {
    // Language switch
    const langBtn = document.getElementById("lang-toggle-btn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        state.lang = state.lang === "ar" ? "fr" : "ar";
        try {
          localStorage.setItem(STORAGE_KEYS.lang, state.lang);
        } catch (_) {}
        applyLanguage();
      });
    }

    // Mobile menu
    const menuBtn = document.getElementById("menu-toggle-btn");
    const mobileNav = document.getElementById("mobile-nav");
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", () => {
        const isOpen = mobileNav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
      });
      mobileNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          mobileNav.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Header scroll shadow
    const header = document.getElementById("site-header");
    window.addEventListener(
      "scroll",
      () => {
        if (header) header.classList.toggle("scrolled", window.scrollY > 24);
      },
      { passive: true }
    );

    // Cart drawer
    document.getElementById("cart-open-btn").addEventListener("click", openDrawer);
    document.getElementById("cart-close-btn").addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
    document.getElementById("drawer-checkout-btn").addEventListener("click", closeDrawer);

    // Wilaya & Delivery type listeners
    document.getElementById("customer-wilaya").addEventListener("change", (e) => {
      state.wilayaCode = e.target.value;
      renderCartAndSummary();
    });

    document.querySelectorAll('input[name="deliveryType"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.deliveryType = e.target.value;
        renderCartAndSummary();
      });
    });

    // Order form submit
    document.getElementById("cod-order-form").addEventListener("submit", handleOrderSubmit);

    // Modal controls
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
    document.getElementById("confirm-modal").addEventListener("click", (e) => {
      if (e.target.id === "confirm-modal") closeModal();
    });

    document.getElementById("modal-copy-btn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(state.lastOrderText);
        showToast(t("modalCopied"));
      } catch (_) {
        showToast(t("modalCopied"));
      }
    });

    // Escape closes drawer/modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawer();
        closeModal();
      }
    });

    // Scroll reveal observer
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    } else {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    }
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage();
    initEvents();
  });
})();
