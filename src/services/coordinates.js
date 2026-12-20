export function parseCoordinateString(input) {
  const decimal = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
  if (typeof input !== 'string' || !new RegExp(`^\\s*(${decimal})\\s*,\\s*(${decimal})\\s*$`).test(input)) {
    throw new Error('Enter exactly two decimal numbers separated by a comma: latitude, longitude.');
  }
  const [lat, lon] = input.split(',').map(Number);
  validateCenter({ lat, lon });
  return { lat, lon };
}

export function validateCenter(center) {
  if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lon)
    || Math.abs(center.lat) > 90 || Math.abs(center.lon) > 180) {
    throw new Error('Latitude must be between -90 and 90; longitude between -180 and 180.');
  }
}
