const DESTINATIONS = {
  project: '/start/project',
  profile: '/start/profile'
};

export function resolveIntent(value, role) {
  if (typeof value === 'string' && DESTINATIONS[value]) {
    return DESTINATIONS[value];
  }
  return role === 'client' ? '/client/dashboard' : '/freelancer/dashboard';
}

export function isAllowedIntent(value) {
  return typeof value === 'string' && Boolean(DESTINATIONS[value]);
}
