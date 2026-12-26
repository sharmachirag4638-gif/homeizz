// Local context for city landing pages so each page says something true and
// specific about its city instead of repeating one template. Areas/context are
// general local knowledge; cost figures are indicative planning ranges only.

const GUIDES = {
  delhi: {
    areas: ["South Delhi", "Rohini", "Dwarka", "Lajpat Nagar", "Karol Bagh", "Mayur Vihar"],
    context:
      "Delhi homes range from DDA flats and builder floors to plotted houses in South and West Delhi. Builder floors and independent houses often need structural checks before layout changes, and approvals for new construction or major additions run through the municipal corporation (MCD) and, in some zones, the DDA — an architect who knows which body applies to your plot saves weeks.",
    nearby: ["gurgaon", "noida", "jaipur", "chandigarh", "lucknow"],
  },
  gurgaon: {
    areas: ["DLF Phase 1-5", "Sohna Road", "Golf Course Road", "Sector 56", "New Gurgaon", "Manesar"],
    context:
      "Gurgaon is dominated by high-rise apartments, plotted colonies like DLF phases, and builder floors. Society rules on working hours, lift usage and facade changes shape most interior projects, while plotted homes need MCG (Municipal Corporation of Gurugram) approvals for construction and additions.",
    nearby: ["delhi", "noida", "jaipur", "chandigarh"],
  },
  noida: {
    areas: ["Sector 62", "Sector 76", "Sector 137", "Noida Extension", "Sector 50", "Greater Noida"],
    context:
      "Noida and Greater Noida are mostly large apartment complexes plus plotted sectors. Most interior work here is apartment fit-outs governed by society/RWA rules, while plotted construction follows Noida Authority or Greater Noida Authority bye-laws. Carpet areas tend to be generous for the price compared with Delhi, which changes how far an interiors budget goes.",
    nearby: ["delhi", "gurgaon", "lucknow", "jaipur"],
  },
  mumbai: {
    areas: ["Andheri", "Bandra", "Powai", "Thane", "Borivali", "Dadar"],
    context:
      "Mumbai homes are compact and vertical: most projects are apartment interiors in housing societies where work timings, lift access, debris disposal and society NOCs matter as much as design. Older buildings may restrict structural or plumbing changes, and anything beyond interiors involves the BMC (MCGM) and often a licensed architect or structural engineer.",
    nearby: ["pune", "nashik", "ahmedabad", "surat"],
  },
  bangalore: {
    areas: ["Whitefield", "HSR Layout", "Koramangala", "Indiranagar", "Sarjapur Road", "Hebbal"],
    context:
      "Bangalore mixes large apartment complexes on the tech corridors with plotted homes in older layouts. New construction and major additions need BBMP plan sanction, and setbacks, FAR and rainwater-harvesting rules are strictly checked. Apartment interiors usually need society approval for civil or plumbing changes.",
    nearby: ["chennai", "hyderabad", "kochi", "coimbatore"],
  },
  pune: {
    areas: ["Hinjewadi", "Kothrud", "Baner", "Wakad", "Kharadi", "Magarpatta"],
    context:
      "Pune spans IT-corridor apartments in Hinjewadi and Kharadi to bungalows and older flats in Kothrud and Aundh. Construction approvals sit with the PMC (or PCMC in Pimpri-Chinchwad), and hill-slope and river-side plots carry extra restrictions worth checking before you design.",
    nearby: ["mumbai", "nashik", "nagpur", "ahmedabad"],
  },
  hyderabad: {
    areas: ["Hitech City", "Gachibowli", "Kondapur", "Banjara Hills", "Kukatpally", "Uppal"],
    context:
      "Hyderabad offers some of the largest floor plates among Indian metros, from gated-community villas to high-rise apartments around Hitech City. Building permissions run through GHMC (or HMDA in peripheral areas), and many gated communities have their own design and facade guidelines on top of municipal rules.",
    nearby: ["bangalore", "chennai", "visakhapatnam", "pune"],
  },
  chennai: {
    areas: ["Anna Nagar", "Velachery", "OMR", "Adyar", "Porur", "Tambaram"],
    context:
      "Chennai homes range from independent houses in Anna Nagar and Adyar to IT-corridor apartments along OMR. Approvals involve the Greater Chennai Corporation and, for larger projects, the CMDA. Coastal humidity, heat and water quality should drive material choices — a local professional will plan for all three.",
    nearby: ["bangalore", "coimbatore", "kochi", "hyderabad"],
  },
  kolkata: {
    areas: ["Salt Lake", "New Town", "Ballygunge", "Behala", "Rajarhat", "Tollygunge"],
    context:
      "Kolkata combines older independent houses and heritage stock in the south with new high-rises in New Town and Rajarhat. KMC approvals apply within the municipal area, and older buildings often need structural assessment before renovation or additions.",
    nearby: ["bhubaneswar", "patna", "guwahati", "ranchi"],
  },
  ahmedabad: {
    areas: ["Satellite", "Bodakdev", "SG Highway", "Maninagar", "Bopal", "Chandkheda"],
    context:
      "Ahmedabad has a strong tradition of plotted homes, bungalows and now large apartment schemes along SG Highway and Bopal. AMC permissions govern construction in the city, and the hot, dry climate makes shading, ventilation and courtyard planning genuinely useful rather than decorative.",
    nearby: ["surat", "vadodara", "mumbai", "jaipur"],
  },
};

