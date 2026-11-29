/* ============================================================================
   LOL PRO TCG — APP.JS COMPLET (SPRINT 1 + SPRINT 2)
   Auth Discord + Supabase RPC + Boosters + Classeur + Équipes LEC + Marché P2P
   ============================================================================ */

const SUPABASE_URL = "https://yehcccqlgsjjuinwqcpm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Bia1UrR8czBCXQUHxDmzTA_JoaOJ3q0"; 

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CONFIG = {
  FREE_COOLDOWN_SEC: 60,
  SHOP_PACK_PRICE: 100,
  PITY_THRESHOLD: 20,
  DISENCHANT_VALUES: {
    COMMON: 5,
    RARE: 20,
    EPIC: 100,
    LEGENDARY: 400,
    MYTHIC: 1600,
  },
};

const LEC_TEAMS = [
  { code: "G2",   name: "G2 Esports",    accent: "#e11d48" },
  { code: "FNC",  name: "Fnatic",        accent: "#f97316" },
  { code: "KC",   name: "Karmine Corp",  accent: "#38bdf8" },
  { code: "MKOI", name: "Movistar KOI",  accent: "#a855f7" },
  { code: "VIT",  name: "Team Vitality", accent: "#facc15" },
  { code: "BDS",  name: "Team BDS",      accent: "#ec4899" },
  { code: "GX",   name: "GIANTX",        accent: "#22d3ee" },
  { code: "TH",   name: "Team Heretics", accent: "#ef4444" },
  { code: "SK",   name: "SK Gaming",     accent: "#3b82f6" },
  { code: "RGE",  name: "Rogue",         accent: "#60a5fa" },
];

const ROLE_ORDER = ["TOP", "JGL", "MID", "ADC", "SUP"];
const RARITY_RANK = { MYTHIC: 5, LEGENDARY: 4, EPIC: 3, RARE: 2, COMMON: 1 };

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

/* ============================================================================
   1. CARD JUICE 2.0 (3D TILT DESKTOP & MOBILE + HAPTIQUE)
   ============================================================================ */
const CardJuice = {
  bindTilt(container = document) {
    container.querySelectorAll(".tcg-card, .holo-card").forEach((card) => {
      if (card.dataset.juiceBound === "1") return;
      card.dataset.juiceBound = "1";

      let rafId = null;

      const applyTilt = (clientX, clientY) => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const px = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
          const py = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
          const rx = (0.5 - py) * 18;
          const ry = (px - 0.5) * 18;

          card.classList.add("is-tilting");
          card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
          card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        });
      };

      const resetTilt = () => {
        if (rafId) cancelAnimationFrame(rafId);
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "50%");
      };

      card.addEventListener("pointermove", (e) => applyTilt(e.clientX, e.clientY));
      card.addEventListener("pointerleave", resetTilt);
      card.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches.length === 1) {
            applyTilt(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      card.addEventListener("touchend", resetTilt);
      card.addEventListener("touchcancel", resetTilt);
    });
  },

  feedback(element, rarity = "COMMON") {
    if (element) {
      element.classList.remove("juice-burst");
      void element.offsetWidth;
      element.classList.add("juice-burst");
    }
    if (!navigator.vibrate) return;
    const patterns = {
      MYTHIC: [40, 30, 80, 30, 120],
      LEGENDARY: [35, 25, 70],
      EPIC: [30, 20, 30],
      RARE: [20],
      COMMON: [10],
    };
    navigator.vibrate(patterns[rarity] || [15]);
  },
};

/* ============================================================================
   2. RENDU DES CARTES (BOOSTER + CLASSEUR)
   ============================================================================ */
