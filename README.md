# nullptr 的 OI 手记

## 发布笔记

在本机编辑原有 Markdown 目录中的文件，然后双击 publish.cmd。每个文件对应一篇文章，删除文件也会在下次发布时移除该篇。程序先用本机密钥加密，再提交并推送到 master。首次推送可能需要登录 GitHub。运行 publish.cmd --check 可以只在本机打包检查。

请单独保管仓库旁的 oi-blog-tools 目录，尤其是 local-key.json。不要将它上传或分享。共享短密码只适合阻挡随意浏览，公开的密文可能被离线猜测密码。旧版本仍会保留在 Git 历史中。

网页写作、星标和隐藏记录只保存在本机浏览器。编辑过的文章优先显示本机版本。先备份再点「恢复线上版本」可清除本机修改。网页导出的备份是明文，请勿上传。

## 开发

根目录运行 python3 -m http.server 3000。编辑 src/app.js 和 src/style.css 后，在 src 目录运行 npm ci 和 npm run build，再将 dist 下的构建产物复制到根目录。页面结构和插图直接编辑根目录 index.html 和 star-rail.webp。

背景来自 [《崩坏：星穹铁道》官方启动器](https://fastcdn.hoyoverse.com/static-resource-v2/2026/11/06/710a2f8876cd135cb631c8ea52b1341a_6140674871532348054.webp)，© HoYoverse。头像来自站长 GitHub 公开资料。
