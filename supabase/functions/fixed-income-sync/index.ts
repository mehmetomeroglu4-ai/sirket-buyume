import { createClient } from "npm:@supabase/supabase-js@2";
import { withSupabase } from "npm:@supabase/server@1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8"
};

const TREASURY_FIELDS: Record<string, string> = {
  "1M": "BC_1MONTH", "2M": "BC_2MONTH", "3M": "BC_3MONTH",
  "4M": "BC_4MONTH", "6M": "BC_6MONTH", "1Y": "BC_1YEAR",
  "2Y": "BC_2YEAR", "3Y": "BC_3YEAR", "5Y": "BC_5YEAR",
  "7Y": "BC_7YEAR", "10Y": "BC_10YEAR", "20Y": "BC_20YEAR",
  "30Y": "BC_30YEAR"
};
const REAL_FIELDS: Record<string, string> = {
  "5Y": "TC_5YEAR", "7Y": "TC_7YEAR", "10Y": "TC_10YEAR",
  "20Y": "TC_20YEAR", "30Y": "TC_30YEAR"
};

async function createAdminClient(supabaseUrl: string, secretKey: string) {
  let adminClient: unknown = null;
  const internalHandler = withSupabase({ auth: "secret" }, async (_req, ctx) => {
    adminClient = ctx.supabaseAdmin;
    return new Response(null, { status: 204 });
  });
  await internalHandler(new Request(supabaseUrl + "/functions/v1/internal-admin-client", {
    method: "POST",
    headers: { apikey: secretKey }
  }));
  if (!adminClient) throw new Error("Supabase secret-key authorization failed");
  return adminClient as ReturnType<typeof createClient>;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function xmlProperties(xml: string): Record<string, string>[] {
  const rows: Record<string, string>[] = [];
  const blocks = xml.matchAll(/<(?:\w+:)?properties[^>]*>([\s\S]*?)<\/(?:\w+:)?properties>/gi);
  for (const block of blocks) {
    const row: Record<string, string> = {};
    const tags = block[1].matchAll(/<(?:\w+:)?([A-Z0-9_]+)(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?\1>/g);
    for (const tag of tags) row[tag[1]] = tag[2].trim();
    if (row.NEW_DATE) rows.push(row);
  }
  return rows;
}

function dateOnly(raw: string): string | null {
  const match = raw.match(/(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? null;
}

function treasuryRows(xml: string, year: number, curveId: string, fields: Record<string, string>) {
  return xmlProperties(xml).flatMap((row) => {
    const date = dateOnly(row.NEW_DATE);
    if (!date || !date.startsWith(String(year))) return [];
    const values: Record<string, number> = {};
    for (const [tenor, field] of Object.entries(fields)) {
      const raw = row[field];
      if (raw !== undefined && raw !== "" && raw.toLowerCase() !== "null") {
        const value = Number(raw);
        if (Number.isFinite(value)) values[tenor] = value;
      }
    }
    return Object.keys(values).length ? [{
      curve_id: curveId, observation_date: date, values
    }] : [];
  });
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      row.push(field); field = "";
    } else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function ecbRows(csv: string) {
  const rows = parseCsv(csv);
  if (rows.length < 2) throw new Error("ECB CSV returned no observations");
  const header = rows[0].map((v) => v.replace(/^\uFEFF/, "").trim());
  const idx = (name: string) => header.indexOf(name);
  const dateIdx = idx("TIME_PERIOD"), valueIdx = idx("OBS_VALUE"), areaIdx = idx("REF_AREA");
  if (dateIdx < 0 || valueIdx < 0 || areaIdx < 0) {
    throw new Error("ECB CSV schema did not include REF_AREA, TIME_PERIOD and OBS_VALUE");
  }
  const grouped = new Map<string, Record<string, number>>();
  for (const cells of rows.slice(1)) {
    const date = cells[dateIdx]?.trim();
    const area = cells[areaIdx]?.trim();
    const raw = cells[valueIdx]?.trim();
    const value = Number(raw);
    if (!date || !area || !Number.isFinite(value)) continue;
    const key = date.length === 7 ? date + "-01" : date;
    const values = grouped.get(key) ?? {};
    values[area] = value;
    grouped.set(key, values);
  }
  return Array.from(grouped, ([observation_date, values]) => ({
    curve_id: "ecb_ltir_10y", observation_date, values
  }));
}

async function upsertBatches(admin: ReturnType<typeof createClient>, rows: Record<string, unknown>[]) {
  let total = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const batch = rows.slice(i, i + 500);
    const { error } = await admin.from("fixed_income_curve_observations")
      .upsert(batch, { onConflict: "curve_id,observation_date" });
    if (error) throw error;
    total += batch.length;
  }
  return total;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    const publishableKey = publishableKeys ? JSON.parse(publishableKeys).default : Deno.env.get("SUPABASE_ANON_KEY");
    const secretKey = secretKeys ? JSON.parse(secretKeys).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !publishableKey || !secretKey) {
      return json({ error: "Supabase server keys are not configured" }, 500);
    }

    const admin = await createAdminClient(supabaseUrl, secretKey);

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\\s+/i, "");
    const syncToken = req.headers.get("x-sync-token") ?? "";
    let internalJob = token === secretKey || token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    // Vault-backed token is used by pg_cron. Its raw value is never stored
    // in GitHub or in a public table; only a SHA-256 hash is stored in Postgres.
    if (!internalJob && syncToken) {
      const { data: control } = await admin.from("fixed_income_sync_control")
        .select("token_hash,enabled").eq("id", true).maybeSingle();
      if (control?.enabled && control.token_hash) {
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(syncToken));
        const hash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
        internalJob = hash === control.token_hash;
      }
    }

    if (!internalJob) {
      if (!token || token === authHeader) return json({ error: "Authentication required" }, 401);
      const userClient = createClient(supabaseUrl, publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } }
      });
      const { data: authData, error: authError } = await userClient.auth.getUser(token);
      if (authError || !authData.user) return json({ error: "Invalid session" }, 401);

      const meta = authData.user.app_metadata ?? {};
      const roles = Array.isArray(meta.roles) ? meta.roles : [];
      const allowed = meta.role === "admin" || meta.role === "super_admin" ||
        roles.includes("admin") || roles.includes("super_admin") ||
        meta.is_admin === true || meta.is_super_admin === true;
      if (!allowed) return json({ error: "Administrator permission required" }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const startYear = Math.max(2006, Math.min(Number(body.startYear) || 2006, new Date().getUTCFullYear()));
    const endYear = new Date().getUTCFullYear();
    const startedAt = new Date().toISOString();
    const warnings: string[] = [];
    let treasuryCount = 0, ecbCount = 0;

    const { data: run } = await admin.from("fixed_income_sync_runs")
      .insert({ source_name: "US Treasury + ECB IRS", status: "running" })
      .select("id").single();

    try {
      const treasuryRowsAll: Record<string, unknown>[] = [];
      for (let year = startYear; year <= endYear; year++) {
        const base = "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml";
        const nominalUrl = `${base}?data=daily_treasury_yield_curve&field_tdr_date_value=${year}`;
        const realUrl = `${base}?data=daily_treasury_real_yield_curve&field_tdr_date_value=${year}`;
        const [nominalResponse, realResponse] = await Promise.all([
          fetch(nominalUrl, { headers: { "User-Agent": "FinSozluk/1.0 contact: data@finsozluk.com" }, signal: AbortSignal.timeout(20000) }),
          fetch(realUrl, { headers: { "User-Agent": "FinSozluk/1.0 contact: data@finsozluk.com" }, signal: AbortSignal.timeout(20000) })
        ]);
        if (!nominalResponse.ok) warnings.push(`Treasury nominal ${year}: HTTP ${nominalResponse.status}`);
        else treasuryRowsAll.push(...treasuryRows(await nominalResponse.text(), year, "us_treasury_par", TREASURY_FIELDS));
        if (!realResponse.ok) warnings.push(`Treasury real ${year}: HTTP ${realResponse.status}`);
        else treasuryRowsAll.push(...treasuryRows(await realResponse.text(), year, "us_treasury_real", REAL_FIELDS));
      }
      if (!treasuryRowsAll.length) warnings.push("Treasury sync: no rows parsed from the official XML feeds.");
      treasuryCount = await upsertBatches(admin, treasuryRowsAll);
    } catch (error) {
      warnings.push("Treasury sync: " + (error instanceof Error ? error.message : String(error)));
    }

    try {
      const ecbUrl = "https://data-api.ecb.europa.eu/service/data/IRS/M.DE+FR+IT+ES+NL+PT+GR.L.L40.CI.0000.EUR.N.Z?format=csvdata&startPeriod=" + startYear + "-01";
      const response = await fetch(ecbUrl, { headers: { "Accept": "text/csv" }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error("ECB API HTTP " + response.status);
      const ecbData = ecbRows(await response.text());
      if (!ecbData.length) warnings.push("ECB IRS sync: no rows parsed from the official CSV feed.");
      ecbCount = await upsertBatches(admin, ecbData);
    } catch (error) {
      warnings.push("ECB IRS sync: " + (error instanceof Error ? error.message : String(error)));
    }

    const total = treasuryCount + ecbCount;
    const status = warnings.length ? (total ? "partial" : "failed") : "success";
    if (run?.id) {
      await admin.from("fixed_income_sync_runs").update({
        completed_at: new Date().toISOString(), status, records_upserted: total,
        details: { treasury_records: treasuryCount, ecb_records: ecbCount, warnings, started_at: startedAt }
      }).eq("id", run.id);
    }

    return json({
      success: total > 0,
      status,
      treasury_records: treasuryCount,
      ecb_records: ecbCount,
      total_records: total,
      years: [startYear, endYear],
      warnings
    }, total > 0 ? 200 : 502);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});
