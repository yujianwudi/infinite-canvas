# 更新日志

## Unreleased

- [修复] 升级并锁定存在安全公告的 Web、文档和 Canvas Agent 依赖，统一权威锁文件并增加依赖安全检查。
- [新增] 支持由部署方全局固定天机阁与天机阁-sub、OpenAI 协议和独立模型清单，终端用户只需填写对应提供商的 API Key。
- [优化] Docker 同源代理通过 `newapi-network` 内网直连 NewAPI 与 Sub2API，并使用 Docker DNS 动态解析后端容器。
