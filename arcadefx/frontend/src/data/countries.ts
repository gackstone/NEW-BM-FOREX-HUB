export interface Country {
  code: string;        // ISO 3166-1 alpha-2 (e.g., 'KE')
  name: string;        // Full country name (e.g., 'Kenya')
  dialCode: string;    // International calling code with '+' (e.g., '+254')
  flag: string;        // Native unicode flag emoji
}

/**
 * Generate native Unicode flag emoji from ISO 3166-1 alpha-2 country code
 */
export const getFlagEmoji = (code: string): string => {
  if (!code || code.length !== 2) return '🌐';
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    127397 + upper.charCodeAt(0),
    127397 + upper.charCodeAt(1)
  );
};

export const RAW_COUNTRIES: Array<{ c: string; d: string; n: string }> = [
  { c: 'KE', d: '+254', n: 'Kenya' },
  { c: 'UG', d: '+256', n: 'Uganda' },
  { c: 'TZ', d: '+255', n: 'Tanzania' },
  { c: 'RW', d: '+250', n: 'Rwanda' },
  { c: 'NG', d: '+234', n: 'Nigeria' },
  { c: 'ZA', d: '+27', n: 'South Africa' },
  { c: 'GH', d: '+233', n: 'Ghana' },
  { c: 'AE', d: '+971', n: 'United Arab Emirates' },
  { c: 'GB', d: '+44', n: 'United Kingdom' },
  { c: 'US', d: '+1', n: 'United States' },
  { c: 'CA', d: '+1', n: 'Canada' },
  { c: 'AU', d: '+61', n: 'Australia' },
  { c: 'DE', d: '+49', n: 'Germany' },
  { c: 'FR', d: '+33', n: 'France' },
  { c: 'IN', d: '+91', n: 'India' },
  { c: 'CN', d: '+86', n: 'China' },
  { c: 'JP', d: '+81', n: 'Japan' },
  { c: 'BR', d: '+55', n: 'Brazil' },
  { c: 'EG', d: '+20', n: 'Egypt' },
  { c: 'ET', d: '+251', n: 'Ethiopia' },
  { c: 'ZM', d: '+260', n: 'Zambia' },
  { c: 'ZW', d: '+263', n: 'Zimbabwe' },
  { c: 'BW', d: '+267', n: 'Botswana' },
  { c: 'MW', d: '+265', n: 'Malawi' },
  { c: 'MZ', d: '+258', n: 'Mozambique' },
  { c: 'NA', d: '+264', n: 'Namibia' },
  { c: 'SO', d: '+252', n: 'Somalia' },
  { c: 'SS', d: '+211', n: 'South Sudan' },
  { c: 'SD', d: '+249', n: 'Sudan' },
  { c: 'AF', d: '+93', n: 'Afghanistan' },
  { c: 'AL', d: '+355', n: 'Albania' },
  { c: 'DZ', d: '+213', n: 'Algeria' },
  { c: 'AD', d: '+376', n: 'Andorra' },
  { c: 'AO', d: '+244', n: 'Angola' },
  { c: 'AG', d: '+1268', n: 'Antigua and Barbuda' },
  { c: 'AR', d: '+54', n: 'Argentina' },
  { c: 'AM', d: '+374', n: 'Armenia' },
  { c: 'AT', d: '+43', n: 'Austria' },
  { c: 'AZ', d: '+994', n: 'Azerbaijan' },
  { c: 'BS', d: '+1242', n: 'Bahamas' },
  { c: 'BH', d: '+973', n: 'Bahrain' },
  { c: 'BD', d: '+880', n: 'Bangladesh' },
  { c: 'BB', d: '+1246', n: 'Barbados' },
  { c: 'BY', d: '+375', n: 'Belarus' },
  { c: 'BE', d: '+32', n: 'Belgium' },
  { c: 'BZ', d: '+501', n: 'Belize' },
  { c: 'BJ', d: '+229', n: 'Benin' },
  { c: 'BM', d: '+1441', n: 'Bermuda' },
  { c: 'BT', d: '+975', n: 'Bhutan' },
  { c: 'BO', d: '+591', n: 'Bolivia' },
  { c: 'BA', d: '+387', n: 'Bosnia and Herzegovina' },
  { c: 'BN', d: '+673', n: 'Brunei' },
  { c: 'BG', d: '+359', n: 'Bulgaria' },
  { c: 'BF', d: '+226', n: 'Burkina Faso' },
  { c: 'BI', d: '+257', n: 'Burundi' },
  { c: 'KH', d: '+855', n: 'Cambodia' },
  { c: 'CM', d: '+237', n: 'Cameroon' },
  { c: 'CV', d: '+238', n: 'Cape Verde' },
  { c: 'KY', d: '+1345', n: 'Cayman Islands' },
  { c: 'CF', d: '+236', n: 'Central African Republic' },
  { c: 'TD', d: '+235', n: 'Chad' },
  { c: 'CL', d: '+56', n: 'Chile' },
  { c: 'CO', d: '+57', n: 'Colombia' },
  { c: 'KM', d: '+269', n: 'Comoros' },
  { c: 'CG', d: '+242', n: 'Congo' },
  { c: 'CD', d: '+243', n: 'DR Congo' },
  { c: 'CR', d: '+506', n: 'Costa Rica' },
  { c: 'CI', d: '+225', n: 'Ivory Coast' },
  { c: 'HR', d: '+385', n: 'Croatia' },
  { c: 'CY', d: '+357', n: 'Cyprus' },
  { c: 'CZ', d: '+420', n: 'Czechia' },
  { c: 'DK', d: '+45', n: 'Denmark' },
  { c: 'DJ', d: '+253', n: 'Djibouti' },
  { c: 'DM', d: '+1767', n: 'Dominica' },
  { c: 'DO', d: '+1809', n: 'Dominican Republic' },
  { c: 'EC', d: '+593', n: 'Ecuador' },
  { c: 'SV', d: '+503', n: 'El Salvador' },
  { c: 'GQ', d: '+240', n: 'Equatorial Guinea' },
  { c: 'ER', d: '+291', n: 'Eritrea' },
  { c: 'EE', d: '+372', n: 'Estonia' },
  { c: 'SZ', d: '+268', n: 'Eswatini' },
  { c: 'FJ', d: '+679', n: 'Fiji' },
  { c: 'FI', d: '+358', n: 'Finland' },
  { c: 'GA', d: '+241', n: 'Gabon' },
  { c: 'GM', d: '+220', n: 'Gambia' },
  { c: 'GE', d: '+995', n: 'Georgia' },
  { c: 'GR', d: '+30', n: 'Greece' },
  { c: 'GD', d: '+1473', n: 'Grenada' },
  { c: 'GT', d: '+502', n: 'Guatemala' },
  { c: 'GN', d: '+224', n: 'Guinea' },
  { c: 'GW', d: '+245', n: 'Guinea-Bissau' },
  { c: 'GY', d: '+592', n: 'Guyana' },
  { c: 'HT', d: '+509', n: 'Haiti' },
  { c: 'HN', d: '+504', n: 'Honduras' },
  { c: 'HK', d: '+852', n: 'Hong Kong' },
  { c: 'HU', d: '+36', n: 'Hungary' },
  { c: 'IS', d: '+354', n: 'Iceland' },
  { c: 'ID', d: '+62', n: 'Indonesia' },
  { c: 'IQ', d: '+964', n: 'Iraq' },
  { c: 'IE', d: '+353', n: 'Ireland' },
  { c: 'IL', d: '+972', n: 'Israel' },
  { c: 'IT', d: '+39', n: 'Italy' },
  { c: 'JM', d: '+1876', n: 'Jamaica' },
  { c: 'JO', d: '+962', n: 'Jordan' },
  { c: 'KZ', d: '+7', n: 'Kazakhstan' },
  { c: 'KW', d: '+965', n: 'Kuwait' },
  { c: 'KG', d: '+996', n: 'Kyrgyzstan' },
  { c: 'LV', d: '+371', n: 'Latvia' },
  { c: 'LB', d: '+961', n: 'Lebanon' },
  { c: 'LS', d: '+266', n: 'Lesotho' },
  { c: 'LR', d: '+231', n: 'Liberia' },
  { c: 'LY', d: '+218', n: 'Libya' },
  { c: 'LI', d: '+423', n: 'Liechtenstein' },
  { c: 'LT', d: '+370', n: 'Lithuania' },
  { c: 'LU', d: '+352', n: 'Luxembourg' },
  { c: 'MG', d: '+261', n: 'Madagascar' },
  { c: 'MY', d: '+60', n: 'Malaysia' },
  { c: 'MV', d: '+960', n: 'Maldives' },
  { c: 'ML', d: '+223', n: 'Mali' },
  { c: 'MT', d: '+356', n: 'Malta' },
  { c: 'MR', d: '+222', n: 'Mauritania' },
  { c: 'MU', d: '+230', n: 'Mauritius' },
  { c: 'MX', d: '+52', n: 'Mexico' },
  { c: 'MD', d: '+373', n: 'Moldova' },
  { c: 'MC', d: '+377', n: 'Monaco' },
  { c: 'MN', d: '+976', n: 'Mongolia' },
  { c: 'ME', d: '+382', n: 'Montenegro' },
  { c: 'MA', d: '+212', n: 'Morocco' },
  { c: 'NP', d: '+977', n: 'Nepal' },
  { c: 'NL', d: '+31', n: 'Netherlands' },
  { c: 'NZ', d: '+64', n: 'New Zealand' },
  { c: 'NI', d: '+505', n: 'Nicaragua' },
  { c: 'NE', d: '+227', n: 'Niger' },
  { c: 'NO', d: '+47', n: 'Norway' },
  { c: 'OM', d: '+968', n: 'Oman' },
  { c: 'PK', d: '+92', n: 'Pakistan' },
  { c: 'PA', d: '+507', n: 'Panama' },
  { c: 'PY', d: '+595', n: 'Paraguay' },
  { c: 'PE', d: '+51', n: 'Peru' },
  { c: 'PH', d: '+63', n: 'Philippines' },
  { c: 'PL', d: '+48', n: 'Poland' },
  { c: 'PT', d: '+351', n: 'Portugal' },
  { c: 'QA', d: '+974', n: 'Qatar' },
  { c: 'RO', d: '+40', n: 'Romania' },
  { c: 'SA', d: '+966', n: 'Saudi Arabia' },
  { c: 'SN', d: '+221', n: 'Senegal' },
  { c: 'RS', d: '+381', n: 'Serbia' },
  { c: 'SC', d: '+248', n: 'Seychelles' },
  { c: 'SL', d: '+232', n: 'Sierra Leone' },
  { c: 'SG', d: '+65', n: 'Singapore' },
  { c: 'SK', d: '+421', n: 'Slovakia' },
  { c: 'SI', d: '+386', n: 'Slovenia' },
  { c: 'ES', d: '+34', n: 'Spain' },
  { c: 'LK', d: '+94', n: 'Sri Lanka' },
  { c: 'SE', d: '+46', n: 'Sweden' },
  { c: 'CH', d: '+41', n: 'Switzerland' },
  { c: 'TW', d: '+886', n: 'Taiwan' },
  { c: 'TH', d: '+66', n: 'Thailand' },
  { c: 'TG', d: '+228', n: 'Togo' },
  { c: 'TT', d: '+1868', n: 'Trinidad and Tobago' },
  { c: 'TN', d: '+216', n: 'Tunisia' },
  { c: 'TR', d: '+90', n: 'Türkiye' },
  { c: 'UA', d: '+380', n: 'Ukraine' },
  { c: 'UY', d: '+598', n: 'Uruguay' },
  { c: 'UZ', d: '+998', n: 'Uzbekistan' },
  { c: 'VN', d: '+84', n: 'Vietnam' },
  { c: 'YE', d: '+967', n: 'Yemen' }
];

