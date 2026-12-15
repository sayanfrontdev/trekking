import { featureEnabled } from "../../site-feature-policy.mjs";
import { serveSiteAsset, siteAssetName } from "../../site-assets.mjs";

export function onRequest({ request, env }) {
  const name = siteAssetName(new URL(request.url).pathname);
  if (!name) return new Response(null, { status: 404 });
  return serveSiteAsset(request, name, {
    db: featureEnabled("REMOTE_SITE_CONTENT") ? env.DB : null,
    assets: env.ASSETS
  });
}
