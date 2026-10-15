import { AsyncLocalStorage } from 'node:async_hooks';

export const investmentContext = new AsyncLocalStorage<{ operationId: string }>();
