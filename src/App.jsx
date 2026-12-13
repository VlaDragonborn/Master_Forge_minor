import { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from '@mantine/core';
import { api } from './api.js';
import { useAuth } from './auth/AuthProvider.jsx';
import { LOCATION_NAMES } from './data/locations.js';
import { RACES } from './data/npc.js';
import { TONE_VALUES } from './data/tones.js';
import {
  DIFFICULTY_VALUES,
  MAX_MONSTERS,
  RULESET_VALUES,
  TYPE_LABELS,
} from './data/meta.js';
import {
  LOOT_CATEGORY_VALUES,
  LOOT_SOURCE_VALUES,
} from './data/loot.js';
import { generate, toText } from './generators/index.js';
import { createRng } from './lib/rng.js';
import { notifyError, notifySuccess } from './lib/notify.jsx';
import { useSavedItems } from './hooks/useSavedItems.js';
import AppHeader from './components/AppHeader.jsx';
import ApiErrorBanner from './components/ApiErrorBanner.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import GeneratorPanel from './components/GeneratorPanel.jsx';
import ResultCard from './components/ResultCard.jsx';
import SavedList from './components/SavedList.jsx';
import ItemModal from './components/ItemModal.jsx';
import ConfirmDeleteModal from './components/ConfirmDeleteModal.jsx';

const DEFAULT_PARAMS = {
  type: 'npc',
  level: 5,
  tone: 'gloomy',
  ruleset: '5e',
  players: 4,
  allies: 0,
  monsterCount: 'auto',
  location: 'дорога',
  raceMode: 'any',
  race: null,
  source: 'сундук',
  category: 'any',
  difficulty: 'any',
};

const VALID_TYPES = Object.keys(TYPE_LABELS);
const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(number)));
};

function sanitizeParams(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const ruleset = RULESET_VALUES.includes(input.ruleset)
    ? input.ruleset
    : DEFAULT_PARAMS.ruleset;
  const rawDifficulty = DIFFICULTY_VALUES.includes(input.difficulty)
    ? input.difficulty
    : DEFAULT_PARAMS.difficulty;
  const difficulty =
    ruleset === '5.5' && rawDifficulty === 'deadly' ? 'high' : rawDifficulty;
  const countNumber = Number(input.monsterCount);
  const monsterCount =
    input.monsterCount === 'auto'
      ? 'auto'
      : Number.isFinite(countNumber) && countNumber >= 1
        ? Math.min(MAX_MONSTERS, Math.trunc(countNumber))
        : DEFAULT_PARAMS.monsterCount;

  return {
    ...DEFAULT_PARAMS,
    type: VALID_TYPES.includes(input.type) ? input.type : DEFAULT_PARAMS.type,
    level: clamp(input.level, 1, 20, DEFAULT_PARAMS.level),
    tone: TONE_VALUES.includes(input.tone) ? input.tone : DEFAULT_PARAMS.tone,
    ruleset,
    players: clamp(input.players, 1, 8, DEFAULT_PARAMS.players),
    allies: clamp(input.allies, 0, 6, DEFAULT_PARAMS.allies),
    monsterCount,
    location: LOCATION_NAMES.includes(input.location)
      ? input.location
      : DEFAULT_PARAMS.location,
    raceMode:
      input.raceMode === 'fixed' && RACES.includes(input.race) ? 'fixed' : 'any',
    race: RACES.includes(input.race) ? input.race : null,
    source: LOOT_SOURCE_VALUES.includes(input.source)
      ? input.source
      : DEFAULT_PARAMS.source,
    category: LOOT_CATEGORY_VALUES.includes(input.category)
      ? input.category
      : DEFAULT_PARAMS.category,
    difficulty,
  };
}

function paramsEqual(a, b) {
  return Object.keys(DEFAULT_PARAMS).every((key) => a[key] === b[key]);
}

function signature(result) {
  return JSON.stringify([
    result.title,
    result.table?.rows,
    result.sections,
    result.subtitle,
  ]);
}

export default function App() {
  const { status, user } = useAuth();
  if (status !== 'ready' || !user) return <AuthScreen />;
  return <ForgeApp key={user.id} />;
}

