# 知汇 KnowHub 社区前端

知汇的社区前端，提供首页 Feed、搜索、Markdown 知文和用户互动功能。

## 启动

先启动相邻 `KnowHub` 工作区里的 Java 后端，再在本目录运行：

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

浏览器访问 `http://127.0.0.1:18082/`。同源 `/api/*` 默认代理到 `http://127.0.0.1:18080`。开发时可用 `npm.cmd run dev`。环境变量模板见 [.env.example](.env.example)。前后端一起启动的 Compose 命令见后端 [部署文档](https://github.com/ParkChoa6/KnowHub/blob/main/docs/DEPLOYMENT.md)。

## 本地使用

- 访客可以看首页、搜索和读取公开知文。
- 邮箱或手机号可注册，验证码由后端本地发送器写入日志。已注册的用户可直接用密码登录。
- 登录后可以发布 Markdown 知文和配图，设置公开或私密，进入个人页管理已发布内容，也可以关注、点赞和收藏。
- 本地配置使用 MySQL 搜索和磁盘存储。需要配置外部模型的摘要和问答入口由 `VITE_ENABLE_OPTIONAL_AI` 控制。

[Java 后端与运行展示](https://github.com/ParkChoa6/KnowHub) · [来源与贡献](https://github.com/ParkChoa6/KnowHub/blob/main/docs/CONTRIBUTIONS.md)
