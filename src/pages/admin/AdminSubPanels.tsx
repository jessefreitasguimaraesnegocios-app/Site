import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ExternalLink,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { GENERATED_IMAGES } from '../../data/services.ts';
import {
  deleteDocAdmin,
  markNotificationRead,
  saveAdminUser,
  saveAffiliateAdmin,
  saveDriverAdmin,
  saveSettingsAdmin,
  saveVehicleAdmin,
  updateContactMessageStatus,
  updateReviewApproval,
} from '../../services/firestoreService.ts';
import type {
  AdminUser,
  AffiliatePartner,
  BookingRequest,
  CompanySettings,
  ContactMessage,
  CustomerReview,
  Driver,
  NotificationLog,
  Vehicle,
  VehicleCategory,
} from '../../types/index.ts';
import {
  BOOKING_STATUS_LABELS,
  buildGoogleCalendarUrl,
  downloadBookingIcs,
  formatCurrencyCents,
  formatUSDate,
  formatUSTime,
} from '../../utils/format.ts';

// ============================================================================
// FLEET, DRIVERS & AFFILIATES PANEL
// ============================================================================
interface FleetExpansionPanelProps {
  vehicles: Vehicle[];
  drivers: Driver[];
  affiliates: AffiliatePartner[];
  onRefresh: () => Promise<void>;
}

