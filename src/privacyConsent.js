import { useSyncExternalStore } from 'react';

const key = 'shazaxx_optional_analytics_v1';
export function getAnalyticsChoice() {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
export function setAnalyticsChoice(choice) {
  try { window.localStorage.setItem(key, choice); } catch { /* Refusal remains the default. */ }
  window.dispatchEvent(new Event('privacy-choice'));
}
function subscribe(callback) {
  window.addEventListener('storage', callback);
  window.addEventListener('privacy-choice', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('privacy-choice', callback);
  };
}
export function useAnalyticsChoice() {
  return useSyncExternalStore(subscribe, getAnalyticsChoice, () => null);
}
