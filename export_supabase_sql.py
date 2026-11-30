import json
from pathlib import Path

CARDS_PATH = Path("cards.json")
OUT_SQL_PATH = Path("sync_cards.sql")


def sql_str(val) -> str:
    """Échappe proprement une chaîne pour PostgreSQL."""
    if val is None:
        return "NULL"
    return "'" + str(val).replace("'", "''") + "'"


def main():
    cards = json.loads(CARDS_PATH.read_text(encoding="utf-8"))
    if not cards:
        print("cards.json est vide.")
        return

    default_set_id = next((c["set_id"] for c in cards if c.get("set_id")), "lec-2026")
    default_league = next((c["league"] for c in cards if c.get("league")), "LEC")

    rows = []
    for c in cards:
        set_id = c.get("set_id") or default_set_id
        league = c.get("league") or default_league
        stats_json = json.dumps(c.get("stats", {}), ensure_ascii=False).replace("'", "''")
        row = (
            f"  ({sql_str(c['id'])}, {sql_str(set_id)}, {sql_str(c.get('card_number'))}, "
            f"{sql_str(c['player_name'])}, {sql_str(c['team'])}, {sql_str(league)}, "
            f"{sql_str(c['role'])}, {sql_str(c['rarity'])}, "
            f"{int(c['ovr'])}, {sql_str(c.get('image_url'))}, '{stats_json}'::jsonb)"
        )
        rows.append(row)

    sql = (
        "-- Synchronisation automatique depuis cards.json (sans casser les inventaires)\n"
        "INSERT INTO public.cards (\n"
        "  id, set_id, card_number, player_name, team, league, role, rarity, ovr, image_url, stats\n"
        ") VALUES\n"
        + ",\n".join(rows)
        + "\nON CONFLICT (id) DO UPDATE SET\n"
        "  set_id      = EXCLUDED.set_id,\n"
        "  card_number = EXCLUDED.card_number,\n"
        "  player_name = EXCLUDED.player_name,\n"
        "  team        = EXCLUDED.team,\n"
        "  league      = EXCLUDED.league,\n"
        "  role        = EXCLUDED.role,\n"
        "  rarity      = EXCLUDED.rarity,\n"
        "  ovr         = EXCLUDED.ovr,\n"
        "  image_url   = EXCLUDED.image_url,\n"
        "  stats       = EXCLUDED.stats;\n"
    )

    OUT_SQL_PATH.write_text(sql, encoding="utf-8")
    print(f"OK -> {OUT_SQL_PATH} généré ({len(cards)} cartes, set_id='{default_set_id}', league='{default_league}').")


if __name__ == "__main__":
    main()