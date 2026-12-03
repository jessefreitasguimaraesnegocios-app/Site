import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { getPublicQuoteByToken, respondToPublicQuote } from '../services/firestoreService.ts';
import type { PublicQuote } from '../types/index.ts';
import { formatCurrencyCents, formatUSDate, formatUSTime } from '../utils/format.ts';

interface PublicQuotePageProps {
  shareToken: string;
  onNavigate: (path: string) => void;
}

export function PublicQuotePage({ shareToken, onNavigate }: PublicQuotePageProps) {
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPublicQuoteByToken(shareToken)
      .then((res) => {
        if (!active) return;
        setQuote(res);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to retrieve quote proposal. Please verify your quote link.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareToken]);

  const handleDecision = async (decision: 'accepted' | 'declined') => {
    if (!quote) return;
    setActing(true);
    setError(null);
    try {
      await respondToPublicQuote(shareToken, decision);
      setQuote({ ...quote, status: decision });
    } catch {
      setError('Unable to update quote status. Please contact C&C dispatch directly.');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#0B0B0D] text-white min-h-screen flex items-center justify-center px-6">
        <p className="text-sm text-neutral-400">Loading quote proposal...</p>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="bg-[#0B0B0D] text-white min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md bg-[#121317] border border-white/10 p-8 text-center">
          <h1 className="font-display text-3xl text-white mb-3">Quote Not Found</h1>
          <p className="text-sm text-neutral-400 mb-6">
            This quote link may have expired or is invalid. Please request a new quote or contact
            our Los Angeles dispatch desk.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/quote')}
            className="px-6 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold"
          >
            Request New Quote
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0B0D] text-white min-h-screen py-16 px-6">
      <div className="max-w-3xl mx-auto bg-[#121317] border border-white/10 p-8 md:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-1">
              C&amp;C Transportation Proposal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Quote {quote.quoteNumber}
            </h1>
          </div>
          <div className="text-right text-xs">
            <span className="block text-neutral-400">Valid Until</span>
            <span className="font-mono-tabular text-white font-medium">
              {formatUSDate(quote.expiresAt)}
            </span>
          </div>
        </div>

        <div className="py-6 border-b border-white/10 space-y-4 text-sm">
          <p className="text-neutral-300">
            Prepared for <span className="text-white font-semibold">{quote.customerFirstName}</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0B0B0D] border border-white/10 p-5">
            <div>
              <span className="block text-xs text-neutral-400">Service Division</span>
              <span className="text-white font-medium">{quote.serviceType}</span>
            </div>
            <div>
              <span className="block text-xs text-neutral-400">Vehicle Class</span>
              <span className="text-white font-medium">
                {quote.vehicleName || 'Executive Class'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-neutral-400">Scheduled Date &amp; Time</span>
              <span className="font-mono-tabular text-white">
                {formatUSDate(quote.pickupDate)} at {formatUSTime(quote.pickupTime)} PT
              </span>
            </div>
            <div>
              <span className="block text-xs text-neutral-400">Route Summary</span>
              <span className="text-white">
                {quote.pickupArea} &rarr; {quote.destinationArea}
              </span>
            </div>
          </div>

          {quote.clientNotes && (
            <div className="bg-[#0B0B0D] border border-white/10 p-4 text-xs text-neutral-300 leading-relaxed">
              <span className="block text-neutral-400 mb-1">Service Notes</span>
              {quote.clientNotes}
            </div>
          )}
        </div>

        <div className="py-6 border-b border-white/10 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-400">Base Transportation Fare</span>
            <span className="font-mono-tabular text-white">
              {formatCurrencyCents(quote.baseFareCents)}
            </span>
          </div>
          {quote.extraStopsCents > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-400">Extra Stops</span>
              <span className="font-mono-tabular text-white">
                {formatCurrencyCents(quote.extraStopsCents)}
              </span>
            </div>
          )}
          {quote.additionalFeesCents > 0 && (
            <div className="flex justify-between">
              <span className="text-neutral-400">
                {quote.additionalFeesLabel || 'Additional Fees & Permits'}
              </span>
              <span className="font-mono-tabular text-white">
                {formatCurrencyCents(quote.additionalFeesCents)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-white/10 text-base font-semibold">
            <span className="text-white">Total Quoted Rate (USD)</span>
            <span className="font-mono-tabular text-[#C5A059] text-xl">
              {formatCurrencyCents(quote.totalCents)}
            </span>
          </div>
        </div>

        {error && <p className="text-xs text-red-400 mt-4">{error}</p>}

        <div className="pt-6">
          {quote.status === 'sent' ? (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={acting}
                onClick={() => void handleDecision('accepted')}
                className="flex-1 py-3.5 px-6 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors disabled:opacity-50"
              >
                {acting ? 'Recording Response...' : 'Accept Quote Proposal'}
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={() => void handleDecision('declined')}
                className="py-3.5 px-6 border border-white/20 text-neutral-300 text-sm hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          ) : quote.status === 'accepted' || quote.status === 'converted' ? (
            <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                Quote accepted. Our Los Angeles dispatch team will finalize your reservation and
                send chauffeur details.
              </span>
            </div>
          ) : quote.status === 'declined' ? (
            <div className="flex items-center gap-3 bg-white/5 border border-white/15 p-4 text-sm text-neutral-300">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>This quote proposal was declined. Contact dispatch if you need adjustments.</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-amber-300">
              <Clock className="w-5 h-5 shrink-0" />
              <span>This quote has expired. Please request an updated rate proposal.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
