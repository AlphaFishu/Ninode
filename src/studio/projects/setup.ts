/**
 * The test setup (setup.json) is what the person is looking at, not design work: nobody is asked
 * about it. When the folder copy is newer (another browser saved), this tab's setup is saved
 * again on the folder's latest revision, once. Only a second failure is reported.
 */
export async function saveSetupQuietly(
  save: (baseRev: string | null) => Promise<{ rev: string }>,
  latestRev: () => Promise<string | null>,
  baseRev: string | null,
): Promise<{ ok: true; rev: string } | { ok: false }> {
  try {
    return { ok: true, ...(await save(baseRev)) };
  } catch (error) {
    if ((error as { status?: number } | null)?.status !== 409) return { ok: false };
  }
  try {
    return { ok: true, ...(await save(await latestRev())) };
  } catch {
    return { ok: false };
  }
}

/** A check browser (`?nosave` in the address) works normally but never writes a setup. */
export function isNoSaveBrowser(): boolean {
  return typeof window !== "undefined" && new URL(window.location.href).searchParams.has("nosave");
}
