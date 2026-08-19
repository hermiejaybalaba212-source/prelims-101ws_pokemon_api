import { Card } from './Card';
import type { Pokemon } from '../types/api';

interface ItemListProps {
  items: Pokemon[];
  favorites: number[];
  onSelect: (pokemon: Pokemon) => void;
  onToggleFavorite: (id: number) => void;
}

export function ItemList({ items, favorites, onSelect, onToggleFavorite }: ItemListProps) {
  return (
    <section className="pokemon-grid" aria-label="Pokémon list">
      {items.map((pokemon) => (
        <Card
          key={pokemon.id}
          pokemon={pokemon}
          favorite={favorites.includes(pokemon.id)}
          onSelect={onSelect}
          onToggleFavorite={onToggleFavorite}
        >
          <p className="card-hint">Click for details</p>
        </Card>
      ))}
    </section>
  );
}
