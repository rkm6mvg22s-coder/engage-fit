# GainLog

GainLog 是一个面向个人使用的饮食记录 / 增重追踪 Web App MVP，重点放在：

- 记录每天吃了什么
- 自动累计热量、蛋白质、碳水、脂肪
- 记录晨起体重并观察趋势
- 根据目标体重和增重速度给出每日热量目标
- 用清楚的首页仪表盘告诉你今天还差多少

这版只做 MVP，不包含支付、订阅、社区、拍照识别、Apple Health / 微信 / 支付宝接入等非目标功能。

## 技术栈

- Next.js 14
- TypeScript
- Tailwind CSS
- Supabase（数据库 + 鉴权）
- Recharts（图表）

## 项目结构

```text
gainlog/
├─ package.json
├─ .env.example
├─ README.md
├─ supabase/
│  ├─ schema.sql
│  └─ seed.sql
└─ src/
   ├─ app/
   │  ├─ layout.tsx
   │  ├─ globals.css
   │  ├─ (auth)/
   │  │  └─ login/page.tsx
   │  └─ (app)/
   │     ├─ layout.tsx
   │     ├─ page.tsx
   │     ├─ onboarding/page.tsx
   │     ├─ foods/page.tsx
   │     ├─ log/page.tsx
   │     ├─ weight/page.tsx
   │     ├─ history/page.tsx
   │     └─ settings/page.tsx
   ├─ components/
   │  ├─ auth/
   │  ├─ dashboard/
   │  ├─ foods/
   │  ├─ history/
   │  ├─ layout/
   │  ├─ log/
   │  ├─ onboarding/
   │  ├─ providers/
   │  ├─ settings/
   │  ├─ ui/
   │  └─ weight/
   ├─ hooks/
   │  └─ use-page-guard.ts
   └─ lib/
      ├─ calculations.ts
      ├─ constants.ts
      ├─ data.ts
      ├─ database.types.ts
      ├─ status.ts
      ├─ types.ts
      ├─ utils.ts
      └─ supabase/client.ts
```

## 功能范围

### 已实现页面

- `/login` 登录 / 注册
- `/` 首页仪表盘
- `/onboarding` 首次资料填写
- `/foods` 食物管理
- `/log` 饮食记录
- `/weight` 体重记录与趋势
- `/history` 历史记录
- `/settings` 设置页

### 已实现的 MVP 逻辑

- 用户资料填写后自动计算：
  - 基础代谢
  - 维持热量
  - 推荐每日热量
  - 推荐每日蛋白目标
- 首页展示：
  - 今日目标热量
  - 已摄入热量
  - 今日还差多少
  - 蛋白目标 / 已摄入
  - 各餐热量分布
  - 最近一次体重
  - 今日早餐是否已记录
- 增重导向判断：
  - 今日热量达成率
  - 今日蛋白达成率
  - 最近体重趋势是否停滞
  - 早餐未记录提示
  - 下午 4 点后热量过低提示
  - 7 天体重增长停滞提示
- 食物库支持：
  - 内置常见中国用户食物
  - 搜索
  - 收藏常用食物
  - 添加自定义食物
- 饮食记录支持：
  - 按早餐 / 午餐 / 晚餐 / 加餐分类
  - 快速添加常用食物
  - 复制昨天饮食到今天
  - 编辑 / 删除
- 体重页支持：
  - 折线图
  - 7 日平均
  - 7 / 14 / 30 天变化
  - 与目标差距

## 本地运行

### 1. 安装依赖

建议使用 Node.js 20 或更高版本。

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local`：

```bash
cp .env.example .env.local
```

然后填入你的 Supabase 项目地址和匿名 key：

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 3. 在 Supabase 执行 SQL

打开 Supabase 控制台，进入 SQL Editor，按顺序执行：

1. `supabase/schema.sql`
2. `supabase/seed.sql`

`schema.sql` 会创建表、索引、RLS 策略和更新时间触发器。  
`seed.sql` 会导入内置食物库。

### 4. 配置 Supabase Auth

在 Supabase Auth 中启用 Email / Password 登录。

如果你开启了邮箱确认，首次注册后需要先完成邮箱验证再登录。

### 5. 启动开发环境

```bash
npm run dev
```

默认访问：

[http://localhost:3000](http://localhost:3000)

## 数据库说明

### 核心表

- `users_profile`
- `food_items`
- `favorite_foods`
- `meal_logs`
- `weight_logs`

### 设计说明

- `food_items.user_id is null` 表示系统内置食物
- `favorite_foods` 用来支持“系统内置食物的个人收藏”
- `meal_logs` 额外保存 snapshot 字段，避免以后修改食物营养后影响历史统计
- 所有业务表都启用了 RLS，用户只能访问自己的资料、记录和收藏；内置食物允许所有登录用户读取

## 默认内置食物

`seed.sql` 已包含一批常见食物，例如：

- 米饭
- 面条
- 鸡蛋
- 牛奶
- 燕麦
- 面包
- 花生酱
- 鸡胸肉
- 牛肉
- 猪肉
- 肥牛
- 兰州牛肉面
- 麻辣烫配菜
- 鹌鹑蛋
- 油面筋
- 菠菜
- 罗森饭团
- 罗森即食鸡胸肉
- 常见酸奶
- 香蕉
- 坚果

## 公式说明

### 热量目标

使用简化版公式：

- 基础代谢：Mifflin-St Jeor 简化估算
- 维持热量：基础代谢 × 活动系数
- 增重热量目标：维持热量 + 每周目标增重对应的热量盈余

### 蛋白目标

- `当前体重 × 1.8g`

### 体重停滞判断

- 读取最近 7 条体重记录
- 如果 7 天净增长低于 `0.2kg`，视为增长偏慢

这些逻辑都在 `src/lib/calculations.ts` 和 `src/lib/status.ts` 中，方便继续维护。

## 后续可扩展方向

如果你后面想把 MVP 再往上加一层，比较自然的方向是：

- 自定义食谱 / 套餐
- 饮食模板复制
- 更细的周报页面
- 图表时间范围切换
- 体重与热量关系分析

## 说明

当前代码优先保证：

- 结构清楚
- 易读易改
- 本地可运行
- 不做过度抽象

如果你要继续往下迭代，建议先从这几个文件入手：

- `src/lib/data.ts`
- `src/lib/calculations.ts`
- `src/lib/status.ts`
- `src/components/log/meal-log-manager.tsx`
- `src/components/dashboard/dashboard-overview.tsx`
