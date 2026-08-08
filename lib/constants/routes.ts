/**
 * PersonaGraph AI Centralized Route Definitions.
 */
export const ROUTES = {
  HOME: '/',
  AUTH: {
    LOGIN: '/login',
    SIGNUP: '/signup',
    CALLBACK: '/api/auth/callback',
  },
  APP: {
    DASHBOARD: '/dashboard',
    DOCUMENTS: '/documents',
    TIMELINE: '/timeline',
    GRAPH: '/graph',
    SEARCH: '/search',
    CHAT: '/chat',
    PROFILE: '/profile',
  },
} as const;

export type RouteKey = typeof ROUTES;
