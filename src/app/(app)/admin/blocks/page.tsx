import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { BLOCK_SELECT, type CalendarBlock, type Profile } from "@/lib/types";
import { BlockForm } from "./block-form";
import { BlockList } from "./block-list";

export default async function AdminBlocksPage() {
  const { t } = await getI18n();
  const supabase = await createClient();

  const [blocksRes, doctorsRes] = await Promise.all([
    supabase
      .from("calendar_blocks")
      .select(BLOCK_SELECT)
      .gte("ends_at", new Date().toISOString())
      .order("starts_at"),
    supabase.from("profiles").select("*").eq("role", "doctor").eq("approved", true).order("last_name"),
  ]);

  const blocks = (blocksRes.data ?? []) as unknown as CalendarBlock[];
  const doctors = (doctorsRes.data ?? []) as unknown as Profile[];

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <section className="card p-6">
        <h2 className="font-semibold text-slate-900">{t.blocks.newBlock}</h2>
        <p className="mt-1 mb-5 text-sm text-slate-500">{t.blocks.hint}</p>
        <BlockForm doctors={doctors} />
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold text-slate-900">{t.blocks.upcoming}</h2>
        {blocks.length === 0 ? (
          <p className="text-sm text-slate-500">{t.blocks.none}</p>
        ) : (
          <BlockList blocks={blocks} />
        )}
      </section>
    </div>
  );
}
