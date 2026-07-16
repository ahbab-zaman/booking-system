import { createSupabaseServer } from "@/lib/supabase-server";
import { BookingFlow } from "@/components/booking/BookingFlow";

type Props = {
  params: Promise<{ slug: string }>;
};

type PublicBusiness = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  description: string | null;
  timezone: string;
  branding_color: string | null;
};

export default async function PublicBookingPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .rpc("get_public_business", { p_slug: slug })
    .single();

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="rounded-xl border border-border bg-surface p-8 shadow-sm">
          <h1 className="text-base font-semibold text-text-primary">
            Business not found
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            The page you&apos;re looking for doesn&apos;t exist.
          </p>
        </div>
      </div>
    );
  }

  return <BookingFlow business={data as unknown as PublicBusiness} />;
}
