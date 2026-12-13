import { useEffect, useRef, useState } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import EmptyState from './EmptyState.jsx';
import ResultSheet from './ResultSheet.jsx';

export default function ResultCard({
  anchorRef,
  result,
  stale,
  onReroll,
  onRegenerate,
  onCopy,
  onSave,
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const lockRef = useRef(false);

  useEffect(() => {
    setSaving(false);
    setSaved(false);
    setError('');
    lockRef.current = false;
  }, [result]);

  async function handleSave() {
    if (!result || lockRef.current || saved) return;
    lockRef.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave(result);
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Не удалось сохранить карточку');
    } finally {
      setSaving(false);
      lockRef.current = false;
    }
  }

  return (
    <div ref={anchorRef} className="result-anchor" aria-live="polite" aria-atomic="true">
      {result ? (
        <ResultSheet
          result={result}
          stale={stale}
          saving={saving}
          saved={saved}
          saveError={error}
          onReroll={onReroll}
          onCopy={() => onCopy(result)}
          onSave={handleSave}
          onRegenerate={onRegenerate}
        />
      ) : (
        <EmptyState
          icon={IconSparkles}
          title="Здесь появится результат"
          text="Выбери тип, настрой параметры и нажми «Сгенерировать». Понравившееся — сохрани в коллекцию."
        />
      )}
    </div>
  );
}
