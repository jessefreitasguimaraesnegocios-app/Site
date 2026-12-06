import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';

interface Props {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  onChange: (value: string) => void;
}

interface PhotonPlace {
  name?: string;
  housenumber?: string;
  street?: string;
  city?: string;
  state?: string;
  postcode?: string;
}

function formatAddress(place: PhotonPlace) {
  const street = [place.housenumber, place.street].filter(Boolean).join(' ');
  const region = [place.state, place.postcode].filter(Boolean).join(' ');
  return [...new Set([place.name, street, place.city, region].filter(Boolean))].join(', ');
}

export function FreeAddressInput({ id, label, value, placeholder, required, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const listId = id + '-suggestions';
  const open = editing && suggestions.length > 0;

  useEffect(() => {
    const query = value.trim();
    if (!editing || query.length < 3) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({
        q: query, limit: '6', countrycode: 'US', lang: 'en',
        lat: '34.0522', lon: '-118.2437',
      });
      try {
        const response = await fetch('https://photon.komoot.io/api/?' + params, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data: { features: { properties: PhotonPlace }[] } = await response.json();
        if (!controller.signal.aborted) {
          setSuggestions([...new Set(data.features.map(({ properties }) => formatAddress(properties)).filter(Boolean))]);
        }
      } catch {
        // Typed addresses can still be submitted if the suggestion service is unavailable.
      }
    }, 400);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [editing, value]);

  function select(address: string) {
    setEditing(false);
    setSuggestions([]);
    setActive(-1);
    onChange(address);
  }

  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="block text-xs font-medium text-neutral-300 mb-1.5">
        {label} {required && <span className="text-[#C5A059]">*</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && active >= 0 ? listId + '-' + active : undefined}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onBlur={() => {
            setEditing(false);
            setSuggestions([]);
            setActive(-1);
          }}
          onChange={(event) => {
            setSuggestions([]);
            setActive(-1);
            setEditing(true);
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (!open) return;
            if (event.key === 'Escape') {
              event.preventDefault();
              setEditing(false);
              setActive(-1);
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const next = event.key === 'ArrowDown' ? active + 1 : active - 1;
              setActive(next < 0 ? suggestions.length - 1 : next % suggestions.length);
            } else if (event.key === 'Enter' && active >= 0) {
              event.preventDefault();
              select(suggestions[active]);
            }
          }}
          className="w-full bg-[#121317] border border-white/15 px-3.5 py-2.5 pr-9 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#C5A059]"
        />
        <MapPin className="w-4 h-4 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-[#16181E] border border-white/15 shadow-2xl">
          <ul id={listId} role="listbox" aria-label={label + ' suggestions'} className="max-h-60 overflow-y-auto divide-y divide-white/5">
            {suggestions.map((address, index) => (
              <li
                key={address}
                id={listId + '-' + index}
                role="option"
                aria-selected={active === index}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => select(address)}
                className="cursor-pointer px-3.5 py-2.5 text-sm text-neutral-200 hover:bg-white/10 aria-selected:bg-white/10"
              >
                {address}
              </li>
            ))}
          </ul>
          <p className="border-t border-white/10 px-3.5 py-1.5 text-xs text-neutral-400">
            Address data © OpenStreetMap contributors
          </p>
        </div>
      )}
    </div>
  );
}
