# 项目代码架构梳理与清理 Spec

## Why
当前项目在初始搭建阶段创建了完整的模块骨架，但部分模块仅有空壳（pom.xml 无源码），需要梳理清楚现有架构并清理无用代码，保持代码库整洁。

## What Changes
- 梳理并文档化当前项目三层架构（Java 服务端 / React Native 移动端 / Vue.js Web 端）
- 删除 `common-security` 空模块（仅 pom.xml，无任何 Java 源码）
- 从父 POM `modules` 列表中移除 `common-security` 引用
- 从 `user-service/pom.xml` 中移除 `common-security` 依赖
- 清理根目录 `spec.md`（冗余文档，与代码架构不一致）

## Impact
- Affected specs: 无
- Affected code:
  - `binance-trading-system/server/common/common-security/` — 整个目录删除
  - `binance-trading-system/server/pom.xml` — 移除 `<module>common/common-security</module>`
  - `binance-trading-system/server/services/user-service/pom.xml` — 移除 `common-security` 依赖
  - `spec.md` — 根目录删除

## REMOVED Requirements

### Requirement: 移除 common-security 空模块
**Reason**: 该模块仅有 pom.xml，无任何 Java 源码（src/main/java 目录不存在），是搭建阶段遗留的空壳。
**Migration**: 从父 POM 和 user-service POM 中移除对该模块的引用。

### Requirement: 移除根目录冗余 spec.md
**Reason**: 该文件是项目初始规划文档，461 行，与当前代码实际状态不一致（如描述的安全模块、网关限流等均未实现）。信息已融入各模块代码和 .trae 目录中。
**Migration**: 无需迁移，直接删除。