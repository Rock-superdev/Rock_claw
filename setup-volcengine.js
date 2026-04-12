#!/usr/bin/env node
/**
 * 火山引擎快速配置脚本
 *
 * 使用方法：
 * node setup-volcengine.js <your-api-key>
 *
 * 示例：
 * node setup-volcengine.js abc123def456...
 */

const fs = require('fs');
const path = require('path');

const ENV_FILE = path.join(__dirname, '.env');
const BACKUP_SUFFIX = '.backup';

function main() {
  const apiKey = process.argv[2];

  if (!apiKey) {
    console.log('❌ 错误: 请提供火山引擎 API Key');
    console.log('\n使用方法:');
    console.log('  node setup-volcengine.js <your-api-key>');
    console.log('\n示例:');
    console.log('  node setup-volcengine.js abc123def456...');
    process.exit(1);
  }

  console.log('🌋 火山引擎配置工具');
  console.log('===================\n');

  // 检查 .env 文件是否存在
  if (!fs.existsSync(ENV_FILE)) {
    console.log(`❌ 错误: 找不到 .env 文件: ${ENV_FILE}`);
    console.log('\n请确保在项目根目录下运行此脚本');
    process.exit(1);
  }

  // 读取当前内容
  const currentContent = fs.readFileSync(ENV_FILE, 'utf-8');

  // 创建备份
  const backupFile = ENV_FILE + BACKUP_SUFFIX;
  fs.writeFileSync(backupFile, currentContent, 'utf-8');
  console.log(`✅ 已创建备份: ${backupFile}`);

  // 替换 API Key
  const updatedContent = currentContent.replace(
    /VOLCANO_ENGINE_API_KEY=.*/,
    `VOLCANO_ENGINE_API_KEY=${apiKey}`
  );

  // 如果没有找到 VOLCANO_ENGINE_API_KEY 行，添加它
  if (updatedContent === currentContent) {
    const newContent = currentContent.endsWith('\n')
      ? currentContent + `VOLCANO_ENGINE_API_KEY=${apiKey}\n`
      : currentContent + `\nVOLCANO_ENGINE_API_KEY=${apiKey}\n`;
    fs.writeFileSync(ENV_FILE, newContent, 'utf-8');
    console.log('✅ 已添加 VOLCANO_ENGINE_API_KEY 到 .env 文件');
  } else {
    fs.writeFileSync(ENV_FILE, updatedContent, 'utf-8');
    console.log('✅ 已更新 .env 文件中的 VOLCANO_ENGINE_API_KEY');
  }

  console.log('\n📝 配置详情:');
  console.log(`   API Key: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);
  console.log(`   文件: ${ENV_FILE}`);

  console.log('\n🔄 下一步:');
  console.log('   1. 重启后端 Gateway 服务');
  console.log('   2. 在前端控制面板中配置模型名称和 Base URL');
  console.log('   3. 开始使用火山引擎 Coding Plan');

  console.log('\n✨ 配置完成！');
}

main();
