import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  cancelBooking,
  confirmBooking,
  searchMyBookings,
} from '../api/bookingApi'
import BookingCard from '../components/bookings/BookingCard'
import PageState from '../components/common/PageState'
import Alert from '../components/common/Alert'
import { Button } from '../components/common/Button'
import { extractErrorMessage } from '../utils/errors'

const PAGE_SIZE = 10

const EMPTY_FILTERS = {
  status: '',
  keyword: '',
  movieId: '',
  theaterId: '',
  location: '',
  bookingFrom: '',
  bookingTo: '',
  showFrom: '',
  showTo: '',
  minPrice: '',
  maxPrice: '',
}

const SORT_OPTIONS = [
  { value: 'bookingTime,desc', label: 'Booking time (newest first)' },
  { value: 'bookingTime,asc', label: 'Booking time (oldest first)' },
  { value: 'show.time,asc', label: 'Show time (earliest first)' },
  { value: 'show.time,desc', label: 'Show time (latest first)' },
  { value: 'price,asc', label: 'Price (low to high)' },
  { value: 'price,desc', label: 'Price (high to low)' },
  { value: 'id,desc', label: 'Booking ID (newest first)' },
  { value: 'id,asc', label: 'Booking ID (oldest first)' },
]

export default function MyBookingsPage() {
  const location = useLocation()
  const [info] = useState(location.state?.message || '')

  const [bookings, setBookings] = useState([])
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS })
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_FILTERS,
  })

  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [sort, setSort] = useState('bookingTime,desc')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await searchMyBookings({
        ...appliedFilters,
        page,
        size: PAGE_SIZE,
        sort,
      })

      setBookings(data.content || [])
      setTotalPages(data.totalPages || 0)
      setTotalElements(data.totalElements || 0)

      if (data.number !== page) {
        setPage(data.number)
      }
    } catch (err) {
      setError(err.displayMessage || extractErrorMessage(err))
      setBookings([])
      setTotalPages(0)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }, [appliedFilters, page, sort])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  function updateFilter(event) {
    const { name, value } = event.target

    setFilters((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function applyFilters(event) {
    event.preventDefault()
    setAppliedFilters({ ...filters })
    setPage(0)
  }

  function resetFilters() {
    setFilters({ ...EMPTY_FILTERS })
    setAppliedFilters({ ...EMPTY_FILTERS })
    setPage(0)
    setSort('bookingTime,desc')
  }

  async function handleCancel(booking) {
    setActionError('')
    setBusyId(booking.id)

    try {
      await cancelBooking(booking.id)
      setRefreshKey((current) => current + 1)
    } catch (err) {
      setActionError(err.displayMessage || extractErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirm(booking) {
    setActionError('')
    setBusyId(booking.id)

    try {
      await confirmBooking(booking.id)
      setRefreshKey((current) => current + 1)
    } catch (err) {
      setActionError(err.displayMessage || extractErrorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="container">
      <p className="kicker">Your tickets</p>
      <h1 className="page-title">My Bookings</h1>

      <p className="lede">
        Review your tickets here. Confirming a booking does not take
        payment (this will be implemented shortly). You may not be able
        to cancel within two hours of showtime.
      </p>

      {info ? (
        <div className="mt-lg">
          <Alert type="success">{info}</Alert>
        </div>
      ) : null}

      {actionError ? (
        <div className="mt-lg">
          <Alert type="error">{actionError}</Alert>
        </div>
      ) : null}

      <form className="panel padded mt-lg" onSubmit={applyFilters}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="my-booking-status">Booking status</label>
            <select
              id="my-booking-status"
              className="select"
              name="status"
              value={filters.status}
              onChange={updateFilter}
            >
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="my-booking-keyword">
              Search movie / theater / location
            </label>
            <input
              id="my-booking-keyword"
              className="input"
              name="keyword"
              value={filters.keyword}
              onChange={updateFilter}
              placeholder="Enter a name or location"
            />
          </div>

          <div className="field">
            <label htmlFor="my-booking-movie-id">Movie ID</label>
            <input
              id="my-booking-movie-id"
              className="input"
              type="number"
              min="1"
              name="movieId"
              value={filters.movieId}
              onChange={updateFilter}
              placeholder="Movie ID"
            />
          </div>

          <div className="field">
            <label htmlFor="my-booking-theater-id">Theater ID</label>
            <input
              id="my-booking-theater-id"
              className="input"
              type="number"
              min="1"
              name="theaterId"
              value={filters.theaterId}
              onChange={updateFilter}
              placeholder="Theater ID"
            />
          </div>

          <div className="field">
            <label htmlFor="my-booking-location">Location</label>
            <input
              id="my-booking-location"
              className="input"
              name="location"
              value={filters.location}
              onChange={updateFilter}
              placeholder="City / location"
            />
          </div>

          <div className="field">
            <label htmlFor="my-booking-from">Booked from</label>
            <input
              id="my-booking-from"
              className="input"
              type="datetime-local"
              name="bookingFrom"
              value={filters.bookingFrom}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="my-booking-to">Booked until</label>
            <input
              id="my-booking-to"
              className="input"
              type="datetime-local"
              name="bookingTo"
              value={filters.bookingTo}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="my-show-from">Show from</label>
            <input
              id="my-show-from"
              className="input"
              type="datetime-local"
              name="showFrom"
              value={filters.showFrom}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="my-show-to">Show until</label>
            <input
              id="my-show-to"
              className="input"
              type="datetime-local"
              name="showTo"
              value={filters.showTo}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="my-min-price">Minimum price</label>
            <input
              id="my-min-price"
              className="input"
              type="number"
              min="0"
              step="0.01"
              name="minPrice"
              value={filters.minPrice}
              onChange={updateFilter}
              placeholder="Minimum"
            />
          </div>

          <div className="field">
            <label htmlFor="my-max-price">Maximum price</label>
            <input
              id="my-max-price"
              className="input"
              type="number"
              min="0"
              step="0.01"
              name="maxPrice"
              value={filters.maxPrice}
              onChange={updateFilter}
              placeholder="Maximum"
            />
          </div>

          <div className="filter-actions">
            <Button type="submit">Apply filters</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={resetFilters}
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      <div className="movie-list-controls">
        <p className="movie-count">
          {totalElements} booking{totalElements === 1 ? '' : 's'} found
        </p>

        <div className="movie-control">
          <label htmlFor="my-booking-sort">Sort by</label>
          <select
            id="my-booking-sort"
            className="select"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value)
              setPage(0)
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-lg">
        <PageState
          loading={loading}
          error={error}
          onRetry={load}
          empty={!bookings.length}
          emptyTitle="No bookings found"
          emptyText="Pick a movie and a show to reserve seats, or change your filters."
        >
          <div className="booking-list">
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onCancel={
                  booking.bookingStatus === 'CANCELLED'
                    ? undefined
                    : handleCancel
                }
                onConfirm={
                  booking.bookingStatus === 'PENDING'
                    ? handleConfirm
                    : undefined
                }
                canceling={busyId === booking.id}
                confirming={busyId === booking.id}
              />
            ))}
          </div>
        </PageState>
      </div>

      {!loading && !error && totalPages > 1 ? (
        <div className="pagination">
          <Button
            variant="secondary"
            disabled={page === 0}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>

          <span>
            Page {page + 1} of {totalPages}
          </span>

          <Button
            variant="secondary"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  )
}