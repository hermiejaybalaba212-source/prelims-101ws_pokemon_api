import { useEffect, useMemo, useReducer, useState } from 'react';
import { ItemList } from './components/ItemList';
import { SearchBar } from './components/SearchBar';
import { useTheme } from './contexts/ThemeContext';
import { useFetch } from './hooks/useFetch';
import type { Pokemon, PokemonListResponse } from './types/api';

interface FilterState {
  search: string;
  page: number;
}

type FilterAction =
  | { type: 'setSearch'; value: string }
  | { type: 'setPage'; value: number };

function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'setSearch':
      return { search: action.value, page: 1 };
    case 'setPage':
      return { ...state, page: action.value };
  }
}

const API_URL = 'https://pokeapi.co/api/v2/pokemon';
const TOTAL_LIMIT = 2000;
const PAGE_SIZE = 20;
const PIKACHU_GIF = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/25.gif';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [filters, dispatch] = useReducer(filterReducer, { search: '', page: 1 });
  const [selected, setSelected] = useState<Pokemon | null>(null);
  const [items, setItems] = useState<Pokemon[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ws101-favorites');
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) && parsed.every((id) => typeof id === 'number') ? parsed : [];
    } catch {
      return [];
    }
  });

  const catalogState = useFetch<PokemonListResponse>(`${API_URL}?limit=${TOTAL_LIMIT}&offset=0`);

  useEffect(() => {
    localStorage.setItem('ws101-favorites', JSON.stringify(favorites));
  }, [favorites]);

  const normalizedSearch = filters.search.trim().toLowerCase();
  const filteredNames = useMemo(() => {
    if (catalogState.status !== 'success') return [];
    if (!normalizedSearch) return catalogState.data.results;
    return catalogState.data.results.filter((item) => item.name.toLowerCase().startsWith(normalizedSearch));
  }, [catalogState, normalizedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredNames.length / PAGE_SIZE));
  const safePage = Math.min(filters.page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageResources = filteredNames.slice(startIndex, startIndex + PAGE_SIZE);

  useEffect(() => {
    if (catalogState.status !== 'success') return;

    const controller = new AbortController();
    setDetailsLoading(true);
    setDetailsError(null);

    const loadPage = async (): Promise<void> => {
      try {
        const loaded = await Promise.all(
          pageResources.map(async (resource) => {
            const response = await fetch(resource.url, { signal: controller.signal });
            if (!response.ok) throw new Error(`Failed to load ${resource.name}: ${response.status}`);
            return (await response.json()) as Pokemon;
          }),
        );
        setItems(loaded);
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setDetailsError(error instanceof Error ? error.message : 'Unable to load Pokémon details.');
        setItems([]);
      } finally {
        setDetailsLoading(false);
      }
    };

    void loadPage();
    return () => controller.abort();
  }, [catalogState.status, catalogState.status === 'success' ? catalogState.data : null, startIndex, normalizedSearch]);

  const toggleFavorite = (id: number): void => {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const goToPage = (page: number): void => {
    dispatch({ type: 'setPage', value: Math.min(Math.max(page, 1), totalPages) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleStart = filteredNames.length === 0 ? 0 : startIndex + 1;
  const visibleEnd = Math.min(startIndex + PAGE_SIZE, filteredNames.length);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-gif" aria-hidden="true">
              <img src={PIKACHU_GIF} alt="" />
            </div>
            <div>
              <span className="brand-kicker">WS101</span>
              <strong>Pokémon List</strong>
            </div>
          </div>
          <div className="header-actions">
            <div className="favorite-counter" aria-label={`${favorites.length} favorites`}>
              <span>★</span> {favorites.length}
            </div>
            <button className="theme-toggle" onClick={toggleTheme} type="button" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              {theme === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero-section">
          <div>
            <span className="eyebrow">POKÉDEX</span>
            <h1>Pokémon List</h1>
            <p>Browse Pokémon with <strong>20 per page</strong>.</p>
          </div>
        </section>

        <section className="search-section" aria-label="Search and results">
          <div className="search-heading">
            <div>
              <span className="section-label">EXPLORE</span>
              <h2>Search Pokémon</h2>
            </div>
            <div className="indexed-count">
              <strong>{catalogState.status === 'success' ? catalogState.data.count : '—'}</strong>
              <span>Pokémon indexed</span>
            </div>
          </div>
          <SearchBar value={filters.search} onChange={(value) => dispatch({ type: 'setSearch', value })} />
          <div className="result-summary">
            <span>
              {filteredNames.length === 0 ? 'No matching Pokémon' : `${visibleStart}–${visibleEnd} of ${filteredNames.length} results`}
            </span>
            <span>Page {safePage} of {totalPages}</span>
          </div>
        </section>

        {catalogState.status === 'loading' && (
          <section className="message"><div className="spinner" /><h2>Loading Pokémon...</h2><p>Preparing the Pokédex.</p></section>
        )}

        {catalogState.status === 'error' && (
          <section className="message error"><h2>Unable to load Pokémon</h2><p>{catalogState.error}</p></section>
        )}

        {catalogState.status === 'success' && detailsLoading && (
          <section className="message compact-message"><div className="spinner" /><h2>Loading Pokémon...</h2></section>
        )}

        {detailsError && (
          <section className="message error"><h2>Unable to load Pokémon details</h2><p>{detailsError}</p></section>
        )}

        {catalogState.status === 'success' && !detailsLoading && !detailsError && items.length === 0 && (
          <section className="message"><div className="empty-icon">⌕</div><h2>No Pokémon found</h2><p>Try another Pokémon name.</p></section>
        )}

        {catalogState.status === 'success' && !detailsLoading && !detailsError && items.length > 0 && (
          <>
            <ItemList items={items} favorites={favorites} onSelect={setSelected} onToggleFavorite={toggleFavorite} />
            <nav className="pagination" aria-label="Pagination">
              <button type="button" disabled={safePage <= 1} onClick={() => goToPage(safePage - 1)}>← Previous</button>
              <div className="page-number"><strong>{safePage}</strong><span>/ {totalPages}</span></div>
              <button type="button" disabled={safePage >= totalPages} onClick={() => goToPage(safePage + 1)}>Next →</button>
            </nav>
          </>
        )}

        {selected && (() => {
          const artwork = selected.sprites.other?.['official-artwork']?.front_default ?? selected.sprites.front_default;
          return (
            <div className="modal-backdrop" onClick={() => setSelected(null)}>
              <section className="modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(event) => event.stopPropagation()}>
                <button className="close" onClick={() => setSelected(null)} aria-label="Close details">×</button>
                <div className="modal-art">
                  {artwork && <img src={artwork} alt={selected.name} />}
                </div>
                <div className="modal-info">
                  <span className="section-label">POKÉDEX DETAILS</span>
                  <h2 id="detail-title">{selected.name}</h2>
                  <div className="modal-types">{selected.types.map(({ type }) => <span className={`type ${type.name}`} key={type.name}>{type.name}</span>)}</div>
                  <div className="detail-grid">
                    <div><span>Pokédex No.</span><strong>#{String(selected.id).padStart(3, '0')}</strong></div>
                    <div><span>Height</span><strong>{selected.height / 10} m</strong></div>
                    <div><span>Weight</span><strong>{selected.weight / 10} kg</strong></div>
                    <div><span>Base XP</span><strong>{selected.base_experience ?? '—'}</strong></div>
                  </div>
                  <div className="detail-block"><span>Abilities</span><p>{selected.abilities.map(({ ability }) => ability.name).join(', ')}</p></div>
                  <div className="stats"><span>Base Stats</span>{selected.stats.map((stat) => <div className="stat-row" key={stat.stat.name}><span>{stat.stat.name.replace('-', ' ')}</span><div className="stat-track"><i style={{ width: `${Math.min(stat.base_stat, 180) / 1.8}%` }} /></div><strong>{stat.base_stat}</strong></div>)}</div>
                  <button className="modal-favorite" type="button" onClick={() => toggleFavorite(selected.id)}>{favorites.includes(selected.id) ? '★ Remove Favorite' : '☆ Add Favorite'}</button>
                </div>
              </section>
            </div>
          );
        })()}

        <footer className="site-footer">
          <span>WS101 — Web Systems and Technologies 1</span>
          <span>React + TypeScript + Vite + PokéAPI</span>
        </footer>
      </main>
    </div>
  );
}