export const COUNTRIES: Country[] = RAW_COUNTRIES.map(item => ({
  code: item.c,
  name: item.n,
  dialCode: item.d,
  flag: getFlagEmoji(item.c)
}));

/**
 * Normalized country lookup helpers
 */
export const findCountryByCode = (code: string): Country | undefined => {
  if (!code) return undefined;
  return COUNTRIES.find(c => c.code.toUpperCase() === code.toUpperCase());
};

export const findCountryByDialCode = (dialCode: string): Country | undefined => {
  if (!dialCode) return undefined;
  const clean = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  return COUNTRIES.find(c => c.dialCode === clean);
};

/**
 * Normalizes phone number into standard international E.164 format:
 * e.g., '+254712345678'
 */
export const normalizeToE164 = (dialCode: string, nationalNumber: string): string => {
  const cleanDial = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  // Strip any non-digit characters from the national number
  let digits = nationalNumber.replace(/\D/g, '');

  // Strip leading zero if provided (e.g., '0712345678' -> '712345678')
  if (digits.startsWith('0')) {
    digits = digits.substring(1);
  }

  // Prevent accidental double dialing code if user pasted with code
  const dialDigits = cleanDial.replace(/\D/g, '');
  if (digits.startsWith(dialDigits)) {
    digits = digits.substring(dialDigits.length);
  }

  return `${cleanDial}${digits}`;
};

export const formatE164 = normalizeToE164;

/**
 * Validate international phone number length and format
 */
export const validateInternationalPhone = (
  dialCode: string,
  nationalNumber: string
): { isValid: boolean; normalized: string; error?: string } => {
  const cleanNumber = nationalNumber.trim();
  if (!cleanNumber) {
    return { isValid: false, normalized: '', error: 'Phone number is required.' };
  }

  const digits = cleanNumber.replace(/\D/g, '');
  if (digits.length < 6) {
    return { isValid: false, normalized: '', error: 'Phone number is too short.' };
  }
  if (digits.length > 15) {
    return { isValid: false, normalized: '', error: 'Phone number exceeds maximum length (15 digits).' };
  }

  const e164 = normalizeToE164(dialCode, cleanNumber);
  return { isValid: true, normalized: e164 };
};
