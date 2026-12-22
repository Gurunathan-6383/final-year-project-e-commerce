/**
 * Short-lived purchase intent used to carry a selected project through the
 * student login redirect. Only identifiers and display snapshots are stored —
 * never credentials, and never a price that is trusted for billing.
 *
 * sessionStorage is tab-scoped and disappears when the tab is closed, which is
 * the right lifetime for "the user was just buying this project".
 */
const STORAGE_KEY = 's3_purchase_intent';
const MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

export const PURCHASE_ACTION = 'buy';

const storage = () => (typeof window !== 'undefined' ? window.sessionStorage : null);

export const isValidIntent = (intent) =>
  !!intent &&
  intent.action === PURCHASE_ACTION &&
  typeof intent.identifier === 'string' &&
  intent.identifier.length > 0;

/** Persist the project the student intended to buy. */
export const savePurchaseIntent = (intent) => {
  try {
    storage()?.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...intent, action: PURCHASE_ACTION, createdAt: Date.now() })
    );
  } catch (error) {
    console.warn('Unable to preserve purchase intent:', error?.message);
  }
};

/** Read a fresh intent. Expired or malformed values are discarded. */
export const getPurchaseIntent = () => {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!isValidIntent(parsed)) {
      clearPurchaseIntent();
      return null;
    }

    if (parsed.createdAt && Date.now() - Number(parsed.createdAt) > MAX_AGE_MS) {
      clearPurchaseIntent();
      return null;
    }

    return parsed;
  } catch (error) {
    clearPurchaseIntent();
    return null;
  }
};

export const clearPurchaseIntent = () => {
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch (error) {
    // Ignore storage failures (private mode / disabled storage).
  }
};
