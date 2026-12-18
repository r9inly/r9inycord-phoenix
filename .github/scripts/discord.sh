#!/usr/bin/env bash
# Post an embed to a Discord webhook. Does nothing if the webhook isn't set up.
# Usage: discord.sh "$WEBHOOK_URL" "title" "description" "link" [color] [username]
HOOK="$1"; [ -z "$HOOK" ] && { echo "No Discord webhook set, skipping."; exit 0; }
jq -n --arg t "$2" --arg d "$3" --arg u "$4" --argjson c "${5:-8940479}" --arg n "${6:-R9 Watch}" \
  '{username: $n, embeds: [{title: $t, description: $d, url: (if $u == "" then null else $u end), color: $c}]}' \
  | curl -fsS -H "Content-Type: application/json" -d @- "$HOOK" >/dev/null || echo "Discord post failed (not fatal)."
