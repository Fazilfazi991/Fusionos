"use client";

import { createBrowserClient } from "@supabase/ssr";

import { getPublicSupabaseEnvironment } from "@/config/env";
import type { Database } from "@/types/database";

export function createClient() {
  const { publishableKey, url } = getPublicSupabaseEnvironment();

  return createBrowserClient<Database>(url, publishableKey);
}
