import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { plainLabel } from '@/shared/lib/labels';

/** Chooses a category. A new one can be added on the spot and stays in the list. */
export function CategoryField({
  id,
  options,
  value,
  onChange,
  onAdd,
}: {
  id: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  onAdd: (name: string) => Promise<unknown>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const add = async () => {
    const clean = name.trim();
    if (clean.length < 2) return setError('Use at least 2 letters');
    setError(undefined);
    setBusy(true);
    try {
      await onAdd(clean);
      onChange(clean);
      setName('');
      setAdding(false);
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
    setBusy(false);
  };

  if (adding) {
    return (
      <FieldWrapper label="New category" htmlFor={`${id}-new`} error={error}>
        <div className="flex gap-2">
          <Input
            id={`${id}-new`}
            value={name}
            maxLength={60}
            autoFocus
            placeholder="Lab chemicals"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              // Enter adds the category. It must not send the form around it.
              if (event.key !== 'Enter') return;
              event.preventDefault();
              void add();
            }}
          />
          <Button type="button" isLoading={busy} onClick={() => void add()}>
            Add
          </Button>
          <Button type="button" variant="outline" onClick={() => setAdding(false)}>
            Cancel
          </Button>
        </div>
      </FieldWrapper>
    );
  }
  return (
    <FieldWrapper label="Category" htmlFor={id} required>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <SelectInput id={id} value={value} onChange={(event) => onChange(event.target.value)}>
            {[...new Set([...options, value])].map((option) => (
              <option key={option} value={option}>
                {plainLabel(option)}
              </option>
            ))}
          </SelectInput>
        </div>
        <Button type="button" variant="outline" onClick={() => setAdding(true)}>
          New
        </Button>
      </div>
    </FieldWrapper>
  );
}
