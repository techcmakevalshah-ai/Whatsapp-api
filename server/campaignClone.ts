type HistoricalRecipient = {
  name: string;
  phone: string;
  category: string;
  variables: unknown;
};

// Historical sends store resolved values, not the original placeholder expressions.
// Recover only common literals and unambiguous exact dynamic fields. Never copy
// a single recipient's personalized text into a bulk message by guessing.
export function recoverCloneVariables(rows: HistoricalRecipient[]): Record<string, string> {
  if (!rows.length) return {};
  const maps = rows.map((row) => row.variables && typeof row.variables === 'object'
    ? row.variables as Record<string, unknown>
    : {});
  const result: Record<string, string> = {};
  const fields = ['name', 'phone', 'category'] as const;
  for (const index of Object.keys(maps[0])) {
    if (!/^[1-9]\d*$/.test(index)) continue;
    const values = maps.map((map) => typeof map[index] === 'string' ? String(map[index]).trim() : '');
    if (values.some((value) => !value)) continue;
    const matches = fields.filter((field) => rows.every((row, i) =>
      Boolean(row[field].trim()) && row[field].trim() === values[i],
    ));
    if (matches.length === 1) {
      result[index] = '{{' + matches[0] + '}}';
      continue;
    }
    if (matches.length > 1 || new Set(values).size !== 1) continue;
    const value = values[0];
    // A shared value can still contain a name, phone or category; leave it
    // blank rather than accidentally reusing embedded personal information.
    if (rows.some((row) => fields.some((field) =>
      Boolean(row[field].trim()) && value.toLowerCase().includes(row[field].trim().toLowerCase()),
    ))) continue;
    result[index] = value;
  }
  return result;
}
