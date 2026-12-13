import { NextResponse, type NextRequest } from "next/server";

type Geo = { city: string | null; state: string | null; pincode: string | null; locality: string | null; source: string };

/**
 * Reverse-geocodes browser coordinates to city / state / PIN code.
 * Primary: OpenStreetMap Nominatim (with an identifying User-Agent, per its usage policy).
 * Fallback: BigDataCloud's free client reverse-geocoding endpoint.
 */
export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Invalid coordinates." }, { status: 400 });
  }

  const tryNominatim = async (): Promise<Geo | null> => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=en`;
    const res = await fetch(url, {
      headers: { "User-Agent": "InkWell-Stationery-Demo/1.0 (checkout address autofill)", Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { address?: Record<string, string> };
    const a = j.address;
    if (!a) return null;
    return {
      city: a.city ?? a.town ?? a.village ?? a.municipality ?? a.city_district ?? a.county ?? a.state_district ?? null,
      state: a.state ?? a.region ?? null,
      pincode: a.postcode?.replace(/\s/g, "") ?? null,
      locality: a.suburb ?? a.neighbourhood ?? a.quarter ?? a.road ?? null,
      source: "OpenStreetMap",
    };
  };

  const tryBigDataCloud = async (): Promise<Geo | null> => {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { city?: string; locality?: string; principalSubdivision?: string; postcode?: string };
    return {
      city: j.city || j.locality || null,
      state: j.principalSubdivision || null,
      pincode: j.postcode || null,
      locality: j.locality || null,
      source: "BigDataCloud",
    };
  };

  for (const attempt of [tryNominatim, tryBigDataCloud]) {
    try {
      const r = await attempt();
      if (r && (r.city || r.pincode)) {
        return NextResponse.json(r, { headers: { "Cache-Control": "private, max-age=600" } });
      }
    } catch (err) {
      console.warn("[geo] provider failed", (err as Error).message);
    }
  }
  return NextResponse.json({ error: "We couldn't look up an address for your location. Type it in instead." }, { status: 502 });
}
