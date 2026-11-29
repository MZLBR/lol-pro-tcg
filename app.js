(() => {
  "use strict";

  /* ========================================================================
   * 1. CONFIGURATION GLOBALE (Partagée / Facile à migrer côté serveur)
   * ======================================================================== */
  const CONFIG = {
    // 60 secondes pour tester vite en Sprint 1 — passer à 43200 (12h) en prod
    FREE_PACK_COOLDOWN_SECONDS: 60,
    PACK_SIZE: 3,
    PACK_SHOP_PRICE: 100,
    PITY_THRESHOLD: 20,
    STORAGE_KEY: "lol_pro_tcg_save_v1",

    // Barème de désenchantement d'un doublon
    DISENCHANT_VALUES: {
      COMMON: 5,
      RARE: 20,
      EPIC: 100,
      LEGENDARY: 400,
      MYTHIC: 1600,
    },

    // Probabilités cumulées (Slots 1 & 2) sur 100%
    STANDARD_DROP_TABLE: [
      { rarity: "MYTHIC", weight: 0.8 },
      { rarity: "LEGENDARY", weight: 4.2 },
      { rarity: "EPIC", weight: 12.0 },
      { rarity: "RARE", weight: 25.0 },
      { rarity: "COMMON", weight: 58.0 },
    ],

    // Probabilités Slot 3 (Commune exclue -> total 42.0, renormalisé automatiquement)
    GUARANTEED_SLOT3_TABLE: [
      { rarity: "MYTHIC", weight: 0.8 },
      { rarity: "LEGENDARY", weight: 4.2 },
      { rarity: "EPIC", weight: 12.0 },
      { rarity: "RARE", weight: 25.0 },
    ],

    // Probabilités Slot 3 quand Pity >= 20 (Légendaire ou Mythique forcé)
    PITY_FORCED_TABLE: [
      { rarity: "MYTHIC", weight: 0.8 },
      { rarity: "LEGENDARY", weight: 4.2 },
    ],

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

  // Fallback embarqué UNIQUEMENT si index.html est ouvert en file:// (bloqué par CORS)
  const FALLBACK_CATALOG = [
    { id: "LEC-S1-001", set_id: "lec-winter-2026", card_number: "001/050", player_name: "Caps", team: "G2", league: "LEC", role: "MID", rarity: "MYTHIC", ovr: 97, stats: { laning: 95, mechanics: 97, macro: 96, teamfight: 98, clutch: 99 }, tags: ["G2", "LEC", "DK", "GOAT"], image_url: "assets/players/caps.webp" },
    { id: "LEC-S1-002", set_id: "lec-winter-2026", card_number: "002/050", player_name: "Rekkles", team: "FNC", league: "LEC", role: "ADC", rarity: "MYTHIC", ovr: 95, stats: { laning: 94, mechanics: 95, macro: 96, teamfight: 97, clutch: 96 }, tags: ["FNC", "LEC", "SE", "Legend"], image_url: "assets/players/rekkles.webp" },
    { id: "LEC-S1-006", set_id: "lec-winter-2026", card_number: "006/050", player_name: "Hans Sama", team: "G2", league: "LEC", role: "ADC", rarity: "LEGENDARY", ovr: 91, stats: { laning: 93, mechanics: 92, macro: 88, teamfight: 90, clutch: 89 }, tags: ["G2", "LEC", "FR", "Laner"], image_url: "assets/players/hans_sama.webp" },
    { id: "LEC-S1-004", set_id: "lec-winter-2026", card_number: "004/050", player_name: "Yike", team: "KC", league: "LEC", role: "JGL", rarity: "LEGENDARY", ovr: 90, stats: { laning: 88, mechanics: 91, macro: 90, teamfight: 91, clutch: 89 }, tags: ["KC", "LEC", "SE", "Carry"], image_url: "assets/players/yike.webp" },
    { id: "LEC-S1-013", set_id: "lec-winter-2026", card_number: "013/050", player_name: "Caliste", team: "KC", league: "LEC", role: "ADC", rarity: "EPIC", ovr: 89, stats: { laning: 89, mechanics: 93, macro: 84, teamfight: 90, clutch: 91 }, tags: ["KC", "LEC", "FR", "Rookie"], image_url: "assets/players/caliste.webp" },
    { id: "LEC-S1-015", set_id: "lec-winter-2026", card_number: "015/050", player_name: "Targamas", team: "KC", league: "LEC", role: "SUP", rarity: "EPIC", ovr: 86, stats: { laning: 84, mechanics: 85, macro: 89, teamfight: 87, clutch: 86 }, tags: ["KC", "LEC", "BE", "Shotcaller"], image_url: "assets/players/targamas.webp" },
    { id: "LEC-S1-016", set_id: "lec-winter-2026", card_number: "016/050", player_name: "Myrwn", team: "MKOI", league: "LEC", role: "TOP", rarity: "RARE", ovr: 83, stats: { laning: 82, mechanics: 85, macro: 81, teamfight: 84, clutch: 83 }, tags: ["MKOI", "LEC", "ES"], image_url: "assets/players/myrwn.webp" },
    { id: "LEC-S1-019", set_id: "lec-winter-2026", card_number: "019/050", player_name: "SkewMond", team: "G2", league: "LEC", role: "JGL", rarity: "RARE", ovr: 85, stats: { laning: 83, mechanics: 86, macro: 84, teamfight: 85, clutch: 84 }, tags: ["G2", "LEC", "FR", "Rookie"], image_url: "assets/players/skewmond.webp" },
    { id: "LEC-S1-031", set_id: "lec-winter-2026", card_number: "031/050", player_name: "Naak Nako", team: "VIT", league: "LEC", role: "TOP", rarity: "COMMON", ovr: 78, stats: { laning: 79, mechanics: 80, macro: 75, teamfight: 78, clutch: 77 }, tags: ["VIT", "LEC", "TR", "Rookie"], image_url: "assets/players/naak_nako.webp" },
    { id: "LEC-S1-048", set_id: "lec-winter-2026", card_number: "048/050", player_name: "Stend", team: "TH", league: "LEC", role: "SUP", rarity: "COMMON", ovr: 77, stats: { laning: 76, mechanics: 77, macro: 77, teamfight: 78, clutch: 76 }, tags: ["TH", "LEC", "FR", "Rookie"], image_url: "assets/players/stend.webp" },
  ];

  /* ========================================================================
   * 2. MOTEUR MÉTIER ISOLÉ (Simule la future Supabase Edge Function / API)
   *    Règle d'or : L'UI n'a AUCUN accès au tirage ni aux probabilités.
   * ======================================================================== */
  const ServerEngine = {
    /** Génère un flottant sécurisé dans [0, 1[ via Web Crypto API */
    secureRandomFloat() {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] / (0xffffffff + 1);
    },

    /** Tire une rareté pondérée avec renormalisation automatique */
    rollRarity(dropTable) {
      const totalWeight = dropTable.reduce((acc, item) => acc + item.weight, 0);
      let roll = this.secureRandomFloat() * totalWeight;

      for (const entry of dropTable) {
        if (roll < entry.weight) {
          return entry.rarity;
        }
        roll -= entry.weight;
      }
      return dropTable[dropTable.length - 1].rarity;
    },

    /** Choisit une carte aléatoire du catalogue correspondant à la rareté tirée */
    pickCardByRarity(catalog, rarity) {
      const pool = catalog.filter((c) => c.rarity === rarity);
      if (pool.length === 0) {
        // Sécurité si un catalogue de test incomplet manque une rareté
        return catalog[Math.floor(this.secureRandomFloat() * catalog.length)];
      }
      const idx = Math.floor(this.secureRandomFloat() * pool.length);
      return pool[idx];
    },

    /** Retourne le temps restant (en secondes) avant le prochain booster gratuit */
    getFreePackCooldownRemaining(playerState, nowMs = Date.now()) {
      if (!playerState.last_free_pack_at) return 0;
      const elapsedSec = (nowMs - playerState.last_free_pack_at) / 1000;
      return Math.max(0, Math.ceil(CONFIG.FREE_PACK_COOLDOWN_SECONDS - elapsedSec));
    },

    /**
     * Action serveur simulée : POST /api/packs/open { mode: "FREE" | "SHOP" }
     * Valide les droits, tire 3 cartes, applique le Pity et met à jour l'état.
     */
    openPack(playerState, catalog, mode) {
      const nowMs = Date.now();

      // 1. Validation serveur des droits d'ouverture
      if (mode === "FREE") {
        const remaining = this.getFreePackCooldownRemaining(playerState, nowMs);
        if (remaining > 0) {
          return { ok: false, error: `Prochain booster gratuit dans ${remaining}s.` };
        }
      } else if (mode === "SHOP") {
        if (playerState.essences < CONFIG.PACK_SHOP_PRICE) {
          return { ok: false, error: `Il faut ${CONFIG.PACK_SHOP_PRICE} Essences pour acheter un booster.` };
        }
      } else {
        return { ok: false, error: "Mode d'ouverture invalide." };
      }

      // 2. Exécution des 3 tirages
      const pulledCards = [];
      const pityTriggered = playerState.pity_counter >= CONFIG.PITY_THRESHOLD;

      for (let slot = 1; slot <= CONFIG.PACK_SIZE; slot++) {
        let table = CONFIG.STANDARD_DROP_TABLE;

        if (slot === CONFIG.PACK_SIZE) {
          // Slot 3 : Hit garanti (ou Pity forcé si compteur >= 20)
          table = pityTriggered ? CONFIG.PITY_FORCED_TABLE : CONFIG.GUARANTEED_SLOT3_TABLE;
        }

        const rarity = this.rollRarity(table);
        const card = this.pickCardByRarity(catalog, rarity);
        pulledCards.push(card);
      }

      // 3. Mise à jour du Pity System
      const hitHighRarity = pulledCards.some(
        (c) => c.rarity === "LEGENDARY" || c.rarity === "MYTHIC"
      );
      const nextPity = hitHighRarity ? 0 : playerState.pity_counter + 1;

      // 4. Construction des nouvelles entrées d'inventaire (1 objet par exemplaire)
      const ownedBefore = new Set(playerState.inventory.map((item) => item.card_id));
      const newInstances = [];
      const results = pulledCards.map((card) => {
        const isNew = !ownedBefore.has(card.id);
        ownedBefore.add(card.id);

        const instance = {
          instance_id: `${card.id}-${nowMs}-${Math.floor(this.secureRandomFloat() * 1e6)}`,
          card_id: card.id,
          obtained_at: nowMs,
        };
        newInstances.push(instance);

        return { card, isNew };
      });

      // 5. Nouvel état validé
      const nextState = {
        ...playerState,
        essences: mode === "SHOP" ? playerState.essences - CONFIG.PACK_SHOP_PRICE : playerState.essences,
        last_free_pack_at: mode === "FREE" ? nowMs : playerState.last_free_pack_at,
        pity_counter: nextPity,
        inventory: [...playerState.inventory, ...newInstances],
      };

      return { ok: true, state: nextState, results, pityTriggered };
    },

    /** Désenchante 1 exemplaire en doublon d'une carte donnée */
    disenchantDuplicate(playerState, catalog, cardId) {
      const copies = playerState.inventory.filter((item) => item.card_id === cardId);
      if (copies.length <= 1) {
        return { ok: false, error: "Aucun doublon disponible pour cette carte." };
      }

      const card = catalog.find((c) => c.id === cardId);
      if (!card) return { ok: false, error: "Carte introuvable." };

      const gain = CONFIG.DISENCHANT_VALUES[card.rarity] || 0;
      const targetInstanceId = copies[copies.length - 1].instance_id;

      const nextState = {
        ...playerState,
        essences: playerState.essences + gain,
        inventory: playerState.inventory.filter((item) => item.instance_id !== targetInstanceId),
      };

      return { ok: true, state: nextState, gain, card };
    },

    /** Désenchante tous les doublons de l'inventaire en gardant 1 copie de chaque carte */
    disenchantAllDuplicates(playerState, catalog) {
      const seen = new Set();
      const kept = [];
      let totalGain = 0;
      let recycledCount = 0;

      for (const item of playerState.inventory) {
        if (!seen.has(item.card_id)) {
          seen.add(item.card_id);
          kept.push(item);
        } else {
          const card = catalog.find((c) => c.id === item.card_id);
          totalGain += card ? CONFIG.DISENCHANT_VALUES[card.rarity] || 0 : 0;
          recycledCount += 1;
        }
      }

      if (recycledCount === 0) {
        return { ok: false, error: "Aucun doublon à recycler." };
      }

      const nextState = {
        ...playerState,
        essences: playerState.essences + totalGain,
        inventory: kept,
      };

      return { ok: true, state: nextState, totalGain, recycledCount };
    },
  };

  /* ========================================================================
   * 3. PERSISTANCE LOCALE (localStorage)
   * ======================================================================== */
  const StorageService = {
    createDefaultState() {
      return {
        essences: 100, // 100 Essences de bienvenue pour tester la boutique
        pity_counter: 0,
        last_free_pack_at: null,
        inventory: [],
      };
    },

    load() {
      try {
        const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
        if (!raw) return this.createDefaultState();
        const parsed = JSON.parse(raw);
        return { ...this.createDefaultState(), ...parsed };
      } catch {
        return this.createDefaultState();
      }
    },

    save(state) {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state));
    },

    reset() {
      localStorage.removeItem(CONFIG.STORAGE_KEY);
      return this.createDefaultState();
    },
  };

  /* ========================================================================
   * 4. COMPOSANT CARTE, FALLBACK SVG & EFFET 3D TILT + HOLO
   * ======================================================================== */
  const ROLE_SVGS = {
    TOP: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h11v3H7v8H4V4zm16 16H9v-3h8V9h3v11zm-9-9h4v4h-4v-4z"/></svg>`,
    JGL: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L8 9h3l-3 6h3l-2 7 8-9h-3l3-6h-3l2-5z"/></svg>`,
    MID: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h7v3H7v4H4V4zm16 16h-7v-3h4v-4h3v7zM5.5 18.5L18.5 5.5l2 2-13 13-2-2z"/></svg>`,
    ADC: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm0 4a6 6 0 11-6 6 6 6 0 016-6zm0 3a3 3 0 103 3 3 3 0 00-3-3z"/></svg>`,
    SUP: `<svg class="role-fallback-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4zm-1 6v3H8v2h3v3h2v-3h3v-2h-3V8h-2z"/></svg>`,
  };

  const CardRenderer = {
    /** Construit l'élément visuel complet de la face avant d'une carte */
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

      // Tentative de chargement du portrait avec fallback automatique vers le SVG du rôle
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

    /** Effet 3D Tilt (rotateX / rotateY) + suivi du reflet holographique */
    attach3DTilt(cardEl) {
      const MAX_TILT = 14;

      const handleMove = (clientX, clientY) => {
        const rect = cardEl.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        const px = Math.max(0, Math.min(1, x / rect.width));
        const py = Math.max(0, Math.min(1, y / rect.height));

        const rotateY = (px - 0.5) * 2 * MAX_TILT;
        const rotateX = (0.5 - py) * 2 * MAX_TILT;

        cardEl.classList.add("is-tilting");
        cardEl.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
        cardEl.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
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

    /** Explosion de particules CSS pour les cartes Légendaires et Mythiques */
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
   * 5. CONTRÔLEUR UI PRINCIPAL
   * ======================================================================== */
  const App = {
    catalog: [],
    state: StorageService.load(),
    toastTimer: null,

    async init() {
      this.cacheDOM();
      this.bindEvents();
      await this.loadCatalog();
      this.renderHUD();
      this.renderBinder();
      this.startCooldownTicker();
    },

    cacheDOM() {
      this.el = {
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
        resetBtn: document.getElementById("btn-reset-save"),
        toast: document.getElementById("toast"),
        tabBtns: document.querySelectorAll(".tab-btn"),
        tabPanels: document.querySelectorAll(".tab-panel"),
      };
    },

    async loadCatalog() {
      try {
        const res = await fetch("./cards.json", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        this.catalog = await res.json();
      } catch (err) {
        console.warn(
          "[LoL Pro TCG] Chargement direct de cards.json bloqué (mode file://). Utilisation du catalogue de secours intégré. Lancez un serveur local (Live Server ou python -m http.server) pour lire vos éditions de cards.json en direct."
        );
        this.catalog = FALLBACK_CATALOG;
      }
    },

    bindEvents() {
      // Onglets Booster / Classeur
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

      // Ouverture de boosters
      this.el.freeBtn.addEventListener("click", () => this.handleOpenPack("FREE"));
      this.el.buyBtn.addEventListener("click", () => this.handleOpenPack("SHOP"));

      // Tout révéler
      this.el.revealAllBtn.addEventListener("click", () => {
        this.el.packStage
          .querySelectorAll(".card-slot:not(.is-flipped)")
          .forEach((slot) => slot.click());
      });

      // Filtres & Recyclage Classeur
      this.el.filterRarity.addEventListener("change", () => this.renderBinder());
      this.el.filterRole.addEventListener("change", () => this.renderBinder());
      this.el.recycleAllBtn.addEventListener("click", () => this.handleRecycleAll());

      // Reset local
      this.el.resetBtn.addEventListener("click", () => {
        if (confirm("Réinitialiser ta collection, tes Essences et ton compteur Pity ?")) {
          this.state = StorageService.reset();
          this.renderHUD();
          this.renderBinder();
          this.showToast("Sauvegarde locale réinitialisée.");
        }
      });
    },

    handleOpenPack(mode) {
      const response = ServerEngine.openPack(this.state, this.catalog, mode);
      if (!response.ok) {
        this.showToast(response.error);
        return;
      }

      this.state = response.state;
      StorageService.save(this.state);
      this.renderHUD();
      this.renderPackCards(response.results, response.pityTriggered);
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

        // Dos de carte
        // Dos de carte avec icône SVG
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

        // Face avant
        const frontWrapper = document.createElement("div");
        frontWrapper.className = "card-face card-front-wrapper";
        frontWrapper.appendChild(CardRenderer.createCardElement(card));

        flipper.appendChild(back);
        flipper.appendChild(frontWrapper);
        slot.appendChild(flipper);

        // Révélation au clic
        slot.addEventListener("click", () => {
          if (slot.classList.contains("is-flipped")) return;
          slot.classList.add("is-flipped");

          // Badge Nouveau / Doublon affiché après retournement
          const badge = document.createElement("span");
          badge.className = `card-pull-badge ${isNew ? "badge-new" : "badge-dup"}`;
          badge.textContent = isNew ? "Nouveau !" : "Doublon";
          slot.appendChild(badge);

          // Effets renforcés pour Légendaire & Mythique
          if (card.rarity === "LEGENDARY" || card.rarity === "MYTHIC") {
            slot.classList.add("hit-shake");
            CardRenderer.spawnHitParticles(slot, card.rarity);
            this.showToast(
              `${CONFIG.RARITY_LABELS[card.rarity].toUpperCase()} ! ${card.player_name} (${card.team})`
            );
          }

          // Masque "Tout révéler" si les 3 cartes sont retournées
          const remaining = this.el.packStage.querySelectorAll(".card-slot:not(.is-flipped)");
          if (remaining.length === 0) {
            this.el.packActions.classList.add("hidden");
          }
        });

        this.el.packStage.appendChild(slot);
      });
    },

    renderHUD() {
      const uniqueOwned = new Set(this.state.inventory.map((i) => i.card_id)).size;
      this.el.essences.textContent = this.state.essences;
      this.el.pity.textContent = `${this.state.pity_counter}/${CONFIG.PITY_THRESHOLD}`;
      this.el.progress.textContent = `${uniqueOwned}/${this.catalog.length}`;
      this.el.totalCards.textContent = this.state.inventory.length;
      this.el.buyBtn.disabled = this.state.essences < CONFIG.PACK_SHOP_PRICE;
      this.updateFreePackButton();
    },

    updateFreePackButton() {
      const rem = ServerEngine.getFreePackCooldownRemaining(this.state);
      if (rem <= 0) {
        this.el.freeBtn.disabled = false;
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

      // Compte le nombre d'exemplaires par card_id
      const counts = {};
      for (const item of this.state.inventory) {
        counts[item.card_id] = (counts[item.card_id] || 0) + 1;
      }

      // Calcule la valeur totale des doublons recyclables
      let totalRecycleValue = 0;
      for (const card of this.catalog) {
        const qty = counts[card.id] || 0;
        if (qty > 1) {
          totalRecycleValue += (qty - 1) * (CONFIG.DISENCHANT_VALUES[card.rarity] || 0);
        }
      }
      this.el.recyclePreview.textContent = totalRecycleValue;
      this.el.recycleAllBtn.disabled = totalRecycleValue === 0;

      // Trie le catalogue (Rareté décroissante puis OVR décroissant)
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
          btn.addEventListener("click", () => this.handleRecycleOne(card.id));
          bar.appendChild(btn);
        }

        wrapper.appendChild(cardContainer);
        wrapper.appendChild(bar);
        this.el.binderGrid.appendChild(wrapper);
      });
    },

    handleRecycleOne(cardId) {
      const res = ServerEngine.disenchantDuplicate(this.state, this.catalog, cardId);
      if (!res.ok) return this.showToast(res.error);

      this.state = res.state;
      StorageService.save(this.state);
      this.renderHUD();
      this.renderBinder();
      this.showToast(`Doublon ${res.card.player_name} recyclé (+${res.gain} Essences)`);
    },

    handleRecycleAll() {
      const res = ServerEngine.disenchantAllDuplicates(this.state, this.catalog);
      if (!res.ok) return this.showToast(res.error);

      this.state = res.state;
      StorageService.save(this.state);
      this.renderHUD();
      this.renderBinder();
      this.showToast(`${res.recycledCount} doublon(s) recyclé(s) (+${res.totalGain} Essences)`);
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