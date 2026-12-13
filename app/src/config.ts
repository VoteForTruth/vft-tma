// Build-time settings, see .env.example.
export type Network = 'mainnet' | 'testnet';

export const config = {
  network: (import.meta.env.VITE_NETWORK ?? 'testnet') as Network,
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8080',
  master: import.meta.env.VITE_MASTER ?? '',
  // TON Connect wallets download the manifest by URL, so it must be public
  // (in development the Vite server generates it for the current origin)
  manifestUrl:
    import.meta.env.VITE_MANIFEST_URL ??
    `${window.location.origin}/tonconnect-manifest.json`,
  // t.me link of the Mini App, used for share links: https://t.me/<bot>/<app>
  appLink: import.meta.env.VITE_APP_LINK ?? '',
  // public Telegram group for opinions, ideas and questions (as Ether's
  // @etherapp_chat); a link in the profile
  communityLink: 'https://t.me/VoteForTruthChat',
  // the landing: what the project is and how it works; the logo in the header
  // leads to it in the interface language (English is the main one)
  landingUrl: {
    en: 'https://votefortruth.org/',
    ru: 'https://votefortruth.org/ru/',
  },
};
