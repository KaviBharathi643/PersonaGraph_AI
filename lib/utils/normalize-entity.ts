/**
 * Canonical Entity Name Normalizer.
 * Maps technology and skill aliases to standardized canonical names.
 */
const CANONICAL_ALIASES: Record<string, string> = {
  reactjs: 'React',
  'react.js': 'React',
  react: 'React',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  node: 'Node.js',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  js: 'JavaScript',
  javascript: 'JavaScript',
  py: 'Python',
  python: 'Python',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  nextjs: 'Next.js',
  'next.js': 'Next.js',
  next: 'Next.js',
  aws: 'Amazon Web Services',
  gcp: 'Google Cloud Platform',
  docker: 'Docker',
  k8s: 'Kubernetes',
  kubernetes: 'Kubernetes',
};

export function normalizeEntityName(name: string): string {
  if (!name || typeof name !== 'string') return '';
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();

  if (CANONICAL_ALIASES[lower]) {
    return CANONICAL_ALIASES[lower];
  }

  // Capitalize words nicely for unmapped entities
  return trimmed
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
