import { useState } from 'react';
import { KeyRound, Plug, Sparkles } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import type { AiSettingsView } from '@/shared/types/aiDoubts';
import { ALLOWED_DIMENSIONS } from '../constants';
import { useAiModels, usePlatformAiSettings, useTestPlatformAi, useUpdatePlatformAi } from '../hooks/usePlatformAi';

type Notice = { tone: 'success' | 'error'; text: string } | null;

const selectClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';

/** Keeps the saved model selectable even if the live list does not include it. */
function withCurrent(options: Array<{ id: string; displayName: string }>, current: string) {
  if (!current || options.some((o) => o.id === current)) return options;
  return [{ id: current, displayName: `${current} (saved)` }, ...options];
}

export function PlatformAiSettingsPage() {
  const settings = usePlatformAiSettings();
  const current = settings.data;
  const [notice, setNotice] = useState<Notice>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Settings"
        subtitle="Gemini powers the Adaptive Doubt Chatbot and note search for every school. Only you can change these settings."
      />

      {notice ? <AlertBanner variant={notice.tone === 'error' ? 'error' : 'success'} message={notice.text} /> : null}
      {settings.error ? <AlertBanner variant="error" message={getSafeErrorMessage(settings.error)} /> : null}

      {!current ? (
        <SkeletonBlock className="h-80" />
      ) : (
        // Remounting on a new save keeps the form in step with the server without copying state in an effect.
        <AiSettingsForm key={current.updatedAt ?? 'initial'} current={current} onNotice={setNotice} />
      )}
    </div>
  );
}

function AiSettingsForm({
  current,
  onNotice,
}: {
  current: AiSettingsView;
  onNotice: (notice: Notice) => void;
}) {
  const models = useAiModels(current.apiKeyConfigured);
  const update = useUpdatePlatformAi();
  const test = useTestPlatformAi();

  const [enabled, setEnabled] = useState(current.enabled);
  const [chatModel, setChatModel] = useState(current.chatModel);
  const [embeddingModel, setEmbeddingModel] = useState(current.embeddingModel);
  const [dimensions, setDimensions] = useState(current.embeddingDimensions);
  const [newKey, setNewKey] = useState('');

  const chatOptions = withCurrent(models.data?.chat ?? [], chatModel);
  const embeddingOptions = withCurrent(models.data?.embedding ?? [], embeddingModel);

  const saveSettings = () => {
    onNotice(null);
    update.mutate(
      { enabled, chatModel, embeddingModel, embeddingDimensions: dimensions },
      {
        onSuccess: () => onNotice({ tone: 'success', text: 'AI settings saved.' }),
        onError: (error) => onNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  };

  const saveKey = () => {
    onNotice(null);
    update.mutate(
      { apiKey: newKey.trim() },
      {
        onSuccess: () => {
          setNewKey('');
          onNotice({ tone: 'success', text: 'Gemini API key saved (stored encrypted).' });
        },
        onError: (error) => onNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  };

  const removeKey = () => {
    onNotice(null);
    update.mutate(
      { apiKey: null, enabled: false },
      {
        onSuccess: () => onNotice({ tone: 'success', text: 'API key removed and AI turned off.' }),
        onError: (error) => onNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  };

  const runTest = () => {
    onNotice(null);
    test.mutate(undefined, {
      onSuccess: (result) =>
        onNotice({
          tone: 'success',
          text: `Connection works. Chat model ${result.chatModel}, embeddings ${result.embeddingModel} (${result.dimensions} dimensions).`,
        }),
      onError: (error) => onNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader
          title="Gemini API key"
          description="Stored encrypted. It is never shown again after you save it."
          action={
            <Badge tone={current.apiKeyConfigured ? 'emerald' : 'slate'}>
              {current.apiKeyConfigured ? `Saved · ••••${current.apiKeyHint ?? ''}` : 'No key yet'}
            </Badge>
          }
        />
        <CardContent className="space-y-4">
          {!current.encryptionKeyConfigured ? (
            <AlertBanner
              variant="error"
              message="The server has no AI_SETTINGS_ENCRYPTION_KEY set, so keys cannot be saved. Ask the developer to add it to the server settings."
            />
          ) : null}
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            New API key
            <input
              type="password"
              autoComplete="off"
              value={newKey}
              onChange={(event) => setNewKey(event.target.value)}
              placeholder={current.apiKeyConfigured ? 'Enter a new key to replace the saved one' : 'Paste your Gemini API key'}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={saveKey} disabled={newKey.trim().length < 20 || update.isPending}>
              <KeyRound className="h-4 w-4" /> Save key
            </Button>
            {current.apiKeyConfigured ? (
              <Button size="sm" variant="outline" onClick={removeKey} disabled={update.isPending}>
                Remove key
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="Models and switch"
          description={
            models.data?.source === 'live'
              ? 'Model list loaded live from Gemini with your key.'
              : 'Showing the default model list. Save a key to load the live list.'
          }
          action={<Badge tone={enabled ? 'emerald' : 'slate'}>{enabled ? 'AI on' : 'AI off'}</Badge>}
        />
        <CardContent className="space-y-4">
          <label className="flex items-center gap-3 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Turn on the Adaptive Doubt Chatbot for schools
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Chat model (answers)
            <select className={selectClass} value={chatModel} onChange={(e) => setChatModel(e.target.value)}>
              {chatOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} · {m.id}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Embedding model (note search)
            <select className={selectClass} value={embeddingModel} onChange={(e) => setEmbeddingModel(e.target.value)}>
              {embeddingOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} · {m.id}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Embedding size
            <select className={selectClass} value={dimensions} onChange={(e) => setDimensions(Number(e.target.value))}>
              {ALLOWED_DIMENSIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <span className="font-normal text-slate-500">Changing the size means teachers must publish their notes again.</span>
          </label>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={saveSettings} disabled={update.isPending}>
              <Sparkles className="h-4 w-4" /> Save settings
            </Button>
            <Button size="sm" variant="outline" onClick={runTest} disabled={!current.apiKeyConfigured || test.isPending}>
              <Plug className="h-4 w-4" /> Test connection
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
