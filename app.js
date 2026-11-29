(() => {
  "use strict";

  /* ========================================================================
   * 1. CONFIGURATION SUPABASE & CONSTANTES DU JEU
   * ======================================================================== */
  const SUPABASE_URL = "https://yehcccqlgsjjuinwqcpm.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_Bia1UrR8czBCXQUHxDmzTA_JoaOJ3q0";

  const CONFIG = {
    FREE_PACK_COOLDOWN_SECONDS: 60, // Synchronisé avec v_cooldown_sec en SQL
    PACK_SHOP_PRICE: 100,
    PITY_THRESHOLD: 20,

    DISENCHANT_VALUES: {
      COMMON: 5,
      RARE: 20,
      EPIC: 100,
      LEGENDARY: 400,
      MYTHIC: 1600,
    },

    RARITY_ORDER: {
      MYTHIC: 5,
      LEGENDARY: 4,
      EPIC: 3,
      RARE: 2,
      COMMON: 1,
    },

    RARITY_LABELS: {
      COMMON: "Commune",
      RARE: "Rare",
      EPIC: "Épique",
      LEGENDARY: "Légendaire",
      MYTHIC: "Mythique",
    },
  };

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  /* ========================================================================
   * 2. COMPOSANT CARTE, FALLBACK SVG & EFFET 3D TILT + HOLO
   * ======================================================================== */
  const ROLE_SVGS = {
    TOP: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h11v3H7v8H4V4zm16 16H9v-3h8V9h3v11zm-9-9h4v4h-4v-4z"/></svg>`,
    JGL: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L8 9h3l-3 6h3l-2 7 8-9h-3l3-6h-3l2-5z"/></svg>`,
    MID: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h7v3H7v4H4V4zm16 16h-7v-3h4v-4h3v7zM5.5 18.5L18.5 5.5l2 2-13 13-2-2z"/></svg>`,
    ADC: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 4a6 6 0 11-6 6 6 6 0 016-6zm0 3a3 3 0 103 3 3 3 0 00-3-3z"/></svg>`,
    SUP: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4zm-1 6v3H8v2h3v3h2v-3h3v-2h-3V8h-2z"/></svg>`,
  };

  const CardRenderer = {
    createCardElement(card) {
      const hasHolo = card.rarity !== "COMMON";
      const el = document.createElement("article");
      el.className = `tcg-card rarity-${card.rarity} ${hasHolo ? "has-holo" : ""}`;

      const statsEntries = [
        ["LAN", card.stats.laning],
        ["MEC", card.stats.mechanics],
        ["MAC", card.stats.macro],
        ["TF", card.stats.teamfight],
        ["CLU", card.stats.clutch],
      ];

      const statsHtml = statsEntries
        .map(
          ([label, val]) => `
          <div class="stat-row">
            <span class="stat-name">${label}</span>
            <div class="stat-track">
              <div class="stat-fill" style="width:${Math.min(100, val)}%"></div>
            </div>
            <span class="stat-val">${val}</span>
          </div>`
        )
        .join("");

      el.innerHTML = `
        <div class="holo-glare"></div>

        <div class="card-header">
          <div class="card-ovr-box">
            <span class="card-ovr">${card.ovr}</span>
            <span class="card-role">${card.role}</span>
          </div>
          <div class="card-badges">
            <span class="team-crest">${card.team}</span>
            <span class="rarity-pill">${CONFIG.RARITY_LABELS[card.rarity]}</span>
          </div>
        </div>

        <div class="card-portrait">
          ${ROLE_SVGS[card.role] || ROLE_SVGS.MID}
        </div>

        <div class="card-name-bar">
          <div class="card-player-name">${card.player_name}</div>
          <div class="card-meta">${card.league} • ${card.card_number}</div>
        </div>

        <div class="card-stats">${statsHtml}</div>
      `;

      if (card.image_url) {
        const img = new Image();
        img.alt = card.player_name;
        img.onload = () => {
          const portraitBox = el.querySelector(".card-portrait");
          portraitBox.innerHTML = "";
          portraitBox.appendChild(img);
        };
        img.src = card.image_url;
      }

      this.attach3DTilt(el);
      return el;
    },

    attach3DTilt(cardEl) {
      const MAX_TILT = 14;

      const handleMove = (clientX, clientY) => {
        const rect = cardEl.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

        cardEl.classList.add("is-tilting");
        cardEl.style.setProperty("--rx", `${((0.5 - py) * 2 * MAX_TILT).toFixed(2)}deg`);
        cardEl.style.setProperty("--ry", `${((px - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
        cardEl.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        cardEl.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      };

      const resetTilt = () => {
        cardEl.classList.remove("is-tilting");
        cardEl.style.setProperty("--rx", "0deg");
        cardEl.style.setProperty("--ry", "0deg");
        cardEl.style.setProperty("--mx", "50%");
        cardEl.style.setProperty("--my", "50%");
      };

      cardEl.addEventListener("mousemove", (e) => handleMove(e.clientX, e.clientY));
      cardEl.addEventListener("mouseleave", resetTilt);
      cardEl.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches.length === 1) {
            handleMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      cardEl.addEventListener("touchend", resetTilt);
    },

    spawnHitParticles(slotEl, rarity) {
      const color = rarity === "MYTHIC" ? "#ff1e56" : "#f59e0b";
      const count = rarity === "MYTHIC" ? 26 : 16;

      for (let i = 0; i < count; i++) {
        const dot = document.createElement("span");
        dot.className = "burst-particle";
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const distance = 90 + Math.random() * 110;
        dot.style.background = i % 2 === 0 ? color : "#ffffff";
        dot.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
        dot.style.setProperty("--ty", `${Math.sin(angle) * distance}px`);
        slotEl.appendChild(dot);
        setTimeout(() => dot.remove(), 900);
      }
    },
  };

  /* ========================================================================
   * 3. CONTRÔLEUR UI CONNECTÉ À SUPABASE
   * ======================================================================== */
  const App = {
    catalog: [],
    user: null,
    profile: null,
    inventory: [],
    isBusy: false,
    toastTimer: null,

    async init() {
      this.cacheDOM();
      this.bindEvents();
      this.startCooldownTicker();

      // Affiche une éventuelle erreur renvoyée par Discord/Supabase dans l'URL
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const authError =
        urlParams.get("error_description") || hashParams.get("error_description");
      if (authError) {
        this.showToast(`Erreur Auth : ${authError}`);
        console.error("[Auth Error]", authError);
      }

      await this.loadCatalog();

      const handleSession = async (session) => {
        if (session?.user) {
          this.user = session.user;
          this.showGameScreen(true);
          if (window.location.hash.includes("access_token")) {
            window.history.replaceState(null, "", window.location.pathname);
          }
          await this.syncPlayerData();
        } else {
          this.user = null;
          this.profile = null;
          this.inventory = [];
          this.showGameScreen(false);
        }
      };

      // 1. Vérifie si tu es déjà connecté au chargement
      const { data: { session } } = await sb.auth.getSession();
      await handleSession(session);

      // 2. Écoute les connexions/déconnexions sans deadlock Supabase v2
      sb.auth.onAuthStateChange((_event, newSession) => {
        setTimeout(() => handleSession(newSession), 0);
      });
    },

    cacheDOM() {
      this.el = {
        authScreen: document.getElementById("auth-screen"),
        gameApp: document.getElementById("game-app"),
        hudUserArea: document.getElementById("hud-user-area"),
        loginBtn: document.getElementById("btn-discord-login"),
        logoutBtn: document.getElementById("btn-logout"),
        avatar: document.getElementById("ui-avatar"),
        username: document.getElementById("ui-username"),
        essences: document.getElementById("ui-essences"),
        pity: document.getElementById("ui-pity"),
        progress: document.getElementById("ui-progress"),
        totalCards: document.getElementById("ui-total-cards"),
        freeBtn: document.getElementById("btn-free-pack"),
        freeTimer: document.getElementById("ui-free-timer"),
        buyBtn: document.getElementById("btn-buy-pack"),
        packHint: document.getElementById("ui-pack-hint"),
        packStage: document.getElementById("pack-stage"),
        packActions: document.getElementById("pack-actions"),
        revealAllBtn: document.getElementById("btn-reveal-all"),
        binderGrid: document.getElementById("binder-grid"),
        filterRarity: document.getElementById("filter-rarity"),
        filterRole: document.getElementById("filter-role"),
        recycleAllBtn: document.getElementById("btn-recycle-all"),
        recyclePreview: document.getElementById("ui-recycle-preview"),
        toast: document.getElementById("toast"),
        tabBtns: document.querySelectorAll(".tab-btn"),
        tabPanels: document.querySelectorAll(".tab-panel"),
      };
    },

    bindEvents() {
      this.el.loginBtn.addEventListener("click", () => this.loginWithDiscord());
      this.el.logoutBtn.addEventListener("click", () => this.logout());

      this.el.tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.tab;
          this.el.tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
          this.el.tabPanels.forEach((p) =>
            p.classList.toggle("active", p.id === `tab-${target}`)
          );
          if (target === "binder") this.renderBinder();
        });
      });

      this.el.freeBtn.addEventListener("click", () => this.handleOpenPack("FREE"));
      this.el.buyBtn.addEventListener("click", () => this.handleOpenPack("SHOP"));

      this.el.revealAllBtn.addEventListener("click", () => {
        this.el.packStage
          .querySelectorAll(".card-slot:not(.is-flipped)")
          .forEach((slot) => slot.click());
      });

      this.el.filterRarity.addEventListener("change", () => this.renderBinder());
      this.el.filterRole.addEventListener("change", () => this.renderBinder());
      this.el.recycleAllBtn.addEventListener("click", () => this.handleRecycleAll());
    },

    async loginWithDiscord() {
      this.el.loginBtn.disabled = true;
      const { error } = await sb.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo: window.location.origin + window.location.pathname,
        },
      });
      if (error) {
        this.el.loginBtn.disabled = false;
        this.showToast(`Erreur Discord : ${error.message}`);
      }
    },

    async logout() {
      await sb.auth.signOut();
      this.showToast("Déconnecté.");
    },

    showGameScreen(isLoggedIn) {
      this.el.authScreen.classList.toggle("hidden", isLoggedIn);
      this.el.gameApp.classList.toggle("hidden", !isLoggedIn);
      this.el.hudUserArea.classList.toggle("hidden", !isLoggedIn);
      if (!isLoggedIn) this.el.loginBtn.disabled = false;
    },

    async loadCatalog() {
      const { data, error } = await sb.from("cards").select("*");
      if (!error && data && data.length > 0) {
        this.catalog = data;
      } else {
        // Fallback local si la table Supabase est inaccessible
        const res = await fetch("./cards.json", { cache: "no-store" });
        this.catalog = await res.json();
      }
    },

    async syncPlayerData() {
      if (!this.user) return;

      const [profileRes, cardsRes] = await Promise.all([
        sb.from("profiles").select("*").eq("id", this.user.id).single(),
        sb.from("user_cards").select("id, card_id, obtained_at").eq("user_id", this.user.id).limit(5000),
      ]);

      if (profileRes.error) {
        this.showToast("Erreur de chargement du profil.");
        return;
      }

      this.profile = profileRes.data;
      this.inventory = cardsRes.data || [];
      this.renderHUD();
      this.renderBinder();
    },

    async handleOpenPack(mode) {
      if (this.isBusy || !this.user) return;
      this.isBusy = true;
      this.el.freeBtn.disabled = true;
      this.el.buyBtn.disabled = true;

      // Appel sécurisé au moteur RNG PostgreSQL
      const { data, error } = await sb.rpc("open_pack", { p_mode: mode });
      this.isBusy = false;

      if (error || !data?.ok) {
        this.showToast(data?.error || error?.message || "Erreur lors de l'ouverture.");
        this.renderHUD();
        return;
      }

      this.profile.essences = data.essences;
      this.profile.pity_counter = data.pity_counter;
      this.profile.last_free_pack_at = data.last_free_pack_at;

      for (const item of data.results) {
        this.inventory.push({ card_id: item.card.id });
      }

      this.renderHUD();
      this.renderPackCards(data.results, data.pityTriggered);
    },

    renderPackCards(results, pityTriggered) {
      this.el.packStage.innerHTML = "";
      this.el.packActions.classList.remove("hidden");
      this.el.packHint.textContent = pityTriggered
        ? "PITY ACTIVÉ ! Une carte Légendaire ou Mythique t'attend !"
        : "Clique sur chaque carte pour la retourner !";

      results.forEach(({ card, isNew }, idx) => {
        const slot = document.createElement("div");
        slot.className = "card-slot";
        slot.dataset.rarity = card.rarity;

        const flipper = document.createElement("div");
        flipper.className = "card-flipper";

        const back = document.createElement("div");
        back.className = "card-face card-back";
        back.innerHTML = `
          <div class="card-back-emblem">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2L4 5v6c0 5.5 3.4 9.7 8 11 4.6-1.3 8-5.5 8-11V5l-8-3z"/>
              <path d="M12 7v10M8.5 10.5L12 7l3.5 3.5"/>
            </svg>
          </div>
          <span class="card-back-label">Slot ${idx + 1} • Cliquer</span>
        `;

        const frontWrapper = document.createElement("div");
        frontWrapper.className = "card-face card-front-wrapper";
        frontWrapper.appendChild(CardRenderer.createCardElement(card));

        flipper.appendChild(back);
        flipper.appendChild(frontWrapper);
        slot.appendChild(flipper);

        slot.addEventListener("click", () => {
          if (slot.classList.contains("is-flipped")) return;
          slot.classList.add("is-flipped");

          const badge = document.createElement("span");
          badge.className = `card-pull-badge ${isNew ? "badge-new" : "badge-dup"}`;
          badge.textContent = isNew ? "Nouveau !" : "Doublon";
          slot.appendChild(badge);

          if (card.rarity === "LEGENDARY" || card.rarity === "MYTHIC") {
            slot.classList.add("hit-shake");
            CardRenderer.spawnHitParticles(slot, card.rarity);
            this.showToast(
              `${CONFIG.RARITY_LABELS[card.rarity].toUpperCase()} ! ${card.player_name} (${card.team})`
            );
          }

          const remaining = this.el.packStage.querySelectorAll(".card-slot:not(.is-flipped)");
          if (remaining.length === 0) {
            this.el.packActions.classList.add("hidden");
          }
        });

        this.el.packStage.appendChild(slot);
      });
    },

    getFreePackCooldownRemaining() {
      if (!this.profile?.last_free_pack_at) return 0;
      const lastMs = new Date(this.profile.last_free_pack_at).getTime();
      const elapsedSec = (Date.now() - lastMs) / 1000;
      return Math.max(0, Math.ceil(CONFIG.FREE_PACK_COOLDOWN_SECONDS - elapsedSec));
    },

    renderHUD() {
      if (!this.profile) return;

      this.el.username.textContent = this.profile.username || "Joueur";
      if (this.profile.avatar_url) {
        this.el.avatar.src = this.profile.avatar_url;
        this.el.avatar.classList.remove("hidden");
      }

      const uniqueOwned = new Set(this.inventory.map((i) => i.card_id)).size;
      this.el.essences.textContent = this.profile.essences;
      this.el.pity.textContent = `${this.profile.pity_counter}/${CONFIG.PITY_THRESHOLD}`;
      this.el.progress.textContent = `${uniqueOwned}/${this.catalog.length}`;
      this.el.totalCards.textContent = this.inventory.length;
      this.el.buyBtn.disabled = this.isBusy || this.profile.essences < CONFIG.PACK_SHOP_PRICE;
      this.updateFreePackButton();
    },

    updateFreePackButton() {
      if (!this.profile) return;
      const rem = this.getFreePackCooldownRemaining();
      if (rem <= 0) {
        this.el.freeBtn.disabled = this.isBusy;
        this.el.freeTimer.textContent = "Prêt !";
      } else {
        this.el.freeBtn.disabled = true;
        const mins = Math.floor(rem / 60);
        const secs = String(rem % 60).padStart(2, "0");
        this.el.freeTimer.textContent = mins > 0 ? `${mins}m ${secs}s` : `${rem}s`;
      }
    },

    startCooldownTicker() {
      setInterval(() => this.updateFreePackButton(), 1000);
    },

    renderBinder() {
      const rarityFilter = this.el.filterRarity.value;
      const roleFilter = this.el.filterRole.value;

      const counts = {};
      for (const item of this.inventory) {
        counts[item.card_id] = (counts[item.card_id] || 0) + 1;
      }

      let totalRecycleValue = 0;
      for (const card of this.catalog) {
        const qty = counts[card.id] || 0;
        if (qty > 1) {
          totalRecycleValue += (qty - 1) * (CONFIG.DISENCHANT_VALUES[card.rarity] || 0);
        }
      }
      this.el.recyclePreview.textContent = totalRecycleValue;
      this.el.recycleAllBtn.disabled = totalRecycleValue === 0;

      const filtered = this.catalog
        .filter((c) => rarityFilter === "ALL" || c.rarity === rarityFilter)
        .filter((c) => roleFilter === "ALL" || c.role === roleFilter)
        .sort(
          (a, b) =>
            CONFIG.RARITY_ORDER[b.rarity] - CONFIG.RARITY_ORDER[a.rarity] || b.ovr - a.ovr
        );

      this.el.binderGrid.innerHTML = "";

      filtered.forEach((card) => {
        const qty = counts[card.id] || 0;
        const wrapper = document.createElement("div");
        wrapper.className = `binder-item ${qty === 0 ? "is-missing" : ""}`;

        const cardContainer = document.createElement("div");
        cardContainer.style.width = "var(--card-w)";
        cardContainer.style.height = "var(--card-h)";
        cardContainer.style.perspective = "1000px";
        cardContainer.appendChild(CardRenderer.createCardElement(card));

        const bar = document.createElement("div");
        bar.className = "binder-item-bar";

        const qtySpan = document.createElement("span");
        qtySpan.className = "qty-tag";
        qtySpan.textContent = qty === 0 ? "Manquante" : `Possédée ×${qty}`;
        bar.appendChild(qtySpan);

        if (qty > 1) {
          const val = CONFIG.DISENCHANT_VALUES[card.rarity];
          const btn = document.createElement("button");
          btn.className = "btn-recycle-one";
          btn.textContent = `Recycler (+${val} Ess.)`;
          btn.addEventListener("click", () => this.handleRecycleOne(card));
          bar.appendChild(btn);
        }

        wrapper.appendChild(cardContainer);
        wrapper.appendChild(bar);
        this.el.binderGrid.appendChild(wrapper);
      });
    },

    async handleRecycleOne(card) {
      if (this.isBusy) return;
      this.isBusy = true;
      const { data, error } = await sb.rpc("disenchant_one_duplicate", { p_card_id: card.id });
      this.isBusy = false;

      if (error || !data?.ok) {
        return this.showToast(data?.error || error?.message || "Erreur de recyclage.");
      }

      await this.syncPlayerData();
      this.showToast(`Doublon ${card.player_name} recyclé (+${data.gain} Essences)`);
    },

    async handleRecycleAll() {
      if (this.isBusy) return;
      this.isBusy = true;
      const { data, error } = await sb.rpc("disenchant_all_duplicates");
      this.isBusy = false;

      if (error || !data?.ok) {
        return this.showToast(data?.error || error?.message || "Erreur de recyclage.");
      }

      await this.syncPlayerData();
      this.showToast(`${data.recycledCount} doublon(s) recyclé(s) (+${data.totalGain} Essences)`);
    },

    showToast(message) {
      this.el.toast.textContent = message;
      this.el.toast.classList.remove("hidden");
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.el.toast.classList.add("hidden"), 2800);
    },
  };

  document.addEventListener("DOMContentLoaded", () => App.init());
})();