const NEARBY_FALLBACK = {
  jaipur: ["delhi", "gurgaon", "ahmedabad", "lucknow"],
  lucknow: ["noida", "delhi", "patna", "indore"],
  chandigarh: ["delhi", "ludhiana", "amritsar", "dehradun"],
  kochi: ["thiruvananthapuram", "coimbatore", "bangalore", "chennai"],
  indore: ["bhopal", "nagpur", "ahmedabad", "pune"],
  bhopal: ["indore", "nagpur", "lucknow", "jaipur"],
  coimbatore: ["kochi", "chennai", "bangalore", "thiruvananthapuram"],
  nagpur: ["indore", "bhopal", "pune", "hyderabad"],
  visakhapatnam: ["hyderabad", "bhubaneswar", "chennai", "bangalore"],
  nashik: ["mumbai", "pune", "surat", "ahmedabad"],
  surat: ["vadodara", "ahmedabad", "mumbai", "nashik"],
  vadodara: ["surat", "ahmedabad", "indore", "mumbai"],
  thiruvananthapuram: ["kochi", "coimbatore", "chennai", "bangalore"],
  patna: ["lucknow", "ranchi", "kolkata", "bhubaneswar"],
  ranchi: ["patna", "kolkata", "bhubaneswar", "lucknow"],
  guwahati: ["kolkata", "patna", "bhubaneswar", "lucknow"],
  bhubaneswar: ["kolkata", "visakhapatnam", "ranchi", "hyderabad"],
  dehradun: ["delhi", "chandigarh", "lucknow", "jaipur"],
  ludhiana: ["chandigarh", "amritsar", "delhi", "dehradun"],
  amritsar: ["ludhiana", "chandigarh", "delhi", "jaipur"],
};

export function getCityGuide(city) {
  const guide = GUIDES[city.slug];
  if (guide) return guide;
  return {
    areas: [],
    context: `${city.name} in ${city.state} is a growing market for both new home construction and apartment interiors. Local professionals understand the municipal approval process, the contractor and material-supplier ecosystem, and how the regional climate should shape layout, ventilation and material choices — all of which is hard to judge from a portfolio alone.`,
    nearby: NEARBY_FALLBACK[city.slug] || ["delhi", "mumbai", "bangalore", "pune"],
  };
}

// Indicative planning ranges only — always labelled as such on the page.
export function indicativeCosts(kind, city) {
  if (kind === "architect") {
    return city.tier === 1
      ? "As a rough planning guide, architect fees in large metros are often quoted around 5–10% of construction cost for full services (design, drawings, approval support and site visits), or as a per-square-foot design fee. Construction itself is a separate, much larger budget. Treat these figures as indicative only — scope, plot conditions and approval complexity move the final quote."
      : "As a rough planning guide, architect fees are often quoted around 4–8% of construction cost for full services (design, drawings, approval support and site visits), or as a per-square-foot design fee, with construction budgeted separately. Treat these figures as indicative only — scope, plot conditions and approval complexity move the final quote.";
  }
  return city.tier === 1
    ? "As a rough planning guide, full-home interiors in large metros often land around ₹1,500–₹3,500 per sq ft for mid-range work (basic finishes below that, premium above), before GST. A modular kitchen and wardrobes usually take the largest share. Treat these figures as indicative only — materials, civil changes and brand choices move the final quote a lot."
    : "As a rough planning guide, full-home interiors often land around ₹1,200–₹2,800 per sq ft for mid-range work (basic finishes below that, premium above), before GST, with the modular kitchen and wardrobes taking the largest share. Treat these figures as indicative only — materials, civil changes and brand choices move the final quote a lot.";
}

export function cityFaqs(kind, city, style) {
  const pro = kind === "architect" ? "architect" : "interior designer";
  const plural = kind === "architect" ? "architects" : "interior designers";
  return [
    {
      q: style ? `How do I find a ${style.name.toLowerCase()} ${pro} in ${city.name}?` : `How do I find an ${pro} in ${city.name}?`,
      a: `Browse the ${plural} listed on this page, compare portfolios of completed work in and around ${city.name}, and send enquiries to the ones whose style and budget range fit your project. Browsing and enquiries on Homeizz are free for homeowners.`,
    },
    {
      q: `What should I check before hiring ${pro === "architect" ? "an" : "a"} ${pro} in ${city.name}?`,
      a:
        kind === "architect"
          ? `Ask for completed projects you can verify, a clear fee structure, who handles municipal approvals, site-visit frequency, and what drawings are included at each stage. Confirm the architect is registered with the Council of Architecture where applicable.`
          : `Ask for a room-wise, line-item quote with GST clarity, material brands, a payment schedule tied to milestones, warranty terms, and who supervises execution on site. Visit a completed project if you can, not just photos.`,
    },
    {
      q: `How much does ${pro === "architect" ? "an" : "a"} ${pro} cost in ${city.name}?`,
      a: indicativeCosts(kind, city),
    },
    {
      q: `Is it free to contact ${plural} on Homeizz?`,
      a: `Yes. Homeizz is free for homeowners — you browse, compare and send enquiries directly to professionals. Homeizz does not take a commission on your project.`,
    },
  ];
}
