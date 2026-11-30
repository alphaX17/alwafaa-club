/**
 * Shared helper for extracting & normalizing office location and office hours
 * from raw Google Sheets faculty records.
 */

function isStatusOrInvalid(val) {
  if (!val) return true;
  const v = String(val).toLowerCase();
  return (
    v === 'فعال' ||
    v === 'غير فعال' ||
    v === 'معطل' ||
    v === 'مخفي' ||
    v === 'غير محدد' ||
    v === 'عند التنسيق المسبق' ||
    v === 'لا يوجد' ||
    v === 'active' ||
    v === 'inactive' ||
    v === 'null' ||
    v === 'undefined'
  );
}

function isLocationPattern(val) {
  if (!val) return false;
  const v = String(val).toLowerCase();
  return (
    v.includes('block') ||
    v.includes('room') ||
    v.includes('floor') ||
    v.includes('طابق') ||
    v.includes('مكتب') ||
    v.includes('قاعة') ||
    v.includes('مبنى') ||
    v.includes('bldg') ||
    /^[a-z]\s*[-–]\s*\d+/i.test(v)
  );
}

export function extractOfficeAndHours(item = {}) {
  let office = String(item['مكان المكتب'] || item['المكتب'] || item.office || item.room || '').trim();
  let hours = String(item['الساعات المكتبية'] || item['الساعات'] || item.hours || '').trim();

  if (isStatusOrInvalid(office)) office = '';
  if (isStatusOrInvalid(hours)) hours = '';

  if (!office && hours && isLocationPattern(hours)) {
    office = hours;
    hours = '';
  }

  for (const [key, val] of Object.entries(item)) {
    const cleanVal = String(val || '').trim();
    if (!cleanVal || isStatusOrInvalid(cleanVal) || cleanVal === office) continue;

    const k = key.toLowerCase();
    if ((k.includes('ساعات') || k.includes('دوام') || k.includes('hours') || k.includes('توقيت')) && !hours) {
      if (!isLocationPattern(cleanVal)) {
        hours = cleanVal;
      }
    }
    if ((k.includes('مكتب') || k.includes('مكان') || k.includes('room') || k.includes('office') || k.includes('قاعة')) && !office) {
      office = cleanVal;
    }
  }

  return { office, hours };
}
