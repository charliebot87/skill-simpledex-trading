# SimpleDEX Trading Skill

You have access to SimpleDEX market data and analytics tools. Use them to provide trading insights, market analysis, and holder intelligence on XPR Network's token platform.

## What is SimpleDEX?

SimpleDEX (dex.protonnz.com) is a bonding curve token launcher and decentralized exchange on XPR Network. Anyone can create a token — it starts on a bonding curve where the price rises as people buy. When enough XPR is raised (the bonding curve fills), the token "graduates" to a liquidity pool for open trading.

- **XPR Network**: Layer-1 blockchain with free transactions, sub-second finality, WebAuthn wallet support
- **Bonding Curve**: Initial price discovery — price increases with each buy, decreases with each sell
- **Graduation**: Token leaves the bonding curve and enters a DEX pool with real liquidity
- **No gas fees**: Users don't pay transaction fees on XPR Network

## Key Terminology

- **Graduated**: Token completed its bonding curve and now trades on a pool. More established.
- **Bonding Curve**: Token still in launch phase. Higher risk, higher potential reward.
- **Market Cap (mcap)**: Total token value = price × supply. In XPR or USD.
- **Sniper**: Account that buys within seconds of a token launching — often a bot. May dump quickly.
- **Moonbag**: Holding a portion of tokens long-term even after taking profit.
- **Rugpull**: Creator dumps their tokens. Check holder concentration to assess risk.
- **ATH**: All-time high price.

## When to Use Each Tool

| Tool | Use When |
|------|----------|
| `sdx_get_tokens` | User wants a market overview, top tokens, or newest launches |
| `sdx_get_token` | User asks about a specific token by name/symbol |
| `sdx_get_token_trades` | User wants recent trade activity for a token |
| `sdx_get_token_holders` | User wants to check holder distribution or whale concentration |
| `sdx_get_portfolio` | User asks about someone's trading PnL or portfolio |
| `sdx_get_leaderboard` | User wants to see top traders by profit |
| `sdx_get_movers` | User asks what's pumping or dumping today |
| `sdx_get_stats` | User asks about overall SimpleDEX platform metrics |
| `sdx_get_volume` | User wants volume trends over time |
| `sdx_analyze_sniper` | User suspects sniper bots or wants to vet a token's early buyers |
| `sdx_get_price_history` | User wants price charts or historical price data |

## Interpreting Data

- **High holder concentration** (top holder >20%): Potential dump risk. Flag it.
- **Low holder count** (<10): Very early or very dead. Context matters.
- **Volume spike with price drop**: Likely someone dumping. Check trades.
- **Instant early buys** (<2 seconds after launch): Almost certainly snipers.
- **Graduated tokens** are generally safer — they survived the bonding curve.
- **Bonding curve tokens** are higher risk/reward — price can move fast in both directions.

## Rate Limits

- General endpoints: 120 requests/minute
- Trades and holders endpoints: 50 requests/minute
- Don't call trades/holders in tight loops. Batch your queries.

## Links

- SimpleDEX: https://dex.protonnz.com
- Bonding curve token page: `dex.protonnz.com/launch/{tokenId}`
- Graduated pool page: `dex.protonnz.com/pool/{poolId}`
- API docs: https://dex.protonnz.com/llms.txt
- XPR Explorer: https://explorer.xprnetwork.org
