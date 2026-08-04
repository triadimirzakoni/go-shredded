export function generateId(): string {
  try {
    // Prefer web crypto if available
    if (typeof crypto !== 'undefined' && typeof (crypto as any).randomUUID === 'function') {
      return (crypto as any).randomUUID();
    }
  } catch (e) {
    // Fallthrough to fallback
  }
  // Fallback
  return 'id_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export default generateId;
