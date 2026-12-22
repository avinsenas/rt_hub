// Only import this module from server components or server actions.
interface SupabaseResident {
  family_id: string;
  unit: string | null;
  relation: string | null;
  gender: string | null;
  is_active: boolean | null;
}

export async function readSupabaseResidents(unit?: string): Promise<SupabaseResident[]> {
  const baseUrl = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_REST_KEY;
  if (!baseUrl || !key) {
    console.error("[supabase:rthub_users] missing_env", {
      missingUrl: !baseUrl,
      missingKey: !key,
    });
    throw new Error("Konfigurasi Supabase belum lengkap.");
  }

  let url: URL;
  try {
    url = new URL("/rest/v1/rthub_users", baseUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Protokol URL tidak didukung.");
    }
  } catch {
    console.error("[supabase:rthub_users] invalid_url");
    throw new Error("SUPABASE_URL tidak valid.");
  }
  url.searchParams.set("select", "family_id,unit,relation,gender,is_active");
  url.searchParams.set("order", "id.asc,family_id.asc");
  if (unit !== undefined) url.searchParams.set("unit", `eq.${unit}`);

  const rows: SupabaseResident[] = [];
  while (true) {
    url.searchParams.set("offset", String(rows.length));
    url.searchParams.set("limit", "500");
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) },
        cache: "no-store",
      });
    } catch {
      console.error("[supabase:rthub_users] fetch_failed");
      throw new Error("Request ke Supabase gagal.");
    }
    if (!response.ok) {
      console.error("[supabase:rthub_users] http_error", { status: response.status });
      throw new Error(`Supabase rthub_users: HTTP ${response.status}`);
    }

    let page: SupabaseResident[];
    try {
      const body: unknown = await response.json();
      if (!Array.isArray(body)) throw new Error("Respons bukan array.");
      page = body;
    } catch {
      console.error("[supabase:rthub_users] invalid_response");
      throw new Error("Respons Supabase tidak valid.");
    }
    if (page.length === 0) return rows;
    rows.push(...page);
  }
}
