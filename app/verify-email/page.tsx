import { AccountTokenForm } from "@/components/AccountTokenForm";
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function TokenPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <AccountTokenForm mode="verify" token={token} />;
}
