export function readString(name: string, fallback?: string): string {
  const value = process.env[name];

  if (value === undefined || value === '') {
    if (fallback !== undefined) {
      return fallback;
    }

    throw new Error(`Environment variable ${name} is required`);
  }

  return value;
}

export function readNumber(name: string, fallback: number): number {
  const rawValue = process.env[name];

  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  const value = Number(rawValue);

  if (!Number.isFinite(value)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }

  return value;
}
