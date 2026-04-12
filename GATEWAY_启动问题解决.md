# 🚨 Gateway 启动问题 - 内存不足解决方案

## 问题描述

```
Fatal process out of memory: Worklist::Segment::Create
```

这是因为使用 `tsx` 直接运行 TypeScript 需要大量内存来实时编译代码。

---

## ✅ 解决方案

### ⭐ 方案 0：使用编译后的版本（强烈推荐，最佳方案）

**问题根源**：`tsx` 实时编译 TypeScript 需要大量内存（项目有 105+ 个 workspace 包）

**解决方法**：使用预编译的 JavaScript 文件

✅ **推荐启动方式**：
```cmd
cd e:/AI改变世界/【openclaw】/openclaw-main
set NODE_OPTIONS=--max-old-space-size=4096
node dist/entry.js gateway run
```

或直接双击运行已更新的批处理脚本：
- **start-gateway.bat** ✅ 已更新使用编译版本
- **start-gateway-optimized.bat** ✅ 已更新使用编译版本
- **start-gateway-minimal.bat** ✅ 已更新使用编译版本

**优势**：
- ✅ 内存需求从 8GB+ 降低到 4GB
- ✅ 启动速度更快
- ✅ 稳定性更高

---

### 方案 1：释放内存后重试（不推荐，优先使用方案 0）

1. **关闭占用内存的应用程序**：
   - 关闭浏览器（Chrome、Edge 等）
   - 关闭 IDE（VSCode、WebStorm 等）
   - 关闭其他不必要的应用

2. **在新的终端中启动**：
   ```cmd
   cd e:/AI改变世界/【openclaw】/openclaw-main
   set NODE_OPTIONS=--max-old-space-size=8192
   npx tsx src/entry.ts gateway run
   ```

### 方案 2：使用批处理脚本（推荐）

双击运行项目根目录下的脚本：
- **start-gateway.bat** - 标准启动
- **start-gateway-optimized.bat** - 高内存优化版本

### 方案 3：增加系统虚拟内存

如果物理内存不足，可以增加虚拟内存：

1. 右键"此电脑" → "属性"
2. "高级系统设置" → "高级" → "性能设置"
3. "高级" → "虚拟内存"
4. 设置自定义大小：
   - 初始大小：8192 MB
   - 最大大小：16384 MB
5. 重启计算机

### 方案 4：等待并重试

有时只是临时内存不足，可以：
1. 等待 1-2 分钟
2. 重启计算机
3. 只运行 Gateway，不运行其他服务

---

## 🔍 诊断步骤

### 检查可用内存

```cmd
wmic OS get FreePhysicalMemory,TotalVisibleMemorySize
```

### 查看进程内存使用

```cmd
tasklist /fi "imagename eq node.exe"
```

---

## 📋 手动启动步骤

### 步骤 1：打开新的 CMD 终端

### 步骤 2：进入项目目录

```cmd
cd e:/AI改变世界/【openclaw】/openclaw-main
```

### 步骤 3：设置环境变量并启动

**推荐方式（使用编译后的版本）**：
```cmd
set NODE_OPTIONS=--max-old-space-size=4096
node dist/entry.js gateway run
```

**旧方式（不推荐，内存需求高）**：
```cmd
set NODE_OPTIONS=--max-old-space-size=8192
npx tsx src/entry.ts gateway run
```

### 步骤 4：验证服务

打开新的 CMD：

```cmd
curl http://127.0.0.1:18789/health
```

应返回：
```json
{"ok":true,"status":"live"}
```

---

## 🛠️ 故障排查

### 错误：端口被占用

```cmd
netstat -ano | findstr 18789
taskkill /F /PID [进程ID]
```

### 错误：依赖未安装

```cmd
cd e:/AI改变世界/【openclaw】/openclaw-main
pnpm install
```

### 错误：配置文件无效

检查 `.env` 和 `~/.openclaw/openclaw.json` 是否存在且格式正确

---

## 💡 推荐启动方式

### ⭐ 最佳方式（已更新）：

1. 双击运行 `start-gateway.bat` 或 `start-gateway-optimized.bat`
2. 等待服务启动（约 20-30 秒）
3. 验证服务：`curl http://127.0.0.1:18789/health`

**注意**：所有启动脚本已更新为使用编译后的版本，内存需求大幅降低！

### 手动启动（推荐）：

```cmd
cd e:/AI改变世界/【openclaw】/openclaw-main
set NODE_OPTIONS=--max-old-space-size=4096
node dist/entry.js gateway run
```

### 如果仍然失败：

1. 重启计算机
2. 只启动 Gateway，不启动前端
3. 检查是否有其他 node 进程占用内存

---

## 📞 需要帮助？

如果以上方案都无法解决问题，请：

1. 记录完整的错误信息
2. 检查系统内存情况
3. 查看 GitHub Issues: https://github.com/openclaw/openclaw/issues

---

## 🔧 临时替代方案

如果 Gateway 无法启动，您可以：

1. **只配置火山引擎**（不启动 Gateway）：
   ```cmd
   node setup-volcengine.js your-api-key
   ```

2. **稍后再启动 Gateway**（在内存充足时）

3. **使用命令行模式**（不使用 Gateway UI）：
   ```cmd
   pnpm openclaw chat --model volcengine-plan/ark-code-latest
   ```
