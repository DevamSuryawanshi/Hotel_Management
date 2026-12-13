import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, Trash2, UserCheck, Building2 } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useSystemEval } from '../context/SystemEvalContext';
import { adminApi } from '../services/adminApi';
import { formatINR } from '../services/dateUtils';

export function AdminDashboard() {
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [pendingManagers, setPendingManagers] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'hotel'|'room', hotelId, roomId?, label }
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    recordScreenVisit('/admin');
  }, [recordScreenVisit]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [pending, allHotels] = await Promise.all([
        adminApi.getPendingManagers(),
        adminApi.getAllHotelsModeration(),
      ]);
      setPendingManagers(pending);
      setHotels(allHotels);
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleApproveManager = async (userId) => {
    setBusyId(userId);
    try {
      const res = await adminApi.approveManager(userId);
      pushToast(`Promoted user to HOTEL_MANAGER (${res.roles.join(', ')})`, 'success');
      await loadAdminData();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleActivateHotel = async (hotelId) => {
    setBusyId(hotelId);
    try {
      const res = await adminApi.activateHotel(hotelId);
      pushToast(
        `${res.hotel.name} activated! Generated ${res.generatedRows} inventory rows for 365 days.`,
        'success'
      );
      await loadAdminData();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmedDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.roomId || confirmDelete.hotelId);
    try {
      if (confirmDelete.type === 'hotel') {
        await adminApi.deleteHotel(confirmDelete.hotelId);
        pushToast(`Deleted hotel "${confirmDelete.label}".`, 'info');
      } else {
        await adminApi.deleteRoom(confirmDelete.hotelId, confirmDelete.roomId);
        pushToast(`Deleted room "${confirmDelete.label}".`, 'info');
      }
      setConfirmDelete(null);
      await loadAdminData();
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
            Platform Governance
          </p>
          <h1 className="text-3xl font-serif font-semibold text-ink mt-1">
            Platform Admin Moderation Console
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-hairline bg-surface text-xs font-mono text-forest">
          <ShieldCheck className="w-4 h-4" />
          <span>ROLE: ADMIN</span>
        </div>
      </section>

      {/* Section 1: Pending Hotel Manager Approvals */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-forest" />
          <h2 className="text-xl font-serif font-semibold text-ink">
            Pending Hotel Manager Approvals ({pendingManagers.length})
          </h2>
        </div>

        <DataTable
          loading={loading}
          caption="Pending hotel manager role requests"
          rows={pendingManagers}
          emptyMessage="No pending HOTEL_MANAGER requests in queue."
          columns={[
            {
              key: 'name',
              header: 'Applicant',
              render: (u) => (
                <div>
                  <p className="font-semibold text-ink">{u.name}</p>
                  <p className="text-xs text-slate-muted">{u.email}</p>
                </div>
              ),
            },
            { key: 'city', header: 'City' },
            {
              key: 'phone',
              header: 'Phone',
              render: (u) => <span className="font-mono text-xs">{u.phone}</span>,
            },
            {
              key: 'roles',
              header: 'Current Claims',
              render: (u) => (
                <div className="flex flex-wrap gap-1">
                  {u.roles.map((r) => (
                    <StatusBadge key={r} status={r} />
                  ))}
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Decision',
              align: 'right',
              render: (u) => (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() => handleApproveManager(u.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-forest text-white text-xs font-semibold hover:bg-forest-light disabled:opacity-50 transition-ui"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve as HOTEL_MANAGER
                </button>
              ),
            },
          ]}
        />
      </section>

      {/* Section 2: Hotel Moderation & 365-Day Inventory Activation */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-forest" />
          <h2 className="text-xl font-serif font-semibold text-ink">
            Platform Hotel Catalog &amp; Room Moderation ({hotels.length})
          </h2>
        </div>

        <DataTable
          loading={loading}
          caption="Platform hotels moderation"
          rows={hotels}
          columns={[
            {
              key: 'name',
              header: 'Property',
              render: (h) => (
                <div>
                  <p className="font-serif font-semibold text-base text-ink">{h.name}</p>
                  <p className="text-xs text-slate-muted">
                    {h.city} · Owner: {h.ownerName}
                  </p>
                </div>
              ),
            },
            {
              key: 'rooms',
              header: 'Rooms & Tariffs',
              render: (h) => (
                <div className="space-y-1">
                  {h.rooms.length === 0 ? (
                    <span className="text-xs text-rose-700">No rooms configured</span>
                  ) : (
                    h.rooms.map((r) => (
                      <div key={r.id} className="flex items-center gap-2 text-xs">
                        <span className="text-ink">{r.type}</span>
                        <span className="font-mono text-slate-muted">
                          ({formatINR(r.basePrice)} · {r.totalCount}u)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'room',
                              hotelId: h.id,
                              roomId: r.id,
                              label: `${r.type} (${h.name})`,
                            })
                          }
                          aria-label={`Delete room ${r.type}`}
                          className="text-slate-muted hover:text-rose-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ),
            },
            {
              key: 'inventoryRowsCount',
              header: 'Inventory Rows',
              render: (h) => (
                <span className="font-mono text-xs">{h.inventoryRowsCount}</span>
              ),
            },
            {
              key: 'active',
              header: 'Status',
              render: (h) => <StatusBadge status={h.active ? 'ACTIVE' : 'INACTIVE'} />,
            },
            {
              key: 'actions',
              header: 'Moderation Actions',
              align: 'right',
              render: (h) => (
                <div className="inline-flex flex-wrap justify-end gap-2">
                  {!h.active && (
                    <button
                      type="button"
                      disabled={busyId === h.id}
                      onClick={() => handleActivateHotel(h.id)}
                      className="px-3 py-1.5 rounded bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-hover disabled:opacity-50 transition-ui"
                    >
                      Activate (Generate 365d Inventory)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        type: 'hotel',
                        hotelId: h.id,
                        label: h.name,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-rose-300 text-rose-800 text-xs font-medium hover:bg-rose-50 transition-ui"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* Confirmation Dialog */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Permanent Deletion"
        subtitle="This moderation action removes the entity from the catalog."
      >
        {confirmDelete && (
          <div className="space-y-4">
            <p className="text-sm text-slate-muted">
              Are you sure you want to delete{' '}
              <strong className="text-ink">{confirmDelete.label}</strong>?
              {confirmDelete.type === 'hotel' &&
                ' Associated rooms, inventory rows, and precomputed min-price records will also be purged.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded border border-hairline text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmedDelete}
                className="px-4 py-2 rounded bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-50"
              >
                {busyId ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
