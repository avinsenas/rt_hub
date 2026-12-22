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
  if (!baseUrl || !key) throw new Error("Konfigurasi Supabase belum lengkap.");
  const url = new URL('/rest/v1/rthub_users', baseUrl);
  url.searchParams.set("select", "family_id,unit,relation,gender,is_active");
  url.searchParams.set("order", "id.asc,family_id.asc");
  if (unit !== undefined) url.searchParams.set("unit", `eq.${unit}`);

  const rows: SupabaseResident[] = [];
  while (true) {
    url.searchParams.set("offset", String(rows.length));
    url.searchParams.set("limit", "500");
    const response = await fetch(url, {
      headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Supabase rthub_users: HTTP ${response.status}`);
    const page = (await response.json()) as SupabaseResident[];
    if (page.length === 0) return rows;
    rows.push(...page);
  }
}
