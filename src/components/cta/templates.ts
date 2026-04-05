export interface CTAConfig {
  heading: string;
  subtext: string;
  buttonText: string;
  buttonUrl: string;
  ssoEnabled: boolean;
}

export interface ColorOverrides {
  backgroundColor?: string;
  buttonColor?: string;
  textColor?: string;
}

export const TEMPLATES = [
  { id: "dark" as const, label: "Blog CTA A (Dark)" },
  { id: "purple" as const, label: "Blog CTA B (Purple)" },
] as const;

export function generateDarkCTA(config: CTAConfig, overrides?: ColorOverrides): string {
  const ssoParam = config.ssoEnabled ? "?sso=true" : "";
  const bg = overrides?.backgroundColor || "#1a1a2e";
  const btn = overrides?.buttonColor || "#7c3aed";
  const txt = overrides?.textColor || "#ffffff";
  const sub = overrides?.textColor ? `${overrides.textColor}99` : "#a0a0b8";
  return `<div class="blog-cta-dark" style="background-color: ${bg}; border-radius: 12px; padding: 40px; text-align: center; margin: 32px 0;">
  <div style="max-width: 480px; margin: 0 auto;">
    <h3 style="color: ${txt}; font-size: 24px; font-weight: 700; margin: 0 0 12px 0; line-height: 1.3;">${escapeHtml(config.heading)}</h3>
    <div style="height: 8px;"></div>
    <p style="color: ${sub}; font-size: 16px; margin: 0 0 24px 0; line-height: 1.5;">${escapeHtml(config.subtext)}</p>
    <div style="height: 8px;"></div>
    <a href="${escapeHtml(config.buttonUrl)}${ssoParam}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 8px; background-color: ${btn}; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 15px; transition: background-color 0.2s;">
      ${escapeHtml(config.buttonText)}
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 12L10 8L6 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
  </div>
</div>`;
}

export function generatePurpleCTA(config: CTAConfig, overrides?: ColorOverrides): string {
  const ssoParam = config.ssoEnabled ? "?sso=true" : "";
  const bg = overrides?.backgroundColor ? `background-color: ${overrides.backgroundColor}` : "background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)";
  const btn = overrides?.buttonColor || "#ffffff";
  const btnText = overrides?.buttonColor ? "#ffffff" : "#5b21b6";
  const txt = overrides?.textColor || "#ffffff";
  const sub = overrides?.textColor ? `${overrides.textColor}cc` : "#e0d4fc";
  return `<div class="blog-cta-purple" style="${bg}; border-radius: 12px; padding: 40px; text-align: center; margin: 32px 0;">
  <div style="max-width: 480px; margin: 0 auto;">
    <h3 style="color: ${txt}; font-size: 24px; font-weight: 700; margin: 0 0 12px 0; line-height: 1.3;">${escapeHtml(config.heading)}</h3>
    <div style="height: 8px;"></div>
    <p style="color: ${sub}; font-size: 16px; margin: 0 0 24px 0; line-height: 1.5;">${escapeHtml(config.subtext)}</p>
    <div style="height: 8px;"></div>
    <a href="${escapeHtml(config.buttonUrl)}${ssoParam}" target="_blank" rel="noopener noreferrer" style="display: inline-flex; align-items: center; gap: 8px; background-color: ${btn}; color: ${btnText}; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 15px; transition: opacity 0.2s;">
      ${escapeHtml(config.buttonText)}
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 12L10 8L6 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
  </div>
</div>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