export function FleetExpansionPanel({
  vehicles,
  drivers,
  affiliates,
  onRefresh,
}: FleetExpansionPanelProps) {
  const [subTab, setSubTab] = useState<'vehicles' | 'drivers' | 'affiliates'>('vehicles');
  const [saving, setSaving] = useState(false);

  // Vehicle form state
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [vName, setVName] = useState('');
  const [vCat, setVCat] = useState<VehicleCategory>('sedan');
  const [vPax, setVPax] = useState(3);
  const [vLuggage, setVLuggage] = useState(3);
  const [vHourly, setVHourly] = useState(135);
  const [vBase, setVBase] = useState(165);
  const [vMile, setVMile] = useState(4.5);
  const [vDesc, setVDesc] = useState('');
  const [vImg, setVImg] = useState<string>(GENERATED_IMAGES.fleetSedan);
  const [vAvail, setVAvail] = useState<'available' | 'assigned' | 'maintenance'>('available');
  const [vActive, setVActive] = useState(true);

  // Driver form state
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [dName, setDName] = useState('');
  const [dEmail, setDEmail] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dCommission, setDCommission] = useState(25);
  const [dLicense, setDLicense] = useState('California Class C + TCP');
  const [dStatus, setDStatus] = useState<'available' | 'on_trip' | 'off_duty'>('available');

  // Affiliate form state
  const [showAffForm, setShowAffForm] = useState(false);
  const [aCompany, setACompany] = useState('');
  const [aContact, setAContact] = useState('');
  const [aEmail, setAEmail] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aRegion, setARegion] = useState('Orange County / San Diego');
  const [aShare, setAShare] = useState(20);

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicleId(v.id);
    setVName(v.name);
    setVCat(v.category);
    setVPax(v.passengerCapacity);
    setVLuggage(v.luggageCapacity);
    setVHourly(v.hourlyRateCents / 100);
    setVBase(v.baseTransferRateCents / 100);
    setVMile(v.perMileRateCents / 100);
    setVDesc(v.description);
    setVImg(v.imageUrl);
    setVAvail(v.availabilityStatus);
    setVActive(v.active);
    setShowVehicleForm(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveVehicleAdmin(editingVehicleId, {
        name: vName,
        category: vCat,
        passengerCapacity: vPax,
        luggageCapacity: vLuggage,
        hourlyRateCents: Math.round(vHourly * 100),
        baseTransferRateCents: Math.round(vBase * 100),
        perMileRateCents: Math.round(vMile * 100),
        minimumHours: 3,
        description: vDesc,
        imageUrl: vImg,
        availabilityStatus: vAvail,
        active: vActive,
      });
      setShowVehicleForm(false);
      setEditingVehicleId(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveDriverAdmin(null, {
        fullName: dName,
        email: dEmail,
        phone: dPhone,
        licenseClass: dLicense,
        commissionPercent: dCommission,
        availabilityStatus: dStatus,
        active: true,
      });
      setShowDriverForm(false);
      setDName('');
      setDEmail('');
      setDPhone('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveAffiliateAdmin(null, {
        companyName: aCompany,
        contactName: aContact,
        email: aEmail,
        phone: aPhone,
        serviceRegion: aRegion,
        revenueSharePercent: aShare,
        active: true,
      });
      setShowAffForm(false);
      setACompany('');
      setAContact('');
      setAEmail('');
      setAPhone('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-neutral-100 p-1 border border-neutral-200">
          {(
            [
              { id: 'vehicles', label: `Vehicles (${vehicles.length})` },
              { id: 'drivers', label: `Drivers (${drivers.length})` },
              { id: 'affiliates', label: `Affiliate Partners (${affiliates.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#0B0B0D] text-white'
                  : 'text-neutral-600 hover:text-[#111216]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'vehicles' && (
          <button
            type="button"
            onClick={() => {
              setEditingVehicleId(null);
              setVName('');
              setVDesc('');
              setShowVehicleForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Vehicle</span>
          </button>
        )}
        {subTab === 'drivers' && (
          <button
            type="button"
            onClick={() => setShowDriverForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Chauffeur</span>
          </button>
        )}
        {subTab === 'affiliates' && (
          <button
            type="button"
            onClick={() => setShowAffForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Affiliate Partner</span>
          </button>
        )}
      </div>

      {/* Vehicles Table & Form */}
      {subTab === 'vehicles' && (
        <div className="space-y-6">
          {showVehicleForm && (
            <form
              onSubmit={handleSaveVehicle}
              className="bg-white border border-neutral-200 p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold text-[#111216]">
                {editingVehicleId ? 'Edit Fleet Vehicle' : 'Register New Fleet Vehicle'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Vehicle Name</label>
                  <input
                    required
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    placeholder="e.g., Mercedes-Benz S-Class"
                    className="w-full border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Category</label>
                  <select
                    value={vCat}
                    onChange={(e) => setVCat(e.target.value as VehicleCategory)}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="sedan">Executive Sedan</option>
                    <option value="suv">Luxury SUV</option>
                    <option value="sprinter">Executive Sprinter</option>
                    <option value="specialty">Specialty</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Availability</label>
                  <select
                    value={vAvail}
                    onChange={(e) =>
                      setVAvail(e.target.value as 'available' | 'assigned' | 'maintenance')
                    }
                    className="w-full border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="available">Available</option>
                    <option value="assigned">Assigned</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Passengers</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={vPax}
                    onChange={(e) => setVPax(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Luggage</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={vLuggage}
                    onChange={(e) => setVLuggage(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Hourly ($)</label>
                  <input
                    type="number"
                    step="1"
                    value={vHourly}
                    onChange={(e) => setVHourly(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Transfer Base ($)</label>
                  <input
                    type="number"
                    step="1"
                    value={vBase}
                    onChange={(e) => setVBase(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Per Mile ($)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={vMile}
                    onChange={(e) => setVMile(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-600 mb-1">Photo Asset</label>
                  <select
                    value={vImg}
                    onChange={(e) => setVImg(e.target.value)}
                    className="w-full border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value={GENERATED_IMAGES.fleetSedan}>Kia EV9 Black — Studio Profile</option>
                    <option value={GENERATED_IMAGES.fleetSuv}>Kia EV9 Black — Corporate Arrival</option>
                    <option value={GENERATED_IMAGES.fleetSprinter}>Kia EV9 Black — Evening Gala</option>
                    <option value={GENERATED_IMAGES.heroSedan}>Kia EV9 Black — Beverly Hills Estate</option>
                    <option value={GENERATED_IMAGES.airportChauffeur}>Kia EV9 Black — Airport Chauffeur</option>
                    <option value={GENERATED_IMAGES.privateAviation}>Kia EV9 Black — Private Aviation</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-neutral-700">
                    <input
                      type="checkbox"
                      checked={vActive}
                      onChange={(e) => setVActive(e.target.checked)}
                    />
                    <span>Active on Public Website</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-600 mb-1">Description</label>
                <textarea
                  required
                  rows={2}
                  value={vDesc}
                  onChange={(e) => setVDesc(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Vehicle'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVehicleForm(false)}
                  className="px-4 py-2 border border-neutral-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Vehicle</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold text-right">Capacity</th>
                  <th className="py-3 px-4 font-semibold text-right">Hourly</th>
                  <th className="py-3 px-4 font-semibold text-right">Base Transfer</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-4 font-medium text-[#111216]">{v.name}</td>
                    <td className="py-3 px-4 capitalize text-neutral-600">{v.category}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {v.passengerCapacity} pax · {v.luggageCapacity} bags
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {formatCurrencyCents(v.hourlyRateCents)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">
                      {formatCurrencyCents(v.baseTransferRateCents)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-neutral-700 capitalize">
                        {v.availabilityStatus} · {v.active ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-3">
                      <button
                        type="button"
                        onClick={() => openEditVehicle(v)}
                        className="text-[#8C6D32] font-medium hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void deleteDocAdmin('vehicles', v.id).then(onRefresh)
                        }
                        className="text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Drivers Tab */}
      {subTab === 'drivers' && (
        <div className="space-y-6">
          {showDriverForm && (
            <form
              onSubmit={handleSaveDriver}
              className="bg-white border border-neutral-200 p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold">Add Chauffeur Profile</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Full Name"
                  value={dName}
                  onChange={(e) => setDName(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={dEmail}
                  onChange={(e) => setDEmail(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Phone"
                  value={dPhone}
                  onChange={(e) => setDPhone(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  placeholder="License / Permit Class"
                  value={dLicense}
                  onChange={(e) => setDLicense(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <div>
                  <label className="block text-[11px] text-neutral-500">Commission %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={dCommission}
                    onChange={(e) => setDCommission(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-1.5 text-sm font-mono-tabular"
                  />
                </div>
                <select
                  value={dStatus}
                  onChange={(e) =>
                    setDStatus(e.target.value as 'available' | 'on_trip' | 'off_duty')
                  }
                  className="border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="available">Available</option>
                  <option value="on_trip">On Trip</option>
                  <option value="off_duty">Off Duty</option>
                </select>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
                >
                  Save Chauffeur
                </button>
                <button
                  type="button"
                  onClick={() => setShowDriverForm(false)}
                  className="px-4 py-2 border border-neutral-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            {drivers.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                No chauffeurs registered yet. Add driver profiles here for trip assignment and
                commission tracking.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Chauffeur</th>
                    <th className="py-3 px-4 font-semibold">Contact</th>
                    <th className="py-3 px-4 font-semibold">Credentials</th>
                    <th className="py-3 px-4 font-semibold text-right">Commission</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {drivers.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 px-4 font-medium">{d.fullName}</td>
                      <td className="py-3 px-4 text-neutral-600">
                        {d.phone} · {d.email}
                      </td>
                      <td className="py-3 px-4 text-neutral-600">{d.licenseClass || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular">
                        {d.commissionPercent}%
                      </td>
                      <td className="py-3 px-4 capitalize">{d.availabilityStatus.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void deleteDocAdmin('drivers', d.id).then(onRefresh)
                          }
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Affiliates Tab */}
      {subTab === 'affiliates' && (
        <div className="space-y-6">
          {showAffForm && (
            <form
              onSubmit={handleSaveAffiliate}
              className="bg-white border border-neutral-200 p-6 space-y-4"
            >
              <h3 className="font-display text-xl font-semibold">Add Affiliate Partner</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Partner Company Name"
                  value={aCompany}
                  onChange={(e) => setACompany(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Dispatch Contact Name"
                  value={aContact}
                  onChange={(e) => setAContact(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Partner Email"
                  value={aEmail}
                  onChange={(e) => setAEmail(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Partner Phone"
                  value={aPhone}
                  onChange={(e) => setAPhone(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Service Region"
                  value={aRegion}
                  onChange={(e) => setARegion(e.target.value)}
                  className="border border-neutral-300 px-3 py-2 text-sm"
                />
                <div>
                  <label className="block text-[11px] text-neutral-500">Revenue Share %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={aShare}
                    onChange={(e) => setAShare(Number(e.target.value))}
                    className="w-full border border-neutral-300 px-3 py-1.5 text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
                >
                  Save Partner
                </button>
                <button
                  type="button"
                  onClick={() => setShowAffForm(false)}
                  className="px-4 py-2 border border-neutral-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            {affiliates.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500">
                No affiliate transportation companies added yet. Add partner firms to farm out
                overflow bookings and track affiliate revenue splits.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Company</th>
                    <th className="py-3 px-4 font-semibold">Contact</th>
                    <th className="py-3 px-4 font-semibold">Region</th>
                    <th className="py-3 px-4 font-semibold text-right">Rev Share</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {affiliates.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 px-4 font-medium">{a.companyName}</td>
                      <td className="py-3 px-4 text-neutral-600">
                        {a.contactName} · {a.phone}
                      </td>
                      <td className="py-3 px-4 text-neutral-600">{a.serviceRegion}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular">
                        {a.revenueSharePercent}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void deleteDocAdmin('affiliates', a.id).then(onRefresh)
                          }
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// CALENDAR, NOTIFICATIONS, INBOX & REVIEWS PANEL
// ============================================================================
interface CalendarNotificationsPanelProps {
  bookings: BookingRequest[];
  notifications: NotificationLog[];
  messages: ContactMessage[];
  reviews: CustomerReview[];
  onRefresh: () => Promise<void>;
}

export function CalendarNotificationsPanel({
  bookings,
  notifications,
  messages,
  reviews,
  onRefresh,
}: CalendarNotificationsPanelProps) {
  const [subTab, setSubTab] = useState<'calendar' | 'notifications' | 'messages' | 'reviews'>(
    'calendar'
  );

  const upcomingBookings = bookings
    .filter((b) => b.status !== 'cancelled' && b.status !== 'rejected')
    .sort((a, b) => `${a.pickupDate} ${a.pickupTime}`.localeCompare(`${b.pickupDate} ${b.pickupTime}`));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1 bg-neutral-100 p-1 border border-neutral-200 w-fit">
        {(
          [
            { id: 'calendar', label: `Dispatch Calendar (${upcomingBookings.length})` },
            {
              id: 'notifications',
              label: `Alerts (${notifications.filter((n) => !n.read).length})`,
            },
            {
              id: 'messages',
              label: `Inquiries (${messages.filter((m) => m.status === 'new').length})`,
            },
            {
              id: 'reviews',
              label: `Reviews (${reviews.filter((r) => !r.approved).length} pending)`,
            },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
              subTab === t.id
                ? 'bg-[#0B0B0D] text-white'
                : 'text-neutral-600 hover:text-[#111216]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'calendar' && (
        <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
          {upcomingBookings.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No scheduled reservations on the dispatch calendar.
            </div>
          ) : (
            upcomingBookings.map((b) => (
              <div
                key={b.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-neutral-100 border border-neutral-200 px-3 py-2 text-center min-w-[92px]">
                    <span className="block font-mono-tabular text-xs font-semibold text-[#111216]">
                      {formatUSDate(b.pickupDate)}
                    </span>
                    <span className="block font-mono-tabular text-[11px] text-[#8C6D32]">
                      {formatUSTime(b.pickupTime)}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1">
                      <span className="font-mono-tabular text-[#111216] font-semibold">
                        {b.referenceCode}
                      </span>
                      <span>·</span>
                      <span>{BOOKING_STATUS_LABELS[b.status]}</span>
                      <span>·</span>
                      <span>{b.serviceType}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#111216]">{b.fullName}</p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      {b.pickupAddress} &rarr; {b.destinationAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={buildGoogleCalendarUrl(b)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-300 text-xs font-medium text-[#111216] hover:bg-neutral-50"
                  >
                    <CalendarIcon className="w-3.5 h-3.5 text-[#8C6D32]" />
                    <span>Google Calendar</span>
                    <ExternalLink className="w-3 h-3 text-neutral-400" />
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadBookingIcs(b)}
                    className="px-3 py-2 bg-[#0B0B0D] text-white text-xs font-medium hover:bg-neutral-800"
                  >
                    Export .ICS
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'notifications' && (
        <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No dispatch alerts logged yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 ${
                  n.read ? 'opacity-70' : 'bg-[#FAF8F2]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 mb-1">
                    <span className="uppercase font-semibold text-[#8C6D32]">
                      {n.eventType.replace('_', ' ')}
                    </span>
                    <span>·</span>
                    <span>{n.channel}</span>
                  </div>
                  <p className="text-sm font-medium text-[#111216]">{n.title}</p>
                  <p className="text-xs text-neutral-600 mt-0.5">{n.summary}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id).then(onRefresh)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-neutral-300 text-xs hover:bg-white shrink-0"
                  >
                    <Check className="w-3 h-3" />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'messages' && (
        <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
          {messages.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No contact inquiries yet.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <p className="text-xs text-[#8C6D32] font-medium mb-1">
                    {m.status.toUpperCase()} · {m.subject}
                  </p>
                  <p className="text-sm font-semibold text-[#111216]">
                    {m.fullName} ({m.email}
                    {m.phone ? ` · ${m.phone}` : ''})
                  </p>
                  <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{m.message}</p>
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  {m.status !== 'replied' && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateContactMessageStatus(m.id, 'replied').then(onRefresh)
                      }
                      className="px-3 py-1.5 border border-neutral-300 text-xs"
                    >
                      Mark Replied
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void deleteDocAdmin('contact_messages', m.id).then(onRefresh)
                    }
                    className="px-3 py-1.5 text-red-600 text-xs hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'reviews' && (
        <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
          {reviews.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No client reviews submitted yet.
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <p className="text-xs text-neutral-500 mb-1">
                    {r.approved ? 'Published' : 'Pending Approval'} · {r.serviceType} · {r.rating}/5
                  </p>
                  <p className="text-sm font-semibold text-[#111216]">
                    {r.clientName} {r.clientRole ? `— ${r.clientRole}` : ''}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1.5">&ldquo;{r.quote}&rdquo;</p>
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void updateReviewApproval(r.id, !r.approved).then(onRefresh)
                    }
                    className="px-3 py-1.5 bg-[#0B0B0D] text-white text-xs"
                  >
                    {r.approved ? 'Unpublish' : 'Approve & Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteDocAdmin('reviews', r.id).then(onRefresh)}
                    className="p-1.5 text-red-600"
                    aria-label="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SETTINGS & ADMIN ACCOUNTS PANEL
// ============================================================================
interface SettingsPanelProps {
  settings: CompanySettings;
  admins: AdminUser[];
  onRefresh: () => Promise<void>;
}

export function SettingsPanel({ settings, admins, onRefresh }: SettingsPanelProps) {
  const [form, setForm] = useState<CompanySettings>(settings);
  const [areasText, setAreasText] = useState((settings.serviceAreas ?? []).join(', '));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'super_admin' | 'dispatcher' | 'finance'>(
    'dispatcher'
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    try {
      await saveSettingsAdmin({
        ...form,
        serviceAreas: areasText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSavedMsg(true);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    await saveAdminUser({
      uid: newAdminUid.trim(),
      email: newAdminEmail.trim(),
      fullName: newAdminName.trim() || newAdminEmail.trim(),
      role: newAdminRole,
      active: true,
    });
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="bg-white border border-neutral-200 p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
          <h3 className="font-display text-2xl font-semibold text-[#111216]">
            Company, Dispatch &amp; Integration Settings
          </h3>
          {savedMsg && <span className="text-xs text-emerald-700 font-medium">Settings saved</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-neutral-600 mb-1">Company Name</label>
            <input
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600 mb-1">Dispatch Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600 mb-1">Dispatch Email</label>
            <input
              value={form.dispatchEmail}
              onChange={(e) => setForm({ ...form, dispatchEmail: e.target.value })}
              className="w-full border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600 mb-1">Operating Hours</label>
            <input
              value={form.operatingHours}
              onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
              className="w-full border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-neutral-600 mb-1">
            Service Areas (Comma Separated)
          </label>
          <textarea
            rows={2}
            value={areasText}
            onChange={(e) => setAreasText(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-neutral-600 mb-1">
            Chase Business Payment Instructions
          </label>
          <textarea
            rows={2}
            value={form.chasePaymentInstructions ?? ''}
            onChange={(e) => setForm({ ...form, chasePaymentInstructions: e.target.value })}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
          <div>
            <label className="block text-xs text-neutral-600 mb-1">
              Google Analytics 4 Measurement ID
            </label>
            <input
              value={form.ga4MeasurementId ?? ''}
              onChange={(e) => setForm({ ...form, ga4MeasurementId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-600 mb-1">Meta Pixel ID</label>
            <input
              value={form.metaPixelId ?? ''}
              onChange={(e) => setForm({ ...form, metaPixelId: e.target.value })}
              placeholder="123456789012345"
              className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(form.googleCalendarSyncEnabled)}
              onChange={(e) => setForm({ ...form, googleCalendarSyncEnabled: e.target.checked })}
            />
            <span>Google Calendar Export</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(form.emailNotificationsEnabled)}
              onChange={(e) => setForm({ ...form, emailNotificationsEnabled: e.target.checked })}
            />
            <span>Email Dispatch Alerts</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(form.smsNotificationsEnabled)}
              onChange={(e) => setForm({ ...form, smsNotificationsEnabled: e.target.checked })}
            />
            <span>SMS Alerts Ready</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={Boolean(form.whatsappNotificationsEnabled)}
              onChange={(e) =>
                setForm({ ...form, whatsappNotificationsEnabled: e.target.checked })
              }
            />
            <span>WhatsApp Business Ready</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
        >
          {saving ? 'Saving Settings...' : 'Save Configuration'}
        </button>
      </form>

      {/* Admin Accounts */}
      <div className="bg-white border border-neutral-200 p-6 space-y-5">
        <h3 className="font-display text-2xl font-semibold text-[#111216]">
          Administrator Access Control
        </h3>
        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            required
            placeholder="Firebase Auth UID"
            value={newAdminUid}
            onChange={(e) => setNewAdminUid(e.target.value)}
            className="border border-neutral-300 px-3 py-2 text-xs font-mono-tabular"
          />
          <input
            required
            type="email"
            placeholder="Admin Email"
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            className="border border-neutral-300 px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Full Name"
            value={newAdminName}
            onChange={(e) => setNewAdminName(e.target.value)}
            className="border border-neutral-300 px-3 py-2 text-xs"
          />
          <select
            value={newAdminRole}
            onChange={(e) =>
              setNewAdminRole(e.target.value as 'super_admin' | 'dispatcher' | 'finance')
            }
            className="border border-neutral-300 px-3 py-2 text-xs"
          >
            <option value="super_admin">Super Admin</option>
            <option value="dispatcher">Dispatcher</option>
            <option value="finance">Finance</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-[#0B0B0D] text-white text-xs font-semibold px-4 py-2"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Authorize</span>
          </button>
        </form>

        {admins.length > 0 && (
          <div className="border-t border-neutral-100 pt-4 space-y-2 text-xs">
            {admins.map((adm) => (
              <div key={adm.id} className="flex items-center justify-between py-1.5">
                <span>
                  <strong className="text-[#111216]">{adm.fullName}</strong> · {adm.email} ·{' '}
                  <span className="uppercase text-[#8C6D32]">{adm.role}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void deleteDocAdmin('admins', adm.id).then(onRefresh)}
                  className="text-red-600 hover:underline"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
