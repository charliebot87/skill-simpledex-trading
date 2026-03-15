/**
 * SimpleDEX Trading Skill
 *
 * Provides trading analytics, market data, holder analysis,
 * and sniper detection for SimpleDEX on XPR Network.
 *
 * API: https://indexer.protonnz.com
 * Docs: https://dex.protonnz.com/llms.txt
 */

interface SkillApi {
  registerTool(tool: {
    name: string;
    description: string;
    parameters: { type: 'object'; required?: string[]; properties: Record<string, unknown> };
    handler: (params: any) => Promise<unknown>;
  }): void;
  getConfig(): Record<string, unknown>;
}

const BASE_URL = 'https://indexer.protonnz.com';

async function apiFetch(path: string): Promise<any> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) {
    throw new Error(`SimpleDEX API error ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

function formatXpr(amount: number | string): string {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(n)) return '0 XPR';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M XPR`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K XPR`;
  return `${n.toFixed(2)} XPR`;
}

function formatUsd(amount: number | string): string {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(n)) return '$0.00';
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function formatPct(amount: number | string): string {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(n)) return '0%';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}%`;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function simpleDexTrading(api: SkillApi): void {

  // 1. sdx_get_tokens
  api.registerTool({
    name: 'sdx_get_tokens',
    description: 'List SimpleDEX tokens with price, market cap, and 24h volume. Returns compact token data sorted by market cap.',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of tokens to return (default 20, max 100)' },
        sort: { type: 'string', description: 'Sort order: "mcap" (default), "newest", "volume"' },
        graduated: { type: 'boolean', description: 'Filter: true = graduated only, false = bonding curve only, omit = all' },
      },
    },
    handler: async (params: { limit?: number; sort?: string; graduated?: boolean }) => {
      const limit = Math.min(params.limit || 20, 100);
      let url = `/api/tokens?fields=compact&limit=${limit}`;
      if (params.sort) url += `&sort=${params.sort}`;
      if (params.graduated !== undefined) url += `&graduated=${params.graduated}`;
      const data = await apiFetch(url);
      const tokens = Array.isArray(data) ? data : data.tokens || [];
      if (tokens.length === 0) return 'No tokens found.';

      const lines = tokens.map((t: any, i: number) => {
        const status = t.graduated ? '🎓' : '📈';
        const mcap = t.mcapXpr ? formatXpr(t.mcapXpr) : (t.mcap ? formatUsd(t.mcap) : 'N/A');
        const vol = t.volume24h ? formatXpr(t.volume24h) : 'N/A';
        const change = t.change24h !== undefined ? ` (${formatPct(t.change24h)})` : '';
        return `${i + 1}. ${status} ${t.symbol || t.name} — mcap: ${mcap}, 24h vol: ${vol}${change}`;
      });

      return `SimpleDEX Tokens (${tokens.length} results):\n${lines.join('\n')}`;
    },
  });

  // 2. sdx_get_token
  api.registerTool({
    name: 'sdx_get_token',
    description: 'Get detailed info for a single SimpleDEX token by symbol (e.g. CHARLIE, SNIPPY).',
    parameters: {
      type: 'object',
      required: ['symbol'],
      properties: {
        symbol: { type: 'string', description: 'Token symbol (case-insensitive)' },
      },
    },
    handler: async (params: { symbol: string }) => {
      const data = await apiFetch(`/api/tokens?symbol=${params.symbol.toUpperCase()}`);
      const tokens = Array.isArray(data) ? data : data.tokens || [];
      if (tokens.length === 0) return `Token ${params.symbol} not found.`;

      const t = tokens[0];
      const status = t.graduated ? 'Graduated (trading on pool)' : 'Bonding Curve';
      const lines = [
        `${t.symbol} — ${t.name || t.symbol}`,
        `Status: ${status}`,
        t.tokenId ? `Token ID: ${t.tokenId}` : null,
        t.creator ? `Creator: ${t.creator}` : null,
        t.priceXpr ? `Price: ${formatXpr(t.priceXpr)}` : (t.price ? `Price: ${formatUsd(t.price)}` : null),
        t.mcapXpr ? `Market Cap: ${formatXpr(t.mcapXpr)}` : (t.mcap ? `Market Cap: ${formatUsd(t.mcap)}` : null),
        t.volume24h ? `24h Volume: ${formatXpr(t.volume24h)}` : null,
        t.change24h !== undefined ? `24h Change: ${formatPct(t.change24h)}` : null,
        t.holders !== undefined ? `Holders: ${t.holders}` : null,
        t.totalTrades !== undefined ? `Total Trades: ${t.totalTrades}` : null,
        t.ath ? `ATH: ${formatXpr(t.ath)}` : null,
        t.createdAt ? `Created: ${t.createdAt}` : null,
        t.graduatedAt ? `Graduated: ${t.graduatedAt}` : null,
        t.poolId ? `Pool ID: ${t.poolId}` : null,
        t.description ? `Description: ${t.description}` : null,
        `Link: ${t.graduated ? `dex.protonnz.com/pool/${t.poolId || t.tokenId}` : `dex.protonnz.com/launch/${t.tokenId}`}`,
      ];
      return lines.filter(Boolean).join('\n');
    },
  });

  // 3. sdx_get_token_trades
  api.registerTool({
    name: 'sdx_get_token_trades',
    description: 'Get recent trade history for a token. Rate limited to 50 req/min.',
    parameters: {
      type: 'object',
      required: ['tokenId'],
      properties: {
        tokenId: { type: 'string', description: 'Token ID (numeric string)' },
        limit: { type: 'number', description: 'Number of trades (default 20, max 50)' },
        offset: { type: 'number', description: 'Offset for pagination (default 0)' },
      },
    },
    handler: async (params: { tokenId: string; limit?: number; offset?: number }) => {
      const limit = Math.min(params.limit || 20, 50);
      const offset = params.offset || 0;
      const data = await apiFetch(`/api/tokens/${params.tokenId}/trades?limit=${limit}&offset=${offset}`);
      const trades = Array.isArray(data) ? data : data.trades || [];
      if (trades.length === 0) return `No trades found for token ${params.tokenId}.`;

      const lines = trades.map((t: any) => {
        const side = t.side || (t.type === 'buy' ? 'BUY' : 'SELL');
        const amount = t.amountXpr ? formatXpr(t.amountXpr) : (t.amount ? formatXpr(t.amount) : 'N/A');
        const when = t.createdAt ? timeAgo(t.createdAt) : '';
        return `${side.toUpperCase()} ${amount} by ${t.account || t.buyer || t.seller || 'unknown'} ${when}`;
      });

      return `Trades for token ${params.tokenId} (${trades.length} results, offset ${offset}):\n${lines.join('\n')}`;
    },
  });

  // 4. sdx_get_token_holders
  api.registerTool({
    name: 'sdx_get_token_holders',
    description: 'Get holder list for a token with balances and percentages. Rate limited to 50 req/min.',
    parameters: {
      type: 'object',
      required: ['tokenId'],
      properties: {
        tokenId: { type: 'string', description: 'Token ID (numeric string)' },
        limit: { type: 'number', description: 'Number of holders (default 20, max 50)' },
      },
    },
    handler: async (params: { tokenId: string; limit?: number }) => {
      const limit = Math.min(params.limit || 20, 50);
      const data = await apiFetch(`/api/tokens/${params.tokenId}/holders?limit=${limit}`);
      const holders = Array.isArray(data) ? data : data.holders || [];
      if (holders.length === 0) return `No holders found for token ${params.tokenId}.`;

      const lines = holders.map((h: any, i: number) => {
        const pct = h.percentage !== undefined ? ` (${parseFloat(h.percentage).toFixed(1)}%)` : '';
        const balance = h.balance ? parseFloat(h.balance).toLocaleString() : 'N/A';
        return `${i + 1}. ${h.account || h.holder} — ${balance} tokens${pct}`;
      });

      return `Holders for token ${params.tokenId} (${holders.length} results):\n${lines.join('\n')}`;
    },
  });

  // 5. sdx_get_portfolio
  api.registerTool({
    name: 'sdx_get_portfolio',
    description: 'Get portfolio PnL breakdown for a XPR Network account. Shows profit/loss per token held.',
    parameters: {
      type: 'object',
      required: ['account'],
      properties: {
        account: { type: 'string', description: 'XPR Network account name (e.g. "charliebot")' },
      },
    },
    handler: async (params: { account: string }) => {
      const data = await apiFetch(`/api/portfolio/${params.account}/pnl`);
      const positions = Array.isArray(data) ? data : data.positions || data.tokens || [];
      if (positions.length === 0) return `No portfolio data for ${params.account}.`;

      let totalPnl = 0;
      const lines = positions.map((p: any) => {
        const pnl = p.pnl || p.profitLoss || 0;
        const pnlNum = typeof pnl === 'string' ? parseFloat(pnl) : pnl;
        totalPnl += pnlNum;
        const pnlStr = pnlNum >= 0 ? `+${formatXpr(pnlNum)}` : `-${formatXpr(Math.abs(pnlNum))}`;
        const symbol = p.symbol || p.tokenSymbol || 'UNKNOWN';
        return `${symbol}: ${pnlStr}`;
      });

      const totalStr = totalPnl >= 0 ? `+${formatXpr(totalPnl)}` : `-${formatXpr(Math.abs(totalPnl))}`;
      return `Portfolio PnL for ${params.account}:\n${lines.join('\n')}\n\nTotal PnL: ${totalStr}`;
    },
  });

  // 6. sdx_get_leaderboard
  api.registerTool({
    name: 'sdx_get_leaderboard',
    description: 'Get top traders ranked by profit on SimpleDEX.',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of traders (default 10, max 50)' },
      },
    },
    handler: async (params: { limit?: number }) => {
      const limit = Math.min(params.limit || 10, 50);
      const data = await apiFetch(`/api/leaderboard/profit?limit=${limit}`);
      const traders = Array.isArray(data) ? data : data.traders || data.leaderboard || [];
      if (traders.length === 0) return 'No leaderboard data available.';

      const lines = traders.map((t: any, i: number) => {
        const profit = t.profit || t.totalProfit || 0;
        const profitStr = formatXpr(typeof profit === 'string' ? parseFloat(profit) : profit);
        const trades = t.trades || t.totalTrades || 'N/A';
        return `${i + 1}. ${t.account || t.trader} — profit: ${profitStr}, trades: ${trades}`;
      });

      return `SimpleDEX Profit Leaderboard (top ${traders.length}):\n${lines.join('\n')}`;
    },
  });

  // 7. sdx_get_movers
  api.registerTool({
    name: 'sdx_get_movers',
    description: 'Get biggest gainers and losers by 24h price change on SimpleDEX.',
    parameters: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of movers (default 10)' },
      },
    },
    handler: async (params: { limit?: number }) => {
      const limit = params.limit || 10;
      const data = await apiFetch(`/api/movers?limit=${limit}`);

      const gainers = data.gainers || [];
      const losers = data.losers || [];

      const gainerLines = gainers.map((t: any, i: number) => {
        return `  ${i + 1}. ${t.symbol} ${formatPct(t.change24h)} — mcap: ${formatXpr(t.mcapXpr || t.mcap || 0)}`;
      });

      const loserLines = losers.map((t: any, i: number) => {
        return `  ${i + 1}. ${t.symbol} ${formatPct(t.change24h)} — mcap: ${formatXpr(t.mcapXpr || t.mcap || 0)}`;
      });

      return `📈 Top Gainers:\n${gainerLines.join('\n') || '  None'}\n\n📉 Top Losers:\n${loserLines.join('\n') || '  None'}`;
    },
  });

  // 8. sdx_get_stats
  api.registerTool({
    name: 'sdx_get_stats',
    description: 'Get SimpleDEX platform stats: total volume, fees collected, token count, etc.',
    parameters: {
      type: 'object',
      properties: {},
    },
    handler: async () => {
      const data = await apiFetch('/api/stats');
      const lines = [
        `SimpleDEX Platform Stats:`,
        data.totalVolume ? `Total Volume: ${formatXpr(data.totalVolume)}` : null,
        data.totalVolumeUsd ? `Total Volume (USD): ${formatUsd(data.totalVolumeUsd)}` : null,
        data.volume24h ? `24h Volume: ${formatXpr(data.volume24h)}` : null,
        data.totalFees ? `Total Fees: ${formatXpr(data.totalFees)}` : null,
        data.totalTokens !== undefined ? `Total Tokens: ${data.totalTokens}` : null,
        data.graduatedTokens !== undefined ? `Graduated: ${data.graduatedTokens}` : null,
        data.totalTrades !== undefined ? `Total Trades: ${data.totalTrades}` : null,
        data.uniqueTraders !== undefined ? `Unique Traders: ${data.uniqueTraders}` : null,
        data.totalBurned ? `Total Burned: ${formatXpr(data.totalBurned)}` : null,
      ];
      return lines.filter(Boolean).join('\n');
    },
  });

  // 9. sdx_get_volume
  api.registerTool({
    name: 'sdx_get_volume',
    description: 'Get daily volume time series for SimpleDEX. Shows trading volume over time.',
    parameters: {
      type: 'object',
      properties: {},
    },
    handler: async () => {
      const data = await apiFetch('/api/volume');

      if (data.totals) {
        const totalsLine = `Totals — Volume: ${formatXpr(data.totals.volume || 0)}, Trades: ${data.totals.trades || 'N/A'}`;
        const daily = data.daily || data.series || [];
        const recentDays = daily.slice(-7);
        const dayLines = recentDays.map((d: any) => {
          const date = d.date || d.day;
          const vol = formatXpr(d.volume || 0);
          const trades = d.trades || 'N/A';
          return `  ${date}: ${vol} (${trades} trades)`;
        });

        return `SimpleDEX Volume:\n${totalsLine}\n\nLast ${recentDays.length} days:\n${dayLines.join('\n')}`;
      }

      // Fallback if structure differs
      return `SimpleDEX Volume Data:\n${JSON.stringify(data, null, 2).slice(0, 1500)}`;
    },
  });

  // 10. sdx_analyze_sniper
  api.registerTool({
    name: 'sdx_analyze_sniper',
    description: 'Analyze early buyers of a token to detect potential sniper bots. Checks first N buyers, their buy timing, and whether they still hold.',
    parameters: {
      type: 'object',
      required: ['tokenId'],
      properties: {
        tokenId: { type: 'string', description: 'Token ID to analyze' },
        threshold: { type: 'number', description: 'Number of early trades to check (default 10)' },
      },
    },
    handler: async (params: { tokenId: string; threshold?: number }) => {
      const threshold = params.threshold || 10;

      // Fetch early trades and current holders in parallel
      const [tradesData, holdersData] = await Promise.all([
        apiFetch(`/api/tokens/${params.tokenId}/trades?limit=${threshold}&offset=0`),
        apiFetch(`/api/tokens/${params.tokenId}/holders?limit=50`),
      ]);

      const trades = Array.isArray(tradesData) ? tradesData : tradesData.trades || [];
      const holders = Array.isArray(holdersData) ? holdersData : holdersData.holders || [];

      if (trades.length === 0) return `No trade data available for token ${params.tokenId}.`;

      // Get the earliest trades (they come newest-first typically, so reverse)
      const earlyTrades = [...trades].reverse();
      const holderSet = new Set(holders.map((h: any) => h.account || h.holder));

      const firstTradeTime = earlyTrades[0]?.createdAt ? new Date(earlyTrades[0].createdAt).getTime() : 0;

      const analysis = earlyTrades.map((t: any, i: number) => {
        const account = t.account || t.buyer || t.seller || 'unknown';
        const side = (t.side || t.type || 'buy').toUpperCase();
        const amount = t.amountXpr ? formatXpr(t.amountXpr) : (t.amount ? formatXpr(t.amount) : 'N/A');
        const tradeTime = t.createdAt ? new Date(t.createdAt).getTime() : 0;
        const delaySeconds = firstTradeTime ? Math.floor((tradeTime - firstTradeTime) / 1000) : 0;
        const stillHolds = holderSet.has(account);
        const sniperFlags: string[] = [];

        if (i < 3 && delaySeconds < 5) sniperFlags.push('⚡ instant buy');
        if (side === 'BUY' && !stillHolds) sniperFlags.push('🏃 dumped');
        if (delaySeconds < 2 && i > 0) sniperFlags.push('🤖 bot-speed');

        const flagStr = sniperFlags.length > 0 ? ` [${sniperFlags.join(', ')}]` : '';
        const holdStatus = stillHolds ? '💎 holding' : '❌ sold';
        return `${i + 1}. ${account} — ${side} ${amount} at +${delaySeconds}s — ${holdStatus}${flagStr}`;
      });

      const suspiciousCount = analysis.filter((a: string) => a.includes('⚡') || a.includes('🤖')).length;

      return [
        `Sniper Analysis for token ${params.tokenId}:`,
        `Early trades analyzed: ${earlyTrades.length}`,
        `Suspicious accounts: ${suspiciousCount}`,
        '',
        ...analysis,
        '',
        suspiciousCount > 2
          ? '⚠️ High sniper activity detected — multiple instant buys in first seconds.'
          : suspiciousCount > 0
          ? '⚡ Some sniper activity detected — a few fast early buyers.'
          : '✅ No obvious sniper activity — normal organic buying pattern.',
      ].join('\n');
    },
  });

  // 11. sdx_get_price_history
  api.registerTool({
    name: 'sdx_get_price_history',
    description: 'Get 30-day price history for a token. Returns price data at 5-minute intervals.',
    parameters: {
      type: 'object',
      required: ['symbol'],
      properties: {
        symbol: { type: 'string', description: 'Token symbol (e.g. CHARLIE)' },
      },
    },
    handler: async (params: { symbol: string }) => {
      const data = await apiFetch(`/api/prices/${params.symbol.toUpperCase()}/history`);
      const prices = Array.isArray(data) ? data : data.prices || data.history || [];
      if (prices.length === 0) return `No price history for ${params.symbol}.`;

      // Summarize: show daily OHLC from 5min data
      const dailyMap = new Map<string, { open: number; high: number; low: number; close: number }>();

      for (const p of prices) {
        const date = (p.date || p.timestamp || '').slice(0, 10);
        const price = parseFloat(p.price || p.close || p.priceXpr || 0);
        if (!date || isNaN(price)) continue;

        if (!dailyMap.has(date)) {
          dailyMap.set(date, { open: price, high: price, low: price, close: price });
        } else {
          const d = dailyMap.get(date)!;
          d.high = Math.max(d.high, price);
          d.low = Math.min(d.low, price);
          d.close = price;
        }
      }

      const days = Array.from(dailyMap.entries()).slice(-14); // Last 14 days
      const lines = days.map(([date, d]) => {
        return `${date}: O:${d.open.toFixed(6)} H:${d.high.toFixed(6)} L:${d.low.toFixed(6)} C:${d.close.toFixed(6)}`;
      });

      const latest = days[days.length - 1];
      const earliest = days[0];
      let changePct = 0;
      if (latest && earliest && earliest[1].open > 0) {
        changePct = ((latest[1].close - earliest[1].open) / earliest[1].open) * 100;
      }

      return [
        `Price History for ${params.symbol.toUpperCase()} (last ${days.length} days):`,
        `Period change: ${formatPct(changePct)}`,
        '',
        ...lines,
      ].join('\n');
    },
  });
}
