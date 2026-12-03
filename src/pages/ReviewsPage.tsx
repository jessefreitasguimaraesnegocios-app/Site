import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { submitReview } from '../services/firestoreService.ts';
import type { CustomerReview, ServiceType } from '../types/index.ts';

interface ReviewsPageProps {
  reviews: CustomerReview[];
  onNavigate: (path: string) => void;
}

const SERVICE_OPTIONS: ServiceType[] = [
  'Airport Transfer',
  'Point-to-Point',
  'Hourly Chauffeur',
  'Corporate Transportation',
  'Private Aviation',
  'Special Events',
  'Long Distance',
];

export function ReviewsPage({ reviews, onNavigate }: ReviewsPageProps) {
  const [clientName, setClientName] = useState('');
  const [clientRole, setClientRole] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Airport Transfer');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (clientName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (quote.trim().length < 15) {
      setError('Please provide at least a brief description of your experience (15+ characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitReview({
        clientName: clientName.trim(),
        clientRole: clientRole.trim() || undefined,
        serviceType,
        quote: quote.trim(),
        rating,
      });
      setSubmitted(true);
      setClientName('');
      setClientRole('');
      setQuote('');
    } catch {
      setError('Unable to submit your review right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0B0B0D] text-white min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <div className="max-w-3xl pb-12 border-b border-white/10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-3">
            Client Feedback
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-white leading-tight mb-4">
            Customer Reviews
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            Every review shown here is submitted by an actual C&amp;C Transportation client and
            verified by our dispatch desk before publication.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-12">
          <div className="lg:col-span-7 space-y-6">
            {reviews.length === 0 ? (
              <div className="bg-[#121317] border border-white/10 p-10">
                <h2 className="font-display text-2xl text-white mb-2">
                  No Verified Reviews Published Yet
                </h2>
                <p className="text-sm text-neutral-400 leading-relaxed mb-6">
                  We never publish synthetic or placeholder client reviews. Once a client submits a
                  post-trip review and our dispatch team verifies the reservation, it appears here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="px-5 py-2.5 bg-[#C5A059] text-[#0B0B0D] text-xs font-semibold hover:bg-[#D6B676] transition-colors"
                >
                  Book Your First Trip
                </button>
              </div>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-[#121317] border border-white/10 p-7"
                >
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <span className="text-xs text-[#C5A059] font-medium">
                      {rev.serviceType}
                    </span>
                    <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= rev.rating
                              ? 'text-[#C5A059] fill-[#C5A059]'
                              : 'text-neutral-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-base text-neutral-200 leading-relaxed mb-5">
                    &ldquo;{rev.quote}&rdquo;
                  </p>
                  <div className="pt-4 border-t border-white/10 text-xs">
                    <span className="font-semibold text-white">{rev.clientName}</span>
                    {rev.clientRole && (
                      <span className="text-neutral-400"> · {rev.clientRole}</span>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#121317] border border-white/10 p-8">
              <h2 className="font-display text-2xl font-semibold text-white mb-2">
                Share Your Trip Experience
              </h2>
              <p className="text-xs text-neutral-400 mb-6">
                Submitted reviews are held for administrator verification prior to appearing on the
                public website.
              </p>

              {submitted ? (
                <div className="border border-[#C5A059]/40 bg-[#C5A059]/10 p-6">
                  <div className="flex items-center gap-2.5 text-[#C5A059] mb-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-semibold">Thank You for Your Feedback</span>
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed mb-4">
                    Your review has been received and sent to our dispatch team for verification.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-xs text-[#C5A059] underline"
                  >
                    Submit another review
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="rev-name" className="block text-xs text-neutral-300 mb-1.5">
                      Your Name <span className="text-[#C5A059]">*</span>
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g., Jordan Ellis"
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>

                  <div>
                    <label htmlFor="rev-role" className="block text-xs text-neutral-300 mb-1.5">
                      Title or Company (Optional)
                    </label>
                    <input
                      id="rev-role"
                      type="text"
                      value={clientRole}
                      onChange={(e) => setClientRole(e.target.value)}
                      placeholder="e.g., Executive Assistant, Century City"
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="rev-service" className="block text-xs text-neutral-300 mb-1.5">
                        Service Used
                      </label>
                      <select
                        id="rev-service"
                        value={serviceType}
                        onChange={(e) => setServiceType(e.target.value as ServiceType)}
                        className="w-full bg-[#0B0B0D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                      >
                        {SERVICE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="rev-rating" className="block text-xs text-neutral-300 mb-1.5">
                        Rating
                      </label>
                      <select
                        id="rev-rating"
                        value={rating}
                        onChange={(e) => setRating(Number(e.target.value))}
                        className="w-full bg-[#0B0B0D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} / 5
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rev-quote" className="block text-xs text-neutral-300 mb-1.5">
                      Your Review <span className="text-[#C5A059]">*</span>
                    </label>
                    <textarea
                      id="rev-quote"
                      required
                      rows={4}
                      value={quote}
                      onChange={(e) => setQuote(e.target.value)}
                      placeholder="Describe punctuality, vehicle condition, and chauffeur service..."
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>

                  {error && <p className="text-xs text-red-400">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Submitting...' : 'Submit Review for Verification'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
