// Convert comma-separated query values into a unique array.
export const parseCsvQuery = (value: unknown): unknown => {
  if (value === undefined || value === null) {
    return undefined;
  }

  const values = Array.isArray(value) ? value : [value];

  if (!values.every((item) => typeof item === 'string')) {
    return value;
  }

  return [
    ...new Set(
      values
        .flatMap((item: string) => item.split(','))
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
};
