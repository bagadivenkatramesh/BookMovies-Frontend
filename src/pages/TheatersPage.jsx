import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchTheaters } from '../api/theaterApi'
import { getShowsByTheater } from '../api/showApi'
import PageState from '../components/common/PageState'
import AuthRequired from '../components/common/AuthRequired'
import ShowList from '../components/shows/ShowList'
import { extractErrorMessage } from '../utils/errors'

const LOCATIONS = [
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Mumbai',
  'Thiruvananthapuram',
]

const PAGE_SIZE = 10

export default function TheatersPage() {
  const [location, setLocation] = useState('')
  const [name, setName] = useState('')

  const [appliedLocation, setAppliedLocation] = useState('')
  const [appliedName, setAppliedName] = useState('')

  const [theaters, setTheaters] = useState([])
  const [selectedTheater, setSelectedTheater] = useState(null)
  const [shows, setShows] = useState([])

  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [loading, setLoading] = useState(false)
  const [showsLoading, setShowsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showError, setShowError] = useState('')
  const [searched, setSearched] = useState(false)

  async function fetchTheaters(locationQuery, nameQuery, pageNumber) {
    setLoading(true)
    setError('')
    setSearched(true)

    try {
      const data = await searchTheaters({
        location: locationQuery,
        name: nameQuery,
        page: pageNumber,
        size: PAGE_SIZE,
      })

      setTheaters(data.content)
      setTotalPages(data.totalPages)
      setTotalElements(data.totalElements)
      setPage(data.number)
    } catch (err) {
      setError(err.displayMessage || extractErrorMessage(err))
      setTheaters([])
      setTotalPages(0)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }

  // Automatically fetch theaters whenever the selected city changes.
  function handleLocationChange(event) {
    const selectedLocation = event.target.value

    setLocation(selectedLocation)
    setName('')
    setAppliedName('')
    setSelectedTheater(null)
    setShows([])
    setShowError('')
    setPage(0)

    if (!selectedLocation) {
      setTheaters([])
      setTotalPages(0)
      setTotalElements(0)
      setSearched(false)
      setError('')
      return
    }

    setAppliedLocation(selectedLocation)
    fetchTheaters(selectedLocation, '', 0)
  }

  // Search by theater name within the currently selected city.
  async function search(event) {
    event?.preventDefault()

    const locationQuery = location.trim()
    const nameQuery = name.trim()

    if (!locationQuery) {
      setError('Select a location to search theaters.')
      return
    }

    setAppliedLocation(locationQuery)
    setAppliedName(nameQuery)

    setPage(0)
    setSelectedTheater(null)
    setShows([])
    setShowError('')

    await fetchTheaters(locationQuery, nameQuery, 0)
  }

  function changePage(newPage) {
    if (newPage < 0 || newPage >= totalPages || loading) {
      return
    }

    fetchTheaters(appliedLocation, appliedName, newPage)
  }

  useEffect(() => {
    if (!selectedTheater) {
      return undefined
    }

    let cancelled = false

    async function loadShows() {
      setShowsLoading(true)
      setShowError('')

      try {
        const data = await getShowsByTheater(selectedTheater.id)

        if (!cancelled) {
          setShows(data)
        }
      } catch (err) {
        if (!cancelled) {
          setShowError(err.displayMessage || extractErrorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setShowsLoading(false)
        }
      }
    }

    loadShows()

    return () => {
      cancelled = true
    }
  }, [selectedTheater])

  return (
    <div className="container">
      <p className="kicker">Venues</p>
      <h1 className="page-title">Find theaters</h1>
      <p className="lede">
        Search by city or theater name, then pick a venue to view its showtimes.
      </p>

      <AuthRequired
        title="Sign in to find theaters"
        text="Sign in to search by location and browse theaters and showtimes."
      >
        <form className="filters mt-lg" onSubmit={search}>
          <div className="field full" style={{ gridColumn: '1 / span 3' }}>
            <label htmlFor="location">Location</label>
            <select
              id="location"
              className="select"
              value={location}
              onChange={handleLocationChange}
            >
              <option value="">Select a city</option>
              {LOCATIONS.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="field full" style={{ gridColumn: '1 / span 3' }}>
            <label htmlFor="theaterName">Theater name</label>
            <input
              id="theaterName"
              className="input"
              type="text"
              placeholder="Search theater name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="field" style={{ justifyContent: 'end' }}>
            <label>&nbsp;</label>
            <button className="btn" type="submit">
              Search
            </button>
          </div>
        </form>

        {searched && !loading && !error && theaters.length > 0 ? (
          <p className="movie-count">
            Showing {theaters.length} of {totalElements} theaters
          </p>
        ) : null}

        <PageState
          loading={loading}
          error={error}
          onRetry={() => fetchTheaters(appliedLocation, appliedName, page)}
          empty={searched && !theaters.length}
          emptyTitle="No theaters found"
          emptyText="Try another city or theater name."
        >
          <div className="card-grid">
            {theaters.map((theater) => (
              <article key={theater.id} className="theater-card">
                <h3>{theater.name}</h3>
                <p className="meta">{theater.location}</p>

                <div className="chip-row">
                  <span className="chip">
                    {theater.screenType || 'Screen TBA'}
                  </span>
                  <span className="chip gold">
                    {theater.seatCapacity || 0} seats
                  </span>
                </div>

                <button
                  className="btn"
                  type="button"
                  onClick={() => setSelectedTheater(theater)}
                >
                  View shows
                </button>
              </article>
            ))}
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

        {selectedTheater ? (
          <section className="mt-lg">
            <div className="section-head">
              <div>
                <p className="kicker">Showtimes</p>
                <h2>{selectedTheater.name}</h2>
              </div>

              <Link className="link" to="/movies">
                Prefer browsing by movie?
              </Link>
            </div>

            <PageState loading={showsLoading} error={showError}>
              <ShowList shows={shows} viewBy="theater" />
            </PageState>
          </section>
        ) : null}
      </AuthRequired>
    </div>
  )
}