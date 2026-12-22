/**
 * The Home banner a remote switch can show. Each carries { banner_id }.
 *
 * - home_banner_shown     It was on screen.
 * - home_banner_tap       Its button was tapped.
 * - home_banner_dismiss   It was closed.
 */
export type HomeBannerEventName =
  | 'home_banner_shown'
  | 'home_banner_tap'
  | 'home_banner_dismiss';
