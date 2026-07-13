import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { Link } from "../components/Link";
import { api, type Processor, type BenchmarkType } from "../lib/api";
import { formatDateDdMmYyyy } from "@shared/schema/dates";

export function ProcessorDetailPage() {
  const { params } = useRoute();
  const id = params.id as string;
  const qc = useQueryClient();
  const [scoreForm, setScoreForm] = useState({ benchmarkTypeId: "", score: "" });

  const { data: proc, isLoading } = useQuery({
    queryKey: ["processor", id],
    queryFn: () => api<Processor & { benchmarks: { benchmarkTypeId: string; score: number; benchmarkType?: BenchmarkType }[] }>(`/processors/${id}`),
  });

  const { data: types = [] } = useQuery({
    queryKey: ["benchmark-types"],
    queryFn: () => api<BenchmarkType[]>("/benchmark-types"),
  });

  const addScore = useMutation({
    mutationFn: () =>
      api(`/processors/${id}/benchmarks`, {
        method: "POST",
        body: JSON.stringify({ benchmarkTypeId: scoreForm.benchmarkTypeId, score: Number(scoreForm.score) }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["processor", id] });
      setScoreForm({ benchmarkTypeId: "", score: "" });
    },
  });

  if (isLoading || !proc) return <div class="loading loading-spinner" />;

  return (
    <div class="space-y-6 max-w-3xl">
      <div class="flex justify-between items-start">
        <div>
          <h1 class="text-2xl font-semibold">{proc.displayName}</h1>
          <p class="text-sm opacity-70">Announced {formatDateDdMmYyyy(proc.announcedOn)}</p>
        </div>
        <Link href={`/processors/${id}/edit`} class="btn btn-sm btn-outline">Edit</Link>
      </div>
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div><span class="opacity-60">Max clock</span><div class="font-mono-nums">{proc.maxClockMhz} MHz</div></div>
        <div><span class="opacity-60">Cores / threads</span><div class="font-mono-nums">{proc.cores} / {proc.threads}</div></div>
        <div class="col-span-2"><span class="opacity-60">GPU</span><div>{proc.gpu}</div></div>
        <div class="col-span-2"><span class="opacity-60">Core details</span><div class="font-mono text-xs whitespace-pre-wrap">{proc.coreDetails}</div></div>
      </div>

      <section>
        <h2 class="font-semibold mb-2">Benchmark scores</h2>
        <table class="table table-sm border border-base-300">
          <thead><tr><th>Type</th><th>Score</th></tr></thead>
          <tbody>
            {(proc.benchmarks ?? []).map((b) => (
              <tr key={b.benchmarkTypeId}>
                <td>{b.benchmarkType ? `${b.benchmarkType.name} ${b.benchmarkType.version}` : b.benchmarkTypeId}</td>
                <td class="font-mono-nums">{b.score}</td>
              </tr>
            ))}
            {(proc.benchmarks ?? []).length === 0 && <tr><td colSpan={2} class="opacity-60">No scores yet</td></tr>}
          </tbody>
        </table>
        <div class="flex flex-wrap gap-2 mt-3">
          <select class="select select-bordered select-sm" value={scoreForm.benchmarkTypeId} onChange={(e) => setScoreForm({ ...scoreForm, benchmarkTypeId: (e.target as HTMLSelectElement).value })}>
            <option value="">Benchmark type</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name} {t.version}</option>)}
          </select>
          <input class="input input-bordered input-sm w-24" placeholder="Score" value={scoreForm.score} onInput={(e) => setScoreForm({ ...scoreForm, score: (e.target as HTMLInputElement).value })} />
          <button type="button" class="btn btn-sm btn-primary" disabled={!scoreForm.benchmarkTypeId || !scoreForm.score} onClick={() => addScore.mutate()}>Add score</button>
        </div>
      </section>
    </div>
  );
}
