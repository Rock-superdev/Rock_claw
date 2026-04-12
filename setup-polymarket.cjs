#!/usr/bin/env node
/**
 * Polymarket Autopilot Setup Script (飞书/Feishu 版本)
 *
 * 快速配置脚本 - Polymarket 预测市场纸面交易系统
 */

const fs = require('fs');
const path = require('path');

// Windows 路径处理
const homeDir = process.env.HOME || process.env.USERPROFILE || 'C:/Users/Administrator';
const CONFIG_PATH = path.join(homeDir, '.openclaw/openclaw.json');
const ENV_PATH = path.join(homeDir, '.openclaw/agents/main/agent/.env');
const DB_PATH = path.join(homeDir, '.openclaw/polymarket-paper-trading.db');

console.log('🎯 Polymarket Autopilot Setup (飞书/Feishu 版本)\n');

// 用户提供的飞书配置
const FEISHU_APP_ID = 'cli_a951f5ee3f385cb2';
const FEISHU_APP_SECRET = 'MEVB9CV2a7vIF3ccrQdaShGxRKwTMVh7';

// Step 1: 检查配置文件
console.log('Step 1: 检查 OpenClaw 配置...');

if (!fs.existsSync(CONFIG_PATH)) {
  console.error('❌ 未找到 OpenClaw 配置文件');
  console.log('   请确保 OpenClaw 已正确安装和运行');
  process.exit(1);
}

console.log('✅ 找到配置文件:', CONFIG_PATH);

// Step 2: 配置飞书通道
console.log('\nStep 2: 配置飞书机器人...');
console.log('   App ID:', FEISHU_APP_ID);
console.log('   App Secret: ********');

try {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

  // 确保 channels 和 plugins 对象存在
  if (!config.channels) config.channels = {};
  if (!config.plugins) config.plugins = { entries: {} };

  // 配置飞书通道
  config.channels.feishu = {
    enabled: true,
    appId: FEISHU_APP_ID,
    appSecret: {
      source: 'env',
      provider: 'default',
      id: 'FEISHU_APP_SECRET'
    },
    domain: 'feishu',
    connectionMode: 'websocket',
    groupPolicy: 'open',
    dmPolicy: 'open',
    requireMention: false
  };

  // 启用插件
  config.plugins.entries.feishu = { enabled: true };
  config.plugins.entries.browser = { enabled: true };

  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
  console.log('✅ 飞书通道已配置');
} catch (err) {
  console.error('❌ 配置更新失败:', err.message);
}

// Step 3: 创建数据库
console.log('\nStep 3: 创建数据库...');

const schema = `
CREATE TABLE IF NOT EXISTS paper_trades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  market_id TEXT NOT NULL,
  market_question TEXT,
  strategy TEXT NOT NULL,
  action TEXT NOT NULL,
  outcome_id TEXT,
  price REAL,
  shares REAL,
  reason TEXT,
  proof_url TEXT,
  status TEXT DEFAULT 'proposed'
);

CREATE TABLE IF NOT EXISTS portfolio (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  market_id TEXT NOT NULL,
  outcome_id TEXT,
  shares REAL,
  avg_price REAL,
  current_value REAL,
  unrealized_pnl REAL
);

CREATE TABLE IF NOT EXISTS daily_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date DATE UNIQUE,
  total_trades INTEGER,
  realized_pnl REAL,
  unrealized_pnl REAL,
  top_markets TEXT,
  report_text TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS config (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO config (key, value) VALUES ('paper_capital', '10000');
INSERT OR IGNORE INTO config (key, value) VALUES ('max_position_size', '500');
INSERT OR IGNORE INTO config (key, value) VALUES ('max_daily_loss', '200');
INSERT OR IGNORE INTO config (key, value) VALUES ('feishu_app_id', '${FEISHU_APP_ID}');
`;

// 创建 .db 目录
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// 写入数据库 schema 到文件
fs.writeFileSync(DB_PATH.replace('.db', '-schema.sql'), schema);
console.log('✅ 数据库 schema 已创建:', DB_PATH.replace('.db', '-schema.sql'));

// Step 4: 创建 .env 文件
console.log('\nStep 4: 创建环境变量配置...');

const envContent = `
# 飞书机器人配置
FEISHU_APP_ID=${FEISHU_APP_ID}
FEISHU_APP_SECRET=${FEISHU_APP_SECRET}

# Polymarket 数据库
POLYMARKET_DB_PATH=${DB_PATH}

# 交易参数
POLYMARKET_PAPER_CAPITAL=10000
POLYMARKET_MAX_POSITION=500
POLYMARKET_MAX_DAILY_LOSS=200
`;

// 创建 .env 目录
const envDir = path.dirname(ENV_PATH);
if (!fs.existsSync(envDir)) {
  try {
    fs.mkdirSync(envDir, { recursive: true });
  } catch (e) {
    // 忽略错误
  }
}

try {
  fs.writeFileSync(ENV_PATH, envContent);
  console.log('✅ 环境变量已配置:', ENV_PATH);
} catch (err) {
  console.log('⚠️  无法写入 .env 文件，请手动创建');
  console.log('   文件位置:', ENV_PATH);
  console.log(envContent);
}

// Step 5: 使用说明
console.log('\n' + '='.repeat(50));
console.log('✨ 配置完成！');
console.log('='.repeat(50));

console.log('\n📋 后续步骤：');
console.log('\n1. 在飞书中创建机器人测试群组');
console.log('2. 将应用添加到群组（作为机器人）');
console.log('3. 启动机器人并发送测试消息验证连接');

console.log('\n💻 命令行操作：');
console.log('\n# 重启 OpenClaw Gateway');
console.log('openclaw gateway restart');
console.log('\n# 等待连接后，在飞书群组中发送测试消息');
console.log('测试消息：你好');

console.log('\n⏰ 设置定时任务（可选）：');
console.log('\n# 每 15 分钟监控市场');
console.log('openclaw cron add --name polymarket:monitor \\');
console.log('  --schedule "*/15 * * * *" \\');
console.log('  --skill polymarket-autopilot \\');
console.log('  --prompt "运行 Polymarket 市场监控"');

console.log('\n# 每天上午 9 点生成报告');
console.log('openclaw cron add --name polymarket:daily-report \\');
console.log('  --schedule "0 9 * * *" \\');
console.log('  --skill polymarket-autopilot \\');
console.log('  --prompt "生成每日 Polymarket 交易报告"');

console.log('\n📖 详细说明: skills/polymarket-autopilot/SKILL.md');
console.log('\n' + '='.repeat(50));
