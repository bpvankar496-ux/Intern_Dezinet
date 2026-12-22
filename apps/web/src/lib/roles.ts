/** Stable colour per role, used for swimlane-style node accents and the legend. */
export function roleColor(role?: string): string | undefined {
  if (!role) return undefined;
  let h = 0;
  for (const c of role.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 65% 45%)`;
}
export const rolesOf = (nodes: { role?: string }[]) => [...new Set(nodes.map((n) => n.role).filter(Boolean))] as string[];
