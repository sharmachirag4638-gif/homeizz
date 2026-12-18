// Central blog index. Each post lives in src/content/blog/<slug>.js and
// exports { meta, default: BodyComponent }. Slugs are stable — do not rename
// them, existing links and search indexing depend on them.

import * as costIndia from "@/content/blog/interior-design-cost-india";
import * as delhiNcrCost from "@/content/blog/interior-designer-cost-delhi-ncr";
import * as bhkBreakdown from "@/content/blog/2bhk-3bhk-interior-cost-breakdown";
import * as architectVsDesigner from "@/content/blog/architect-vs-interior-designer";
import * as mumbaiGuide from "@/content/blog/top-interior-designers-mumbai";
import * as bangaloreGuide from "@/content/blog/top-architects-bangalore";
import * as modernVsMinimalist from "@/content/blog/modern-vs-minimalist";
import * as vastu from "@/content/blog/vastu-shastra-modern-homes";
import * as questions from "@/content/blog/questions-ask-interior-designer";

// Newest / highest-priority first — the first post is featured on /blog.
const FULL_POSTS = [
  delhiNcrCost,
  bhkBreakdown,
  architectVsDesigner,
  costIndia,
  mumbaiGuide,
  bangaloreGuide,
  questions,
  modernVsMinimalist,
  vastu,
].map((post) => ({ ...post.meta, Body: post.default }));

export const POSTS = FULL_POSTS;

export function getPost(slug) {
  return POSTS.find((p) => p.slug === slug) || null;
}

export function getRelatedPosts(slug, limit = 3) {
  const post = getPost(slug);
  if (!post) return [];
  if (post.related?.length) {
    const explicit = post.related.map((s) => getPost(s)).filter(Boolean);
    if (explicit.length >= limit) return explicit.slice(0, limit);
  }
  const sameCategory = POSTS.filter((p) => p.slug !== slug && p.category === post.category);
  const others = POSTS.filter((p) => p.slug !== slug && p.category !== post.category);
  return [...sameCategory, ...others].slice(0, limit);
}
