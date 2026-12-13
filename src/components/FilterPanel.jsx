import React from 'react';
import { RotateCcw, SlidersHorizontal, AlertTriangle } from 'lucide-react';

const EXACT_RATINGS = ['ALL', '4.9', '4.8', '4.7', '4.6', '4.5', '4.4', '4.3'];

export function FilterPanel({
  filters,
  onChange,
  onReset,
  onTestInvalidFilter,
}) {
  return (
    <aside
      aria-label="Filter and sort hotels"
      className="card-surface p-5 space-y-5 h-fit"
    >
      <div className="flex items-center justify-between border-b border-hairline pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-forest" />
          <h2 className="text-base font-serif font-semibold text-ink">
            Refine Results
          </h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:text-terracotta-hover transition-ui"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Sort Order */}
      <div>
        <label
          htmlFor="filter-sort"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
        >
          Sort by Average Price
        </label>
        <select
          id="filter-sort"
          value={filters.sortDir}
          onChange={(e) => onChange({ sortDir: e.target.value })}
          className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm text-ink"
        >
          <option value="ASC">Price: Low to High (ASC)</option>
          <option value="DESC">Price: High to Low (DESC)</option>
        </select>
      </div>

      {/* Star Category */}
      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-2">
          Star Category
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {['ALL', '5', '4', '3'].map((star) => {
            const active = String(filters.starCategory) === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange({ starCategory: star })}
                className={`py-1.5 px-2 rounded text-xs font-medium border transition-ui ${
                  active
                    ? 'bg-forest text-white border-forest'
                    : 'bg-surface text-ink border-hairline hover:bg-alabaster'
                }`}
              >
                {star === 'ALL' ? 'All Stars' : `${star} Star`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Exact Guest Rating */}
      <div>
        <label
          htmlFor="filter-exact-rating"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-muted mb-1.5"
        >
          Exact Guest Rating
        </label>
        <select
          id="filter-exact-rating"
          value={filters.exactRating}
          onChange={(e) => onChange({ exactRating: e.target.value })}
          className="w-full rounded border border-hairline bg-alabaster/50 px-3 py-2 text-sm font-mono text-ink"
        >
          {EXACT_RATINGS.map((r) => (
            <option key={r} value={r}>
              {r === 'ALL' ? 'Any verified rating' : `Exact ${r} / 5.0`}
            </option>
          ))}
        </select>
      </div>

      {/* Min / Max INR Price */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-muted">
          Nightly Price Range (INR)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="text-[11px] text-slate-muted">
              Min (₹)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              step={500}
              placeholder="e.g. 5000"
              value={filters.minPrice}
              onChange={(e) => onChange({ minPrice: e.target.value })}
              className="mt-1 w-full rounded border border-hairline bg-alabaster/50 px-2.5 py-1.5 text-sm font-mono text-ink"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="text-[11px] text-slate-muted">
              Max (₹)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step={500}
              placeholder="e.g. 25000"
              value={filters.maxPrice}
              onChange={(e) => onChange({ maxPrice: e.target.value })}
              className="mt-1 w-full rounded border border-hairline bg-alabaster/50 px-2.5 py-1.5 text-sm font-mono text-ink"
            />
          </div>
        </div>
      </div>

      {/* HCI Rule 3 Diagnostic: Test strict HTTP 400 filter validation */}
      {onTestInvalidFilter && (
        <div className="pt-3 border-t border-hairline">
          <button
            type="button"
            onClick={onTestInvalidFilter}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-hairline bg-alabaster text-xs font-medium text-slate-muted hover:text-ink hover:border-terracotta transition-ui"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-terracotta" />
            Test Unknown Filter (HTTP 400)
          </button>
        </div>
      )}
    </aside>
  );
}
