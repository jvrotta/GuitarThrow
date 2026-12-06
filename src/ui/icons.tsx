/** Small inline SVG icons; colors come from CSS (currentColor / classes). */

export function LockIcon() {
  return (
    <svg class="lock" viewBox="0 0 24 24" aria-label="travada" fill="none" stroke="currentColor" stroke-width="2.2">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function GaugeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  );
}

