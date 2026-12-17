/**
 * The API keeps no "onboarded" flag, and skipping every step saves nothing,
 * so the browser remembers per account that onboarding was finished or
 * skipped. Without this, login sent such accounts back to onboarding forever.
 */
const key = (userId: number) => `pollable.onboarded.${userId}`;

export const markOnboarded = (userId: number) => {
  try {
    window.localStorage.setItem(key(userId), "1");
  } catch {}
};

export const hasOnboarded = (userId: number) => {
  try {
    return window.localStorage.getItem(key(userId)) === "1";
  } catch {
    return false;
  }
};
