import { useState } from 'react';
import { Plus } from 'lucide-react';

import { useFeed, type FeedSort } from '@/api';
import { CreateSheet } from '@/components/ActionSheets';
import { PendingList } from '@/components/Pending';
import { StatementCard } from '@/components/StatementCard';
import { Empty, LoadError, Loading } from '@/components/State';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { langName } from '@/lang';

const ALL_LANGS_KEY = 'vft:feed-all-langs';

export function Feed() {
  const { t, lang } = useI18n();
  const [sort, setSort] = useState<FeedSort>('weight');
  const [allLangs, setAllLangsState] = useState(() => {
    try {
      return localStorage.getItem(ALL_LANGS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const setAllLangs = (all: boolean) => {
    setAllLangsState(all);
    try {
      localStorage.setItem(ALL_LANGS_KEY, all ? '1' : '0');
    } catch {
      // storage may be unavailable; the choice then lasts for the session
    }
  };
  const [asking, setAsking] = useState(false);
  const feed = useFeed(sort, allLangs ? null : lang);

  const tabs: { id: FeedSort; label: string }[] = [
    { id: 'weight', label: t.feed.important },
    { id: 'new', label: t.feed.new },
    { id: 'active', label: t.feed.active },
  ];

  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-[13px] text-foreground/90">
        <span className="mr-1.5 font-display font-semibold text-warn uppercase">
          {t.beta.label}
        </span>
        {t.beta.notice}
      </p>
      {/* narrow screen: the ask button across the width, then the tabs and
          the language filter under each other; wide screen: one row, the
          tabs on the left, the filter and a compact ask button on the right */}
      <div className="space-y-3 lg:flex lg:items-center lg:gap-3 lg:space-y-0">
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="inline-flex items-center justify-center gap-1.5 w-full rounded-2xl bg-primary py-3 font-medium text-primary-foreground lg:order-last lg:w-auto lg:rounded-xl lg:px-5 lg:py-2"
        >
          <Plus size={18} />
          {t.actions.ask}
        </button>
        <div className="flex gap-1 rounded-xl bg-card p-1 lg:w-96">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSort(tab.id)}
              className={cn(
                'flex-1 rounded-lg py-1.5 text-sm',
                sort === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-hint',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* which topics are shown: in the interface language or in all; the
            selected option is highlighted, like the sort tabs */}
        <div className="flex justify-end lg:ml-auto">
          <div className="flex gap-1 rounded-lg bg-card p-0.5 text-[13px]">
            {[false, true].map((all) => (
              <button
                key={String(all)}
                type="button"
                onClick={() => setAllLangs(all)}
                className={cn(
                  'rounded-md px-2.5 py-1',
                  allLangs === all ? 'bg-border text-foreground' : 'text-hint',
                )}
              >
                {all ? t.feed.allLangs : langName(lang, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feed.isPending && <Loading />}
      {feed.isError && <LoadError onRetry={() => feed.refetch()} />}
      <PendingList parent={null} />
      {feed.data?.statements.length === 0 && <Empty text={t.feed.empty} />}
      {/* wide screen: two columns of questions, read row by row */}
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        {feed.data?.statements.map((s) => (
          <StatementCard key={s.address} statement={s} showResult />
        ))}
      </div>

      {asking && (
        <CreateSheet parent={null} pro onClose={() => setAsking(false)} />
      )}
    </div>
  );
}
