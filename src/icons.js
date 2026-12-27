// ===== LINE-ART ICONS =====
const icon = (shape) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
const eye = '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>';

export const EYE = icon(eye);
export const EYE_OFF = icon(eye + '<path d="M4 20 20 4"/>');
