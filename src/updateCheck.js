/**
 * Update check: asks GitHub for the latest release and reports it only when
 * it is newer than the build that is running. Safe to call offline — every
 * failure is treated as "no update".
 */

const VERSION = __APP_VERSION__;
const REPO = __APP_REPO__;
const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;

export const appVersion = VERSION;

function versionParts(value) {
  return String(value)
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10) || 0);
}

export function isNewerVersion(remote, local) {
  const a = versionParts(remote);
  const b = versionParts(local);
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return false;
}

export async function checkForUpdates() {
  if (!REPO) return null;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(API_URL, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return null;

    const release = await response.json();
    const tag = String(release?.tag_name ?? '');
    if (!tag || !isNewerVersion(tag, VERSION)) return null;

    return {
      version: tag.replace(/^v/i, ''),
      url:
        typeof release.html_url === 'string' && release.html_url.startsWith('https://')
          ? release.html_url
          : FALLBACK_URL,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}
