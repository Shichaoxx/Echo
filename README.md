# Echo

Echo 把一场面试整理成一篇可以回听的纪要。打开文档，先读总结，再按问题回看回答和追问。点「查看原文」展开逐字引文，点时间戳播放它在录音中的位置。

项目已归档，最后一个公开版本为 [Echo 1.0.0-alpha.4](https://github.com/Shichaoxx/Echo/releases/tag/v1.0.0-alpha.4)。

## 安装 Mac 应用

Echo 支持运行 macOS 15 或更高版本的 Apple Silicon Mac（M 系列芯片）。从[发布页](https://github.com/Shichaoxx/Echo/releases/tag/v1.0.0-alpha.4)下载并打开 `Echo-1.0.0-alpha.4-macOS-arm64.dmg`。首次安装，把 **Echo.app** 拖入「应用程序」，再从安装目录打开。

从 alpha.4 起，可以在 Mac 屏幕顶部选择 **Echo → 检查更新…**。有新版时，点击更新窗口中的安装按钮，下载完成后按提示重启。Echo 会验证安装包的签名，在原位置更新并沿用个人资料库。正在转写时可以先下载，等转写完成再安装。

从 alpha.3 或更早的 1.x 版本升级到带更新菜单的版本，需要先退出 Echo，将新包里的 **Echo.app** 拖到原来的安装目录（`/Applications` 或 `~/Applications`），选择「替换」。

在同一台 Mac、同一用户下升级 1.x，打开 Echo 就能继续使用原来的录音、逐字稿、纪要和修订历史。如果之前装过 **Echo 1.app**，它使用同一个 1.x 资料库。确认能看到自己的纪要后，可以把「应用程序」里旧的 **Echo 1.app** 移到废纸篓。

从 0.x 升级时，旧录音和逐字稿仍在原资料库，导入方法见下文。如果曾启用旧版后台服务，可在访达按 ⇧⌘G，前往 `~/Library/LaunchAgents/`。如果找到 `io.github.shichaoxx.echo.desktop.plist`，运行以下命令退出旧服务，再在访达中将这一个 plist 移到废纸篓，以免下次登录时重新启动。

```sh
launchctl bootout "gui/$(id -u)/io.github.shichaoxx.echo.desktop"
```

如果提示找不到该服务，表示它目前没有载入，可以直接移走上述 plist。

第一次打开会进入个人资料库。可直接导入录音，也可以从菜单 **资料库 → 打开示例资料库** 体验两篇可回听的纪要。安装包包含 Whisper Turbo 模型、Python 和媒体工具，首次转写可离线完成。通过 Codex 整理纪要时，你自己选择要交给它的逐字稿。

此预览安装包使用本机临时签名，未经 Apple 公证。从网上下载后，如果 macOS 提示无法验证开发者，可先核对随包提供的 SHA-256，再按系统提示操作。[Apple 关于打开下载应用的说明](https://support.apple.com/zh-cn/102445)

## 从源码运行演示

在 Mac 上安装 Node.js 22.12+、Python 3.10+ 和 FFmpeg（含 FFprobe），在仓库目录执行：

```sh
./start.command --demo
```

打开 [本机演示](http://127.0.0.1:18772/)。首次运行会安装前端依赖并构建页面。两场虚构面试已随仓库提供，包含合成语音、实际 Whisper 转写和 Codex 根据该转写整理的纪要。浏览、回听和修订这两篇文档都可以离线完成。

在《夜班公交的到站提醒》中，打开车辆提前折返的追问。**02:59.8** 提出反例，**03:17** 开始回答。点原文的时间可以分别核对两段声音，再收起播放器继续阅读。点左上角 **Echo** 返回最近纪要，可打开第二篇《阅览室的周末预约》。生成材料与录音来源见[示例说明](examples/README.md)。

## 处理自己的录音

1. 打开 Echo，在「最近纪要」选择「导入录音」。要导入多场，点「选择面试文件夹」并选中总目录，例如 `面试/`。Echo 会列出 `面试/公司与轮次/录屏.mp4` 这样的录屏，用所在文件夹命名。也可以直接选某一场的文件夹，或只选一个媒体文件。核对列表后再导入，原文件留在原处。从源码运行时，可执行 `./start.command` 并打开[个人资料库](http://127.0.0.1:18771/)。
2. 点击「开始本地转写」。从源码运行时，首次配置见下节。如果已有 0.x 的转写，选择同一原录音，再导入该次转写的 `transcript.json`。Echo 会核对媒体摘要、片段位置和实际覆盖范围。旧文件缺少媒体摘要时仍可读文字。
3. 选择「交给 Codex 生成」，把交接文字复制给 Codex，请它返回所要求的 JSON 文件。回到本场面试导入。Echo 在本机校验引用、解析时间并保存纪要。
4. 点击「修订正文」可以调整文字和金句解读。「操作」里可以切换历史修订、导出 Markdown、打开逐字稿，或再次生成。重新转写会留下独立版本。旧纪要保留生成时的逐字引文。

### 为源码运行配置本机语音识别

转写使用 Apple Silicon、Metal、FFmpeg 和本地 MLX Whisper Turbo 权重。在仓库下建立 Python 环境并安装推理依赖，模型目录应包含 `config.json` 和权重文件。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-asr.txt
ECHO_WHISPER_MODEL="/path/to/whisper-turbo" ./start.command
```

启动脚本也能使用旧 Echo 已安装在 macOS 应用支持目录中的 Turbo 权重。录音、版本和引文保存在新版独立的资料库。已核对的原声能否在页面播放，还取决于浏览器对录音编码的支持。

## 数据与运行

默认个人库位于 `~/Library/Application Support/Echo 1.x/library`，演示库位于其同级的 `demo`。每个库下的 `media/` 存放媒体，`echo-v1.sqlite3` 存放转写、纪要修订和任务状态。备份时先结束转写并停止服务，再复制整个资料库。分享交接文字会一并分享里面的逐字稿。

个人库路径独立于应用的发布版本号。后续如需更改存储格式，应先保留可恢复的旧库，再迁移并核对录音、逐字稿和修订历史。后端回归测试包含由已发布的 alpha.3 创建的资料库，会验证新版能打开旧记录、核对原声并继续保存修订。

前端使用 React、TypeScript 和 Vite。本机 Python 服务仅监听回环地址。同一次转写内的片段索引和原媒体时间可定位历史引文；服务从固定的转写中提取引文，回听时校验媒体。目录、图表、章节和导出共同引用同一份纪要修订。

也可以分别构建和运行：

```sh
npm --prefix frontend ci
npm --prefix frontend run build
python3 -m server --data-dir "/path/to/new/workspace" --port 18771 --seed-examples
python3 -m unittest discover -s tests
cd frontend && npx playwright test
```

浏览器回归测试使用临时资料库，具体启动选项见 Playwright 配置。归档源码位于 `main`。0.x 和 1.x 早期原型分别保存在 `archive-0.x-final` 和 `archive-1.x-prototype` 标签。

## 构建 macOS 安装包

使用 Apple Silicon Mac、Xcode Command Line Tools、Python 3.12+ 和前述 Node.js 环境。在仓库根目录执行：

```sh
python3 scripts/build_macos.py --model-dir "/path/to/whisper-turbo"
```

可指定包含 `config.json` 和 `weights.safetensors` 的已有模型目录，也可省略 `--model-dir`，由脚本下载固定版本并校验 SHA-256。安装镜像及校验文件写入 `dist/v<版本号>/`。第三方软件的许可证及来源随应用分发。

如有 Developer ID 身份和已配置的公证凭据，可传入 `--identity` 和 `--notary-profile` 构建签名、公证的发行包。要验收最终产物，挂载 DMG 后，用下面的命令从空的临时资料库导入示例录音并实际完成本机转写：

```sh
python3 tests/packaged_asr.py "/Volumes/Echo/Echo.app"
```

已安装的 alpha.4 通过 `v1/rebuild` 标签读取 `updates/appcast.xml`。该标签指向 alpha.4 的发布提交，保留已安装应用使用的更新地址。

如恢复发布，递增 `scripts/build_macos.py` 中的 `BUILD_NUMBER`，将最终 DMG 上传到对应版本的 GitHub Release，再用相同的 DMG 生成更新条目。发布时须确保已安装应用使用的更新地址能读取该条目。签名工具使用发布者钥匙串中 `io.github.shichaoxx.echo.v1` 账户的 Ed25519 密钥，应用内仅嵌入对应的公钥。

```sh
python3 scripts/macos/update_appcast.py dist/v1.0.0-alpha.4/Echo-1.0.0-alpha.4-macOS-arm64.dmg --sparkle-bin /path/to/Sparkle/bin
```
