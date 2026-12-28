import { useCallback, useEffect, useState } from 'react'
import {
  cancelBooking,
  confirmBooking,
  searchAdminBookings,
} from '../../api/bookingApi'
import BookingCard from '../../components/bookings/BookingCard'
import PageState from '../../components/common/PageState'
import Alert from '../../components/common/Alert'
import { Button } from '../../components/common/Button'
import { extractErrorMessage } from '../../utils/errors'

const STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED']
const PAGE_SIZE = 10

const EMPTY_FILTERS = {
  showId: '',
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

function toApiDate(value) {
  return value ? value : undefined
}

export default function AdminBookingsPage() {
  const [status, setStatus] = useState('PENDING')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState({
    ...EMPTY_FILTERS,
  })

  const [bookings, setBookings] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [sort, setSort] = useState('bookingTime,desc')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const loadBookings = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await searchAdminBookings({
        ...appliedFilters,
        showId: appliedFilters.showId.trim() || undefined,
        status: status || undefined,
        bookingFrom: toApiDate(appliedFilters.bookingFrom),
        bookingTo: toApiDate(appliedFilters.bookingTo),
        showFrom: toApiDate(appliedFilters.showFrom),
        showTo: toApiDate(appliedFilters.showTo),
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
  }, [appliedFilters, page, sort, status])

  useEffect(() => {
    loadBookings()
  }, [loadBookings, refreshKey])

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

  function changeStatus(nextStatus) {
    setStatus(nextStatus)
    setPage(0)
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
    <div>
      <p className="kicker">Admin</p>
      <h1 className="page-title">Bookings</h1>

      <p className="lede">
        Manage bookings by status or search for a particular show.
        Confirmation is a placeholder and does not process payment.
      </p>

      {actionError ? (
        <div className="mt-lg">
          <Alert type="error">{actionError}</Alert>
        </div>
      ) : null}

      <div className="btn-row mt-lg">
        {STATUSES.map((item) => (
          <Button
            key={item}
            variant={status === item ? 'primary' : 'secondary'}
            onClick={() => changeStatus(item)}
          >
            {item}
          </Button>
        ))}
      </div>

      <form className="panel padded mt-lg" onSubmit={applyFilters}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="booking-keyword">
              Search movie / theater / location
            </label>
            <input
              id="booking-keyword"
              className="input"
              name="keyword"
              value={filters.keyword}
              onChange={updateFilter}
              placeholder="Enter a name or location"
            />
          </div>

          <div className="field">
            <label htmlFor="booking-show-id">Show ID</label>
            <input
              id="booking-show-id"
              className="input"
              type="number"
              min="1"
              name="showId"
              value={filters.showId}
              onChange={updateFilter}
              placeholder="Show ID"
            />
          </div>

          <div className="field">
            <label htmlFor="booking-movie-id">Movie ID</label>
            <input
              id="booking-movie-id"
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
            <label htmlFor="booking-theater-id">Theater ID</label>
            <input
              id="booking-theater-id"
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
            <label htmlFor="booking-location">Location</label>
            <input
              id="booking-location"
              className="input"
              name="location"
              value={filters.location}
              onChange={updateFilter}
              placeholder="City / location"
            />
          </div>

          <div className="field">
            <label htmlFor="booking-from">Booked from</label>
            <input
              id="booking-from"
              className="input"
              type="datetime-local"
              name="bookingFrom"
              value={filters.bookingFrom}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="booking-to">Booked until</label>
            <input
              id="booking-to"
              className="input"
              type="datetime-local"
              name="bookingTo"
              value={filters.bookingTo}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="show-from">Show from</label>
            <input
              id="show-from"
              className="input"
              type="datetime-local"
              name="showFrom"
              value={filters.showFrom}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="show-to">Show until</label>
            <input
              id="show-to"
              className="input"
              type="datetime-local"
              name="showTo"
              value={filters.showTo}
              onChange={updateFilter}
            />
          </div>

          <div className="field">
            <label htmlFor="booking-min-price">Minimum price</label>
            <input
              id="booking-min-price"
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
            <label htmlFor="booking-max-price">Maximum price</label>
            <input
              id="booking-max-price"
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
          <label htmlFor="booking-sort">Sort by</label>
          <select
            id="booking-sort"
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

      <PageState
        loading={loading}
        error={error}
        onRetry={loadBookings}
        empty={!bookings.length}
        emptyTitle="No bookings found"
        emptyText="Try changing the status or search filters."
      >
        <div className="booking-list">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              showUser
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