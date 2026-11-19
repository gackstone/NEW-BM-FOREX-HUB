import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Headphones,
  Navigation,
  Compass,
  ArrowUpRight,
  Users
} from 'lucide-react';
import { COMPANY_DETAILS } from '../config/companyConfig';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { PublicFooter } from '../components/public/PublicFooter';
import { MetaHead } from '../components/common/MetaHead';

// Sharp custom SVG icons for WhatsApp and Telegram
export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

export const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.458c.538-.196 1.006.128.832.943z"/>
  </svg>
);

interface ContactCommunityPageProps {
  isPublic?: boolean;
}

export const ContactCommunityPage: React.FC<ContactCommunityPageProps> = ({ isPublic = false }) => {
  const content = (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* 1. Header / Introduction */}
      <div className="border-b border-border pb-6 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs font-bold uppercase tracking-wider">
          <Users className="w-3.5 h-3.5" />
          <span>Official Communication Channels</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-content-primary tracking-tight">
          Contact Us
        </h1>
        <p className="text-sm sm:text-base text-content-secondary max-w-2xl leading-relaxed">
          Have questions about our programs, mentorship, or partnerships? We'd love to hear from you. Connect directly with the official BM FOREX HUB team.
        </p>

        {/* Fast Action Community Buttons Strip */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href={COMPANY_DETAILS.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm hover:scale-[1.02] active:scale-[0.98]"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>WhatsApp Us</span>
          </a>

          <a
            href={COMPANY_DETAILS.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition shadow-sm hover:scale-[1.02] active:scale-[0.98]"
          >
            <TelegramIcon className="w-4 h-4" />
            <span>Join Telegram</span>
          </a>

          <a
            href={COMPANY_DETAILS.phoneTel}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border hover:bg-surface text-content-primary text-xs font-semibold transition"
          >
            <Phone className="w-3.5 h-3.5 text-brand-400" />
            <span>Call {COMPANY_DETAILS.phone}</span>
          </a>
        </div>
      </div>

      {/* 2. Main Grid: Contact Information & Location / Map */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Contact Information Card */}
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-content-primary">
                  Contact Information
                </h2>
                <p className="text-xs text-content-muted">
                  Official verified operational contact channels
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Verified
            </span>
          </div>

          <div className="divide-y divide-border/60">
            {/* Company */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  Company
                </span>
                <span className="text-sm font-bold text-content-primary block">
                  {COMPANY_DETAILS.companyName}
                </span>
                <span className="text-[11px] text-content-muted block">
                  {COMPANY_DETAILS.parentEntity} • Licence: {COMPANY_DETAILS.licenceNumber}
                </span>
              </div>
            </div>

            {/* Website */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  Website
                </span>
                <a
                  href={COMPANY_DETAILS.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-brand-400 hover:text-brand-300 transition inline-flex items-center gap-1.5"
                >
                  <span>{COMPANY_DETAILS.website}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* General Inquiries */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  General Inquiries
                </span>
                <a
                  href={`mailto:${COMPANY_DETAILS.generalEmail}`}
                  className="text-sm font-medium text-content-primary hover:text-brand-400 transition break-all"
                >
                  {COMPANY_DETAILS.generalEmail}
                </a>
              </div>
            </div>

            {/* Support */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  Support
                </span>
                <a
                  href={`mailto:${COMPANY_DETAILS.supportEmail}`}
                  className="text-sm font-medium text-content-primary hover:text-brand-400 transition break-all"
                >
                  {COMPANY_DETAILS.supportEmail}
                </a>
              </div>
            </div>

            {/* Phone */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  Phone
                </span>
                <a
                  href={COMPANY_DETAILS.phoneTel}
                  className="text-sm font-bold text-brand-400 hover:text-brand-300 transition"
                >
                  {COMPANY_DETAILS.phone}
                </a>
                <span className="text-[11px] text-content-muted block">
                  Official support desk & client inquiry line
                </span>
              </div>
            </div>

            {/* Business Address */}
            <div className="py-3.5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-content-muted block">
                  Business Address
                </span>
                <address className="text-sm text-content-secondary not-italic leading-relaxed">
                  {COMPANY_DETAILS.address.building}<br />
                  {COMPANY_DETAILS.address.street}<br />
                  {COMPANY_DETAILS.address.city}, {COMPANY_DETAILS.address.country}
                </address>
              </div>
            </div>
          </div>
        </div>

        {/* Our Location & Interactive Map Card */}
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-content-primary">
                  Our Location
                </h2>
                <p className="text-xs text-content-muted">
                  Physical headquarters in Nakuru, Kenya
                </p>
              </div>
            </div>
            <a
              href={COMPANY_DETAILS.mapDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 transition"
            >
              <span>Open in Maps</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Interactive Map Embed */}
          <div className="rounded-xl overflow-hidden border border-border bg-surface-secondary aspect-[4/3] sm:aspect-[16/10] relative shadow-inner">
            <iframe
              src={COMPANY_DETAILS.mapEmbedUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="BM FOREX HUB office location - Shoppers Paradise, Nakuru"
              className="w-full h-full"
            />
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-start gap-2 text-xs text-content-secondary">
              <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Shoppers Paradise Building, 4th Floor</strong>, Kenyatta Avenue, Nakuru, Kenya.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={COMPANY_DETAILS.mapDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface border border-border text-xs text-content-primary font-medium transition"
              >
                <Navigation className="w-3.5 h-3.5 text-brand-400" />
                <span>Get Directions</span>
              </a>
              <span className="text-[11px] text-content-muted">
                Visitors welcomed by appointment.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Community CTA Banner */}
      <div className="p-6 sm:p-8 rounded-2xl border border-border bg-surface-secondary/70 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-brand-400 font-bold block">
              Join Our Trading Ecosystem
            </span>
            <h3 className="text-xl font-extrabold text-content-primary">
              Begin Your Trading Journey
            </h3>
            <p className="text-xs text-content-secondary leading-relaxed">
              Connect with fellow traders, receive institutional macroeconomic analysis, and get direct assistance from our engineering and support specialists.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={COMPANY_DETAILS.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>WhatsApp Us</span>
            </a>

            <a
              href={COMPANY_DETAILS.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold transition shadow-sm"
            >
              <TelegramIcon className="w-4 h-4" />
              <span>Join Telegram</span>
            </a>

            <Link
              to="/pricing"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface border border-border hover:bg-surface-secondary text-content-primary text-xs font-semibold transition"
            >
              <span>Explore Plans</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  if (isPublic) {
    return (
      <div className="min-h-screen bg-canvas text-content-primary flex flex-col antialiased ambient-glow-bg">
        <MetaHead
          title="Contact Us | BM FOREX HUB"
          description="Get in touch with BM FOREX HUB LTD. Official company contact, WhatsApp, Telegram community, and Nakuru office location."
          canonicalPath="/contact"
        />
        <PublicNavbar />
        <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 w-full">
          {content}
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="w-full">
      <MetaHead
        title="Our Community & Contact | BM FOREX HUB"
        description="Official BM FOREX HUB community, contact details, WhatsApp, and Telegram channels."
        canonicalPath="/community"
      />
      {content}
    </div>
  );
};

export default ContactCommunityPage;
