import type { ReactNode } from 'react';
import type { Pokemon } from '../types/api';

interface CardProps {
  pokemon: Pokemon;
  favorite: boolean;
  onSelect: (pokemon: Pokemon) => void;
  onToggleFavorite: (id: number) => void;
  children?: ReactNode;
}

export function Card({ pokemon, favorite, onSelect, onToggleFavorite, children }: CardProps) {
  const artwork = pokemon.sprites.other?.['official-artwork']?.front_default ?? pokemon.sprites.front_default;

  return (
    <article className="pokemon-card" onClick={() => onSelect(pokemon)}>
      <div className="card-topline">
        <span>#{String(pokemon.id).padStart(3, '0')}</span>
        <button
          className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavorite(pokemon.id);
          }}
          aria-label={favorite ? `Remove ${pokemon.name} from favorites` : `Add ${pokemon.name} to favorites`}
        >
          {favorite ? '★' : '☆'}
        </button>
      </div>
      <div className="pokemon-image-wrap">
        {artwork ? <img src={artwork} alt={pokemon.name} loading="lazy" /> : <div className="image-placeholder">?</div>}
      </div>
      <div className="card-content">
        <h2>{pokemon.name}</h2>
        <div className="type-list">
          {pokemon.types.map(({ type }) => <span className={`type ${type.name}`} key={type.name}>{type.name}</span>)}
        </div>
        {children}
      </div>
    </article>
  );
}
