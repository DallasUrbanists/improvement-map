import { withDeadline } from './deadline.js';
import { isValidCoordinate } from './geo.js';

// A browser permission prompt or a stalled location provider can outlive the
// native acquisition timeout. Late callbacks must not move a newer pin.
export function currentPosition() {
  return withDeadline(10000, 'Location request timed out.', () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is unavailable.'));
    navigator.geolocation.getCurrentPosition(position => {
      const lat = position?.coords?.latitude;
      const lng = position?.coords?.longitude;
      if (!isValidCoordinate(lat, lng)) return reject(new Error('Location is unavailable.'));
      resolve({ lat, lng });
    }, reject, { enableHighAccuracy: true, timeout: 8000 });
  }));
}
