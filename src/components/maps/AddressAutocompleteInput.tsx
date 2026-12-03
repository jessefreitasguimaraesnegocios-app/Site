import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';

interface AddressAutocompleteInputProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  onChange: (value: string) => void;
  onSelectLocation?: (result: { address: string; latLng?: { lat: number; lng: number } }) => void;
}

export function AddressAutocompleteInput({
  id,
  label,
  value,
  placeholder,
  required = false,
  onChange,
  onSelectLocation,
}: AddressAutocompleteInputProps) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!placesLib || !focused) return;
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['us'],
          locationBias: {
            center: { lat: 34.0522, lng: -118.2437 },
            radius: 50000,
          },
        };
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!cancelled) {
          setSuggestions(res.suggestions ?? []);
          setOpen((res.suggestions?.length ?? 0) > 0);
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setSuggestions([]);
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [placesLib, value, focused]);

  const handleSelect = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;

    const fallbackText = prediction.text?.text || value;
    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['formattedAddress', 'location', 'displayName'],
      });
      const resolvedAddress = place.formattedAddress || fallbackText;
      const latLng = place.location
        ? { lat: place.location.lat(), lng: place.location.lng() }
        : undefined;
      onChange(resolvedAddress);
      onSelectLocation?.({ address: resolvedAddress, latLng });
    } catch (err) {
      const msg = String(err);
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      onChange(fallbackText);
      onSelectLocation?.({ address: fallbackText });
    } finally {
      sessionTokenRef.current = null;
      setSuggestions([]);
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-neutral-300 mb-1.5">
        {label} {required && <span className="text-[#C5A059]">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          value={value}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-[#121317] border border-white/15 px-3.5 py-2.5 pr-9 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C5A059] transition-colors"
        />
        <MapPin className="w-4 h-4 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute z-30 left-0 right-0 mt-1 bg-[#16181E] border border-white/15 shadow-2xl max-h-60 overflow-y-auto divide-y divide-white/5"
        >
          {suggestions.map((item, idx) => {
            const labelText = item.placePrediction?.text?.text || '';
            return (
              <li key={`${labelText}-${idx}`}>
                <button
                  type="button"
                  onClick={() => void handleSelect(item)}
                  className="w-full text-left px-3.5 py-2.5 text-sm text-neutral-200 hover:bg-white/5 hover:text-white flex items-start gap-2.5 transition-colors"
                >
                  <MapPin className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
                  <span>{labelText}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
