import { useEffect, useRef, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase.ts';

export function useLiveTripLocation() {
  const [link, setLink] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => () => stopRef.current(), []);

  function start() {
    if (!navigator.geolocation) {
      setStatus('Location is unavailable on this device.');
      return;
    }
    stopRef.current();
    setLink('');
    setBusy(true);
    setStatus('Waiting for your location…');
    const token = crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
    const record = doc(db, 'trip_tracking', token);
    const expiresAt = Timestamp.fromMillis(Date.now() + 2 * 60 * 60 * 1000);
    let stopped = false;
    let lastUpdate = 0;
    let pending = false;
    const watch = navigator.geolocation.watchPosition(async ({ coords }) => {
      if (stopped || pending || Date.now() - lastUpdate < 10000) return;
      lastUpdate = Date.now();
      pending = true;
      try {
        await setDoc(record, {
          lat: coords.latitude, lng: coords.longitude, expiresAt, updatedAt: serverTimestamp(),
        });
        if (!stopped) {
          setLink(new URL('/track-trip/' + token, window.location.origin).href);
          setStatus('Sharing location while this screen stays open. The link expires in two hours.');
        }
      } catch {
        if (!stopped) setStatus('Could not publish your location. Check your connection and try again.');
      } finally {
        pending = false;
        if (!stopped) setBusy(false);
      }
    }, () => {
      if (!stopped) {
        setBusy(false);
        setStatus('Could not get your location. Allow location access and try again.');
      }
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    const expiryTimer = window.setTimeout(() => {
      stopRef.current();
      setBusy(false);
      setLink('');
      setStatus('The location link has expired.');
    }, expiresAt.toMillis() - Date.now());
    stopRef.current = () => {
      stopped = true;
      window.clearTimeout(expiryTimer);
      navigator.geolocation.clearWatch(watch);
    };
  }

  function stop() {
    stopRef.current();
    setBusy(false);
    setLink('');
    setStatus('Location updates stopped. The link can show the last position until it expires.');
  }

  return { start, stop, link, status, busy };
}

export function LiveTripLocation({ token }: { token: string }) {
  const [location, setLocation] = useState<{ lat: number; lng: number; updatedAt: Timestamp } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    if (!/^[0-9a-f]{64}$/.test(token)) {
      setUnavailable(true);
      return;
    }
    let expiryTimer: number | undefined;
    const unsubscribe = onSnapshot(doc(db, 'trip_tracking', token), (snapshot) => {
      window.clearTimeout(expiryTimer);
      const data = snapshot.data();
      if (!data || data.expiresAt.toMillis() <= Date.now()) {
        setUnavailable(true);
        setLocation(null);
        return;
      }
      setLocation({ lat: data.lat, lng: data.lng, updatedAt: data.updatedAt });
      setUnavailable(false);
      expiryTimer = window.setTimeout(() => {
        setUnavailable(true);
        setLocation(null);
      }, data.expiresAt.toMillis() - Date.now());
    }, () => {
      setUnavailable(true);
      setLocation(null);
    });
    return () => {
      window.clearTimeout(expiryTimer);
      unsubscribe();
    };
  }, [token]);
  const coordinates = location ? location.lat + ',' + location.lng : '';
  return (
    <main className="min-h-screen bg-[#f4f6f1] px-4 py-12 text-[#182a28]">
      <section className="mx-auto max-w-xl space-y-4 rounded-3xl bg-white p-6">
        <p className="text-sm font-semibold">C&amp;C Transportation</p>
        <h1 className="text-2xl font-bold">Driver location</h1>
        {coordinates && location ? (
          <>
            <p className="text-sm text-neutral-600">Last location update: {location.updatedAt.toDate().toLocaleTimeString()}</p>
            <iframe title="Driver location on Google Maps" referrerPolicy="no-referrer" className="h-72 w-full rounded-xl border-0" src={`https://www.google.com/maps?q=${encodeURIComponent(coordinates)}&z=15&output=embed`} />
          </>
        ) : <p role="status">{unavailable ? 'This location link is unavailable or has expired.' : 'Loading the latest driver location…'}</p>}
      </section>
    </main>
  );
}
