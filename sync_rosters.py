import json
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

CARDS_PATH = Path("cards.json")

TEAM_MAP = {
    "G2 Esports": "G2",
    "Fnatic": "FNC",
    "Karmine Corp": "KC",
    "Movistar KOI": "MKOI",
    "Team Vitality": "VIT",
    "Shifters": "SHFT",
    "GIANTX": "GX",
    "Team Heretics": "TH",
    "SK Gaming": "SK",
    "Natus Vincere": "NAVI",
}

ROLE_MAP = {
    "Top": "TOP",
    "Jungle": "JGL",
    "Mid": "MID",
    "Bot": "ADC",
    "Support": "SUP",
}


def parse_card_num(val) -> int:
    """Extrait le numéro depuis '001/050' ou un entier."""
    try:
        return int(str(val).split("/")[0])
    except (ValueError, TypeError):
        return 0


TOURNAMENT_PAGE = "LEC/2026 Season/Summer Season"


def fetch_lec_rosters():
    params = {
        "action": "cargoquery",
        "format": "json",
        "limit": "50",
        "tables": "TournamentRosters",
        "fields": "Team=team,RosterLinks=players,Roles=roles",
        "where": f"OverviewPage='{TOURNAMENT_PAGE}'",
    }
    url = "https://lol.fandom.com/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "LoLProTCG-Sync/1.0 (contact: github.com/MZLBR/lol-pro-tcg)",
            "Accept-Encoding": "identity",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    rosters = []
    for row in data.get("cargoquery", []):
        t = row["title"]
        team_code = TEAM_MAP.get(t.get("team"))
        if not team_code:
            continue

        players = (t.get("players") or "").split(";;")
        roles = (t.get("roles") or "").split(";;")
        seen_roles = set()

        for player, role in zip(players, roles):
            role_code = ROLE_MAP.get(role.strip())
            # Garde uniquement les 5 titulaires (ignore coachs et remplaçants)
            if role_code and role_code not in seen_roles:
                seen_roles.add(role_code)
                clean_name = player.split(" (")[0].strip()
                rosters.append({
                    "player_name": clean_name,
                    "team": team_code,
                    "role": role_code,
                })
    return rosters


def slugify(name: str) -> str:
    return name.lower().strip().replace(" ", "_")


def main():
    existing = json.loads(CARDS_PATH.read_text(encoding="utf-8")) if CARDS_PATH.exists() else []
    by_name = {c["player_name"].lower(): c for c in existing}

    live_rosters = fetch_lec_rosters()
    print(f"{len(live_rosters)} titulaires récupérés depuis Leaguepedia.\n")

    # Bilan par équipe pour repérer celles qui renvoient 0 joueur
    counts = Counter(p["team"] for p in live_rosters)
    for name, code in TEAM_MAP.items():
        print(f"  {code:<4} ({name:<14}) : {counts.get(code, 0)}/5")
    print()

    next_num = max((parse_card_num(c.get("card_number", 0)) for c in existing), default=0) + 1
    updated, added = 0, 0

    for p in live_rosters:
        key = p["player_name"].lower()
        if key in by_name:
            card = by_name[key]
            if card["team"] != p["team"] or card["role"] != p["role"]:
                print(f"[TRANSFERT] {p['player_name']} : {card['team']} -> {p['team']} ({p['role']})")
                card["team"] = p["team"]
                card["role"] = p["role"]
                updated += 1
        else:
            slug = slugify(p["player_name"])
            new_card = {
                "id": f"lec_{slug}",
                "card_number": f"{next_num:03d}/050",
                "player_name": p["player_name"],
                "team": p["team"],
                "role": p["role"],
                "rarity": "COMMON",
                "ovr": 75,
                "image_url": f"assets/players/{slug}.webp",
                "stats": {"laning": 75, "mechanics": 75, "macro": 75, "teamfight": 75, "clutch": 75},
            }
            existing.append(new_card)
            by_name[key] = new_card
            next_num += 1
            added += 1
            print(f"[NOUVEAU] {p['player_name']} ({p['team']} • {p['role']})")

    CARDS_PATH.write_text(json.dumps(existing, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nTerminé : {updated} transfert(s) mis à jour, {added} nouveau(x) joueur(s) ajouté(s).")


if __name__ == "__main__":
    main()