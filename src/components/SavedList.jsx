import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Button,
  Chip,
  SimpleGrid,
  Skeleton,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconBooks,
  IconSearch,
  IconSearchOff,
  IconX,
} from '@tabler/icons-react';
import CollectionCard from './CollectionCard.jsx';
import EmptyState from './EmptyState.jsx';
import classes from './SavedList.module.css';

const FILTERS = [
  { value: 'all', label: 'Все' },
  { value: 'npc', label: 'NPC' },
  { value: 'event', label: 'События' },
  { value: 'loot', label: 'Лут' },
  { value: 'encounter', label: 'Бои' },
];

function SkeletonCard() {
  return (
    <div className={classes.skeletonCard} aria-hidden="true">
      <Skeleton height={20} width={100} radius="xl" />
      <Skeleton height={26} width="78%" mt={18} />
      <Skeleton height={14} width="58%" mt={8} />
      <Skeleton height={14} width="42%" mt={6} />
      <div className={classes.skeletonFooter}>
        <Skeleton height={14} width={70} />
        <Skeleton height={34} width={150} radius="md" />
      </div>
    </div>
  );
}

export default function SavedList({
  items,
  status,
  error,
  total,
  allTotal,
  query,
  pageSize,
  sectionRef,
  setQuery,
  onOpen,
  onDelete,
  onGoGenerator,
  onRetry,
}) {
  const [filter, setFilter] = useState(query.type ?? 'all');
  const [search, setSearch] = useState(query.q ?? '');

  useEffect(() => {
    if (search === (query.q ?? '')) return undefined;
    const timer = setTimeout(() => {
      setQuery({ type: filter, q: search });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, query.q, filter, setQuery]);

  const handleFilter = (value) => {
    if (!value) return;
    setFilter(value);
    setQuery({ type: value, q: search });
  };

  const resetFilters = () => {
    setFilter('all');
    setSearch('');
    setQuery({ type: 'all', q: '' });
  };

  const showSkeletons = status === 'loading' && items.length === 0;
  const showCollectionEmpty = status === 'ready' && allTotal === 0;
  const showNoResults = status === 'ready' && allTotal > 0 && total === 0;

  if (showCollectionEmpty) {
    return (
      <section
        ref={sectionRef}
        tabIndex={-1}
        className={classes.collection}
        aria-label="Коллекция"
      >
        <EmptyState
          icon={IconBooks}
          title="Пока ничего не сохранено"
          text="Сгенерируй NPC, событие, лут или бой и нажми «Сохранить». Карточки будут ждать здесь."
          actionLabel="Сгенерировать"
          actionVariant="filled"
          onAction={onGoGenerator}
        />
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      className={classes.collection}
      aria-label="Коллекция"
      aria-busy={showSkeletons}
    >
      <div className={classes.toolbar}>
        <Chip.Group value={filter} onChange={handleFilter}>
          <div className={classes.filters}>
            {FILTERS.map((option) => (
              <Chip key={option.value} value={option.value}>
                {option.label}
              </Chip>
            ))}
          </div>
        </Chip.Group>

        <TextInput
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder="Поиск по названию"
          aria-label="Поиск по названию"
          leftSection={<IconSearch size={17} stroke={1.75} aria-hidden="true" />}
          rightSection={
            search ? (
              <ActionIcon
                variant="subtle"
                color="gray"
                onClick={() => setSearch('')}
                aria-label="Очистить поиск"
              >
                <IconX size={16} stroke={1.75} />
              </ActionIcon>
            ) : null
          }
          className={classes.search}
        />
      </div>

      {status === 'error' ? (
        <div className={classes.calm} role="status">
          <Text className={classes.calmTitle}>Данные появятся после восстановления связи</Text>
          <Text className={classes.calmText}>
            {error}. Генератор продолжает работать, а сохранение можно повторить.
          </Text>
          <Button variant="default" size="sm" mt="sm" onClick={onRetry}>
            Повторить загрузку
          </Button>
        </div>
      ) : null}

      {showSkeletons && (
        <Text className="dm-visually-hidden" role="status">Загрузка коллекции</Text>
      )}

      {showSkeletons && (
        <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="md" aria-label="Загрузка коллекции">
          {Array.from({ length: 6 }, (_, index) => (
            <SkeletonCard key={index} />
          ))}
        </SimpleGrid>
      )}

      {showNoResults && (
        <EmptyState
          icon={IconSearchOff}
          title="Ничего не найдено"
          text="Попробуй другой фильтр или запрос."
          actionLabel="Сбросить фильтры"
          onAction={resetFilters}
        />
      )}

      {!showSkeletons && status !== 'error' && items.length > 0 && (
        <>
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="md" className={classes.grid}>
            {items.map((item) => (
              <CollectionCard
                key={item.id}
                item={item}
                onOpen={onOpen}
                onDelete={onDelete}
              />
            ))}
          </SimpleGrid>
          {total > items.length && (
            <Text className={classes.limit}>
              Показаны первые {pageSize} из {total} карточек. Уточни фильтр, чтобы сузить выборку.
            </Text>
          )}
        </>
      )}
    </section>
  );
}
