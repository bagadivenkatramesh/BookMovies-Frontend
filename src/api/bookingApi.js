import { apiClient } from './apiClient'
import { asArray } from '../utils/collections'

export async function createBooking({ numberOfSeats, seatNumbers, showId }) {
  const { data } = await apiClient.post('/api/booking/create_booking', {
    numberOfSeats,
    seatNumbers,
    showId,
  })
  return data
}

export async function getMyBookings({
  page = 0,
  size = 10,
  sort = 'bookingTime,desc',
} = {}) {
  const { data } = await apiClient.get('/api/booking/my_bookings', {
    params: { page, size, sort },
  })

  return data
}

export async function searchMyBookings(filters = {}) {
  const { data } = await apiClient.get('/api/booking/my_bookings/search', {
    params: buildSearchParams(filters),
  })
  return data
}

export async function getBookingsForShow(showId) {
  const { data } = await apiClient.get(
    `/api/booking/get_bookings_for_show/${showId}`
  )
  return asArray(data)
}

export async function confirmBooking(bookingId) {
  const { data } = await apiClient.put(
    `/api/booking/confirm_booking/${bookingId}`
  )
  return data
}

export async function cancelBooking(bookingId) {
  const { data } = await apiClient.put(
    `/api/booking/cancel_booking/${bookingId}`
  )
  return data
}

export async function getBookingsByStatus(bookingStatus) {
  const { data } = await apiClient.get(
    `/api/booking/get_bookings_by_status/${bookingStatus}`
  )
  return asArray(data)
}

export async function searchAdminBookings(filters = {}) {
  const { data } = await apiClient.get('/api/booking/admin/bookings?page=0&size=10&sort=bookingTime,desc', {
    params: buildSearchParams(filters),
  })
  return data
}

function buildSearchParams(filters) {
  const params = {}

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      params[key] = value
    }
  })

  return params
}