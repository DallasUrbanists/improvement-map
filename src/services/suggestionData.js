// Public ideas can come from either API shape or a previous app's browser
// cache. Keep incomplete but identifiable ideas usable in both the list and map.
function text(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function coordinate(value, limit) {
  if (typeof value === 'string' && value.trim()) value = Number(value);
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

export function normalizeSuggestion(item) {
  const id = item?.id ?? item?._id ?? item?.docId;
  if (!(typeof id === 'string' && id.trim()) && !(Number.isSafeInteger(id) && id > 0)) return null;

  const { content, location, author } = item;
  const photos = content?.photos ?? item.photos;
  const latitude = coordinate(location?.latitude ?? item.latitude, 90);
  const longitude = coordinate(location?.longitude ?? item.longitude, 180);
  const date = item.creationDate || item.createdAt || item.timestamp || item.created_at;
  const creationDate = (typeof date === 'number' || typeof date === 'string') && Number.isFinite(new Date(date).getTime())
    ? date : '';
  return {
    ...item,
    id,
    // Some map and distance helpers also accept legacy top-level fields.
    ...('latitude' in item && { latitude }),
    ...('longitude' in item && { longitude }),
    emoji: text(item.emoji),
    creationDate,
    createdAt: item.createdAt || creationDate,
    content: {
      ...(typeof content === 'object' && content),
      summary: text(content?.summary ?? item.summary) || 'Civic Improvement Suggestion',
      details: text(content?.details ?? item.details),
      photos: Array.isArray(photos) ? photos.filter(photo =>
        text(typeof photo === 'string' ? photo : photo?.url || photo?.dataUrl).trim()) : [],
    },
    location: {
      ...(typeof location === 'object' && location),
      latitude,
      longitude,
      address: text(location?.address ?? item.address),
      description: text(location?.description ?? item.locationDescription ?? item.description),
    },
    author: {
      ...(typeof author === 'object' && author),
      name: text(author?.name ?? item.authorName) || 'Anonymous Contributor',
    },
  };
}

export function normalizedSuggestions(data) {
  return Array.isArray(data) ? data.map(normalizeSuggestion).filter(Boolean) : [];
}
