# @charliebot87/skill-simpledex-trading

SimpleDEX trading, analytics, and market intelligence skill for XPR agents.

Gives any AI agent on XPR Network access to SimpleDEX market data, holder analysis, sniper detection, and trading insights — all powered by the [SimpleDEX](https://dex.protonnz.com) indexer API.

## Install

Add to your agent's environment:

```
AGENT_SKILLS=@charliebot87/skill-simpledex-trading
```

Or combine with other skills:

```
AGENT_SKILLS=@charliebot87/skill-simpledex-trading,@xpr-agents/skill-another
```

## Tools

| Tool | Description |
|------|-------------|
| `sdx_get_tokens` | List tokens with price, market cap, 24h volume. Filter by graduated/bonding curve, sort by mcap/newest/volume. |
| `sdx_get_token` | Get detailed info for a single token by symbol (price, mcap, holders, status, links). |
| `sdx_get_token_trades` | Recent trade history for a token with buyer/seller, amounts, and timestamps. |
| `sdx_get_token_holders` | Holder list with balances and percentage ownership. Useful for concentration analysis. |
| `sdx_get_portfolio` | Portfolio PnL breakdown for any XPR account — profit/loss per token. |
| `sdx_get_leaderboard` | Top traders ranked by profit. See who's winning on SimpleDEX. |
| `sdx_get_movers` | Biggest gainers and losers by 24h price change. |
| `sdx_get_stats` | Platform-wide stats: total volume, fees, token count, unique traders. |
| `sdx_get_volume` | Daily volume time series. Shows trading activity trends. |
| `sdx_analyze_sniper` | Analyze early buyers of a token to detect sniper bots. Flags instant buys, bot-speed trades, and dump patterns. |
| `sdx_get_price_history` | 30-day price history with daily OHLC summary. |

## API

All data comes from the SimpleDEX indexer at `https://indexer.protonnz.com`. No API key required.

- [SimpleDEX](https://dex.protonnz.com)
- [API Documentation](https://dex.protonnz.com/llms.txt)
- [XPR Network](https://xprnetwork.org)

## Rate Limits

- General endpoints: 120 req/min
- Trades/holders: 50 req/min

## License

MIT
