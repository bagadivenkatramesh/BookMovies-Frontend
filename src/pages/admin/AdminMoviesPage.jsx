import { useCallback, useEffect, useState } from 'react'
import {
  addMovie,
  deleteMovie,
  getMovies,
  updateMovie,
} from '../../api/movieApi'
import { Button } from '../../components/common/Button'
import Alert from '../../components/common/Alert'
import PageState from '../../components/common/PageState'
import { extractErrorMessage } from '../../utils/errors'
import { formatDuration } from '../../utils/formatters'

const EMPTY_FORM = {
  name: '',
  description: '',
  genre: '',
  language: '',
  releaseDate: '',
  duration: '',
  posterUrl: '',
}

const EMPTY_FILTERS = {
  keyword: '',
  genre: '',
  language: '',
}

const PAGE_SIZE = 10

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)

  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)

  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [sort, setSort] = useState('name,asc')

  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getMovies({
        page,
        size: PAGE_SIZE,
        sort,
        ...appliedFilters,
      })

      setMovies(data.content ?? [])
      setTotalPages(data.totalPages ?? 0)
      setTotalElements(data.totalElements ?? 0)

      // If the current page no longer exists, move to the last page.
      if (data.totalPages === 0) {
        setPage(0)
      } else if (page >= data.totalPages) {
        setPage(data.totalPages - 1)
      }
    } catch (err) {
      setError(err.displayMessage || extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, sort, appliedFilters])

  useEffect(() => {
    load()
  }, [load])

  function handleFilterSubmit(event) {
    event.preventDefault()
    setPage(0)
    setAppliedFilters({ ...draftFilters })
  }

  function handleResetFilters() {
    setDraftFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setPage(0)
  }

  function validate() {
    const next = {}

    if (!form.name.trim()) next.name = 'Name is required.'
    if (!form.description.trim()) next.description = 'Description is required.'
    if (!form.genre.trim()) next.genre = 'Genre is required.'
    if (!form.language.trim()) next.language = 'Language is required.'
    if (!form.releaseDate) next.releaseDate = 'Release date is required.'

    const duration = Number(form.duration)
    if (!Number.isFinite(duration) || duration <= 0) {
      next.duration = 'Duration must be a positive number of minutes.'
    }

    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  function payload() {
    return {
      name: form.name.trim(),
      description: form.description.trim(),
      genre: form.genre.trim(),
      language: form.language.trim(),
      releaseDate: form.releaseDate,
      duration: Number(form.duration),
      posterUrl: form.posterUrl.trim(),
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
        await updateMovie(editingId, payload())
        setSuccess('Movie updated.')
      } else {
        await addMovie(payload())
        setSuccess('Movie added.')
      }

      setForm(EMPTY_FORM)
      setEditingId(null)
      setFieldErrors({})

      // Refresh the current page using the active filters and sorting.
      await load()
    } catch (err) {
      setFormError(err.displayMessage || extractErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function startEdit(movie) {
    setEditingId(movie.id)

    setForm({
      name: movie.name || '',
      description: movie.description || '',
      genre: movie.genre || '',
      language: movie.language || '',
      releaseDate: movie.releaseDate || '',
      duration: movie.duration ?? '',
      posterUrl: movie.posterUrl || '',
    })

    setFieldErrors({})
    setSuccess('')
    setFormError('')
  }

  async function handleDelete(movie) {
    if (!window.confirm(`Delete “${movie.name}”?`)) return

    setFormError('')
    setSuccess('')

    try {
      await deleteMovie(movie.id)

      if (editingId === movie.id) {
        setEditingId(null)
        setForm(EMPTY_FORM)
        setFieldErrors({})
      }

      await load()
    } catch (err) {
      setFormError(err.displayMessage || extractErrorMessage(err))
    }
  }

  return (
    <div>
      <p className="kicker">Admin</p>
      <h1 className="page-title">Movies</h1>

      <Alert type="error">{formError}</Alert>
      <Alert type="success">{success}</Alert>

      {/* Add / Edit Movie Form */}
      <form className="panel padded form-grid mt-lg" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="movie-name">Name</label>
          <input
            id="movie-name"
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          {fieldErrors.name && (
            <span className="field-error">{fieldErrors.name}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="movie-genre">Genre</label>
          <input
            id="movie-genre"
            className="input"
            value={form.genre}
            onChange={(e) => setForm({ ...form, genre: e.target.value })}
          />
          {fieldErrors.genre && (
            <span className="field-error">{fieldErrors.genre}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="movie-language">Language</label>
          <input
            id="movie-language"
            className="input"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
          />
          {fieldErrors.language && (
            <span className="field-error">{fieldErrors.language}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="movie-date">Release date</label>
          <input
            id="movie-date"
            className="input"
            type="date"
            value={form.releaseDate}
            onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
          />
          {fieldErrors.releaseDate && (
            <span className="field-error">{fieldErrors.releaseDate}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="movie-duration">Duration (minutes)</label>
          <input
            id="movie-duration"
            className="input"
            type="number"
            min="1"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
          />
          {fieldErrors.duration && (
            <span className="field-error">{fieldErrors.duration}</span>
          )}
        </div>

        <div className="field full">
          <label htmlFor="movie-poster">Movie Poster URL</label>
          <input
            id="movie-poster"
            className="input"
            type="text"
            value={form.posterUrl}
            onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="movie-description">Description</label>
          <textarea
            id="movie-description"
            className="textarea"
            rows="3"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          {fieldErrors.description && (
            <span className="field-error">{fieldErrors.description}</span>
          )}
        </div>

        <div className="btn-row full">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Update movie' : 'Add movie'}
          </Button>

          {editingId && (
            <Button
              variant="secondary"
              onClick={() => {
                setEditingId(null)
                setForm(EMPTY_FORM)
                setFieldErrors({})
                setFormError('')
              }}
            >
              Cancel edit
            </Button>
          )}
        </div>
      </form>

      {/* Search and Filters */}
      <form
        className="panel padded form-grid mt-lg"
        onSubmit={handleFilterSubmit}
      >
        <div className="field">
          <label htmlFor="filter-keyword">Movie title</label>
          <input
            id="filter-keyword"
            className="input"
            placeholder="Search by title"
            value={draftFilters.keyword}
            onChange={(e) =>
              setDraftFilters({ ...draftFilters, keyword: e.target.value })
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-genre">Genre</label>
          <input
            id="filter-genre"
            className="input"
            placeholder="e.g. Action"
            value={draftFilters.genre}
            onChange={(e) =>
              setDraftFilters({ ...draftFilters, genre: e.target.value })
            }
          />
        </div>

        <div className="field">
          <label htmlFor="filter-language">Language</label>
          <input
            id="filter-language"
            className="input"
            placeholder="e.g. English"
            value={draftFilters.language}
            onChange={(e) =>
              setDraftFilters({ ...draftFilters, language: e.target.value })
            }
          />
        </div>

        <div className="field">
          <label htmlFor="movie-sort">Sort by</label>
          <select
            id="movie-sort"
            className="select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(0)
            }}
          >
            <option value="name,asc">Name: A to Z</option>
            <option value="name,desc">Name: Z to A</option>
            <option value="releaseDate,desc">Release date: Newest first</option>
            <option value="releaseDate,asc">Release date: Oldest first</option>
            <option value="duration,asc">Duration: Shortest first</option>
            <option value="duration,desc">Duration: Longest first</option>
          </select>
        </div>

        <div className="filter-actions">
          <Button type="submit">Search</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleResetFilters}
          >
            Reset
          </Button>
        </div>
      </form>

      {/* Movie List */}
      <div className="mt-lg">
        <PageState
          loading={loading}
          error={error}
          onRetry={load}
          empty={!movies.length}
          emptyTitle="No movies found"
        >
          <p className="muted mb-md">
            Showing {movies.length} of {totalElements} movies
          </p>

          <div className="table-wrap panel">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Genre</th>
                  <th>Language</th>
                  <th>Duration</th>
                  <th />
                </tr>
              </thead>

              <tbody>
                {movies.map((movie) => (
                  <tr key={movie.id}>
                    <td>{movie.name}</td>
                    <td>{movie.genre}</td>
                    <td>{movie.language}</td>
                    <td>{formatDuration(movie.duration)}</td>
                    <td>
                      <div className="btn-row">
                        <Button
                          variant="secondary"
                          onClick={() => startEdit(movie)}
                        >
                          Edit
                        </Button>

                        <Button
                          variant="danger"
                          onClick={() => handleDelete(movie)}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination mt-lg">
              <Button
                variant="secondary"
                disabled={page === 0 || loading}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </Button>

              <span>
                Page {page + 1} of {totalPages}
              </span>

              <Button
                variant="secondary"
                disabled={page >= totalPages - 1 || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </PageState>
      </div>
    </div>
  )
}