const CardRenderer = {
  getRoleBadge(role) {
    const map = { TOP: "🛡️ TOP", JGL: "🌲 JGL", MID: "⚡ MID", ADC: "🏹 ADC", SUP: "✨ SUP" };
    return map[role] || escapeHTML(role);
  },

  renderCardInner(card, options = {}) {
    const { isNew = false, count = 0, lockedCount = 0 } = options;
    const stats = card.stats || {};
    const imgBlock = card.image_url
      ? `<img class="card-portrait" src="${escapeHTML(card.image_url)}" alt="${escapeHTML(card.player_name)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';" />
         <div class="card-avatar-fallback" style="display:none">${escapeHTML(card.role)}</div>`
      : `<div class="card-avatar-fallback">${escapeHTML(card.role)}</div>`;

    return `
      <div class="holo-glare"></div>
      <div class="card-top">
        <span class="card-ovr">${card.ovr}</span>
        <span class="card-role">${this.getRoleBadge(card.role)}</span>
        <span class="card-team">${escapeHTML(card.team)}</span>
      </div>
      <div class="card-art">
        ${imgBlock}
        ${isNew ? `<span class="badge-new">NEW</span>` : ""}
        ${count > 1 ? `<span class="badge-qty">x${count}</span>` : ""}
        ${lockedCount > 0 ? `<span class="lock-pill">🔒 ${lockedCount}</span>` : ""}
      </div>
      <div class="card-info">
        <div class="card-name">${escapeHTML(card.player_name)}</div>
        <div class="card-meta">
          <span class="rarity-label">${escapeHTML(card.rarity)}</span>
          <span class="card-num">#${escapeHTML(card.card_number)}</span>
        </div>
        <div class="card-stats">
          <span>LAN <b>${stats.laning ?? "-"}</b></span>
          <span>MEC <b>${stats.mechanics ?? "-"}</b></span>
          <span>MAC <b>${stats.macro ?? "-"}</b></span>
          <span>TF <b>${stats.teamfight ?? "-"}</b></span>
          <span>CLU <b>${stats.clutch ?? "-"}</b></span>
        </div>
      </div>
    `;
  },

  createPackCard(card, isNew) {
    const wrapper = document.createElement("div");
    wrapper.className = `card-slot rarity-${card.rarity}`;
    wrapper.innerHTML = `
      <div class="card-flipper">
        <div class="card-face card-back rarity-hint-${card.rarity}">
          <div class="card-back-emblem">LEC 2026</div>
          <div class="card-back-sub">Cliquer pour révéler</div>
        </div>
        <div class="card-face card-front tcg-card holo-card rarity-${card.rarity}">
          ${this.renderCardInner(card, { isNew })}
        </div>
      </div>
    `;

    const flipper = wrapper.querySelector(".card-flipper");
    const front = wrapper.querySelector(".card-front");

    const reveal = () => {
      if (flipper.classList.contains("is-flipped") || flipper.classList.contains("flipped")) return;
      flipper.classList.add("is-flipped", "flipped");
      if (card.rarity === "LEGENDARY" || card.rarity === "MYTHIC") {
        wrapper.classList.add("hit-shake");
      }
      CardJuice.feedback(front, card.rarity);
    };

    wrapper.addEventListener("click", reveal);
    wrapper.revealCard = reveal;
    return wrapper;
  },
};

/* ============================================================================
   3. SPRINT 2 : ALBUM ÉQUIPES LEC, MARKETPLACE & ÉCHANGES DIRECTS P2P
   ============================================================================ */
