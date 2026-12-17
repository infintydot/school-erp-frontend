import { useState, type FormEvent, type ReactNode } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import type { AiModelRate, OwnerSchoolAiUsage } from '@/shared/types/aiUsage';
import { useOwnerAiOverview, useSavePlatformPlan, useSavePlatformRate } from '../hooks/usePlatformAiUsage';

type Notice = { tone: 'success' | 'error'; text: string } | null;

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500';
const labelClass = 'mb-1 block text-xs font-medium text-slate-600';
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const counts = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function money(value: number | null): string {
  return value === null ? '—' : rupees.format(value);
}

function isNonNegativeNumber(value: string): boolean {
  return value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

interface RateDraft {
  model: string;
  kind: 'chat' | 'embedding';
  creditsPerThousandInput: string;
  creditsPerThousandOutput: string;
  pricePerMillionInputInr: string;
  pricePerMillionOutputInr: string;
}

const EMPTY_RATE: RateDraft = {
  model: '',
  kind: 'chat',
  creditsPerThousandInput: '',
  creditsPerThousandOutput: '',
  pricePerMillionInputInr: '',
  pricePerMillionOutputInr: '',
};

function rateDraftFrom(rate: AiModelRate): RateDraft {
  return {
    model: rate.model,
    kind: rate.kind,
    creditsPerThousandInput: String(rate.creditsPerThousandInput),
    creditsPerThousandOutput: String(rate.creditsPerThousandOutput),
    pricePerMillionInputInr: String(rate.pricePerMillionInputInr),
    pricePerMillionOutputInr: String(rate.pricePerMillionOutputInr),
  };
}

interface PlanDraft {
  creditAllowance: string;
  contractStart: string;
  contractEnd: string;
  priceAmountInr: string;
  taxPercent: string;
  priceIncludesTax: boolean;
  status: 'active' | 'suspended';
}

function planDraftFrom(school: OwnerSchoolAiUsage): PlanDraft {
  const plan = school.plan;
  return {
    creditAllowance: plan ? String(plan.creditAllowance) : '',
    contractStart: plan?.contractStart ?? '',
    contractEnd: plan?.contractEnd ?? '',
    priceAmountInr: plan ? String(plan.priceAmountInr) : '',
    taxPercent: plan ? String(plan.taxPercent) : '18',
    priceIncludesTax: plan?.priceIncludesTax ?? true,
    status: plan?.status ?? 'active',
  };
}

export function PlatformAiUsagePage() {
  const overview = useOwnerAiOverview();
  const saveRate = useSavePlatformRate();
  const savePlan = useSavePlatformPlan();
  const [notice, setNotice] = useState<Notice>(null);

  const [rateDraft, setRateDraft] = useState<RateDraft>(EMPTY_RATE);
  const [editingRate, setEditingRate] = useState(false);

  const [planTenantId, setPlanTenantId] = useState<string | null>(null);
  const [planDraft, setPlanDraft] = useState<PlanDraft | null>(null);
  const selectedSchool = overview.data?.schools.find((s) => s.tenantId === planTenantId) ?? null;

  function editRate(rate: AiModelRate) {
    setRateDraft(rateDraftFrom(rate));
    setEditingRate(true);
    setNotice(null);
  }

  function resetRate() {
    setRateDraft(EMPTY_RATE);
    setEditingRate(false);
  }

  function submitRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const model = rateDraft.model.trim();
    if (!model) {
      setNotice({ tone: 'error', text: 'Enter the model name, for example gemini-2.5-flash.' });
      return;
    }
    const numbers = [
      rateDraft.creditsPerThousandInput,
      rateDraft.creditsPerThousandOutput,
      rateDraft.pricePerMillionInputInr,
      rateDraft.pricePerMillionOutputInr,
    ];
    if (!numbers.every(isNonNegativeNumber)) {
      setNotice({ tone: 'error', text: 'Every rate must be a number of zero or more.' });
      return;
    }
    saveRate.mutate(
      {
        model,
        input: {
          kind: rateDraft.kind,
          creditsPerThousandInput: Number(rateDraft.creditsPerThousandInput),
          creditsPerThousandOutput: Number(rateDraft.creditsPerThousandOutput),
          pricePerMillionInputInr: Number(rateDraft.pricePerMillionInputInr),
          pricePerMillionOutputInr: Number(rateDraft.pricePerMillionOutputInr),
        },
      },
      {
        onSuccess: () => {
          setNotice({ tone: 'success', text: `Saved the rate for ${model}.` });
          resetRate();
        },
        onError: (error) => setNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  }

  function openPlan(school: OwnerSchoolAiUsage) {
    setPlanTenantId(school.tenantId);
    setPlanDraft(planDraftFrom(school));
    setNotice(null);
  }

  function closePlan() {
    setPlanTenantId(null);
    setPlanDraft(null);
  }

  function submitPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!planTenantId || !planDraft || !selectedSchool) return;
    const problem = validatePlan(planDraft);
    if (problem) {
      setNotice({ tone: 'error', text: problem });
      return;
    }
    savePlan.mutate(
      {
        tenantId: planTenantId,
        input: {
          creditAllowance: Number(planDraft.creditAllowance),
          contractStart: planDraft.contractStart,
          contractEnd: planDraft.contractEnd,
          priceAmountInr: Number(planDraft.priceAmountInr),
          taxPercent: Number(planDraft.taxPercent),
          priceIncludesTax: planDraft.priceIncludesTax,
          status: planDraft.status,
        },
      },
      {
        onSuccess: () => {
          setNotice({ tone: 'success', text: `Saved the AI plan for ${selectedSchool.name}.` });
          closePlan();
        },
        onError: (error) => setNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI usage and plans"
        subtitle="Set each school's yearly AI allowance and price, and the rates that turn AI calls into credits. Only you can change these."
      />

      {notice ? <AlertBanner variant={notice.tone === 'error' ? 'error' : 'success'} message={notice.text} /> : null}
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}

      {!overview.data ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <>
          <Card>
            <CardHeader
              title="Model rates"
              description="Credits are what a school's allowance counts in, so you can price them however you sell. The ₹ prices are Google's cost, used only to work out your margin."
            />
            <CardContent className="space-y-5">
              {overview.data.rates.length === 0 ? (
                <AlertBanner
                  variant="info"
                  message="No rates yet. AI calls stay blocked until you add a rate for the chat and embedding models."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500">
                        <th className="py-2 font-medium">Model</th>
                        <th className="py-2 font-medium">Kind</th>
                        <th className="py-2 font-medium">Credits / 1K input</th>
                        <th className="py-2 font-medium">Credits / 1K output</th>
                        <th className="py-2 font-medium">₹ / 1M input</th>
                        <th className="py-2 font-medium">₹ / 1M output</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {overview.data.rates.map((rate) => (
                        <tr key={rate.model} className="border-t border-slate-100">
                          <td className="py-2 font-medium text-slate-900">{rate.model}</td>
                          <td className="py-2 text-slate-600">{rate.kind === 'chat' ? 'Chat' : 'Embedding'}</td>
                          <td className="py-2">{rate.creditsPerThousandInput}</td>
                          <td className="py-2">{rate.creditsPerThousandOutput}</td>
                          <td className="py-2">{money(rate.pricePerMillionInputInr)}</td>
                          <td className="py-2">{money(rate.pricePerMillionOutputInr)}</td>
                          <td className="py-2 text-right">
                            <Button variant="ghost" onClick={() => editRate(rate)}>
                              Edit
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <form onSubmit={submitRate} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 md:grid-cols-6">
                <div>
                  <Field label="Model name">
                    <input
                      className={inputClass}
                      value={rateDraft.model}
                      disabled={editingRate}
                      placeholder="gemini-2.5-flash"
                      onChange={(e) => setRateDraft({ ...rateDraft, model: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="Kind">
                  <select
                    className={inputClass}
                    value={rateDraft.kind}
                    onChange={(e) => setRateDraft({ ...rateDraft, kind: e.target.value as 'chat' | 'embedding' })}
                  >
                    <option value="chat">Chat</option>
                    <option value="embedding">Embedding</option>
                  </select>
                </Field>
                <Field label="Credits / 1K input">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    step="0.001"
                    value={rateDraft.creditsPerThousandInput}
                    onChange={(e) => setRateDraft({ ...rateDraft, creditsPerThousandInput: e.target.value })}
                  />
                </Field>
                <Field label="Credits / 1K output">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    step="0.001"
                    value={rateDraft.creditsPerThousandOutput}
                    onChange={(e) => setRateDraft({ ...rateDraft, creditsPerThousandOutput: e.target.value })}
                  />
                </Field>
                <Field label="₹ / 1M input (Google)">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    step="0.0001"
                    value={rateDraft.pricePerMillionInputInr}
                    onChange={(e) => setRateDraft({ ...rateDraft, pricePerMillionInputInr: e.target.value })}
                  />
                </Field>
                <Field label="₹ / 1M output (Google)">
                  <input
                    className={inputClass}
                    type="number"
                    min={0}
                    step="0.0001"
                    value={rateDraft.pricePerMillionOutputInr}
                    onChange={(e) => setRateDraft({ ...rateDraft, pricePerMillionOutputInr: e.target.value })}
                  />
                </Field>
                <div className="flex items-end gap-2 md:col-span-6">
                  <Button type="submit" isLoading={saveRate.isPending}>
                    {editingRate ? 'Update rate' : 'Add rate'}
                  </Button>
                  {editingRate ? (
                    <Button type="button" variant="ghost" onClick={resetRate}>
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Schools"
              description="Each school's plan, what it has used so far, and what it costs you. Margin is the net price minus the Google cost to date."
            />
            <CardContent>
              {overview.data.schools.length === 0 ? (
                <p className="text-sm text-slate-500">No schools yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500">
                        <th className="py-2 font-medium">School</th>
                        <th className="py-2 font-medium">Plan price</th>
                        <th className="py-2 font-medium">Allowance used</th>
                        <th className="py-2 font-medium">Cost to date</th>
                        <th className="py-2 font-medium">Margin to date</th>
                        <th className="py-2 font-medium">Contract</th>
                        <th className="py-2 font-medium">Status</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {overview.data.schools.map((school) => (
                        <SchoolRow key={school.tenantId} school={school} onSetPlan={() => openPlan(school)} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedSchool && planDraft ? (
            <Card>
              <CardHeader
                title={`AI plan for ${selectedSchool.name}`}
                description="One yearly pool for the whole school. Teachers' uploads and PDFs count against it, as do students' questions."
                action={
                  <Button variant="ghost" onClick={closePlan}>
                    Close
                  </Button>
                }
              />
              <CardContent>
                <form onSubmit={submitPlan} className="grid gap-4 md:grid-cols-4">
                  <Field label="Credit allowance (year)">
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      step={1}
                      value={planDraft.creditAllowance}
                      onChange={(e) => setPlanDraft({ ...planDraft, creditAllowance: e.target.value })}
                    />
                  </Field>
                  <Field label="Contract start">
                    <input
                      className={inputClass}
                      type="date"
                      value={planDraft.contractStart}
                      onChange={(e) => setPlanDraft({ ...planDraft, contractStart: e.target.value })}
                    />
                  </Field>
                  <Field label="Contract end">
                    <input
                      className={inputClass}
                      type="date"
                      value={planDraft.contractEnd}
                      onChange={(e) => setPlanDraft({ ...planDraft, contractEnd: e.target.value })}
                    />
                  </Field>
                  <Field label="Status">
                    <select
                      className={inputClass}
                      value={planDraft.status}
                      onChange={(e) => setPlanDraft({ ...planDraft, status: e.target.value as 'active' | 'suspended' })}
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </Field>
                  <Field label="Price for the year (₹)">
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      step="0.01"
                      value={planDraft.priceAmountInr}
                      onChange={(e) => setPlanDraft({ ...planDraft, priceAmountInr: e.target.value })}
                    />
                  </Field>
                  <Field label="Tax (%)">
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={planDraft.taxPercent}
                      onChange={(e) => setPlanDraft({ ...planDraft, taxPercent: e.target.value })}
                    />
                  </Field>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={planDraft.priceIncludesTax}
                      onChange={(e) => setPlanDraft({ ...planDraft, priceIncludesTax: e.target.checked })}
                    />
                    Price already includes tax
                  </label>
                  <div className="flex items-end md:col-span-4">
                    <Button type="submit" isLoading={savePlan.isPending}>
                      Save plan
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}

function validatePlan(draft: PlanDraft): string | null {
  if (!isNonNegativeNumber(draft.creditAllowance) || !Number.isInteger(Number(draft.creditAllowance))) {
    return 'The credit allowance must be a whole number, zero or more.';
  }
  if (!draft.contractStart || !draft.contractEnd) return 'Enter the contract start and end dates.';
  if (draft.contractEnd < draft.contractStart) return 'The contract end date must be on or after the start date.';
  if (!isNonNegativeNumber(draft.priceAmountInr)) return 'Enter the price in rupees.';
  if (!isNonNegativeNumber(draft.taxPercent) || Number(draft.taxPercent) > 100) {
    return 'Tax must be between 0 and 100 percent.';
  }
  return null;
}

function SchoolRow({ school, onSetPlan }: { school: OwnerSchoolAiUsage; onSetPlan: () => void }) {
  const plan = school.plan;
  const used = plan ? Math.min(100, plan.percentUsed) : 0;
  const margin = school.marginToDateInr;
  return (
    <tr className="border-t border-slate-100 align-top">
      <td className="py-3">
        <div className="font-medium text-slate-900">{school.name}</div>
        <div className="text-xs text-slate-500">{school.slug}</div>
      </td>
      <td className="py-3">
        {plan ? (
          <>
            <div className="font-medium text-slate-900">{money(plan.totalInr)}</div>
            <div className="text-xs text-slate-500">
              Net {money(plan.netInr)} + tax {money(plan.taxInr)} · {plan.priceIncludesTax ? 'tax included' : 'tax added'}
            </div>
          </>
        ) : (
          <Badge tone="slate">No plan</Badge>
        )}
      </td>
      <td className="py-3">
        {plan ? (
          <>
            <div className="text-slate-900">
              {counts.format(plan.creditsUsed)} / {counts.format(plan.creditAllowance)} credits
            </div>
            <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-700" style={{ width: `${used}%` }} />
            </div>
          </>
        ) : (
          '—'
        )}
      </td>
      <td className="py-3">
        <div>{money(school.costToDateInr)}</div>
        <div className="text-xs text-slate-500">{counts.format(school.requestsToDate)} requests</div>
      </td>
      <td className={`py-3 ${margin !== null && margin < 0 ? 'text-rose-700' : 'text-slate-900'}`}>{money(margin)}</td>
      <td className="py-3 text-xs text-slate-600">
        {plan ? (
          <>
            {plan.contractStart} to {plan.contractEnd}
            {plan.expired ? (
              <div className="mt-1">
                <Badge tone="rose">Ended</Badge>
              </div>
            ) : null}
          </>
        ) : (
          '—'
        )}
      </td>
      <td className="py-3">
        {!plan ? (
          <Badge tone="slate">Not set</Badge>
        ) : plan.status === 'suspended' ? (
          <Badge tone="rose">Suspended</Badge>
        ) : (
          <Badge tone="emerald">Active</Badge>
        )}
      </td>
      <td className="py-3 text-right">
        <Button variant="outline" onClick={onSetPlan}>
          {plan ? 'Edit plan' : 'Set plan'}
        </Button>
      </td>
    </tr>
  );
}
