const STORAGE_KEY = 'erp_ui_density';

export function isCompactDensity(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'compact';
  } catch {
    return false;
  }
}

/** Table spacing is keyed off this root attribute in index.css. */
function applyDensity(compact: boolean): void {
  document.documentElement.dataset.density = compact ? 'compact' : 'comfortable';
}

export function applyStoredDensity(): void {
  applyDensity(isCompactDensity());
}

export function saveDensity(compact: boolean): void {
  applyDensity(compact);
  try {
    window.localStorage.setItem(STORAGE_KEY, compact ? 'compact' : 'comfortable');
  } catch {
    // Storage can be blocked; the setting still applies until the page reloads.
  }
}
