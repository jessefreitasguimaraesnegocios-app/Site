import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Map as GoogleMap, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { submitContactMessage } from '../services/firestoreService.ts';
import type { CompanySettings } from '../types/index.ts';

interface ContactPageProps {
  settings: CompanySettings;
  mapsEnabled: boolean;
}

const BEVERLY_HILLS_LA_CENTER = { lat: 34.0736, lng: -118.4004 };

export function ContactPage({ settings, mapsEnabled }: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please enter a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Unable to send message right now. Please call dispatch directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0B0B0D] text-white min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <div className="max-w-2xl pb-12 border-b border-white/10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-3">Contact Us</p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-white leading-tight mb-4">
            Los Angeles Dispatch &amp; Inquiries
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            Reach our 24/7 dispatch desk for corporate account setup, private aviation tail
            coordination, multi-vehicle event logistics, or general inquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#121317] border border-white/10 p-8 space-y-6">
              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-xs text-neutral-400">24/7 Dispatch Line</p>
                  <p className="text-base font-medium text-white mt-0.5">{settings.phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-xs text-neutral-400">Dispatch &amp; Concierge Email</p>
                  <p className="text-base font-medium text-white mt-0.5">
                    {settings.dispatchEmail}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-xs text-neutral-400">Primary Operations</p>
                  <p className="text-base font-medium text-white mt-0.5">{settings.city}</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="text-xs text-neutral-400">Hours &amp; Time Zone</p>
                  <p className="text-base font-medium text-white mt-0.5">
                    {settings.operatingHours}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">Pacific Time (America/Los_Angeles)</p>
                </div>
              </div>
            </div>

            {mapsEnabled && (
              <div className="h-64 border border-white/10 overflow-hidden bg-[#121317]">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={BEVERLY_HILLS_LA_CENTER}
                  defaultZoom={11}
                  gestureHandling="cooperative"
                  streetViewControl={false}
                  mapTypeControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  <AdvancedMarker position={BEVERLY_HILLS_LA_CENTER} title="C&C Transportation — Greater Los Angeles">
                    <Pin background="#C5A059" glyphColor="#0B0B0D" borderColor="#0B0B0D" />
                  </AdvancedMarker>
                </GoogleMap>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-[#121317] border border-white/10 p-8 md:p-10">
            <h2 className="font-display text-3xl font-semibold text-white mb-2">
              Send a Message
            </h2>
            <p className="text-xs text-neutral-400 mb-6">
              Our dispatch coordinators respond promptly to all inquiries.
            </p>

            {sent ? (
              <div className="border border-[#C5A059]/40 bg-[#C5A059]/10 p-6">
                <div className="flex items-center gap-2.5 text-[#C5A059] mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-sm font-semibold">Message Received</span>
                </div>
                <p className="text-sm text-neutral-300 leading-relaxed mb-4">
                  Thank you for contacting C&amp;C Transportation. Our Los Angeles team will respond
                  shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs text-[#C5A059] underline"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="c-name" className="block text-xs text-neutral-300 mb-1.5">
                      Full Name <span className="text-[#C5A059]">*</span>
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-email" className="block text-xs text-neutral-300 mb-1.5">
                      Email Address <span className="text-[#C5A059]">*</span>
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="c-phone" className="block text-xs text-neutral-300 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="c-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(310) 555-0100"
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-subject" className="block text-xs text-neutral-300 mb-1.5">
                      Subject <span className="text-[#C5A059]">*</span>
                    </label>
                    <input
                      id="c-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Corporate Account / Special Event / General"
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="c-message" className="block text-xs text-neutral-300 mb-1.5">
                    Message <span className="text-[#C5A059]">*</span>
                  </label>
                  <textarea
                    id="c-message"
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                {error && <p className="text-xs text-red-400">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
