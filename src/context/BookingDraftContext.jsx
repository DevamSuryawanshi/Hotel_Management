import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { addDaysISO, todayISO } from '../services/dateUtils';

const BookingDraftContext = createContext(null);

export function getInitialSearchFilters() {
  const today = todayISO();
  return {
    city: 'ALL',
    checkInDate: addDaysISO(today, 2),
    checkOutDate: addDaysISO(today, 4),
    roomsCount: 1,
    starCategory: 'ALL',
    exactRating: 'ALL',
    minPrice: '',
    maxPrice: '',
    sortDir: 'ASC',
    page: 1,
    size: 6,
  };
}

export function BookingDraftProvider({ children }) {
  const [searchFilters, setSearchFilters] = useState(() => getInitialSearchFilters());
  const [activeDraftGuests, setActiveDraftGuests] = useState({});

  const updateSearchFilters = useCallback((patch) => {
    setSearchFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const resetSearchFilters = useCallback(() => {
    setSearchFilters(getInitialSearchFilters());
  }, []);

  const saveDraftGuestsForBooking = useCallback((bookingId, guests) => {
    setActiveDraftGuests((prev) => ({ ...prev, [bookingId]: guests }));
  }, []);

  const value = useMemo(
    () => ({
      searchFilters,
      updateSearchFilters,
      resetSearchFilters,
      activeDraftGuests,
      saveDraftGuestsForBooking,
    }),
    [searchFilters, updateSearchFilters, resetSearchFilters, activeDraftGuests, saveDraftGuestsForBooking]
  );

  return (
    <BookingDraftContext.Provider value={value}>
      {children}
    </BookingDraftContext.Provider>
  );
}

export function useBookingDraft() {
  const ctx = useContext(BookingDraftContext);
  if (!ctx) throw new Error('useBookingDraft must be used inside BookingDraftProvider');
  return ctx;
}
