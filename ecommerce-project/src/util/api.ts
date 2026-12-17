import axios from 'axios';
import type { z } from 'zod';

// Every GET to our API goes through here, so no page can forget to check the response (06, NFR-26).
// The schema both checks the data while the app runs and gives it its TypeScript type.
// If the server sends something else, parse() throws, and the page shows its error state.
export async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T> {
  const response = await axios.get<unknown>(url);
  return schema.parse(response.data);
}
