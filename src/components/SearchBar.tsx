interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label className="search-box">
      <span className="search-icon" aria-hidden="true">⌕</span>
      <span className="sr-only">Search Pokémon by name</span>
      <input
        value={value}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        type="search"
        placeholder="Search Pokémon by name"
        autoComplete="off"
        spellCheck={false}
        aria-label="Search Pokémon by name"
      />
      {value && (
        <button type="button" className="clear-search" onClick={() => onChange('')} aria-label="Clear search">
          ×
        </button>
      )}
    </label>
  );
}
