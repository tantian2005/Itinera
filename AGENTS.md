# AGENTS.md

给在这个仓库里工作的 AI 代理的说明。项目：路书 Itinera，单文件静态网页（`index.html`，Leaflet，无构建步骤），GitHub Pages 发布。

## 基本规则

- 用中文回复用户。
- 用户说发布时才提交和推送，发布前先说版本号。
- 发布前用本地服务器打开 `tests.html`，必须全部通过。
- 发布用 `python tools/release.py x.y.z`：它同时改 `VERSION` 和 `CACHE`、检查攻略、提交 `Itinera x.y.z`、打标签、推送，并等线上出现新版本号。
- 真机验收按 `CHECKLIST.md`，后续计划在 `ROADMAP.md`，做完一项就勾掉。
- 提交用 GitHub 的 noreply 邮箱，不要用用户的私人邮箱。
- `docs/` 不提交（已在 `.gitignore`）。官方攻略不能用用户自己的行程。
- 官方攻略的源文件是 `tools/guides.py`（中英文写在一起）。改完运行 `python tools/guides.py`，它检查后写回 `index.html` 末尾的 `guide-*` 脚本块和 `SAMPLES`，不要直接改 `index.html` 里的攻略。坐标用 `python tools/verify_guides.py` 核对（云端会话连不上 Nominatim 时，可以在内置浏览器里打开 nominatim.openstreetmap.org，用页面里的 `fetch('/search?...')` 查），再用 `tests.html` 确认导入后没有检查问题。每份攻略的 `checked='YYYY-MM'` 是线路名、闭馆日、门票和换乘最近一次核对的月份，超过半年脚本会列出来，核对后更新。
- 界面文案尽量少：不加说明文字和口号，保留无障碍标签。
- 样式按 `DESIGN.md`：圆角、间距、动效用里面的变量，浮在地图上的控件是平的玻璃（细边框、一层投影，不要高光和渐变）。

## 数据约定

- 地点（`places`）：`name` 是界面语言的名称，`nameLocal` 是当地语言名称（没有时可能是地址），`nameEn` / `nameZh` 是可选的英文名和中文名。Google 地图链接按这三种名称分别搜索。
- 每一站（`stops[]`）有自己的 `note`，同一个地点在不同时间的两站可以写不同备注。列表里一站没有 `note` 时才显示地点的 `desc`。
- 行程的目的地（`dest`：`name`，可选 `lat`/`lng`/`box`）由新建行程的引导填写；地图不在目的地附近时，搜索在 `box` 里找。
- 地点搜索：Photon 加 Nominatim（`namedetails=1`），非拉丁文字的查询两边都查再合并，所以中文、英文、当地语言都能搜到。

## 踩过的坑

### 1. iPhone 主屏幕 App：底部空一截，内容被截断（0.3.2–0.3.10）

**现象**：从主屏幕打开，行程页底部有一条约 60pt 的空白；列表内容在离底部一截的地方被整齐切断，下面只有背景色。

**原因**：

- `apple-mobile-web-app-status-bar-style: black-translucent` 让页面画到状态栏下面。这时 iOS 给页面的高度**不会超过文档本身的高度**，超出部分完全不绘制（只露出 `html` 背景色）。
- 首页内容比屏幕长，所以没问题。行程页在手机上是 `body { position: fixed; inset: 0 }`，文档只有一屏高，iOS 就把页面算成「屏幕高度 − 状态栏高度」（iPhone 16 Pro：874 − 62 = 812）。
- 真机数据：文档 812 高时 `innerHeight` = 812；文档改成 813 高后 `innerHeight` 也变成 813。`100vh` / `100lvh` 一直是 874。

**解决方法**（`index.html` 里的 `fitApp` 和 `html.iosapp` 样式）：

1. 只在 iOS 主屏幕 App 里生效：`navigator.standalone` 为真时给 `html` 加 `iosapp` 类。
2. 行程页的文档撑到屏幕高度再多 1px，让它能滚动：

   ```css
   html.iosapp body.in-app {
     position: relative; inset: auto; overflow: visible;
     height: calc(100vh + 1px); height: calc(100lvh + 1px);
   }
   ```

3. 行程页（`.app`）的高度取 `innerHeight`、`100lvh`，以及屏幕高度（差值像状态栏高度时）三者中最大的那个，写进 `--apph`。底部面板的三档高度也按这个值算（`VH()`）。
4. 文档被滚动时立刻 `scrollTo(0, 0)`（正在打字时除外），用户感觉不到这 1px。
5. 进出行程页时（`body` 的 class 变化）、`resize`、`visualViewport` 的 `resize`、`pageshow` 都重新测量。iOS 改高度时不一定发 `resize` 事件。

**没用的做法**（别再试）：

- 只把面板或内容往下延伸：超出页面高度的部分 iOS 根本不画。
- Fernweh 的 `vpFit`（`body` 加 `transform` 并设成屏幕高度）：在这里无效。
- 只让文档多滚动 1px：页面只会跟着变成 813，仍然短一截。
- 去掉 `black-translucent`：底部好了，但顶部多一条白色状态栏，用户不接受。

**调试经验**：内置浏览器和桌面模拟都复现不了这个问题。先在页面上临时加一个测量框（显示 `innerHeight`、`screen`、`100vh/lvh/svh/dvh`、`position: fixed` 元素的高度、安全区、各元素的上下边界），请用户在真机上截图，再按数字改。不要凭猜测连续发版。改了 `apple-mobile-web-app-status-bar-style` 之后，用户必须删掉主屏幕图标重新添加才会生效；只改 CSS 或 JS 的话，关掉 App 重新打开就行。

### 2. 手机底部面板的拖动

- 只有面板顶部（拖动条、工具栏、标题、日期标签所在的 `.side-head`）能上下拖动面板。列表区域上下滑动只滚动列表，不改变面板高度。
- 拖动要移动超过 6px 才开始，所以点顶部的按钮照常有效；拖动结束后会吞掉紧跟着的那次点击。
