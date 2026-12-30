import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  cancelBooking,
  confirmBooking,
  getMyBookings,
} from '../api/bookingApi'
import BookingCard from '../components/bookings/BookingCard'
import PageState from '../components/common/PageState'
import Alert from '../components/common/Alert'
import { Button } from '../components/common/Button'
import { extractErrorMessage } from '../utils/errors'

const PAGE_SIZE = 10

const SORT_OPTIONS = [
  {
    value: 'bookingTime,desc',
    label: 'Booking time (newest first)',
  },
  {
    value: 'bookingTime,asc',
    label: 'Booking time (oldest first)',
  },
  {
    value: 'show.time,asc',
    label: 'Show time (earliest first)',
  },
  {
    value: 'show.time,desc',
    label: 'Show time (latest first)',
  },
  {
    value: 'price,asc',
    label: 'Price (low to high)',
  },
  {
    value: 'price,desc',
    label: 'Price (high to low)',
  },
]

export default function MyBookingsPage() {
  const location = useLocation()
  const [info] = useState(location.state?.message || '')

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

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getMyBookings({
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
  }, [page, sort])

  useEffect(() => {
    load()
  }, [load, refreshKey])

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
        payment (payment integration will be implemented shortly). You may
        not be able to cancel within two hours of showtime.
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

      <div className="movie-list-controls mt-lg">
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
          emptyText="Pick a movie and a show to reserve seats."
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