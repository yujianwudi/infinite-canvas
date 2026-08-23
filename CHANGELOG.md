# 更新日志

## Unreleased

- [修复] Grok 视频模型改用 xAI JSON 创建协议，并兼容 `request_id`、`done` 与 `video.url` 响应，避免 multipart 转发导致 415。
- [新增] 固定天机阁提供商支持按浏览器编辑模型目录、调整模型能力，并用用户自己的 Key 从固定上游获取最新模型列表。
- [调整] 顶部“返回 API 平台”入口改为 `https://yujianwudi.top/`。
- [修复] 升级并锁定存在安全公告的 Web、文档和 Canvas Agent 依赖，统一权威锁文件并增加依赖安全检查。
- [新增] 支持由部署方全局固定天机阁与天机阁-sub、OpenAI 协议和独立模型清单，终端用户只需填写对应提供商的 API Key。
- [优化] Docker 同源代理通过 `newapi-network` 内网直连 NewAPI 与 Sub2API，并使用 Docker DNS 动态解析后端容器。
