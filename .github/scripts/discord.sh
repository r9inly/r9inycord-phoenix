#!/usr/bin/env bash
# Post an embed to a Discord webhook. Does nothing if the webhook isn't set up.
# Usage: discord.sh "$WEBHOOK_URL" "title" "description" "link" [color] [username]
# If PING_USER holds a Discord user ID, the message @mentions that person so they get notified.
HOOK="$1"; [ -z "$HOOK" ] && { echo "No Discord webhook set, skipping."; exit 0; }
PING="${PING_USER//[^0-9]/}"
jq -n --arg t "$2" --arg d "$3" --arg u "$4" --argjson c "${5:-8940479}" --arg n "${6:-R9 Watch}" --arg p "$PING" \
  '{username: $n,
    content: (if $p == "" then null else "<@\($p)>" end),
    allowed_mentions: {parse: [], users: (if $p == "" then [] else [$p] end)},
    embeds: [{title: $t, description: $d, url: (if $u == "" then null else $u end), color: $c}]}' \
  | curl -fsS -H "Content-Type: application/json" -d @- "$HOOK" >/dev/null || echo "Discord post failed (not fatal)."
