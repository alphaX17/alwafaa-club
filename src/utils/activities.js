import { cleanDirectImageUrl } from './security';

export function isActivityHidden(act) {
  if (!act) return false;
  const status = String(act['الحالة'] || act['حالة النشاط'] || act.status || '').trim();
  return status === 'مخفي' || status === 'hidden' || status === 'معطل';
}

export function isActivityFeatured(act) {
  if (!act) return false;
  const val = String(
    act['عرض في الرئيسية'] ||
      act['عرض في الرئسية'] ||
      act['الرئيسية'] ||
      act.featured ||
      act.showInHome ||
      ''
  ).trim();
  return val === 'نعم' || val === 'true' || val === '1';
}

export function isRecentActivity(dateStr) {
  if (!dateStr) return false;
  try {
    const clean = String(dateStr).trim();
    let d = new Date(clean);
    if (Number.isNaN(d.getTime())) {
      const parts = clean.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) d = new Date(parts[0], parts[1] - 1, parts[2]);
        else if (parts[2].length === 4) d = new Date(parts[2], parts[1] - 1, parts[0]);
      }
    }
    if (!Number.isNaN(d.getTime())) {
      const diffDays = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= -7 && diffDays <= 45;
    }
  } catch {}
  return false;
}

export function parseActivityImages(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map((u) => cleanDirectImageUrl(u))
    .filter(Boolean);
}
