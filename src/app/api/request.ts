import { t, translateServerMessage } from '../shared/i18n/i18n';

/** Errors of the API, see RFC 9457. */
interface ProblemDetail {
  detail: string;
}

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** The API has answered, but with an error. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** The readable message of a problem response (RFC 9457). */
export function errorMessage(error: unknown, { status }: Response): string {
  const detail = (error as Partial<ProblemDetail> | null | undefined)?.detail;
  return detail ? translateServerMessage(detail) : t().errors.generic(status);
}

/** The data of an API call. Fails with a readable message. */
export async function request<T>(call: Promise<ApiResult<T>>): Promise<T> {
  const { data, error, response } = await call.catch(() => {
    throw new Error(t().errors.unreachable);
  });
  if (!response.ok) throw new ApiError(errorMessage(error, response), response.status);
  return data as T;
}