function ForgeApp() {
  const { user, logout } = useAuth();
  const [view, setView] = useState('generator');
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [result, setResult] = useState(null);
  const [lastParams, setLastParams] = useState(null);
  const [modalItem, setModalItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const recentRef = useRef([]);
  const resultRef = useRef(null);
  const openerRef = useRef(null);
  const collectionRef = useRef(null);
  const {
    items,
    status,
    error,
    total,
    allTotal,
    query,
    pageSize,
    save,
    remove,
    update,
    duplicate,
    refresh,
    setQuery,
  } = useSavedItems();

  useEffect(() => {
    api
      .getSettings()
      .then(({ settings }) => {
        if (settings?.params) setParams(sanitizeParams(settings.params));
      })
      .catch(() => {
        // Настройки не критичны: работаем с дефолтами.
      });
  }, []);

  const persistParams = useCallback((next) => {
    api.putSettings({ params: next }).catch(() => {
      // Настройки — не критичные данные.
    });
  }, []);

  const scrollToResult = useCallback(() => {
    if (!window.matchMedia('(max-width: 899px)').matches) return;
    window.requestAnimationFrame(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }, []);

  const generateWith = useCallback(
    (activeParams) => {
      let next = null;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const rng = createRng(Math.floor(Math.random() * 2 ** 32));
        const candidate = generate(activeParams.type, activeParams, rng);
        const key = signature(candidate);
        if (!recentRef.current.includes(key)) {
          next = candidate;
          recentRef.current = [...recentRef.current.slice(-4), key];
          break;
        }
        next = candidate;
      }
      setResult(next);
      setLastParams({ ...activeParams });
      persistParams(activeParams);
      scrollToResult();
    },
    [persistParams, scrollToResult]
  );

  const handleParamsChange = useCallback(
    (next) => {
      if (next.type !== params.type) {
        setResult(null);
        setLastParams(null);
      }
      setParams(next);
    },
    [params.type]
  );

  const handleGenerate = useCallback(() => {
    generateWith(params);
  }, [generateWith, params]);

  const handleReroll = useCallback(() => {
    generateWith(lastParams ?? params);
  }, [generateWith, lastParams, params]);

  const handleCopy = useCallback(async (value) => {
    try {
      await navigator.clipboard.writeText(toText(value));
      notifySuccess('Текст скопирован');
    } catch {
      notifyError('Не удалось скопировать текст');
    }
  }, []);

  const handleSave = useCallback(
    async (value) => {
      const item = await save(value);
      notifySuccess('Сохранено в коллекцию');
      return item;
    },
    [save]
  );

  const handleUpdate = useCallback(
    async (id, patch) => {
      const updated = await update(id, patch);
      setModalItem((current) => (current?.id === id ? updated : current));
      notifySuccess('Изменения сохранены');
      return updated;
    },
    [update]
  );

  const restoreFocus = useCallback((fallbackRef) => {
    const opener = openerRef.current;
    openerRef.current = null;
    window.setTimeout(() => {
      if (opener?.isConnected) {
        opener.focus();
        return;
      }
      fallbackRef?.current?.focus();
    }, 0);
  }, []);

  const openItem = useCallback((item) => {
    openerRef.current = document.activeElement;
    setModalItem(item);
  }, []);

  const closeItem = useCallback(() => {
    setModalItem(null);
    restoreFocus(collectionRef);
  }, [restoreFocus]);

  const handleDuplicate = useCallback(
    async (item) => {
      try {
        await duplicate(item.id);
        closeItem();
        notifySuccess('Копия создана');
      } catch (err) {
        notifyError(err.message);
      }
    },
    [closeItem, duplicate]
  );

  const requestDelete = useCallback((item) => {
    if (modalItem?.id === item.id) setModalItem(null);
    setDeleteTarget(item);
  }, [modalItem]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await remove(deleteTarget.id);
      if (modalItem?.id === deleteTarget.id) setModalItem(null);
      setDeleteTarget(null);
      restoreFocus(collectionRef);
      notifySuccess('Удалено');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, modalItem, remove, restoreFocus]);

  const handleView = useCallback(
    (next) => {
      setView(next);
      if (next === 'collection') refresh();
    },
    [refresh]
  );

  const stale = Boolean(result && lastParams && !paramsEqual(params, lastParams));

  return (
    <div className="app-frame">
      <AppHeader
        view={view}
        onView={handleView}
        savedCount={allTotal}
        user={user}
        onLogout={logout}
      />

      <ApiErrorBanner error={status === 'error' ? error : ''} onRetry={refresh} />

      <main className="app-main">
        {view === 'generator' ? (
          <div className="generator-layout">
            <GeneratorPanel
              params={params}
              onChange={handleParamsChange}
              onGenerate={handleGenerate}
            />
            <ResultCard
              anchorRef={resultRef}
              result={result}
              stale={stale}
              onReroll={handleReroll}
              onRegenerate={handleGenerate}
              onCopy={handleCopy}
              onSave={handleSave}
            />
          </div>
        ) : (
          <SavedList
            items={items}
            status={status}
            error={error}
            total={total}
            allTotal={allTotal}
            query={query}
            pageSize={pageSize}
            sectionRef={collectionRef}
            setQuery={setQuery}
            onOpen={openItem}
            onDelete={requestDelete}
            onGoGenerator={() => setView('generator')}
            onRetry={refresh}
          />
        )}
      </main>

      <footer className="app-footer">
        <Text component="span">
          Кузница Мастера · демо для D&amp;D 5e и 5.5 · данные хранятся в Supabase
        </Text>
      </footer>

      {modalItem && (
        <ItemModal
          item={modalItem}
          onClose={closeItem}
          onCopy={handleCopy}
          onUpdate={handleUpdate}
          onDelete={requestDelete}
          onDuplicate={handleDuplicate}
        />
      )}

      <ConfirmDeleteModal
        opened={Boolean(deleteTarget)}
        title={deleteTarget?.title ?? ''}
        loading={deleting}
        onCancel={() => {
          setDeleteTarget(null);
          restoreFocus(collectionRef);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
