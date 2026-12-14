// A country's flag, drawn the way COUNTRIES.flagHtml (public/js/countries.js) draws it:
// emoji on a phone, a small picture elsewhere (emoji flags are bare letters on Windows).
// It reads the same isMobile and flagEmoji, so the two can never disagree.
export function Flag({ cc }) {
  if (!cc) return null;
  if (COUNTRIES.isMobile) return <span class="flag-emoji">{COUNTRIES.flagEmoji(cc)}</span>;
  return <img class="flag-img" src={`https://flagcdn.com/w80/${cc}.png`} alt="" />;
}
