// Error class hierarchy following Stripe/Supabase patterns
// Every error has a name set explicitly for readable stack traces

export class GridBenchError extends Error {
  readonly code: string
  readonly statusCode?: number

  constructor(message: string, code: string, statusCode?: number) {
    super(message)
    this.name = 'GridBenchError'
    this.code = code
    this.statusCode = statusCode
  }
}

// ─── Provider Errors ──────────────────────────────────────────────────────────

export class ProviderError extends GridBenchError {
  readonly provider: string

  constructor(provider: string, message: string, code: string, statusCode?: number) {
    super(message, code, statusCode)
    this.name = 'ProviderError'
    this.provider = provider
  }
}

export class ProviderUnreachableError extends ProviderError {
  constructor(provider: string, baseUrl: string) {
    super(provider, `Cannot reach ${provider} at ${baseUrl}`, 'PROVIDER_UNREACHABLE')
  }
}

export class ProviderAuthError extends ProviderError {
  constructor(provider: string, message = 'Authentication failed') {
    super(provider, message, 'PROVIDER_AUTH_FAILED', 401)
  }
}

export class ProviderRateLimitError extends ProviderError {
  constructor(provider: string, _retryAfterMs?: number) {
    super(provider, 'Rate limit exceeded', 'PROVIDER_RATE_LIMIT', 429)
  }
}

export class ProviderTimeoutError extends ProviderError {
  constructor(provider: string, timeoutMs: number) {
    super(provider, `Request timed out after ${timeoutMs}ms`, 'PROVIDER_TIMEOUT', 408)
  }
}

// ─── Model Errors ─────────────────────────────────────────────────────────────

export class ModelError extends GridBenchError {
  readonly model: string

  constructor(model: string, message: string, code: string) {
    super(message, code)
    this.name = 'ModelError'
    this.model = model
  }
}

export class ModelNotFoundError extends ModelError {
  constructor(model: string, provider: string) {
    super(model, `Model '${model}' not found in ${provider}`, 'MODEL_NOT_FOUND')
  }
}

export class ModelCapacityError extends ModelError {
  constructor(model: string, message: string) {
    super(model, message, 'MODEL_CAPACITY')
  }
}

// ─── Validation Errors ───────────────────────────────────────────────────────

export class ValidationError extends GridBenchError {
  readonly field?: string

  constructor(message: string, field?: string) {
    super(message, 'VALIDATION_ERROR')
    this.name = 'ValidationError'
    this.field = field
  }
}

export function isRetryable(error: GridBenchError): boolean {
  return (
    error instanceof ProviderRateLimitError ||
    error instanceof ProviderTimeoutError ||
    error.statusCode === 429 ||
    error.statusCode === 503
  )
}
