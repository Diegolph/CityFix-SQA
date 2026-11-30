import { API_URL } from '../config';
import { createApiClient } from './apiClient';
import { tokenStore } from './tokenStorage';

export { ApiError, NetworkError } from './apiClient';

type Listener = () => void;
let expired: Listener = () => {};
export const onSessionExpired = (l: Listener) => { expired = l; };

export const api = createApiClient({ baseUrl: API_URL, tokens: tokenStore, onSessionExpired: () => expired() });
