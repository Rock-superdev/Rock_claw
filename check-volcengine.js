#!/usr/bin/env node
/**
 * 火山引擎配置检查脚本
 *
 * 检查：
 * 1. .env 文件是否存在
 * 2. VOLCANO_ENGINE_API_KEY 是否已配置
 * 3. 后端服务是否在运行
 * 4. 配置是否有效
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ENV_FILE = path.join(__dirname, '.env');
const GATEWAY_PORT = 18789;

console.log('🔍 火山引擎配置检查工具');
console.log('=========================\n');

let allChecksPassed = true;

// 检查 1: .env 文件是否存在
console.log('📂 检查 .env 文件...');
if (!fs.existsSync(ENV_FILE)) {
    console.log('  ❌ .env 文件不存在');
    console.log(`     期望位置: ${ENV_FILE}`);
    allChecksPassed = false;
} else {
    console.log('  ✅ .env 文件存在');

    // 检查 2: VOLCANO_ENGINE_API_KEY 是否已配置
    console.log('\n🔑 检查 API Key 配置...');
    const envContent = fs.readFileSync(ENV_FILE, 'utf-8');
    const apiKeyMatch = envContent.match(/VOLCANO_ENGINE_API_KEY=(.+)/);

    if (!apiKeyMatch) {
        console.log('  ❌ 未找到 VOLCANO_ENGINE_API_KEY 配置');
        console.log('     请在 .env 文件中添加: VOLCANO_ENGINE_API_KEY=your-key-here');
        allChecksPassed = false;
    } else {
        const apiKey = apiKeyMatch[1].trim();
        if (apiKey === '' || apiKey === 'your-volcengine-api-key-here' || apiKey.startsWith('your-')) {
            console.log('  ❌ API Key 未配置（使用默认值）');
            console.log(`     当前值: ${apiKey}`);
            allChecksPassed = false;
        } else {
            console.log('  ✅ API Key 已配置');
            console.log(`     Key: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);
        }
    }
}

// 检查 3: 后端服务是否在运行
console.log('\n🌐 检查后端服务...');
try {
    // Windows 命令
    const result = execSync(`netstat -ano | findstr :${GATEWAY_PORT}`, {
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
    });

    if (result.trim()) {
        console.log('  ✅ 后端服务正在运行');
        console.log(`     端口: ${GATEWAY_PORT}`);

        // 提取 PID
        const lines = result.trim().split('\n');
        const pidMatch = lines[0].match(/\s(\d+)\s*$/);
        if (pidMatch) {
            console.log(`     PID: ${pidMatch[1]}`);
        }
    } else {
        console.log(`  ❌ 后端服务未运行（端口 ${GATEWAY_PORT} 未监听）`);
        allChecksPassed = false;
    }
} catch (error) {
    console.log(`  ❌ 后端服务未运行（端口 ${GATEWAY_PORT} 未监听）`);
    allChecksPassed = false;
}

// 检查 4: 尝试连接 Gateway
console.log('\n🔗 检查 Gateway 连接...');
try {
    const fetch = require('node-fetch');
    const response = await fetch(`http://127.0.0.1:${GATEWAY_PORT}/health`);

    if (response.ok) {
        const data = await response.json();
        console.log('  ✅ Gateway 响应正常');
        console.log(`     状态: ${data.status || 'ok'}`);
    } else {
        console.log(`  ⚠️  Gateway 返回错误状态: ${response.status}`);
        allChecksPassed = false;
    }
} catch (error) {
    console.log('  ❌ 无法连接到 Gateway');
    console.log(`     错误: ${error.message}`);
    console.log('     提示: 请确保后端服务正在运行');
    allChecksPassed = false;
}

// 总结
console.log('\n' + '='.repeat(40));
if (allChecksPassed) {
    console.log('✅ 所有检查通过！');
    console.log('\n🎉 您可以开始使用火山引擎 Coding Plan 了');
    console.log('\n📝 下一步:');
    console.log('   1. 打开控制面板: http://localhost:5173/');
    console.log('   2. 进入 "设置" → "火山引擎"');
    console.log('   3. 选择模型并开始对话');
} else {
    console.log('❌ 检查未通过，请修复上述问题');
    console.log('\n💡 常见解决方案:');
    console.log('   • 配置 API Key: node setup-volcengine.js your-api-key');
    console.log('   • 重启后端: taskkill /F /PID [pid] && npx tsx src/entry.ts gateway run');
    console.log('   • 查看详细配置: 火山引擎配置指南.md');
}

console.log('\n');
