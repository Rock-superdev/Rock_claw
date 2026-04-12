---
name: polymarket-autopilot
description: Automated paper trading system for Polymarket prediction markets. Monitors market conditions, executes trading strategies (TAIL, BONDING, SPREAD), logs all trades to database, and generates daily reports.
---

# Polymarket Autopilot

## Overview

Autonomous paper trading system that monitors Polymarket prediction markets, executes trading strategies, and generates reports. All trades are simulated (no real money).

## Prerequisites

1. **Feishu Bot** configured and connected (飞书机器人)
2. **Database** for logging trades and portfolio (SQLite/PostgreSQL)
3. **Browser/Web Fetch** access for Polymarket API
4. **Cron Scheduler** for periodic monitoring

## Configuration

### Database Schema

The system requires two tables:

```sql
-- Paper trades log
CREATE TABLE paper_trades (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT NOW(),
  market_id TEXT NOT NULL,
  market_question TEXT,
  strategy TEXT NOT NULL, -- 'TAIL', 'BONDING', 'SPREAD'
  action TEXT NOT NULL,   -- 'BUY' or 'SELL'
  outcome_id TEXT,
  price DECIMAL(10, 4),
  shares DECIMAL(10, 4),
  reason TEXT,
  proof_url TEXT
);

-- Portfolio tracking
CREATE TABLE portfolio (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT NOW(),
  market_id TEXT NOT NULL,
  outcome_id TEXT,
  shares DECIMAL(10, 4),
  avg_price DECIMAL(10, 4),
  current_value DECIMAL(10, 4),
  unrealized_pnl DECIMAL(10, 4)
);

-- Daily reports
CREATE TABLE daily_reports (
  id SERIAL PRIMARY KEY,
  date DATE UNIQUE,
  total_trades INTEGER,
  realized_pnl DECIMAL(10, 2),
  unrealized_pnl DECIMAL(10, 2),
  top_markets TEXT,
  report_text TEXT
);
```

### Feishu Configuration

Set environment variables or config:
- `FEISHU_APP_ID`: Your Feishu app ID
- `FEISHU_APP_SECRET`: Your Feishu app secret
- `FEISHU_REPORT_CHAT_ID`: Chat/group ID for daily reports
- `FEISHU_ALERT_CHAT_ID`: Chat/group ID for urgent alerts

飞书配置方式：
1. 在飞书开放平台创建企业自建应用
2. 获取 App ID 和 App Secret
3. 配置机器人权限（消息发送、接收）
4. 获取目标群组的 open_chat_id

## Trading Strategies

### 1. TAIL Strategy
- **Purpose**: Hedge against extreme events
- **Logic**: Buy YES on low-probability outcomes with high payout potential
- **Entry**: Price < 5%, impactful outcome
- **Exit**: Price drops 50% from entry or event resolves

### 2. BONDING Strategy
- **Purpose**: Earn yield on prediction markets
- **Logic**: Provide liquidity by providing both sides
- **Entry**: Find markets with tight spreads
- **Exit**: When spread widens beyond threshold

### 3. SPREAD Strategy
- **Purpose**: Arbitrage price discrepancies
- **Logic**: Exploit price differences across related markets
- **Entry**: Spread > 2% between correlated markets
- **Exit**: When spread converges

## Workflow

### Initialization (Run once)

1. Create database tables
2. Initialize portfolio with $10,000 paper capital
3. Configure Feishu bot and chat group
4. Set up cron jobs for monitoring

### Daily Monitoring (Every 15 minutes)

1. Fetch active markets from Polymarket API
2. Apply each strategy's entry/exit logic
3. Log proposed trades to database (with status='proposed')
4. Calculate portfolio value and PnL

### Trade Execution (Simulated)

1. Review proposed trades
2. Update trade status to 'executed'
3. Update portfolio holdings
4. Record execution price and timestamp

### Daily Report (9 AM daily)

1. Summarize yesterday's trades
2. Calculate total PnL
3. Identify best/worst performing markets
4. Send formatted report to Feishu (飞书)

## Cron Job Configuration

```bash
# Market monitoring (every 15 minutes)
openclaw cron add --name polymarket:monitor \
  --schedule "*/15 * * * *" \
  --skill polymarket-autopilot \
  --prompt "Run Polymarket market monitoring and execute trading strategies"

# Daily report (9 AM daily)
openclaw cron add --name polymarket:daily-report \
  --schedule "0 9 * * *" \
  --skill polymarket-autopilot \
  --prompt "Generate and send daily Polymarket trading report"
```

## Polymarket API Endpoints

Base URL: `https://polymarket.com/api`

- **GET /markets**: List active markets
- **GET /markets/{id}**: Get market details
- **GET /markets/{id}/orders**: Get order book
- **GET /positions**: Get current positions (requires auth)

## Commands

### Start Monitoring
```
Start automated paper trading with 15-minute monitoring intervals
```

### Generate Report
```
Generate daily trading report with PnL breakdown and send to Feishu (飞书)
```

### View Portfolio
```
Show current paper portfolio positions and total value
```

### Stop Trading
```
Halt all automated trading and close open positions
```

## Safety Rules

1. **Never execute real trades** - This is paper trading only
2. **Max position size**: $500 per market
3. **Max daily loss**: $200 (stop trading if exceeded)
4. **Alert on anomalies**: Unusual price movements, API errors
5. **Log everything**: Every proposed trade must be logged before execution

## Required Confirmations

Before starting:
1. Confirm Feishu bot is receiving test messages (确认飞书机器人能接收测试消息)
2. Confirm database tables are created (确认数据库表已创建)
3. Confirm paper capital amount (default $10,000) (确认纸面资金金额)
4. Confirm strategy parameters (确认交易策略参数)

## Exit Conditions

Stop trading and alert if:
- Daily loss exceeds $200 (每日损失超过 $200)
- API returns errors for 3 consecutive cycles (API 连续 3 次返回错误)
- Portfolio value drops below $8,000 (投资组合价值低于 $8,000)
- Unexpected market conditions detected (检测到异常市场条件)

Alerts will be sent to Feishu (飞书) group chat.
