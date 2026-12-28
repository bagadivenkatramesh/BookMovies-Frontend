import { useEffect, useMemo, useState } from 'react'
import { getAllMovies } from '../../api/movieApi'
import { getTheatersByLocation } from '../../api/theaterApi'
import {
  createShow,
  deleteShow,
  searchShows,
  updateShow,
} from '../../api/showApi'
import { Button } from '../../components/common/Button'
import Alert from '../../components/common/Alert'
import PageState from '../../components/common/PageState'
import { extractErrorMessage } from '../../utils/errors'
import {
  formatDateTime,
  formatPrice,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '../../utils/formatters'
import { uniqueById } from '../../utils/collections'

const EMPTY_FORM = {
  time: '',
  price: '',
  movieId: '',
  theaterId: '',
}

const EMPTY_FILTERS = {
  keyword: '',
  movieId: '',
  theaterId: '',
  location: '',
  genre: '',
  language: '',
  fromTime: '',
  toTime: '',
  minPrice: '',
  maxPrice: '',
}

const PAGE_SIZE = 10

const SORT_OPTIONS = [
  { value: 'time,asc', label: 'Show time (earliest first)' },
  { value: 'time,desc', label: 'Show time (latest first)' },
  { value: 'price,asc', label: 'Price (low to high)' },
  { value: 'price,desc', label: 'Price (high to low)' },
  { value: 'movie.name,asc', label: 'Movie name (A–Z)' },
  { value: 'movie.name,desc', label: 'Movie name (Z–A)' },
  { value: 'theater.name,asc', label: 'Theater name (A–Z)' },
  { value: 'theater.name,desc', label: 'Theater name (Z–A)' },
]

export default function AdminShowsPage() {
  const [shows, setShows] = useState([])
  const [movies, setMovies] = useState([])
  const [theaters, setTheaters] = useState([])

  const [locationQuery, setLocationQuery] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [sort, setSort] = useState('time,asc')

  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const theaterOptions = useMemo(
    () => uniqueById(theaters),
    [theaters]
  )

  // Load movies for the create/edit form.
  useEffect(() => {
    let cancelled = false

    async function loadMovies() {
      try {
        const movieList = await getAllMovies()

        if (!cancelled) {
          setMovies(movieList)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.displayMessage || extractErrorMessage(err))
        }
      }
    }

    loadMovies()

    return () => {
      cancelled = true
    }
  }, [])

  // Fetch shows whenever pagination, applied filters, sorting,
  // or the refresh key changes.
  useEffect(() => {
    let cancelled = false

    async function loadShows() {
      setLoading(true)
      setError('')

      try {
        const data = await searchShows({
          ...appliedFilters,
          page,
          size: PAGE_SIZE,
          sort,
        })

        if (cancelled) return

        setShows(data.content)
        setTotalPages(data.totalPages)
        setTotalElements(data.totalElements)
        setPage(data.number)

        // Collect theater details from the current page for the form dropdown.
        const pageTheaters = data.content.map((show) => ({
          id: show.theaterId,
          name: show.theaterName,
          location: show.theaterLocation,
          screenType: show.screenType,
          seatCapacity: show.seatCapacity,
        }))

        setTheaters((current) =>
          uniqueById([...current, ...pageTheaters])
        )
      } catch (err) {
        if (!cancelled) {
          setError(err.displayMessage || extractErrorMessage(err))
          setShows([])
          setTotalPages(0)
          setTotalElements(0)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadShows()

    return () => {
      cancelled = true
    }
  }, [page, appliedFilters, sort, refreshKey])

  async function loadTheatersByLocation(event) {
    event.preventDefault()

    const query = locationQuery.trim()

    if (!query) {
      setFormError('Enter a location.')
      return
    }

    try {
      const found = await getTheatersByLocation(query)

      setTheaters((current) =>
        uniqueById([...current, ...found])
      )

      setFormError(
        found.length ? '' : 'No theaters matched that location.'
      )
    } catch (err) {
      setFormError(err.displayMessage || extractErrorMessage(err))
    }
  }

  function handleFilterChange(event) {
    const { name, value } = event.target

    setFilters((current) => ({
      ...current,
      [name]: value,
    }))
  }

  function applyFilters(event) {
    event.preventDefault()

    setPage(0)
    setAppliedFilters({ ...filters })
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setPage(0)
  }

  function handleSortChange(event) {
    setSort(event.target.value)
    setPage(0)
  }

  function validate() {
    const next = {}

    if (!form.movieId) {
      next.movieId = 'Select a movie.'
    }

    if (!form.theaterId) {
      next.theaterId = 'Select a theater.'
    }

    if (!form.time) {
      next.time = 'Show date and time are required.'
    }

    const price = Number(form.price)

    if (!Number.isFinite(price) || price <= 0) {
      next.price = 'Enter a valid price greater than zero.'
    }

    setFieldErrors(next)

    return Object.keys(next).length === 0
  }

  function payload() {
    return {
      time: fromDateTimeLocalValue(form.time),
      price: Number(form.price),
      movieId: Number(form.movieId),
      theaterId: Number(form.theaterId),
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setFormError('')
    setSuccess('')

    if (!validate()) return

    setSaving(true)

    try {
      if (editingId) {
        await updateShow(editingId, payload())
        setSuccess('Show updated.')
      } else {
        await createShow(payload())
        setSuccess('Show created.')
      }

      setForm(EMPTY_FORM)
      setEditingId(null)
      setFieldErrors({})

      // Refresh the current paginated result.
      setRefreshKey((current) => current + 1)
    } catch (err) {
      setFormError(err.displayMessage || extractErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function startEdit(show) {
    setEditingId(show.id)

    setForm({
      time: toDateTimeLocalValue(show.time),
      price: show.price ?? '',
      movieId: String(show.movieId),
      theaterId: String(show.theaterId),
    })

    const theater = {
      id: show.theaterId,
      name: show.theaterName,
      location: show.theaterLocation,
      screenType: show.screenType,
      seatCapacity: show.seatCapacity,
    }

    setTheaters((current) =>
      uniqueById([...current, theater])
    )

    setFieldErrors({})
    setFormError('')
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError('')
  }

  async function handleDelete(show) {
    if (
      !window.confirm(
        'Delete this show? The backend will refuse if it already has bookings.'
      )
    ) {
      return
    }

    setFormError('')
    setSuccess('')

    try {
      await deleteShow(show.id)
      setSuccess('Show deleted successfully.')

      // Refresh the current page. If the deleted show was the only
      // item on the last page, move back one page.
      if (shows.length === 1 && page > 0) {
        setPage((current) => current - 1)
      } else {
        setRefreshKey((current) => current + 1)
      }
    } catch (err) {
      setFormError(err.displayMessage || extractErrorMessage(err))
    }
  }

  function changePage(newPage) {
    if (newPage < 0 || newPage >= totalPages || loading) {
      return
    }

    setPage(newPage)
  }

  return (
    <div>
      <p className="kicker">Admin</p>
      <h1 className="page-title">Shows</h1>

      <Alert type="error">{formError}</Alert>
      <Alert type="success">{success}</Alert>

      {/* Load theaters for the create/edit form */}
      <form className="filters" onSubmit={loadTheatersByLocation}>
        <div className="field" style={{ gridColumn: '1 / span 3' }}>
          <label htmlFor="show-location">
            Load theaters by location
          </label>

          <input
            id="show-location"
            className="input"
            value={locationQuery}
            onChange={(event) => setLocationQuery(event.target.value)}
            placeholder="Enter a location to load theaters in the dropdown"
          />
        </div>

        <div className="field" style={{ justifyContent: 'end' }}>
          <label>&nbsp;</label>

          <Button type="submit" variant="secondary">
            Load theaters
          </Button>
        </div>
      </form>

      {/* Create / Edit show form */}
      <form
        className="panel padded form-grid"
        style={{ marginBottom: '24px' }}
        onSubmit={handleSubmit}
      >
        <div className="field">
          <label htmlFor="show-movie">Movie</label>

          <select
            id="show-movie"
            className="select"
            value={form.movieId}
            onChange={(event) =>
              setForm({ ...form, movieId: event.target.value })
            }
          >
            <option value="">Select movie</option>

            {movies.map((movie) => (
              <option key={movie.id} value={movie.id}>
                {movie.name}
              </option>
            ))}
          </select>

          {fieldErrors.movieId ? (
            <span className="field-error">{fieldErrors.movieId}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="show-theater">Theater</label>

          <select
            id="show-theater"
            className="select"
            value={form.theaterId}
            onChange={(event) =>
              setForm({ ...form, theaterId: event.target.value })
            }
          >
            <option value="">Select theater</option>

            {theaterOptions.map((theater) => (
              <option key={theater.id} value={theater.id}>
                {theater.name} · {theater.location}
              </option>
            ))}
          </select>

          {fieldErrors.theaterId ? (
            <span className="field-error">{fieldErrors.theaterId}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="show-time">Date and time</label>

          <input
            id="show-time"
            className="input"
            type="datetime-local"
            value={form.time}
            onChange={(event) =>
              setForm({ ...form, time: event.target.value })
            }
          />

          {fieldErrors.time ? (
            <span className="field-error">{fieldErrors.time}</span>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="show-price">Price (₹)</label>

          <input
            id="show-price"
            className="input"
            type="number"
            min="0"
            step="1"
            value={form.price}
            onChange={(event) =>
              setForm({ ...form, price: event.target.value })
            }
          />

          {fieldErrors.price ? (
            <span className="field-error">{fieldErrors.price}</span>
          ) : null}
        </div>

        <div className="btn-row full">
          <Button type="submit" disabled={saving}>
            {saving
              ? 'Saving…'
              : editingId
                ? 'Update show'
                : 'Create show'}
          </Button>

          {editingId ? (
            <Button
              variant="secondary"
              type="button"
              onClick={cancelEdit}
            >
              Cancel edit
            </Button>
          ) : null}
        </div>
      </form>

      {/* Search and filter controls */}
      <form className="filters" onSubmit={applyFilters}>
        <div className="field">
          <label htmlFor="show-keyword">Search</label>

          <input
            id="show-keyword"
            className="input"
            name="keyword"
            value={filters.keyword}
            onChange={handleFilterChange}
            placeholder="Movie or theater name"
          />
        </div>

        <div className="field">
          <label htmlFor="filter-movie">Movie</label>

          <select
            id="filter-movie"
            className="select"
            name="movieId"
            value={filters.movieId}
            onChange={handleFilterChange}
          >
            <option value="">All movies</option>

            {movies.map((movie) => (
              <option key={movie.id} value={movie.id}>
                {movie.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-theater">Theater</label>

          <select
            id="filter-theater"
            className="select"
            name="theaterId"
            value={filters.theaterId}
            onChange={handleFilterChange}
          >
            <option value="">All theaters</option>

            {theaterOptions.map((theater) => (
              <option key={theater.id} value={theater.id}>
                {theater.name} · {theater.location}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-location">Location</label>

          <input
            id="filter-location"
            className="input"
            name="location"
            value={filters.location}
            onChange={handleFilterChange}
            placeholder="City or area"
          />
        </div>

        <div className="field">
          <label htmlFor="filter-genre">Genre</label>

          <input
            id="filter-genre"
            className="input"
            name="genre"
            value={filters.genre}
            onChange={handleFilterChange}
            placeholder="e.g. Action"
          />
        </div>

        <div className="field">
          <label htmlFor="filter-language">Language</label>

          <input
            id="filter-language"
            className="input"
            name="language"
            value={filters.language}
            onChange={handleFilterChange}
            placeholder="e.g. English"
          />
        </div>

        <div className="field">
          <label htmlFor="filter-from">From</label>

          <input
            id="filter-from"
            className="input"
            type="datetime-local"
            name="fromTime"
            value={filters.fromTime}
            onChange={handleFilterChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filter-to">To</label>

          <input
            id="filter-to"
            className="input"
            type="datetime-local"
            name="toTime"
            value={filters.toTime}
            onChange={handleFilterChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filter-min-price">Minimum price (₹)</label>

          <input
            id="filter-min-price"
            className="input"
            type="number"
            min="0"
            name="minPrice"
            value={filters.minPrice}
            onChange={handleFilterChange}
          />
        </div>

        <div className="field">
          <label htmlFor="filter-max-price">Maximum price (₹)</label>

          <input
            id="filter-max-price"
            className="input"
            type="number"
            min="0"
            name="maxPrice"
            value={filters.maxPrice}
            onChange={handleFilterChange}
          />
        </div>

        
        <div className="filter-actions">
          <Button type="submit">
            Apply filters
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={resetFilters}
          >
            Reset
          </Button>
        </div>

      </form>

      {/* Sorting and result count */}
      <div className="movie-list-controls">
        <p className="movie-count">
          {totalElements} shows found
        </p>

        <div className="movie-control">
          <label htmlFor="show-sort">Sort by</label>

          <select
            id="show-sort"
            className="select"
            value={sort}
            onChange={handleSortChange}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Paginated shows table */}
      <PageState
        loading={loading}
        error={error}
        onRetry={() => setRefreshKey((current) => current + 1)}
        empty={!shows.length}
        emptyTitle="No shows found"
        emptyText="Try changing your search or filter criteria."
      >
        <div className="table-wrap panel">
          <table>
            <thead>
              <tr>
                <th>Movie</th>
                <th>Theater</th>
                <th>Time</th>
                <th>Price</th>
                <th />
              </tr>
            </thead>

            <tbody>
              {shows.map((show) => (
                <tr key={show.id}>
                  <td>{show.movieName || '—'}</td>

                  <td>
                    {show.theaterName || '—'}
                    <div className="dim">{show.theaterLocation}</div>
                  </td>

                  <td>{formatDateTime(show.time)}</td>

                  <td>{formatPrice(show.price)}</td>

                  <td>
                    <div className="btn-row">
                      <Button
                        variant="secondary"
                        onClick={() => startEdit(show)}
                      >
                        Edit
                      </Button>

                      <Button
                        variant="danger"
                        onClick={() => handleDelete(show)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageState>

      {totalPages > 1 && !loading && !error ? (
        <div className="pagination">
          <button
            className="btn btn-secondary"
            type="button"
            disabled={page === 0}
            onClick={() => changePage(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {page + 1} of {totalPages}
          </span>

          <button
            className="btn btn-secondary"
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => changePage(page + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  )
}