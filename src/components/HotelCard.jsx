import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Star } from 'lucide-react';
import { formatINR } from '../services/dateUtils';

export function HotelCard({ hotel, searchParams }) {
  const [imgFailed, setImgFailed] = useState(false);

  const query = new URLSearchParams({
    checkInDate: searchParams.checkInDate,
    checkOutDate: searchParams.checkOutDate,
    roomsCount: String(searchParams.roomsCount || 1),
  }).toString();

  return (
    <article className="card-surface overflow-hidden flex flex-col sm:flex-row hover:border-forest/50 transition-ui group">
      <div className="sm:w-64 md:w-72 h-52 sm:h-auto shrink-0 relative hotel-photo-fallback overflow-hidden">
        {!imgFailed && hotel.photos?.[0] ? (
          <img
            src={hotel.photos[0]}
            alt={`${hotel.name} in ${hotel.city}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-ui"
          />
        ) : (
          <div className="w-full h-full flex flex-col justify-end p-4 text-white">
            <span className="text-[11px] uppercase tracking-widest opacity-80">
              {hotel.city}
            </span>
            <span className="font-serif text-lg font-semibold">{hotel.name}</span>
          </div>
        )}
        <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-surface/95 border border-hairline text-[11px] font-mono font-semibold text-forest">
          {hotel.starCategory}★ Heritage
        </span>
      </div>

      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-muted">
                <MapPin className="w-3.5 h-3.5 text-terracotta" />
                {hotel.city} · {hotel.address}
              </p>
              <h3 className="text-xl font-serif font-semibold text-ink mt-1">
                <Link
                  to={`/hotels/${hotel.id}?${query}`}
                  className="hover:text-forest transition-ui"
                >
                  {hotel.name}
                </Link>
              </h3>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-hairline bg-alabaster shrink-0">
              <Star className="w-3.5 h-3.5 text-terracotta fill-terracotta" />
              <span className="font-mono text-xs font-semibold text-ink">
                {Number(hotel.rating || 0).toFixed(1)}
              </span>
              <span className="text-[11px] text-slate-muted">
                ({hotel.reviewCount})
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-muted leading-relaxed line-clamp-2">
            {hotel.description}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {hotel.amenities.slice(0, 4).map((amenity) => (
              <span
                key={amenity}
                className="px-2 py-0.5 rounded bg-alabaster border border-hairline text-[11px] text-slate-muted"
              >
                {amenity}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-hairline flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-muted font-medium">
              Avg. Nightly Rate ({hotel.nightsCount} night{hotel.nightsCount > 1 ? 's' : ''})
            </p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="font-mono text-xl font-semibold text-ink">
                {formatINR(hotel.avgNightlyPrice)}
              </span>
              <span className="text-xs text-slate-muted">/ night + GST</span>
            </div>
          </div>

          <Link
            to={`/hotels/${hotel.id}?${query}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-forest text-white text-sm font-medium hover:bg-forest-light transition-ui"
          >
            <span>View Rooms & Pricing</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