const Sprint2 = {
  app: null,
  marketListings: [],
  trades: [],
  partners: [],
  bound: false,

  init(appRef) {
    this.app = appRef;
    if (this.bound) return;
    this.bound = true;

    // Sous-onglets du Marché
    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const view = btn.dataset.marketView;
        document.querySelectorAll(".market-view").forEach((v) => v.classList.add("hidden"));
        document.getElementById(`market-view-${view}`)?.classList.remove("hidden");
        if (view === "buy" || view === "sell") this.loadMarket();
        if (view === "trades") this.loadTrades();
      });
    });

    // Filtres Hôtel des Ventes
    document.getElementById("market-search")?.addEventListener("input", () => this.renderMarket());
    document.getElementById("market-rarity-filter")?.addEventListener("change", () => this.renderMarket());
    document.getElementById("btn-refresh-market")?.addEventListener("click", () => this.loadMarket());

    // Formulaire : Mettre en vente
    document.getElementById("form-list-card")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await this.handleListCard();
    });

    // Formulaire : Proposer un trade
    document.getElementById("form-create-trade")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await this.handleCreateTrade();
    });
  },

  async refresh() {
    if (!this.app?.user) return;
    this.renderTeams();
    this.populateSellAndTradeSelects();
    await Promise.all([this.loadMarket(), this.loadTrades()]);
    CardJuice.bindTilt(document);
  },

  getCardById(cardId) {
    return this.app.catalog.find((c) => c.id === cardId);
  },

  /* ---------- ALBUM COLLECTOR PAR ÉQUIPES LEC ---------- */
  renderTeams() {
    const grid = document.getElementById("teams-grid");
    if (!grid || !this.app?.catalog?.length) return;

    const completedSet = new Set(this.app.profile?.completed_teams || []);
    const ownedUnlocked = new Set(
      (this.app.inventory || []).filter((i) => !i.is_locked).map((i) => i.card_id)
    );

    const summaryEl = document.getElementById("ui-teams-completed");
    if (summaryEl) summaryEl.textContent = `${completedSet.size}/${LEC_TEAMS.length}`;

    grid.innerHTML = LEC_TEAMS.map((team) => {
      const teamCards = ROLE_ORDER.map((role) =>
        this.app.catalog.find((c) => c.team === team.code && c.role === role)
      ).filter(Boolean);

      const ownedCount = teamCards.filter((c) => ownedUnlocked.has(c.id)).length;
      const isClaimed = completedSet.has(team.code);
      const canClaim = !isClaimed && teamCards.length === 5 && ownedCount === 5;
      const pct = Math.round((ownedCount / 5) * 100);

      const slotsHTML = teamCards
        .map((card) => {
          if (!ownedUnlocked.has(card.id)) {
            return `
              <div class="card-silhouette" title="Carte manquante (${escapeHTML(card.role)})">
                <div class="silhouette-avatar">${escapeHTML(card.role)}</div>
                <div class="silhouette-name">${escapeHTML(card.player_name)}</div>
                <small>${escapeHTML(card.rarity)}</small>
              </div>
            `;
          }
          return `
            <div class="tcg-card holo-card team-owned-slot rarity-${card.rarity}">
              <div class="slot-top">
                <span>${escapeHTML(card.role)}</span>
                <span>OVR ${card.ovr}</span>
              </div>
              <div class="slot-player">${escapeHTML(card.player_name)}</div>
              <div class="slot-meta">
                <span>${escapeHTML(card.rarity)}</span>
                <span>#${escapeHTML(card.card_number)}</span>
              </div>
            </div>
          `;
        })
        .join("");

      const actionHTML = isClaimed
        ? `<span class="team-completed-badge">✓ Complété (+300 Ess.)</span>`
        : canClaim
          ? `<button class="btn btn-primary btn-claim-team" data-team="${team.code}">Réclamer +300 Essences</button>`
          : `<span class="muted">${ownedCount} / 5 joueurs obtenus</span>`;

      return `
        <article class="team-banner ${isClaimed ? "is-completed" : ""}" style="--team-accent:${team.accent}">
          <div class="team-banner-head">
            <div class="team-title-wrap">
              <span class="team-tag-badge">${team.code}</span>
              <h3>${escapeHTML(team.name)}</h3>
            </div>
            <div>${actionHTML}</div>
          </div>
          <div class="team-progress-bar">
            <div class="team-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="team-roster-slots">${slotsHTML}</div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".btn-claim-team").forEach((btn) => {
      btn.addEventListener("click", () => this.handleClaimTeam(btn.dataset.team, btn));
    });

    CardJuice.bindTilt(grid);
  },

  async handleClaimTeam(teamCode, btnEl) {
    btnEl.disabled = true;
    const { data, error } = await sb.rpc("claim_team_reward", { p_team: teamCode });
    if (error || !data?.ok) {
      this.app.showToast(data?.error || error?.message || "Erreur lors de la réclamation.");
      btnEl.disabled = false;
      return;
    }
    CardJuice.feedback(btnEl.closest(".team-banner"), "LEGENDARY");
    this.app.showToast(`🏆 Équipe ${teamCode} complétée ! +${data.reward} Essences.`);
    await this.app.syncPlayerData();
  },

  /* ---------- MARKETPLACE (HÔTEL DES VENTES) ---------- */
  async loadMarket() {
    const { data, error } = await sb.rpc("get_market_feed");
    if (error) {
      console.error("[Market Error]", error);
      return;
    }
    this.marketListings = Array.isArray(data) ? data : [];
    this.renderMarket();
  },

  renderMarket() {
    const buyGrid = document.getElementById("market-listings-grid");
    const myGrid = document.getElementById("my-listings-grid");
    if (!buyGrid || !myGrid) return;

    const query = (document.getElementById("market-search")?.value || "").trim().toLowerCase();
    const rarityFilter = document.getElementById("market-rarity-filter")?.value || "ALL";
    const me = this.app.user?.id;

    const otherListings = this.marketListings.filter((item) => {
      if (item.seller_id === me) return false;
      const card = this.getCardById(item.card_id);
      if (!card) return false;
      if (rarityFilter !== "ALL" && card.rarity !== rarityFilter) return false;
      if (query && !`${card.player_name} ${card.team} ${card.role}`.toLowerCase().includes(query)) return false;
      return true;
    });

    const myListings = this.marketListings.filter((item) => item.seller_id === me);

    buyGrid.innerHTML = otherListings.length
      ? otherListings
          .map((item) => {
            const card = this.getCardById(item.card_id);
            return `
              <div class="market-card holo-card rarity-${card.rarity}">
                <div class="market-card-head">
                  <span>${escapeHTML(card.team)} • ${escapeHTML(card.role)}</span>
                  <span>Vendeur : <strong>${escapeHTML(item.seller_name)}</strong></span>
                </div>
                <div>
                  <h4>${escapeHTML(card.player_name)} <small>(OVR ${card.ovr})</small></h4>
                  <small class="muted">${escapeHTML(card.rarity)} • #${escapeHTML(card.card_number)}</small>
                </div>
                <div class="market-card-head">
                  <span class="market-price">◆ ${item.price_essences} Ess.</span>
                  <button class="btn btn-primary btn-buy-listing" data-id="${item.id}" data-rarity="${card.rarity}">
                    Acheter
                  </button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="muted">Aucune offre disponible pour le moment.</p>`;

    myGrid.innerHTML = myListings.length
      ? myListings
          .map((item) => {
            const card = this.getCardById(item.card_id);
            return `
              <div class="market-card">
                <div class="market-card-head">
                  <span>${escapeHTML(card.team)} • ${escapeHTML(card.role)}</span>
                  <span class="lock-pill">🔒 En vente</span>
                </div>
                <h4>${escapeHTML(card.player_name)} (${escapeHTML(card.rarity)})</h4>
                <div class="market-card-head">
                  <span class="market-price">◆ ${item.price_essences} Ess.</span>
                  <button class="btn btn-secondary btn-cancel-listing" data-id="${item.id}">Annuler</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="muted">Tu n'as aucune carte en vente actuellement.</p>`;

    buyGrid.querySelectorAll(".btn-buy-listing").forEach((btn) => {
      btn.addEventListener("click", () => this.handleBuyListing(btn.dataset.id, btn.dataset.rarity, btn));
    });
    myGrid.querySelectorAll(".btn-cancel-listing").forEach((btn) => {
      btn.addEventListener("click", () => this.handleCancelListing(btn.dataset.id, btn));
    });

    CardJuice.bindTilt(buyGrid);
  },

  async handleListCard() {
    const userCardId = document.getElementById("sell-card-select")?.value;
    const price = parseInt(document.getElementById("sell-price-input")?.value, 10);
    const protectLast = document.getElementById("sell-protect-last")?.checked ?? true;

    if (!userCardId) return this.app.showToast("Sélectionne une carte disponible.");

    const { data, error } = await sb.rpc("list_card_on_market", {
      p_user_card_id: userCardId,
      p_price: price,
      p_protect_last: protectLast,
    });

    if (error || !data?.ok) {
      return this.app.showToast(data?.error || error?.message || "Impossible de publier l'offre.");
    }

    this.app.showToast(`Carte mise en vente pour ${price} Essences !`);
    await this.app.syncPlayerData();
  },

  async handleBuyListing(listingId, rarity, btnEl) {
    btnEl.disabled = true;
    const { data, error } = await sb.rpc("buy_card_from_market", { p_listing_id: listingId });
    if (error || !data?.ok) {
      this.app.showToast(data?.error || error?.message || "Achat impossible.");
      btnEl.disabled = false;
      return;
    }
    CardJuice.feedback(btnEl.closest(".market-card"), rarity);
    this.app.showToast(`Achat validé ! (-${data.paid} Essences)`);
    await this.app.syncPlayerData();
  },

  async handleCancelListing(listingId, btnEl) {
    btnEl.disabled = true;
    const { data, error } = await sb.rpc("cancel_market_listing", { p_listing_id: listingId });
    if (error || !data?.ok) {
      this.app.showToast(data?.error || error?.message || "Annulation impossible.");
      btnEl.disabled = false;
      return;
    }
    this.app.showToast("Offre annulée, ta carte est de nouveau libre.");
    await this.app.syncPlayerData();
  },

  /* ---------- ÉCHANGES DIRECTS P2P ---------- */
  async loadTrades() {
    const [tradesRes, partnersRes] = await Promise.all([
      sb.rpc("get_my_trades"),
      sb.rpc("get_trade_partners"),
    ]);

    if (!tradesRes.error) this.trades = Array.isArray(tradesRes.data) ? tradesRes.data : [];
    if (!partnersRes.error) this.partners = Array.isArray(partnersRes.data) ? partnersRes.data : [];

    this.populateSellAndTradeSelects();
    this.renderTrades();
  },

  populateSellAndTradeSelects() {
    const unlocked = (this.app.inventory || []).filter((i) => !i.is_locked);
    const counts = unlocked.reduce((acc, i) => ((acc[i.card_id] = (acc[i.card_id] || 0) + 1), acc), {});

    const cardOptions = unlocked
      .map((item) => {
        const card = this.getCardById(item.card_id);
        if (!card) return "";
        return `<option value="${item.id}">${escapeHTML(card.player_name)} (${escapeHTML(card.team)} • ${escapeHTML(card.rarity)}) — x${counts[item.card_id]}</option>`;
      })
      .join("");

    const emptyOpt = `<option value="">Aucune carte libre</option>`;
    const sellSel = document.getElementById("sell-card-select");
    const myTradeSel = document.getElementById("trade-my-card-select");
    if (sellSel) sellSel.innerHTML = cardOptions || emptyOpt;
    if (myTradeSel) myTradeSel.innerHTML = cardOptions || emptyOpt;

    const partnerSel = document.getElementById("trade-partner-select");
    if (partnerSel) {
      partnerSel.innerHTML = this.partners.length
        ? this.partners.map((p) => `<option value="${p.id}">${escapeHTML(p.username)}</option>`).join("")
        : `<option value="">Aucun autre joueur inscrit</option>`;
    }

    const wantedSel = document.getElementById("trade-wanted-card-select");
    if (wantedSel && !wantedSel.options.length && this.app.catalog.length) {
      wantedSel.innerHTML = this.app.catalog
        .map((c) => `<option value="${c.id}">${escapeHTML(c.player_name)} (${escapeHTML(c.team)} • ${escapeHTML(c.role)} • ${escapeHTML(c.rarity)})</option>`)
        .join("");
    }
  },

  renderTrades() {
    const incomingEl = document.getElementById("trades-incoming-list");
    const outgoingEl = document.getElementById("trades-outgoing-list");
    const badgeEl = document.getElementById("ui-trades-badge");
    if (!incomingEl || !outgoingEl) return;

    const me = this.app.user?.id;
    const incoming = this.trades.filter((t) => t.receiver_id === me);
    const outgoing = this.trades.filter((t) => t.sender_id === me);

    if (badgeEl) {
      badgeEl.textContent = incoming.length;
      badgeEl.classList.toggle("hidden", incoming.length === 0);
    }

    incomingEl.innerHTML = incoming.length
      ? incoming
          .map((t) => {
            const offered = this.getCardById(t.sender_card_id);
            const wanted = this.getCardById(t.receiver_card_id);
            return `
              <div class="trade-row">
                <div><strong>${escapeHTML(t.sender_name)}</strong> te propose :</div>
                <div>
                  Tu reçois : <strong>${escapeHTML(offered?.player_name)}</strong> (${escapeHTML(offered?.rarity)})<br/>
                  Tu donnes : <strong>${escapeHTML(wanted?.player_name)}</strong> (${escapeHTML(wanted?.rarity)})
                </div>
                <div class="trade-actions">
                  <button class="btn btn-primary btn-accept-trade" data-id="${t.id}">Accepter</button>
                  <button class="btn btn-secondary btn-reject-trade" data-id="${t.id}">Refuser</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="muted">Aucune proposition reçue.</p>`;

    outgoingEl.innerHTML = outgoing.length
      ? outgoing
          .map((t) => {
            const offered = this.getCardById(t.sender_card_id);
            const wanted = this.getCardById(t.receiver_card_id);
            return `
              <div class="trade-row">
                <div>Envoyé à <strong>${escapeHTML(t.receiver_name)}</strong></div>
                <div>
                  Tu donnes : <strong>${escapeHTML(offered?.player_name)}</strong> (${escapeHTML(offered?.rarity)})<br/>
                  Tu demandes : <strong>${escapeHTML(wanted?.player_name)}</strong> (${escapeHTML(wanted?.rarity)})
                </div>
                <div class="trade-actions">
                  <button class="btn btn-secondary btn-cancel-trade" data-id="${t.id}">Annuler</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<p class="muted">Aucune proposition envoyée.</p>`;

    incomingEl.querySelectorAll(".btn-accept-trade").forEach((btn) => {
      btn.addEventListener("click", () => this.handleAcceptTrade(btn.dataset.id, btn));
    });
    incomingEl.querySelectorAll(".btn-reject-trade").forEach((btn) => {
      btn.addEventListener("click", () => this.handleResolveTrade(btn.dataset.id, "REJECT", btn));
    });
    outgoingEl.querySelectorAll(".btn-cancel-trade").forEach((btn) => {
      btn.addEventListener("click", () => this.handleResolveTrade(btn.dataset.id, "CANCEL", btn));
    });
  },

  async handleCreateTrade() {
    const partnerId = document.getElementById("trade-partner-select")?.value;
    const myCardId = document.getElementById("trade-my-card-select")?.value;
    const wantedId = document.getElementById("trade-wanted-card-select")?.value;

    if (!partnerId || !myCardId || !wantedId) {
      return this.app.showToast("Remplis tous les champs de l'échange.");
    }

    const { data, error } = await sb.rpc("create_trade_offer", {
      p_receiver_id: partnerId,
      p_sender_user_card_id: myCardId,
      p_receiver_card_id: wantedId,
    });

    if (error || !data?.ok) {
      return this.app.showToast(data?.error || error?.message || "Impossible d'envoyer l'échange.");
    }

    this.app.showToast("Proposition d'échange envoyée !");
    await this.app.syncPlayerData();
  },

  async handleAcceptTrade(tradeId, btnEl) {
    btnEl.disabled = true;
    const { data, error } = await sb.rpc("accept_trade_offer", { p_trade_id: tradeId });
    if (error || !data?.ok) {
      this.app.showToast(data?.error || error?.message || "Échange impossible.");
      btnEl.disabled = false;
      return;
    }
    CardJuice.feedback(btnEl.closest(".trade-row"), "EPIC");
    this.app.showToast("Échange conclu ! Les cartes ont été transférées.");
    await this.app.syncPlayerData();
  },

  async handleResolveTrade(tradeId, action, btnEl) {
    btnEl.disabled = true;
    const { data, error } = await sb.rpc("resolve_trade_offer", {
      p_trade_id: tradeId,
      p_action: action,
    });
    if (error || !data?.ok) {
      this.app.showToast(data?.error || error?.message || "Action impossible.");
      btnEl.disabled = false;
      return;
    }
    this.app.showToast(action === "CANCEL" ? "Échange annulé." : "Proposition refusée.");
    await this.app.syncPlayerData();
  },
};

/* ============================================================================
   4. APPLICATION PRINCIPALE (AUTH, PACKS, CLASSEUR, HUD)
   ============================================================================ */
const App = {
  user: null,
  profile: null,
  catalog: [],
  inventory: [],
  isBusy: false,
  cooldownInterval: null,
  toastTimer: null,
  el: {},

  cacheDOM() {
    this.el = {
      authScreen: document.getElementById("auth-screen"),
      gameApp: document.getElementById("game-app"),
      hudStats: document.querySelector(".hud-stats") || document.getElementById("hud-stats"),
      loginBtn: document.getElementById("btn-discord-login"),
      logoutBtn: document.getElementById("btn-logout"),

      username: document.getElementById("ui-username"),
      avatar: document.getElementById("ui-avatar"),
      essences: document.getElementById("ui-essences"),
      pity: document.getElementById("ui-pity"),
      progress: document.getElementById("ui-progress"),
      totalCards: document.getElementById("ui-total-cards"),

      freeBtn: document.getElementById("btn-free-pack"),
      freeTimer: document.getElementById("ui-free-timer"),
      buyBtn: document.getElementById("btn-buy-pack"),
      revealAllBtn: document.getElementById("btn-reveal-all"),
      packStage:
        document.getElementById("pack-stage") ||
        document.getElementById("pack-results") ||
        document.getElementById("pack-area"),

      binderGrid:
        document.getElementById("binder-grid") ||
        document.getElementById("collection-grid"),
      filterRarity: document.getElementById("filter-rarity"),
      filterRole: document.getElementById("filter-role"),
      filterSearch: document.getElementById("filter-search"),
      disenchantAllBtn:
        document.getElementById("btn-disenchant-all") ||
        document.getElementById("btn-recycle-all"),

      toast: document.getElementById("toast") || document.getElementById("ui-toast"),
    };
  },

  bindEvents() {
    // Connexion / Déconnexion Discord
    this.el.loginBtn?.addEventListener("click", () => this.handleDiscordLogin());
    this.el.logoutBtn?.addEventListener("click", () => this.handleLogout());

    // Navigation entre les 4 onglets (Pack, Classeur, Équipes, Marché)
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });

        document.querySelectorAll(".tab-panel").forEach((panel) => {
          const isTarget = panel.id === `tab-${target}`;
          panel.classList.toggle("active", isTarget);
          panel.classList.toggle("hidden", !isTarget);
        });

        if (target === "binder") this.renderBinder();
        if (target === "teams") Sprint2.renderTeams();
        if (target === "market") {
          Sprint2.loadMarket();
          Sprint2.loadTrades();
        }
      });
    });

    // Ouverture de boosters
    this.el.freeBtn?.addEventListener("click", () => this.handleOpenPack("FREE"));
    this.el.buyBtn?.addEventListener("click", () => this.handleOpenPack("SHOP"));
    this.el.revealAllBtn?.addEventListener("click", () => {
      this.el.packStage?.querySelectorAll(".card-slot").forEach((slot) => slot.revealCard?.());
    });

    // Filtres et recyclage du classeur
    this.el.filterRarity?.addEventListener("change", () => this.renderBinder());
    this.el.filterRole?.addEventListener("change", () => this.renderBinder());
    this.el.filterSearch?.addEventListener("input", () => this.renderBinder());
    this.el.disenchantAllBtn?.addEventListener("click", () => this.handleDisenchantAll());
  },

  async init() {
    this.cacheDOM();
    this.bindEvents();
    Sprint2.init(this);
    this.startCooldownTicker();

    try {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const urlParams = new URLSearchParams(window.location.search);
      const authError =
        urlParams.get("error_description") || hashParams.get("error_description");
      if (authError) {
        this.showToast(`Erreur Auth : ${authError}`);
        console.error("[Auth Error]", authError);
      }

      // Récupération explicite du token Discord au retour OAuth2
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error: sessionErr } = await sb.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionErr) {
          console.error("[setSession Error]", sessionErr);
          this.showToast(`Erreur session : ${sessionErr.message}`);
        } else {
          window.history.replaceState(null, "", window.location.pathname);
        }
      }

      const handleSession = async (session) => {
        if (session?.user) {
          this.user = session.user;
          this.showGameScreen(true);
          if (this.catalog.length === 0) await this.loadCatalog();
          await this.syncPlayerData();
        } else {
          this.user = null;
          this.profile = null;
          this.inventory = [];
          this.showGameScreen(false);
        }
      };

      const {
        data: { session },
        error: getSessionErr,
      } = await sb.auth.getSession();
      if (getSessionErr) console.error("[getSession Error]", getSessionErr);
      await handleSession(session);

      // setTimeout évite le deadlock connu de Supabase JS v2 dans onAuthStateChange
      sb.auth.onAuthStateChange((_event, newSession) => {
        setTimeout(() => handleSession(newSession), 0);
      });
    } catch (err) {
      console.error("[Init Crash]", err);
      this.showToast(`Erreur JS : ${err.message}`);
    }
  },

  showGameScreen(isLoggedIn) {
    this.el.authScreen?.classList.toggle("hidden", isLoggedIn);
    this.el.gameApp?.classList.toggle("hidden", !isLoggedIn);
    if (this.el.hudStats) this.el.hudStats.classList.toggle("hidden", !isLoggedIn);
  },

  async handleDiscordLogin() {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await sb.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo },
    });
    if (error) {
      console.error("[Discord OAuth Error]", error);
      this.showToast(`Connexion Discord impossible : ${error.message}`);
    }
  },

  async handleLogout() {
    await sb.auth.signOut();
    this.showToast("Déconnecté.");
  },

  async loadCatalog() {
    const { data, error } = await sb
      .from("cards")
      .select("*")
      .order("card_number", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      this.catalog = data;
    } else {
      try {
        const res = await fetch("./cards.json", { cache: "no-store" });
        this.catalog = await res.json();
      } catch (e) {
        console.error("[Catalog Error]", error || e);
        this.catalog = [];
      }
    }
  },

  async syncPlayerData() {
    if (!this.user) return;

    const [profileRes, cardsRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", this.user.id).single(),
      sb
        .from("user_cards")
        .select("id, card_id, obtained_at, is_locked")
        .eq("user_id", this.user.id)
        .limit(5000),
    ]);

    if (profileRes.error) {
      console.error("[Profile Error]", profileRes.error);
      this.showToast(`Erreur de chargement du profil (${profileRes.error.code || ""}).`);
      return;
    }

    this.profile = profileRes.data;
    this.inventory = cardsRes.data || [];
    this.renderHUD();
    this.renderBinder();
    await Sprint2.refresh();
  },

  renderHUD() {
    if (!this.profile) return;

    const uniqueCount = new Set(this.inventory.map((i) => i.card_id)).size;
    const totalCatalog = this.catalog.length || 50;

    if (this.el.username) this.el.username.textContent = this.profile.username || "Joueur";
    if (this.el.avatar && this.profile.avatar_url) {
      this.el.avatar.src = this.profile.avatar_url;
      this.el.avatar.classList.remove("hidden");
    }
    if (this.el.essences) this.el.essences.textContent = this.profile.essences ?? 0;
    if (this.el.pity) this.el.pity.textContent = `${this.profile.pity_counter ?? 0}/${CONFIG.PITY_THRESHOLD}`;
    if (this.el.progress) this.el.progress.textContent = `${uniqueCount}/${totalCatalog}`;
    if (this.el.totalCards) this.el.totalCards.textContent = this.inventory.length;

    if (this.el.buyBtn && !this.isBusy) {
      this.el.buyBtn.disabled = (this.profile.essences ?? 0) < CONFIG.SHOP_PACK_PRICE;
    }

    this.updateCooldownUI();
  },

  startCooldownTicker() {
    if (this.cooldownInterval) clearInterval(this.cooldownInterval);
    this.cooldownInterval = setInterval(() => this.updateCooldownUI(), 1000);
  },

  updateCooldownUI() {
    if (!this.profile || !this.el.freeBtn || !this.el.freeTimer) return;

    if (!this.profile.last_free_pack_at) {
      this.el.freeTimer.textContent = "Prêt !";
      if (!this.isBusy) this.el.freeBtn.disabled = false;
      return;
    }

    const elapsedSec = (Date.now() - new Date(this.profile.last_free_pack_at).getTime()) / 1000;
    const remaining = Math.ceil(CONFIG.FREE_COOLDOWN_SEC - elapsedSec);

    if (remaining <= 0) {
      this.el.freeTimer.textContent = "Prêt !";
      if (!this.isBusy) this.el.freeBtn.disabled = false;
    } else {
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      this.el.freeTimer.textContent = m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
      this.el.freeBtn.disabled = true;
    }
  },

  async handleOpenPack(mode) {
    if (this.isBusy || !this.user) return;
    this.isBusy = true;
    if (this.el.freeBtn) this.el.freeBtn.disabled = true;
    if (this.el.buyBtn) this.el.buyBtn.disabled = true;

    const { data, error } = await sb.rpc("open_pack", { p_mode: mode });
    this.isBusy = false;

    if (error || !data?.ok) {
      this.showToast(data?.error || error?.message || "Erreur lors de l'ouverture.");
      this.renderHUD();
      return;
    }

    // Mise à jour immédiate du HUD
    if (this.profile) {
      this.profile.essences = data.essences;
      this.profile.pity_counter = data.pity_counter;
      this.profile.last_free_pack_at = data.last_free_pack_at;
    }

    // Affichage des 3 cartes tirées
    if (this.el.packStage) {
      this.el.packStage.innerHTML = "";
      (data.results || []).forEach((item) => {
        const cardEl = CardRenderer.createPackCard(item.card, item.isNew);
        this.el.packStage.appendChild(cardEl);
      });
      CardJuice.bindTilt(this.el.packStage);
    }

    if (data.pityTriggered) {
      this.showToast("🔥 PITY DÉCLENCHÉ ! Légendaire ou Mythique garantie !");
    }

    await this.syncPlayerData();
  },

  renderBinder() {
    const grid = this.el.binderGrid;
    if (!grid || !this.catalog.length) return;

    const rarityFilter = this.el.filterRarity?.value || "ALL";
    const roleFilter = this.el.filterRole?.value || "ALL";
    const searchQuery = (this.el.filterSearch?.value || "").trim().toLowerCase();

    // Comptage par carte (total + verrouillées)
    const statsByCard = {};
    for (const item of this.inventory) {
      if (!statsByCard[item.card_id]) {
        statsByCard[item.card_id] = { total: 0, locked: 0, unlocked: 0 };
      }
      statsByCard[item.card_id].total += 1;
      if (item.is_locked) statsByCard[item.card_id].locked += 1;
      else statsByCard[item.card_id].unlocked += 1;
    }

    const filtered = this.catalog
      .filter((c) => {
        if (rarityFilter !== "ALL" && c.rarity !== rarityFilter) return false;
        if (roleFilter !== "ALL" && c.role !== roleFilter) return false;
        if (searchQuery && !`${c.player_name} ${c.team} ${c.role}`.toLowerCase().includes(searchQuery)) return false;
        return true;
      })
      .sort((a, b) => {
        const ownedA = statsByCard[a.id]?.total ? 1 : 0;
        const ownedB = statsByCard[b.id]?.total ? 1 : 0;
        if (ownedB !== ownedA) return ownedB - ownedA;
        return (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0) || b.ovr - a.ovr;
      });

    grid.innerHTML = filtered
      .map((card) => {
        const info = statsByCard[card.id];
        if (!info) {
          return `
            <div class="card-silhouette binder-missing" title="Carte non obtenue">
              <div class="silhouette-avatar">${escapeHTML(card.role)}</div>
              <div class="silhouette-name">${escapeHTML(card.player_name)}</div>
              <small>${escapeHTML(card.team)} • ${escapeHTML(card.rarity)}</small>
              <small>#${escapeHTML(card.card_number)}</small>
            </div>
          `;
        }

        // Doublons libres recyclables (on conserve toujours au moins 1 exemplaire)
        const recyclable = Math.min(info.unlocked, info.total - 1);
        const gain = CONFIG.DISENCHANT_VALUES[card.rarity] || 0;

        return `
          <div class="binder-item">
            <div class="tcg-card holo-card rarity-${card.rarity}">
              ${CardRenderer.renderCardInner(card, { count: info.total, lockedCount: info.locked })}
            </div>
            ${
              recyclable > 0
                ? `<button class="btn btn-secondary btn-recycle-one" data-card-id="${card.id}">
                     Recycler 1 doublon (+${gain} Ess.)
                   </button>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".btn-recycle-one").forEach((btn) => {
      btn.addEventListener("click", () => this.handleDisenchantOne(btn.dataset.cardId, btn));
    });

    CardJuice.bindTilt(grid);
  },

  async handleDisenchantOne(cardId, btnEl) {
    if (btnEl) btnEl.disabled = true;
    const { data, error } = await sb.rpc("disenchant_one_duplicate", { p_card_id: cardId });
    if (error || !data?.ok) {
      this.showToast(data?.error || error?.message || "Recyclage impossible.");
      if (btnEl) btnEl.disabled = false;
      return;
    }
    this.showToast(`Doublon recyclé : +${data.gain} Essences !`);
    await this.syncPlayerData();
  },

  async handleDisenchantAll() {
    if (this.el.disenchantAllBtn) this.el.disenchantAllBtn.disabled = true;
    const { data, error } = await sb.rpc("disenchant_all_duplicates");
    if (this.el.disenchantAllBtn) this.el.disenchantAllBtn.disabled = false;

    if (error || !data?.ok) {
      return this.showToast(data?.error || error?.message || "Aucun doublon libre à recycler.");
    }
    this.showToast(`${data.recycledCount} doublon(s) recyclé(s) : +${data.totalGain} Essences !`);
    await this.syncPlayerData();
  },

  showToast(message) {
    let toast = this.el.toast;
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      toast.style.cssText =
        "position:fixed;bottom:20px;right:20px;z-index:9999;background:#0f172a;color:#f8fafc;border:1px solid rgba(56,189,248,.45);padding:12px 18px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.45);font-weight:600;transition:opacity .25s ease;";
      document.body.appendChild(toast);
      this.el.toast = toast;
    }
    toast.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.add("show");
    toast.style.opacity = "1";

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.remove("show");
      toast.style.opacity = "0";
    }, 3500);
  },
};

document.addEventListener("DOMContentLoaded", () => App.init());