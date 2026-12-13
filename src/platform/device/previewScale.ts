/**
 * How far the phone's body reaches past its display on every side: a metal band and a black
 * glass border (device-preview.css draws them). The display itself never changes size.
 */
export const BODY_INSET = 12;

/** The space between the two phones when comparing, in screen pixels. */
export const COMPARE_GAP = 24;
/** The room each phone's name takes above it when comparing, in screen pixels. */
export const COMPARE_LABEL = 24;

/**
 * iPhone SE: a home-button body with wide glass above and below the display. Measured from
 * Apple's head-on picture of the SE (3rd generation), scaled by its 67.3 x 138.4 mm body: 4.4 mm
 * at each side, 17.2 mm above and below, so 28 and 110 points at the display's scale.
 */
export const HOME_BUTTON_INSET = { x: 28, y: 110 } as const;

export function bodyInset(phone: { homeButton?: boolean; body?: { x: number; y: number } }) {
  return phone.body ?? (phone.homeButton ? HOME_BUTTON_INSET : { x: BODY_INSET, y: BODY_INSET });
}

export function fitPhoneScale(
  space: { width: number; height: number },
  phone: { w: number; h: number; homeButton?: boolean; body?: { x: number; y: number } },
  maximum = 1,
) {
  const inset = bodyInset(phone);
  if (
    ![space.width, space.height, phone.w, phone.h, maximum].every(Number.isFinite) ||
    phone.w <= 0 ||
    phone.h <= 0 ||
    maximum <= 0
  )
    return 0;
  return Math.max(
    0,
    Math.min(
      maximum,
      Math.max(0, space.width) / (phone.w + inset.x * 2),
      Math.max(0, space.height) / (phone.h + inset.y * 2),
    ),
  );
}

/** Fixed modes keep their requested size; the canvas scrolls when necessary. */
export function resolvePhoneScale(
  space: { width: number; height: number },
  phone: { w: number; h: number; homeButton?: boolean; body?: { x: number; y: number } },
  options: { mode: "fit" | "actual" | "height"; height: number; maximum?: number },
) {
  if (![phone.w, phone.h].every(Number.isFinite) || phone.w <= 0 || phone.h <= 0) return 0;
  if (options.mode === "actual") return 1;
  const bodyH = phone.h + bodyInset(phone).y * 2;
  if (options.mode === "height")
    return Number.isFinite(options.height)
      ? Math.min(1600, Math.max(320, Math.round(options.height))) / bodyH
      : 720 / bodyH;
  return fitPhoneScale(space, phone, options.maximum ?? 1);
}
