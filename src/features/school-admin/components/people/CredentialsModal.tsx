import { useState } from 'react';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

export interface Credentials {
  name: string;
  lines: Array<{ label: string; value: string }>;
  /** Something the admin should know about these logins. */
  note?: string;
}

export function CredentialsModal({ credentials, onClose }: { credentials: Credentials; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setBlocked(false);
      setCopied(key);
    } catch {
      setBlocked(true);
    }
  };
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={`Login for ${credentials.name}`} description="Copy this now. Passwords are not shown again.">
      <div className="space-y-4 text-sm">
        <ul className="divide-y divide-slate-200 rounded-xl bg-slate-100 px-4">
          {credentials.lines.map((line) => (
            <li key={line.label} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[13px] text-slate-600">{line.label}</p>
                <p className="font-semibold break-all select-all">{line.value}</p>
              </div>
              <Button variant="outline" aria-label={`Copy ${line.label}`} onClick={() => void copy(line.label, line.value)}>
                {copied === line.label ? 'Copied' : 'Copy'}
              </Button>
            </li>
          ))}
        </ul>
        {credentials.note ? <AlertBanner variant="warning" message={credentials.note} /> : null}
        {blocked ? <AlertBanner variant="error" message="Your browser blocked copying. Select the text and copy it yourself." /> : null}
        <div className="flex justify-end gap-2">
          <Button
            size="lg"
            variant="outline"
            onClick={() => void copy('all', [credentials.name, ...credentials.lines.map((l) => `${l.label}: ${l.value}`)].join('\n'))}
          >
            {copied === 'all' ? 'Copied' : 'Copy all'}
          </Button>
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
