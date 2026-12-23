import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function istanbulDate(epochSeconds: number) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date(epochSeconds * 1000));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    const publishableKey = publishableKeys
      ? JSON.parse(publishableKeys).default
      : Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !publishableKey) return json({ error: "Supabase yapılandırması eksik." }, 500);

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Giriş gerekli." }, 401);
    const client = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } }
    });
    const { data: authData, error: authError } = await client.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Oturum doğrulanamadı." }, 401);

    const body = await req.json().catch(() => ({}));
    const symbol = String(body.symbol || "").trim().toUpperCase();
    const assetType = String(body.asset_type || "");
    const currency = String(body.currency || "").toUpperCase();
    const enteredPrice = Number(body.unit_price);

    if (!/^[A-Z0-9.^=-]{1,24}$/.test(symbol) || !Number.isFinite(enteredPrice) || enteredPrice <= 0) {
      return json({ error: "Sembol veya birim fiyat geçersiz." }, 400);
    }
    if (!["stock", "etf"].includes(assetType)) {
      return json({ status: "unavailable", message: "Otomatik karşılaştırma şu aşamada yalnızca hisse senedi ve ETF için açık." });
    }
    if (!["TRY", "USD"].includes(currency)) {
      return json({ status: "unavailable", message: "Bu para birimi için güvenilir karşılaştırma kaynağı henüz tanımlı değil." });
    }

    const ticker = currency === "TRY" && !symbol.endsWith(".IS" ) ? `${symbol}.IS` : symbol;
    const endpoint = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d&events=div%2Csplits`;
    const upstream = await fetch(endpoint, {
      headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 FinSozluk/1.0" },
      signal: AbortSignal.timeout(9000)
    });
    if (!upstream.ok) return json({ status: "unavailable", message: "Piyasa veri sağlayıcısı şu anda yanıt vermiyor." });
    const payload = await upstream.json();
    const result = payload?.chart?.result?.[0];
    if (!result) return json({ status: "unavailable", message: "Bu sembol için piyasa verisi bulunamadı." });

    const marketCurrency = String(result.meta?.currency || "").toUpperCase();
    if (marketCurrency && marketCurrency !== currency) {
      return json({ status: "unavailable", message: `Veri kaynağının para birimi (${marketCurrency}) girilen para birimiyle (${currency}) eşleşmiyor.` });
    }

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
    const timestamps: number[] = result.timestamp || [];
    const quote = result.indicators?.quote?.[0] || {};
    let candle: { timestamp: number; low: number; high: number; close: number | null } | null = null;
    for (let i = timestamps.length - 1; i >= 0; i--) {
      if (istanbulDate(timestamps[i]) !== today) continue;
      const rawLow = quote.low?.[i];
      const rawHigh = quote.high?.[i];
      const rawClose = quote.close?.[i];
      if (rawLow == null || rawHigh == null) continue;
      const low = Number(rawLow);
      const high = Number(rawHigh);
      const close = rawClose == null ? null : Number(rawClose);
      if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
        candle = { timestamp: timestamps[i], low, high, close: close != null && Number.isFinite(close) ? close : null };
        break;
      }
    }
    if (!candle) {
      return json({ status: "unavailable", message: "Bugün için aynı gün piyasa mumu bulunamadı. Önceki günün fiyatı karşılaştırma amacıyla kullanılmadı." });
    }

    const tolerance = 0.015;
    let status = "matched";
    if (enteredPrice < candle.low || enteredPrice > candle.high) {
      const edge = enteredPrice < candle.low ? candle.low : candle.high;
      status = Math.abs(enteredPrice - edge) / edge <= tolerance ? "near" : "outlier";
    }

    return json({
      status,
      message: status === "matched"
        ? "Girilen fiyat bugünkü piyasa aralığında."
        : status === "near"
          ? "Girilen fiyat piyasa aralığının çok az dışında; işlem koşullarını kontrol et."
          : "Girilen fiyat bugünkü piyasa aralığından belirgin biçimde farklı.",
      symbol: ticker, currency,
      reference_price: candle.close,
      reference_low: candle.low, reference_high: candle.high,
      reference_source: "Yahoo Finance · günlük piyasa mumu",
      reference_at: new Date((result.meta?.regularMarketTime || candle.timestamp) * 1000).toISOString(),
      checked_at: new Date().toISOString()
    });
  } catch (error) {
    console.error("portfolio-price-check:", error);
    return json({ status: "unavailable", message: "Fiyat karşılaştırması şu anda yapılamadı. İşlemi yine de manuel olarak kaydedebilirsin." });
  }
});