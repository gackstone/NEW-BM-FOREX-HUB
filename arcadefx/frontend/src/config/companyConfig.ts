/**
 * Official BM FOREX HUB LTD Company & Contact Information
 * Verified source of truth matching bmforexhub.exchange/contact.php
 */

export interface CompanyContactConfig {
  companyName: string;
  parentEntity: string;
  licenceNumber: string;
  website: string;
  websiteUrl: string;
  generalEmail: string;
  supportEmail: string;
  billingEmail: string;
  phone: string;
  phoneTel: string;
  whatsappUrl: string;
  telegramUrl: string;
  address: {
    building: string;
    street: string;
    city: string;
    country: string;
    fullFormatted: string;
  };
  mapEmbedUrl: string;
  mapDirectionsUrl: string;
}

export const COMPANY_DETAILS: CompanyContactConfig = {
  companyName: 'BM FOREX HUB LTD',
  parentEntity: 'VARBAN COMPANY LIMITED',
  licenceNumber: 'PVT-PJUY6LJX',
  website: 'bmforexhub.exchange',
  websiteUrl: 'https://bmforexhub.exchange',
  generalEmail: 'info@admin.bmforexhub.exchange',
  supportEmail: 'support@bmforexhub.exchange',
  billingEmail: 'billing@bmforexhub.exchange',
  phone: '+254 785 618608',
  phoneTel: 'tel:+254785618608',
  whatsappUrl: 'https://wa.me/254785618608',
  telegramUrl: 'https://t.me/bmforexhubafrica',
  address: {
    building: 'Shoppers Paradise Building, 4th Floor',
    street: 'Kenyatta Avenue',
    city: 'Nakuru',
    country: 'Kenya',
    fullFormatted: 'Shoppers Paradise Building, 4th Floor, Kenyatta Avenue, Nakuru, Kenya'
  },
  mapEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3989.7361!2d36.0675!3d-0.3031!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMMKwMTgnMTEuMiJTIDM2wrAwNCcwNC4wIkU!5e0!3m2!1sen!2ske!4v1700000000000!5m2!1sen!2ske',
  mapDirectionsUrl: 'https://www.google.com/maps/search/?api=1&query=Shoppers+Paradise+Building+Kenyatta+Avenue+Nakuru+Kenya'
};

export default COMPANY_DETAILS;
