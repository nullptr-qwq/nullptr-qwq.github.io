# nullptr 的 OI 手记

静态博客。页面首次读取根目录 notes.json，编辑后以当前浏览器的本地副本为准。清除浏览器存储会丢失未备份的修改。

## 发布笔记

1. 在同一个浏览器打开站点，点击页脚「写作」，选择题解、比赛复盘或算法专题。公式用美元符号包裹，C++ 代码块标记为 cpp。
2. 保存后回到「写作」点击「下载 notes.json」，检查导出的全部内容（含星标）。不要包含任何隐私或未公开的赛题。
3. 在 GitHub 仓库根目录上传同名 notes.json 覆盖旧文件，提交到 master。确认部署成功。所有内容和历史版本均公开。
4. 换设备前先备份。若本地已有副本，点击「恢复线上版本」可放弃本机修改并获取最新发布内容。导入备份会整体替换本地数据，不会自动合并。

## 开发

根目录运行 python3 -m http.server 3000。编辑 src/app.js 和 src/style.css 后，在 src 目录运行 npm ci 和 npm run build，再将 dist 下的构建产物复制到根目录。页面结构和插图直接编辑根目录 index.html 和 star-rail.webp。

背景来自 [《崩坏：星穹铁道》官方启动器](https://fastcdn.hoyoverse.com/static-resource-v2/2026/11/06/710a2f8876cd135cb631c8ea52b1341a_6140674871532348054.webp)，© HoYoverse。头像来自站长 GitHub 公开资料。
