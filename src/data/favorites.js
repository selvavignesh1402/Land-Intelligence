/**
 * FavoritesManager — localStorage-backed favorites store.
 * Persists array of property IDs keyed to `land_favorites_v1`.
 */

const FAVORITES_KEY = 'land_favorites_v1';

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fall through
  }
  return [];
}

function saveFavorites(ids) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

export function getFavorites() {
  return loadFavorites();
}

export function isFavorited(id) {
  return loadFavorites().includes(id);
}

export function getFavoriteCount() {
  return loadFavorites().length;
}

export function toggleFavorite(id) {
  const favs = loadFavorites();
  const idx = favs.indexOf(id);
  if (idx === -1) {
    favs.push(id);
  } else {
    favs.splice(idx, 1);
  }
  saveFavorites(favs);
  return favs;
}

export function clearFavorites() {
  saveFavorites([]);
}