/**
 * Ask Cloudinary for a resized, compressed variant of an uploaded image by
 * inserting a transformation into its delivery URL. Other hosts, and URLs that
 * already carry a transformation, are returned unchanged.
 *
 *   https://res.cloudinary.com/demo/image/upload/v123/a.jpg
 *   → https://res.cloudinary.com/demo/image/upload/w_256,q_auto,f_auto/v123/a.jpg
 */
export function cloudinaryVariant(url: string | null | undefined, transformation: string) {
  if (!url) return url ?? null;
  const match = url.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/);
  if (!match) return url;
  const [, base, rest] = match;
  // The first segment after /upload/ is a version (v123), the public id, or an
  // existing transformation such as "w_200,c_fill" — leave those alone.
  const first = rest.split("/")[0];
  if (/^[a-z]{1,3}_[^,/]+(,[a-z]{1,3}_[^,/]+)*$/.test(first)) return url;
  return `${base}${transformation}/${rest}`;
}

/** Square avatar, face-centred; 2× its largest display size (104px). */
export const AVATAR_TRANSFORM = "c_fill,g_auto,w_256,h_256,q_auto,f_auto";
/**
 * The banner is shown blurred behind the card, so low quality is invisible.
 * Animated WebP (fl_awebp) keeps GIF animation: f_auto leaves GIFs as GIFs.
 */
export const BANNER_TRANSFORM = "c_limit,w_1600,q_auto:low,f_webp,fl_awebp";
