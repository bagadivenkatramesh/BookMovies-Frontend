import { useEffect, useState } from 'react'
import { getMovies } from '../api/movieApi'
import MovieFilters from '../components/movies/MovieFilters'
import MovieGrid from '../components/movies/MovieGrid'
import PageState from '../components/common/PageState'
import AuthRequired from '../components/common/AuthRequired'
import { extractErrorMessage } from '../utils/errors'
import { useAuth } from '../context/AuthContext'

export default function MoviesPage() {
  const { isAuthenticated, authLoading } = useAuth()

  // Filter input states
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')
  const [language, setLanguage] = useState('')

  // Applied filters
  const [appliedFilters, setAppliedFilters] = useState({
    keyword: '',
    genre: '',
    language: '',
  })

  // Movie data
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination and sorting
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [sort, setSort] = useState('name,asc')

  // Retry support
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      return undefined
    }

    let cancelled = false

    async function loadMovies() {
      setLoading(true)
      setError('')

      try {
        const data = await getMovies({
          page,
          size,
          sort,
          ...appliedFilters,
        })

        if (!cancelled) {
          setMovies(data.content)
          setTotalPages(data.totalPages)
          setTotalElements(data.totalElements)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.displayMessage || extractErrorMessage(err))
          setMovies([])
          setTotalPages(0)
          setTotalElements(0)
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
  }, [
    authLoading,
    isAuthenticated,
    page,
    size,
    sort,
    appliedFilters,
    reloadKey,
  ])

  function handleSubmit(event) {
    event.preventDefault()

    setPage(0)

    setAppliedFilters({
      keyword: title.trim(),
      genre: genre.trim(),
      language: language.trim(),
    })
  }

  function handleReset() {
    setTitle('')
    setGenre('')
    setLanguage('')
    setPage(0)

    setAppliedFilters({
      keyword: '',
      genre: '',
      language: '',
    })
  }

  function handlePageSizeChange(event) {
    setSize(Number(event.target.value))
    setPage(0)
  }

  function handleSortChange(event) {
    setSort(event.target.value)
    setPage(0)
  }

  function handlePreviousPage() {
    setPage((current) => Math.max(current - 1, 0))
  }

  function handleNextPage() {
    setPage((current) => Math.min(current + 1, totalPages - 1))
  }

  function handleRetry() {
    setReloadKey((current) => current + 1)
  }

  return (
    <div className="container">
      <p className="kicker">Discover</p>
      <h1 className="page-title">Movies</h1>
      <p className="lede">
        Search by title or filter using the dedicated genre and language filters.
      </p>

      <AuthRequired
        title="Sign in to search movies"
        text="Sign in to search by title, genre, or language and see what’s playing."
      >
        <div className="mt-lg">
          <MovieFilters
            title={title}
            genre={genre}
            language={language}
            onTitleChange={setTitle}
            onGenreChange={setGenre}
            onLanguageChange={setLanguage}
            onSubmit={handleSubmit}
            onReset={handleReset}
          />
        </div>

        <div className="movie-list-controls">
          <div className="movie-control">
            <label htmlFor="movie-sort">Sort by</label>
            <select
              id="movie-sort"
              className="select"
              value={sort}
              onChange={handleSortChange}
            >
              <option value="name,asc">Name (A-Z)</option>
              <option value="name,desc">Name (Z-A)</option>
              <option value="releaseDate,desc">Newest releases</option>
              <option value="releaseDate,asc">Oldest releases</option>
            </select>
          </div>

          <div className="movie-control">
            <label htmlFor="page-size">Movies per page</label>
            <select
              id="page-size"
              className="select"
              value={size}
              onChange={handlePageSizeChange}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {!loading && !error && (
          <p className="movie-count">
            {totalElements} movie(s) found
          </p>
        )}

        <PageState
          loading={loading}
          error={error}
          onRetry={handleRetry}
        >
          <MovieGrid movies={movies} />

          {totalPages > 0 && (
            <div className="pagination">
              <button
                className="btn-secondary"
                type="button"
                onClick={handlePreviousPage}
                disabled={page === 0}
              >
                Previous
              </button>

              <span>
                Page {page + 1} of {totalPages}
              </span>

              <button
                className="btn"
                type="button"
                onClick={handleNextPage}
                disabled={page >= totalPages - 1}
              >
                Next
              </button>
            </div>
          )}
        </PageState>
      </AuthRequired>
    </div>
  )
}