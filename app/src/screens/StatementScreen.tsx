import { useState } from 'react';
import { useTonAddress } from '@tonconnect/ui-react';
import { isTMA } from '@tma.js/sdk-react';
import {
  ArrowBigUp,
  HandCoins,
  Heart,
  Link,
  Plus,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';

import {
  ApiError,
  useStatement,
  useWalletVotes,
  type Statement,
  type UrlChange,
} from '@/api';
import {
  CreateSheet,
  DeleteSheet,
  DonateSheet,
  UrlSheet,
  VoteSheet,
} from '@/components/ActionSheets';
import { PendingList } from '@/components/Pending';
import { ResultBar } from '@/components/ResultBar';
import { StatementCard, VoteStats } from '@/components/StatementCard';
import { Empty, LoadError, Loading } from '@/components/State';
import {
  CURRENCY,
  formatDate,
  formatGrams,
  sameAddress,
  shortAddress,
} from '@/format';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { navigate } from '@/router';
import { shareStatement, telegramLink } from '@/share';
import { useToast } from '@/components/Toast';

type OpenSheet =
  | { kind: 'vote' }
  | { kind: 'donate' }
  | { kind: 'argument'; pro: boolean }
  | { kind: 'delete' }
  | { kind: 'url' }
  | null;

export function StatementScreen({ address }: { address: string }) {
  const { t } = useI18n();
  const query = useStatement(address);
  const [side, setSide] = useState<'pro' | 'con'>('pro');
  const [sheet, setSheet] = useState<OpenSheet>(null);

  if (query.isPending) return <Loading />;
  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.status : 0;
    if (status === 404) return <Empty text={t.statement.notFound} />;
    if (status === 410) {
      const body = (query.error as ApiError).body as { deleted?: boolean };
      return (
        <Empty
          text={body?.deleted ? t.statement.deleted : t.statement.hidden}
        />
      );
    }
    return <LoadError onRetry={() => query.refetch()} />;
  }

  // url_history may be missing on an older indexer
  const { statement, pro, con, url_history = [] } = query.data;

  return (
    <div className="space-y-3">
      <Header
        statement={statement}
        onVote={() => setSheet({ kind: 'vote' })}
        onDonate={() => setSheet({ kind: 'donate' })}
        onDelete={() => setSheet({ kind: 'delete' })}
        onEditUrl={() => setSheet({ kind: 'url' })}
        urlHistory={url_history}
      />

      {/* narrow screen: one side at a time, switched by the tabs; wide
          screen: both sides next to each other, without the tabs */}
      <div className="flex gap-1 rounded-xl bg-card p-1 lg:hidden">
        {(['pro', 'con'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={cn(
              'flex-1 rounded-lg py-1.5 text-sm',
              side === s
                ? s === 'pro'
                  ? 'bg-pro text-background' /* light teal: dark text reads better */
                  : 'bg-con text-white'
                : 'text-hint',
            )}
          >
            {s === 'pro' ? t.statement.pro : t.statement.con} ·{' '}
            {s === 'pro' ? pro.length : con.length}
          </button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-4">
        {(['pro', 'con'] as const).map((s) => {
          const list = s === 'pro' ? pro : con;
          return (
            <section
              key={s}
              className={cn(
                'space-y-3',
                side === s ? 'block' : 'hidden lg:block',
              )}
            >
              <h2
                className={cn(
                  'hidden text-sm font-semibold uppercase lg:block',
                  s === 'pro' ? 'text-pro' : 'text-con',
                )}
              >
                {s === 'pro' ? t.statement.pro : t.statement.con} ·{' '}
                {list.length}
              </h2>
              <button
                type="button"
                onClick={() => setSheet({ kind: 'argument', pro: s === 'pro' })}
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 w-full rounded-2xl bg-card py-3 text-sm font-medium',
                  s === 'pro' ? 'text-pro' : 'text-con',
                )}
              >
                <Plus size={16} />
                {s === 'pro' ? t.actions.addPro : t.actions.addCon}
              </button>
              <PendingList parent={statement.address} pro={s === 'pro'} />
              {list.length === 0 && <Empty text={t.statement.noArguments} />}
              {list.map((arg) => (
                <StatementCard
                  key={arg.address}
                  statement={arg}
                  showResult={false}
                  contextLang={statement.lang}
                />
              ))}
            </section>
          );
        })}
      </div>

      {sheet?.kind === 'vote' && (
        <VoteSheet
          statement={statement.address}
          effect={statement.depth === 0 ? 'root' : statement.side}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === 'donate' && (
        <DonateSheet
          statement={statement.address}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === 'url' && (
        <UrlSheet
          statement={statement.address}
          current={statement.url}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === 'delete' && (
        <DeleteSheet
          statement={statement.address}
          onClose={() => setSheet(null)}
          onDeleted={() =>
            navigate(
              statement.depth > 0
                ? { name: 'statement', address: statement.parent }
                : { name: 'feed' },
            )
          }
        />
      )}
      {sheet?.kind === 'argument' && (
        <CreateSheet
          parent={statement.address}
          pro={sheet.pro}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

function Header({
  statement,
  onVote,
  onDonate,
  onDelete,
  onEditUrl,
  urlHistory,
}: {
  statement: Statement;
  onVote: () => void;
  onDonate: () => void;
  onDelete: () => void;
  onEditUrl: () => void;
  urlHistory: UrlChange[];
}) {
  const { t, lang } = useI18n();
  const [showHistory, setShowHistory] = useState(false);
  const toast = useToast();
  const wallet = useTonAddress();
  // only the author, and only while nobody has answered (the contract checks it too)
  const isAuthor = !!wallet && sameAddress(statement.author, wallet);
  // with the wallet's own vote here, the button changes it instead
  const myVotes = useWalletVotes(wallet || null);
  const voted = !!myVotes.data?.votes.some(
    (v) => !v.deleted && sameAddress(v.statement, statement.address),
  );
  const canDelete = isAuthor && statement.deletable;
  const lastChange = urlHistory[urlHistory.length - 1];
  const { result } = statement;
  // in the browser: the same statement in the Mini App, for a wallet in Telegram
  const tgLink = isTMA() ? '' : telegramLink(statement.address);

  const share = async () => {
    if (await shareStatement(statement.address, statement.text))
      toast(t.actions.copied);
  };

  return (
    <div className="rounded-2xl bg-card p-4">
      {statement.depth > 0 && (
        <span
          className={cn(
            'text-xs font-medium uppercase',
            statement.side === 'pro' ? 'text-pro' : 'text-con',
          )}
        >
          {statement.side === 'pro' ? t.statement.pro : t.statement.con}
        </span>
      )}
      <h1 className="text-lg leading-snug font-semibold break-words">
        {statement.text}
      </h1>

      {statement.url && (
        <a
          href={statement.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block truncate text-sm text-link"
        >
          {t.statement.source}: {statement.url}
        </a>
      )}

      {statement.url_changed && lastChange && (
        <div className="mt-1 text-xs text-hint">
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="underline decoration-dotted underline-offset-2"
          >
            {t.link.changed} {formatDate(lastChange.time, lang)}
          </button>
          {showHistory && (
            <ol className="mt-1 space-y-0.5">
              {urlHistory.map((h) => (
                <li key={h.time} className="break-all">
                  {formatDate(h.time, lang)} –{' '}
                  {h.url ? (
                    <a
                      href={h.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-link"
                    >
                      {h.url}
                    </a>
                  ) : (
                    t.link.none
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-hint">
        <VoteStats statement={statement} />
        <span>
          {t.statement.author}: {shortAddress(statement.author)}
        </span>
      </div>

      <div className="mt-3 space-y-1">
        <ResultBar pro={result.pro_weight} con={result.con_weight} />
        <div className="flex justify-between text-xs">
          <span className="text-pro">
            {t.statement.pro} {formatGrams(result.pro_amount)} {CURRENCY}
          </span>
          <span className="text-con">
            {t.statement.con} {formatGrams(result.con_amount)} {CURRENCY}
          </span>
        </div>
      </div>

      {/* icons only from 380 px: below that the three labels need the room */}
      <div className="mt-4 grid grid-cols-3 gap-2 text-sm font-medium">
        {/* a question is raised in the feed; an argument adds weight to its
            side, so its button has the side's color */}
        <button
          type="button"
          onClick={onVote}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5',
            statement.depth === 0
              ? 'bg-primary text-primary-foreground'
              : statement.side === 'pro'
                ? 'bg-pro text-background'
                : 'bg-con text-white',
          )}
        >
          {/* raising a question vs money behind an argument */}
          {statement.depth === 0 ? (
            <ArrowBigUp size={16} className="shrink-0 max-[379px]:hidden" />
          ) : (
            <HandCoins size={16} className="shrink-0 max-[379px]:hidden" />
          )}
          {voted
            ? t.vote.change
            : statement.depth === 0
              ? t.actions.boost
              : t.actions.support}
        </button>
        <button
          type="button"
          onClick={onDonate}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-secondary py-2.5 text-link"
        >
          <Heart size={16} className="shrink-0 max-[379px]:hidden" />
          {t.actions.donate}
        </button>
        <button
          type="button"
          onClick={share}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-secondary py-2.5 text-link"
        >
          <Share2 size={16} className="shrink-0 max-[379px]:hidden" />
          {t.actions.share}
        </button>
      </div>

      {statement.depth === 0 && (
        <p className="mt-2 text-xs text-hint">{t.votes.boostHint}</p>
      )}

      {tgLink && (
        <a
          href={tgLink}
          target="_blank"
          rel="noopener"
          className="mt-2 inline-flex items-center gap-1.5 text-sm text-link"
        >
          <Send size={14} className="shrink-0" />
          {t.actions.openInTelegram}
        </a>
      )}

      {isAuthor && (
        <div className="mt-2 flex gap-2 text-sm">
          <button
            type="button"
            onClick={onEditUrl}
            className="inline-flex items-center justify-center gap-1.5 flex-1 py-1.5 text-link"
          >
            <Link size={14} />
            {t.link.edit}
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center justify-center gap-1.5 flex-1 py-1.5 text-destructive"
            >
              <Trash2 size={14} />
              {t.remove.action}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
