import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Public, read-only data for marketing/listing pages. Deliberately does NOT
// read cookies (unlike createServer in supabase-server.js), so pages using it
// can be statically generated / ISR-cached instead of rendering per request.
// Results are additionally cached with unstable_cache so concurrent visitors
// share one Supabase query instead of each hitting the database.

const LISTING_CARD_COLUMNS =
  "id,title,city,cover_image,listing_type,style,bedrooms,sqft,price_paise,price_unit,created_at";

function publicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

export const getFeaturedListings = unstable_cache(
  async () => {
    const sb = publicClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "live")
      .order("created_at", { ascending: false })
      .limit(3);
    if (error) throw error;
    return data || [];
  },
  ["featured-listings"],
  { revalidate: 60, tags: ["listings"] },
);

export const getBrowseListings = unstable_cache(
  async (city, style, type, q) => {
    const sb = publicClient();
    if (!sb) return [];
    let query = sb
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "live");
    const esc = (v) => String(v).replace(/[%_\\]/g, "\\$&");
    if (city) query = query.ilike("city", esc(city));
    if (style) query = query.ilike("style", esc(style));
    if (type) query = query.eq("listing_type", type);
    if (q) query = query.ilike("title", `%${esc(q)}%`);
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    return data || [];
  },
  ["browse-listings"],
  { revalidate: 30, tags: ["listings"] },
);

export const getCityListings = unstable_cache(
  async (cityName, listingType, styleSlug) => {
    const sb = publicClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "live")
      .eq("city", cityName)
      .eq("listing_type", listingType)
      .ilike("style", styleSlug)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    if (data && data.length > 0) return data;
    // Style tags on listings don't always match page categories (e.g. room
    // categories); fall back to live listings of this type in the city so
    // the page shows real professionals instead of an empty grid.
    const fallback = await sb
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "live")
      .eq("city", cityName)
      .eq("listing_type", listingType)
      .order("created_at", { ascending: false })
      .limit(30);
    if (fallback.error) throw fallback.error;
    return fallback.data || [];
  },
  ["city-listings"],
  { revalidate: 600, tags: ["listings"] },
);

export const getCityHubListings = unstable_cache(
  async (cityName, listingType) => {
    const sb = publicClient();
    if (!sb) return [];
    const { data, error } = await sb
      .from("listings")
      .select(LISTING_CARD_COLUMNS)
      .eq("status", "live")
      .eq("city", cityName)
      .eq("listing_type", listingType)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data || [];
  },
  ["city-hub-listings"],
  { revalidate: 600, tags: ["listings"] },
);

async function fetchProfile(sb, id, columns) {
  let { data, error } = await sb.from("public_profiles").select(columns).eq("id", id).single();
  if (error) {
    // Optional columns may not exist on the view; retry with the core set.
    ({ data } = await sb
      .from("public_profiles")
      .select("id,full_name,role,city,bio,user_type,created_at,updated_at")
      .eq("id", id)
      .single());
  }
  if (!data) ({ data } = await sb.from("profiles").select(columns).eq("id", id).single());
  if (!data) {
    ({ data } = await sb
      .from("profiles")
      .select("id,full_name,role,city,bio,user_type,created_at,updated_at")
      .eq("id", id)
      .single());
  }
  return data || null;
}

export const getPublicProfile = unstable_cache(
  async (id) => {
    const sb = publicClient();
    if (!sb) return null;
    const profile = await fetchProfile(
      sb,
      id,
      "id,full_name,role,city,bio,user_type,created_at,updated_at,phone,whatsapp_public,pro_type,primary_city",
    );
    // Only expose the phone number when the professional opted into public WhatsApp.
    if (profile && !profile.whatsapp_public) delete profile.phone;
    return profile;
  },
  ["public-profile"],
  { revalidate: 300, tags: ["profiles"] },
);

export const getOwnerListings = unstable_cache(
  async (ownerId) => {
    const sb = publicClient();
    if (!sb) return [];
    const { data } = await sb
      .from("listings")
      .select("id,title,city,cover_image")
      .eq("owner_id", ownerId)
      .eq("status", "live");
    return data || [];
  },
  ["owner-listings"],
  { revalidate: 300, tags: ["listings"] },
);

export const getListing = unstable_cache(
  async (id) => {
    const sb = publicClient();
    if (!sb) return null;
    const { data } = await sb.from("listings").select("*").eq("id", id).single();
    return data || null;
  },
  ["listing"],
  { revalidate: 60, tags: ["listings"] },
);
