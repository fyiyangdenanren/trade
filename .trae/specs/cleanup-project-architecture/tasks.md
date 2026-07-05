# Tasks

- [x] Task 1: 删除 common-security 空模块并清理引用
  - [x] 删除 `binance-trading-system/server/common/common-security/` 整个目录
  - [x] 从 `binance-trading-system/server/pom.xml` 中移除 `<module>common/common-security</module>`
  - [x] 从 `binance-trading-system/server/services/user-service/pom.xml` 中移除 `common-security` 依赖

- [x] Task 2: 删除根目录冗余 spec.md
  - [x] 删除根目录 `spec.md`

# Task Dependencies
- Task 1 和 Task 2 无依赖关系，可并行执行