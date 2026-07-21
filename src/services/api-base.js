function getLocalAgentOrigin() {
  if (typeof window === 'undefined') return '';
  const { hostname, port, protocol } = window.location;
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && port !== '3001') {
    return `${protocol}//${hostname}:3001`;
  }
  return '';
}

export function getAgentBase() {
  const envBase = import.meta.env.VITE_AGENT_BASE;
  if (envBase) return envBase.replace(/\/$/, '');

  const localOrigin = getLocalAgentOrigin();
  return localOrigin ? `${localOrigin}/api/agent` : '/api/agent';
}

export function getPropertiesBase() {
  return `${getAgentBase()}/properties`;
}
