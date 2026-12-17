import axios, { type AxiosResponse } from 'axios';
import { vi } from 'vitest';

// Typed axios mock (05-test-plan.md, Shared test helpers).
// The test file must still call vi.mock('axios') itself: Vitest moves that line to the top of the file.
//
//   mockGet({ '/api/products': [makeProduct()] });
//
// A GET to any URL not in the list fails the test, so a page can't quietly call an API the test forgot about.
export function mockGet(responses: Record<string, unknown>) {
  vi.mocked(axios.get).mockImplementation(async (url: string) => {
    if (!(url in responses)) {
      throw new Error(`No mocked response for GET ${url}`);
    }
    return { data: responses[url] } as AxiosResponse;
  });
}
