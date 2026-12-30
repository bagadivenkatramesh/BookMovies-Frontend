import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMovies } from '../api/movieApi'
import { searchShows } from '../api/showApi'
import MovieGrid from '../components/movies/MovieGrid'
import PageState from '../components/common/PageState'
import AuthRequired from '../components/common/AuthRequired'
import { extractErrorMessage } from '../utils/errors'
import { useAuth } from '../context/AuthContext'

const HOME_MOVIE_SIZE = 8

export default function HomePage() {
  const { isAuthenticated, authLoading } = useAuth()

  const [movies, setMovies] = useState([])
  const [movieCount, setMovieCount] = useState(null)
  const [showCount, setShowCount] = useState(null)

  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Public homepage statistics.
  useEffect(() => {
    let cancelled = false

    async function loadStats() {
      setStatsLoading(true)

      try {
        const [movieResult, showResult] = await Promise.allSettled([
          getMovies({ page: 0, size: 1 }),
          searchShows({ page: 0, size: 1 }),
        ])

        if (cancelled) return

        if (movieResult.status === 'fulfilled') {
          setMovieCount(movieResult.value.totalElements)
        } else {
          setMovieCount(null)
        }

        if (showResult.status === 'fulfilled') {
          setShowCount(showResult.value.totalElements)
        } else {
          setShowCount(null)
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false)
        }
      }
    }

    loadStats()

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  // Load the movie catalogue only for authenticated users.
  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      setLoading(false)
      setMovies([])
      return undefined
    }

    let cancelled = false

    async function loadMovies() {
      setLoading(true)
      setError('')

      try {
        const data = await getMovies({
          page: 0,
          size: HOME_MOVIE_SIZE,
          sort: 'name,asc',
        })

        if (!cancelled) {
          setMovies(data.content ?? [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.displayMessage || extractErrorMessage(err))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadMovies()

    return () => {
      cancelled = true
    }
  }, [isAuthenticated, authLoading])

  const statsDisplayLoading = authLoading || statsLoading

  return (
    <div className="container">
      <section className="hero">
        <div>
          <p className="kicker">Cinema booking</p>
          <h1>Reserve the seats. Keep the night.</h1>
          <p className="lede">
            Browse films, compare showtimes, and lock in your seats. BookMovies
            is built for a clean, focused ticket flow.
          </p>

          <div className="btn-row mt-lg">
            <Link className="btn" to="/movies">
              Browse movies
            </Link>
            <Link className="btn-secondary" to="/theaters">
              Find theaters
            </Link>
          </div>
        </div>

        <aside className="hero-panel">
          <p className="kicker">Now on BookMovies</p>
          <h2>Plan the screening, then pick seats.</h2>

          <div className="stat-row">
            <div className="stat">
              <strong>
                {statsDisplayLoading
                  ? '—'
                  : movieCount ?? '—'}
              </strong>
              <span>Movies</span>
            </div>

            <div className="stat">
              <strong>
                {statsDisplayLoading
                  ? '—'
                  : showCount ?? '—'}
              </strong>
              <span>Showtimes</span>
            </div>

            <div className="stat">
              <strong>INR</strong>
              <span>pricing</span>
            </div>
          </div>
        </aside>
      </section>

      <div className="section-head">
        <div>
          <p className="kicker">Catalogue</p>
          <h2>Now playing and upcoming</h2>
        </div>

        <Link className="link" to="/movies">
          View all
        </Link>
      </div>

      <AuthRequired
        title="Sign in to browse the catalogue"
        text="Create an account or sign in to see what’s playing and start booking."
      >
        <PageState
          loading={loading || authLoading}
          error={error}
          onRetry={() => setRefreshKey((current) => current + 1)}
          empty={!movies.length}
          emptyTitle="No movies in the catalogue"
          emptyText="Once movies are added in the admin area, they will appear here."
        >
          <MovieGrid movies={movies} />
        </PageState>
      </AuthRequired>
    </div>
  )
}