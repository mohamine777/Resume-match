export type UsageInfo = { used: number; limit: number; remaining: number; tier: string };

export async function fetchUsage(): Promise<UsageInfo> {
  const res = await fetch("/api/usage");
  if (!res.ok) throw new Error("Could not load usage");
  return res.json();
}
