#!/usr/bin/env bash
# Optional helper — if Supabase CLI is installed and connected.
# Otherwise apply manually via Dashboard → Database → SQL editor,
# pasting each file from supabase/migrations/ in numeric order.
set -euo pipefail

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI not found."
  echo "Apply manually: Dashboard → SQL editor → paste each 000*.sql file in order."
  echo "Or with CLI:     npx supabase link --project-ref <ref> && npx supabase db push"
  exit 1
fi

npx supabase db push
