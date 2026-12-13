import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CalendarDays, IndianRupee, Plus, BedDouble, Edit3, BarChart3 } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useSystemEval } from '../context/SystemEvalContext';
import { addDaysISO, formatDisplayDate, formatINR, todayISO } from '../services/dateUtils';
import { managerApi } from '../services/managerApi';

const TABS = [
  { id: 'hotels', label: 'My Hotels', icon: Building2 },
  { id: 'rooms', label: 'Room Types', icon: BedDouble },
  { id: 'inventory', label: 'Day-Wise Inventory Calendar', icon: CalendarDays },
  { id: 'reports', label: 'Bookings & Revenue Report', icon: BarChart3 },
];

export function ManagerDashboard() {
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [activeTab, setActiveTab] = useState('hotels');
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [inventoryRows, setInventoryRows] = useState([]);
  const [invStartDate, setInvStartDate] = useState(todayISO());
  const [bookings, setBookings] = useState([]);
  const [reportStart, setReportStart] = useState(addDaysISO(todayISO(), -30));
  const [reportEnd, setReportEnd] = useState(addDaysISO(todayISO(), 60));
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Create Hotel Modal
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [hotelForm, setHotelForm] = useState({
    name: '',
    city: 'Pune',
    address: '',
    starCategory: 4,
    contactEmail: '',
    contactPhone: '+91 20 6600 1200',
    description: '',
  });

  // Room Add/Edit Modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    type: '',
    basePrice: 7500,
    totalCount: 6,
    capacity: 2,
    amenitiesText: 'King Bed, High-Speed Wi-Fi, Breakfast Included',
  });

  useEffect(() => {
    recordScreenVisit('/manager');
  }, [recordScreenVisit]);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    try {
      const list = await managerApi.getMyHotels();
      setHotels(list);
      if (list.length > 0 && !list.some((h) => h.id === selectedHotelId)) {
        setSelectedHotelId(list[0].id);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedHotelId, pushToast]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  const loadHotelScopedData = useCallback(async (hotelId) => {
    if (!hotelId) return;
    try {
      const [roomRes, bkgRes] = await Promise.all([
        managerApi.getHotelRooms(hotelId),
        managerApi.getHotelBookings(hotelId),
      ]);
      setRooms(roomRes.rooms);
      setBookings(bkgRes);
      if (roomRes.rooms.length > 0) {
        setSelectedRoomId((prev) =>
          roomRes.rooms.some((r) => r.id === prev) ? prev : roomRes.rooms[0].id
        );
      } else {
        setSelectedRoomId('');
        setInventoryRows([]);
      }
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    if (selectedHotelId) {
      loadHotelScopedData(selectedHotelId);
    }
  }, [selectedHotelId, loadHotelScopedData]);

  const loadInventory = useCallback(async () => {
    if (!selectedRoomId) {
      setInventoryRows([]);
      return;
    }
    try {
      const res = await managerApi.getRoomInventory(selectedRoomId, {
        startDate: invStartDate,
        days: 14,
      });
      setInventoryRows(res.rows);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [selectedRoomId, invStartDate, pushToast]);

  useEffect(() => {
    if (activeTab === 'inventory' && selectedRoomId) {
      loadInventory();
    }
  }, [activeTab, selectedRoomId, invStartDate, loadInventory]);

  const handleGenerateReport = useCallback(async () => {
    if (!selectedHotelId) return;
    try {
      const rep = await managerApi.getRevenueReport(selectedHotelId, {
        startDate: reportStart,
        endDate: reportEnd,
      });
      setReportData(rep);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  }, [selectedHotelId, reportStart, reportEnd, pushToast]);

  useEffect(() => {
    if (activeTab === 'reports' && selectedHotelId) {
      handleGenerateReport();
    }
  }, [activeTab, selectedHotelId, handleGenerateReport]);

  const handleCreateHotel = async (e) => {
    e.preventDefault();
    try {
      const created = await managerApi.createHotel(hotelForm);
      pushToast(
        `"${created.name}" created as INACTIVE (Pending Admin Approval).`,
        'success'
      );
      setHotelModalOpen(false);
      setHotelForm({
        name: '',
        city: 'Pune',
        address: '',
        starCategory: 4,
        contactEmail: '',
        contactPhone: '+91 20 6600 1200',
        description: '',
      });
      await loadHotels();
      setSelectedHotelId(created.id);
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const openRoomModal = (room = null) => {
    setEditingRoom(room);
    if (room) {
      setRoomForm({
        type: room.type,
        basePrice: room.basePrice,
        totalCount: room.totalCount,
        capacity: room.capacity,
        amenitiesText: room.amenities.join(', '),
      });
    } else {
      setRoomForm({
        type: '',
        basePrice: 7500,
        totalCount: 6,
        capacity: 2,
        amenitiesText: 'King Bed, High-Speed Wi-Fi, Breakfast Included',
      });
    }
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    const amenities = roomForm.amenitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      if (editingRoom) {
        await managerApi.updateRoom(selectedHotelId, editingRoom.id, {
          ...roomForm,
          amenities,
        });
        pushToast('Room updated and future inventory recalculated.', 'success');
      } else {
        await managerApi.addRoom(selectedHotelId, {
          ...roomForm,
          amenities,
        });
        pushToast('New room type added.', 'success');
      }
      setRoomModalOpen(false);
      await loadHotelScopedData(selectedHotelId);
      await loadHotels();
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const handleUpdateInvDay = async (date, patch) => {
    try {
      const updated = await managerApi.updateInventoryDay(selectedRoomId, date, patch);
      setInventoryRows((prev) =>
        prev.map((r) => (r.date === date ? updated : r))
      );
      pushToast(`Updated ${date} inventory.`, 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const selectedHotel = hotels.find((h) => h.id === selectedHotelId);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Hotel Manager Portal
          </p>
          <h1 className="text-3xl font-serif font-semibold text-ink mt-1">
            Property, Inventory &amp; Revenue Operations
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {hotels.length > 0 && (
            <div>
              <label htmlFor="mgr-hotel-select" className="sr-only">
                Active Hotel
              </label>
              <select
                id="mgr-hotel-select"
                value={selectedHotelId}
                onChange={(e) => setSelectedHotelId(e.target.value)}
                className="rounded border border-hairline bg-surface px-3 py-2 text-sm font-medium text-ink"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city}) — {h.active ? 'ACTIVE' : 'INACTIVE'}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setHotelModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-hover transition-ui"
          >
            <Plus className="w-4 h-4" />
            Create New Hotel
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="border-b border-hairline flex flex-wrap gap-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-ui ${
                active
                  ? 'border-terracotta text-ink font-semibold'
                  : 'border-transparent text-slate-muted hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: My Hotels */}
      {activeTab === 'hotels' && (
        <DataTable
          loading={loading}
          caption="Manager owned hotels"
          rows={hotels}
          columns={[
            {
              key: 'name',
              header: 'Hotel Property',
              render: (row) => (
                <div>
                  <p className="font-serif font-semibold text-base text-ink">{row.name}</p>
                  <p className="text-xs text-slate-muted">{row.address}</p>
                </div>
              ),
            },
            { key: 'city', header: 'City' },
            {
              key: 'starCategory',
              header: 'Category',
              render: (row) => <span className="font-mono text-xs">{row.starCategory}★</span>,
            },
            {
              key: 'rating',
              header: 'Rating',
              render: (row) => (
                <span className="font-mono text-xs">
                  {Number(row.rating).toFixed(1)} ({row.reviewCount})
                </span>
              ),
            },
            {
              key: 'roomsCount',
              header: 'Room Types',
              render: (row) => <span className="font-mono text-xs">{row.roomsCount}</span>,
            },
            {
              key: 'active',
              header: 'Status',
              render: (row) => (
                <StatusBadge status={row.active ? 'ACTIVE' : 'INACTIVE'} />
              ),
            },
            {
              key: 'actions',
              header: 'Manage',
              align: 'right',
              render: (row) => (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHotelId(row.id);
                    setActiveTab('rooms');
                  }}
                  className="px-3 py-1 rounded border border-hairline text-xs font-medium text-forest hover:bg-alabaster"
                >
                  Rooms &amp; Rates
                </button>
              ),
            },
          ]}
        />
      )}

      {/* Tab 2: Room Types */}
      {activeTab === 'rooms' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif font-semibold text-ink">
                Room Types — {selectedHotel?.name}
              </h2>
              <p className="text-xs text-slate-muted">
                Updating Base Price or Total Count automatically propagates to future inventory rows.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRoomModal(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-ui"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Room Type
            </button>
          </div>

          <DataTable
            caption="Hotel room types"
            rows={rooms}
            emptyMessage="No room types added yet. Add a room type before Admin activation."
            columns={[
              {
                key: 'type',
                header: 'Room Type',
                render: (r) => (
                  <div>
                    <p className="font-semibold text-ink">{r.type}</p>
                    <p className="text-xs text-slate-muted">{r.amenities.join(' · ')}</p>
                  </div>
                ),
              },
              {
                key: 'basePrice',
                header: 'Base Price',
                render: (r) => (
                  <span className="font-mono font-semibold">{formatINR(r.basePrice)}</span>
                ),
              },
              {
                key: 'totalCount',
                header: 'Total Units',
                render: (r) => <span className="font-mono">{r.totalCount}</span>,
              },
              {
                key: 'capacity',
                header: 'Capacity',
                render: (r) => <span className="font-mono">{r.capacity} guests</span>,
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (r) => (
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => openRoomModal(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline text-xs text-ink hover:bg-alabaster"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(r.id);
                        setActiveTab('inventory');
                      }}
                      className="px-2.5 py-1 rounded border border-forest text-xs text-forest hover:bg-forest hover:text-white transition-ui"
                    >
                      Calendar
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </section>
      )}

      {/* Tab 3: Day-Wise Inventory Calendar */}
      {activeTab === 'inventory' && (
        <section className="space-y-4">
          <div className="card-surface p-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="inv-room-select" className="block text-xs font-medium text-slate-muted mb-1">
                  Room Type
                </label>
                <select
                  id="inv-room-select"
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="rounded border border-hairline bg-alabaster px-3 py-2 text-sm text-ink"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.type} (Base {formatINR(r.basePrice)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="inv-start-date" className="block text-xs font-medium text-slate-muted mb-1">
                  14-Day Window Starting
                </label>
                <input
                  id="inv-start-date"
                  type="date"
                  value={invStartDate}
                  onChange={(e) => setInvStartDate(e.target.value)}
                  className="rounded border border-hairline bg-alabaster px-3 py-2 text-sm font-mono text-ink"
                />
              </div>
            </div>

            {selectedHotel && !selectedHotel.active && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                Hotel is INACTIVE. Inventory rows will be generated once Admin activates this property.
              </p>
            )}
          </div>

          <DataTable
            caption="Day-wise room inventory calendar"
            rows={inventoryRows}
            emptyMessage={
              selectedHotel?.active
                ? 'No inventory rows in selected date window.'
                : 'Inventory pending Admin activation for this hotel.'
            }
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (row) => (
                  <div>
                    <span className="font-mono text-xs font-semibold text-ink">
                      {formatDisplayDate(row.date)}
                    </span>
                    {row.pricing?.isHoliday && (
                      <span className="ml-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                        HOLIDAY ×1.5
                      </span>
                    )}
                  </div>
                ),
              },
              {
                key: 'counts',
                header: 'Total / Booked / Reserved / Avail',
                render: (row) => (
                  <span className="font-mono text-xs">
                    {row.totalCount} / {row.bookedCount} / {row.reservedCount} /{' '}
                    <strong className={row.available === 0 ? 'text-rose-700' : 'text-emerald-800'}>
                      {row.available}
                    </strong>
                  </span>
                ),
              },
              {
                key: 'price',
                header: 'Dynamic Price',
                render: (row) => (
                  <div>
                    <span className="font-mono font-semibold text-ink">
                      {formatINR(row.price)}
                    </span>
                    <span className="block font-mono text-[10px] text-slate-muted">
                      s={row.surgeFactor} · o={row.pricing?.o_d} · u={row.pricing?.u_d} · h={row.pricing?.h_d}
                    </span>
                  </div>
                ),
              },
              {
                key: 'surgeFactor',
                header: 'Surge Factor (s_d)',
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.75}
                      max={2.0}
                      step={0.05}
                      aria-label={`Surge factor for ${row.date}`}
                      value={row.surgeFactor}
                      onChange={(e) =>
                        handleUpdateInvDay(row.date, {
                          surgeFactor: Number(e.target.value),
                        })
                      }
                      className="w-24 accent-terracotta"
                    />
                    <span className="font-mono text-xs w-10">
                      ×{Number(row.surgeFactor).toFixed(2)}
                    </span>
                  </div>
                ),
              },
              {
                key: 'closed',
                header: 'Status Toggle',
                align: 'right',
                render: (row) => (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!row.closed}
                    onClick={() =>
                      handleUpdateInvDay(row.date, { closed: !row.closed })
                    }
                    className={`px-3 py-1 rounded text-xs font-mono font-semibold border transition-ui ${
                      row.closed
                        ? 'bg-rose-50 text-rose-900 border-rose-200'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    }`}
                  >
                    {row.closed ? 'CLOSED' : 'OPEN'}
                  </button>
                ),
              },
            ]}
          />
        </section>
      )}

      {/* Tab 4: Bookings & Revenue Report */}
      {activeTab === 'reports' && (
        <section className="space-y-6">
          {/* Date-Range Revenue Generator */}
          <div className="card-surface p-5 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-serif font-semibold text-ink">
                  Date-Range Revenue Report — {selectedHotel?.name}
                </h2>
                <p className="text-xs text-slate-muted">
                  Aggregates confirmed bookings by check-in window.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label htmlFor="rep-start" className="block text-[11px] text-slate-muted mb-1">
                    From
                  </label>
                  <input
                    id="rep-start"
                    type="date"
                    value={reportStart}
                    onChange={(e) => setReportStart(e.target.value)}
                    className="rounded border border-hairline bg-alabaster px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="rep-end" className="block text-[11px] text-slate-muted mb-1">
                    To
                  </label>
                  <input
                    id="rep-end"
                    type="date"
                    value={reportEnd}
                    onChange={(e) => setReportEnd(e.target.value)}
                    className="rounded border border-hairline bg-alabaster px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateReport}
                  className="px-4 py-2 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light transition-ui"
                >
                  Run Report
                </button>
              </div>
            </div>

            {reportData && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded border border-hairline bg-alabaster">
                  <p className="text-xs text-slate-muted uppercase tracking-wider">
                    Confirmed Bookings
                  </p>
                  <p className="font-mono text-2xl font-bold text-ink mt-1">
                    {reportData.confirmedCount}
                  </p>
                </div>
                <div className="p-4 rounded border border-hairline bg-alabaster">
                  <p className="text-xs text-slate-muted uppercase tracking-wider">
                    Total Revenue (INR)
                  </p>
                  <p className="font-mono text-2xl font-bold text-forest mt-1 flex items-center gap-1">
                    <IndianRupee className="w-5 h-5" />
                    {Number(reportData.totalRevenue).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-4 rounded border border-hairline bg-alabaster">
                  <p className="text-xs text-slate-muted uppercase tracking-wider">
                    Average Booking Value
                  </p>
                  <p className="font-mono text-2xl font-bold text-terracotta mt-1">
                    {formatINR(reportData.avgBookingValue)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* All Bookings Ledger */}
          <div className="space-y-3">
            <h3 className="text-lg font-serif font-semibold text-ink">
              Hotel Booking Ledger ({bookings.length})
            </h3>
            <DataTable
              caption="Hotel booking ledger"
              rows={bookings}
              emptyMessage="No bookings recorded for this hotel yet."
              columns={[
                {
                  key: 'id',
                  header: 'Booking ID',
                  render: (b) => (
                    <span className="font-mono text-xs font-semibold text-forest">
                      {b.id}
                    </span>
                  ),
                },
                {
                  key: 'bookedByName',
                  header: 'Guest',
                  render: (b) => (
                    <div>
                      <p className="font-medium text-ink">{b.bookedByName}</p>
                      <p className="text-[11px] text-slate-muted">{b.bookedByEmail}</p>
                    </div>
                  ),
                },
                { key: 'roomType', header: 'Room Type' },
                {
                  key: 'dates',
                  header: 'Stay Window',
                  render: (b) => (
                    <span className="font-mono text-xs">
                      {formatDisplayDate(b.checkInDate)} → {formatDisplayDate(b.checkOutDate)}
                    </span>
                  ),
                },
                {
                  key: 'amount',
                  header: 'Amount',
                  render: (b) => (
                    <span className="font-mono font-semibold">{formatINR(b.amount)}</span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (b) => <StatusBadge status={b.status} />,
                },
              ]}
            />
          </div>
        </section>
      )}

      {/* Create Hotel Modal */}
      <Modal
        open={hotelModalOpen}
        onClose={() => setHotelModalOpen(false)}
        title="Register New Hotel Property"
        subtitle="New properties start INACTIVE (0.0★) until approved & activated by Platform Admin."
      >
        <form onSubmit={handleCreateHotel} className="space-y-3.5">
          <div>
            <label htmlFor="new-hotel-name" className="block text-xs font-medium text-slate-muted mb-1">
              Hotel Name
            </label>
            <input
              id="new-hotel-name"
              type="text"
              required
              value={hotelForm.name}
              onChange={(e) => setHotelForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Konkan Laterite House"
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-hotel-city" className="block text-xs font-medium text-slate-muted mb-1">
                City
              </label>
              <select
                id="new-hotel-city"
                value={hotelForm.city}
                onChange={(e) => setHotelForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full rounded border border-hairline px-3 py-2 text-sm"
              >
                <option value="Pune">Pune</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Jaipur">Jaipur</option>
                <option value="Goa">Goa</option>
                <option value="Udaipur">Udaipur</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-hotel-stars" className="block text-xs font-medium text-slate-muted mb-1">
                Star Category
              </label>
              <select
                id="new-hotel-stars"
                value={hotelForm.starCategory}
                onChange={(e) =>
                  setHotelForm((f) => ({ ...f, starCategory: Number(e.target.value) }))
                }
                className="w-full rounded border border-hairline px-3 py-2 text-sm"
              >
                <option value={5}>5 Star</option>
                <option value={4}>4 Star</option>
                <option value={3}>3 Star</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="new-hotel-address" className="block text-xs font-medium text-slate-muted mb-1">
              Full Address
            </label>
            <input
              id="new-hotel-address"
              type="text"
              required
              value={hotelForm.address}
              onChange={(e) => setHotelForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-hotel-desc" className="block text-xs font-medium text-slate-muted mb-1">
              Architectural Description
            </label>
            <textarea
              id="new-hotel-desc"
              rows={2}
              value={hotelForm.description}
              onChange={(e) => setHotelForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHotelModalOpen(false)}
              className="px-4 py-2 rounded border border-hairline text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover"
            >
              Create Property
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Room Modal */}
      <Modal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoom ? `Edit Room — ${editingRoom.type}` : 'Add Room Type'}
        subtitle="Base price & unit counts propagate to future inventory."
      >
        <form onSubmit={handleSaveRoom} className="space-y-3.5">
          <div>
            <label htmlFor="room-type-input" className="block text-xs font-medium text-slate-muted mb-1">
              Room Type Title
            </label>
            <input
              id="room-type-input"
              type="text"
              required
              value={roomForm.type}
              onChange={(e) => setRoomForm((f) => ({ ...f, type: e.target.value }))}
              placeholder="e.g. Verandah Courtyard Suite"
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="room-price-input" className="block text-xs font-medium text-slate-muted mb-1">
                Base Price (₹)
              </label>
              <input
                id="room-price-input"
                type="number"
                min={1000}
                step={100}
                required
                value={roomForm.basePrice}
                onChange={(e) =>
                  setRoomForm((f) => ({ ...f, basePrice: Number(e.target.value) }))
                }
                className="w-full rounded border border-hairline px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="room-count-input" className="block text-xs font-medium text-slate-muted mb-1">
                Total Units
              </label>
              <input
                id="room-count-input"
                type="number"
                min={1}
                max={100}
                required
                value={roomForm.totalCount}
                onChange={(e) =>
                  setRoomForm((f) => ({ ...f, totalCount: Number(e.target.value) }))
                }
                className="w-full rounded border border-hairline px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label htmlFor="room-cap-input" className="block text-xs font-medium text-slate-muted mb-1">
                Capacity
              </label>
              <input
                id="room-cap-input"
                type="number"
                min={1}
                max={10}
                required
                value={roomForm.capacity}
                onChange={(e) =>
                  setRoomForm((f) => ({ ...f, capacity: Number(e.target.value) }))
                }
                className="w-full rounded border border-hairline px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <div>
            <label htmlFor="room-amen-input" className="block text-xs font-medium text-slate-muted mb-1">
              Amenities (comma separated)
            </label>
            <input
              id="room-amen-input"
              type="text"
              value={roomForm.amenitiesText}
              onChange={(e) => setRoomForm((f) => ({ ...f, amenitiesText: e.target.value }))}
              className="w-full rounded border border-hairline px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRoomModalOpen(false)}
              className="px-4 py-2 rounded border border-hairline text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light"
            >
              {editingRoom ? 'Save & Propagate' : 'Create Room Type'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
