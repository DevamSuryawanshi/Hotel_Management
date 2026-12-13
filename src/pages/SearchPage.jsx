import React, { useCallback, useEffect, useState } from 'react';
import { Database, Zap, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { FilterPanel } from '../components/FilterPanel';
import { HotelCard } from '../components/HotelCard';
import { SearchForm } from '../components/SearchForm';
import { useBookingDraft } from '../context/BookingDraftContext';
import { useSystemEval } from '../context/SystemEvalContext';
import { hotelApi } from '../services/hotelApi';

export function SearchPage() {
  const { searchFilters, updateSearchFilters, resetSearchFilters } = useBookingDraft();
  const { pushToast, recordScreenVisit } = useSystemEval();

  const [results, setResults] = useState({
    items: [],
    totalItems: 0,
    page: 1,
    totalPages: 1,
    searchPath: 'FAST_PATH_MIN_PRICE',
    daysUntilCheckIn: 2,
    nightsCount: 2,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    recordScreenVisit('/search');
  }, [recordScreenVisit]);

  const executeSearch = useCallback(async (params) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await hotelApi.searchHotels(params);
      setResults(data);
    } catch (err) {
      setErrorMsg(err.message);
      pushToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    executeSearch(searchFilters);
  }, [searchFilters, executeSearch]);

  const handleTestInvalidFilter = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await hotelApi.searchHotels({
        ...searchFilters,
        guestCountUnsupported: 4,
      });
    } catch (err) {
      setErrorMsg(err.message);
      pushToast('Strict filter validation verified (HTTP 400).', 'info');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Editorial Header */}
      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">
          Curated Indian Hospitality · Direct Inventory
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-ink tracking-tight">
          Architectural Stays Across Pune, Mumbai, Jaipur, Goa &amp; Udaipur
        </h1>
        <p className="text-sm text-slate-muted max-w-2xl">
          Live dynamic room tariffs with transparent occupancy, urgency, and seasonal multipliers.
        </p>
      </section>

      {/* Search Bar */}
      <SearchForm
        filters={searchFilters}
        onSubmit={(patch) => updateSearchFilters(patch)}
        loading={loading}
      />

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-900"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Search Validation Error</p>
            <p className="text-xs font-mono">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Results Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <FilterPanel
            filters={searchFilters}
            onChange={(patch) => updateSearchFilters(patch)}
            onReset={() => {
              resetSearchFilters();
              pushToast('Search filters reset to defaults.', 'info');
            }}
            onTestInvalidFilter={handleTestInvalidFilter}
          />
        </div>

        <div className="lg:col-span-9 space-y-4">
          {/* Architectural Search Path Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg border border-hairline bg-surface text-xs">
            <div className="font-medium text-ink">
              {loading ? (
                <span>Querying availability...</span>
              ) : (
                <span>
                  Showing <strong className="font-mono">{results.items.length}</strong> of{' '}
                  <strong className="font-mono">{results.totalItems}</strong> available properties
                </span>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-hairline bg-alabaster font-mono text-[11px] text-forest">
              {results.searchPath === 'FAST_PATH_MIN_PRICE' ? (
                <>
                  <Zap className="w-3.5 h-3.5 text-terracotta" />
                  <span>
                    &lt; 90 days fast path (<code className="font-semibold">hotel_min_price</code> · +{results.daysUntilCheckIn}d)
                  </span>
                </>
              ) : (
                <>
                  <Database className="w-3.5 h-3.5 text-forest" />
                  <span>
                    &gt;= 90 days full inventory path (<code className="font-semibold">inventory</code> scan · +{results.daysUntilCheckIn}d)
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Hotel List / Skeletons */}
          {loading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading hotels">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card-surface p-4 flex flex-col sm:flex-row gap-4">
                  <div className="sm:w-64 h-44 rounded skeleton-box shrink-0" />
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 w-1/3 rounded skeleton-box" />
                    <div className="h-6 w-2/3 rounded skeleton-box" />
                    <div className="h-4 w-full rounded skeleton-box" />
                    <div className="h-8 w-1/2 rounded skeleton-box mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : results.items.length === 0 ? (
            <div className="card-surface p-10 text-center space-y-3">
              <h2 className="text-xl font-serif font-semibold text-ink">
                No matching properties found
              </h2>
              <p className="text-sm text-slate-muted max-w-md mx-auto">
                Try clearing your exact rating or price bounds, or select a different city.
              </p>
              <button
                type="button"
                onClick={resetSearchFilters}
                className="px-4 py-2 rounded bg-forest text-white text-sm font-medium hover:bg-forest-light transition-ui"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {results.items.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  searchParams={searchFilters}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && results.totalPages > 1 && (
            <nav
              aria-label="Search results pagination"
              className="flex items-center justify-between pt-2"
            >
              <button
                type="button"
                disabled={results.page <= 1}
                onClick={() => updateSearchFilters({ page: results.page - 1 })}
                className="inline-flex items-center gap-1 px-3 py-2 rounded border border-hairline bg-surface text-xs font-medium text-ink disabled:opacity-40 hover:bg-alabaster transition-ui"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="font-mono text-xs text-slate-muted">
                Page {results.page} of {results.totalPages}
              </span>
              <button
                type="button"
                disabled={results.page >= results.totalPages}
                onClick={() => updateSearchFilters({ page: results.page + 1 })}
                className="inline-flex items-center gap-1 px-3 py-2 rounded border border-hairline bg-surface text-xs font-medium text-ink disabled:opacity-40 hover:bg-alabaster transition-ui"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
