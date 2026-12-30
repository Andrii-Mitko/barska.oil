export type SearchParam = string | string[] | undefined;

/** «?q=а&q=б» Next віддає масивом, а сторінці потрібне одне значення */
export function firstParam(value: SearchParam): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
