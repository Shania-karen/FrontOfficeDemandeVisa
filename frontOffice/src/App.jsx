import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import './App.css'

function SearchPage() {
  const [by, setBy] = useState('passport')
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState([])

  const valuePlaceholder = useMemo(() => {
    return by === 'demande' ? 'Entrez le numéro de demande' : 'Entrez le numéro de passeport'
  }, [by])

  async function onSubmit(e) {
    e.preventDefault()
    if (!value.trim()) {
      setError('Veuillez saisir une valeur.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const query = new URLSearchParams({ by, value: value.trim() }).toString()
      const response = await fetch(`/api/frontoffice/search?${query}`)
      if (!response.ok) {
        throw new Error('Recherche impossible pour le moment.')
      }
      const data = await response.json()
      setResults(Array.isArray(data) ? data : [])
    } catch (err) {
      setResults([])
      setError(err.message || 'Erreur inconnue.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="container">
      <h1>FrontOffice - Historique de demandes</h1>

      <form className="search-form" onSubmit={onSubmit}>
        <label>
          Rechercher par
          <select value={by} onChange={(e) => setBy(e.target.value)}>
            <option value="passport">Numéro de passeport</option>
            <option value="demande">Numéro de demande</option>
          </select>
        </label>

        <label>
          Valeur
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={valuePlaceholder}
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? 'Recherche...' : 'Rechercher'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {!loading && results.length === 0 && <p>Aucun résultat.</p>}

      <section className="results">
        {results.map((item) => (
          <article className="card" key={item.demandeId}>
            <h3>Demande #{item.demandeId}</h3>
            <p><strong>Type:</strong> {item.typeDemande || '-'}</p>
            <p><strong>Date envoi:</strong> {item.dateDemande || '-'}</p>
            <p><strong>Statut:</strong> {item.lastStatusCode || '-'}</p>
            <p><strong>Date décision:</strong> {item.lastStatusDate || '-'}</p>
            {item.qrUrl && (() => {
              const token = item.qrUrl.split('/').pop()
              return token ? (
                <Link to={`/scan/${token}`}>Ouvrir lien QR</Link>
              ) : null
            })()}
          </article>
        ))}
      </section>
    </main>
  )
}

function ScanPage() {
  const { token } = useParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [demande, setDemande] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadDemande() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`/api/frontoffice/scan/${token}`)
        if (!response.ok) {
          throw new Error('Demande introuvable.')
        }
        const data = await response.json()
        if (!cancelled) setDemande(data)
      } catch (err) {
        if (!cancelled) setError(err.message || 'Erreur inconnue.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDemande()
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <main className="container">
      <h1>Détail de demande (QR)</h1>
      <p><Link to="/">← Retour à la recherche</Link></p>

      {loading && <p>Chargement...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && demande && (
        <article className="card">
          <p><strong>ID Demande:</strong> {demande.id}</p>
          <p><strong>Date demande:</strong> {demande.dateDemande || '-'}</p>
          <p><strong>Date traitement:</strong> {demande.dateTraitement || '-'}</p>
          <p><strong>Type:</strong> {demande.typeDemande?.libelle || '-'}</p>
          <p><strong>Catégorie:</strong> {demande.categorieVisa?.libelle || '-'}</p>
        </article>
      )}
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<SearchPage />} />
      <Route path="/scan/:token" element={<ScanPage />} />
    </Routes>
  )
}

export default App
