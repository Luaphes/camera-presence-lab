# 百万出现了吗？

[下载离线演示](https://github.com/Luaphes/camera-presence-lab/archive/refs/heads/main.zip) · [小服务器部署笔记](DEPLOYMENT.md) · [English quick start](#english-quick-start)

![同一次提问里，最后确认看到猫的时间和最新片尾相差两个多小时](preview.png)

双击 [index.html](index.html) 就能试。示例只用合成数据，没有网络请求、图片、账号或模型依赖。页面把提问时间固定在北京时间 4 月 6 日 12 点。

先问「百万现在在哪？」。9:15 认出了猫，11:40 的画面没有确认目标。再选「跨日回看」，然后改问「今天看到百万了吗？」。上一次确认的时间属于昨天，不能拿来回答今天见过她。选「未授权群聊」可以看到拒绝发生在读取之前。

| 输入 | 可以说什么 | 仍然不知道什么 |
| --- | --- | --- |
| 通过身份、场景、可见性校验的画面 | 该时刻看到了目标 | 当前是否还在 |
| 后续片段未确认身份 | 录像到了几点 | 猫是否离开 |
| 录像晚于提问才发表 | 当时没有可用证据 | 后来的画面内容 |
| 没有回放 | 观测缺失 | 摄像头开关、猫的状态 |

## 复用

### 先找值得看的时间

在短录像的前一秒固定取样，容易错过稍后才进入画面的猫。[motion_window.py](motion_window.py) 用每秒五帧、160 × 90 的灰度预览比较相邻帧，忽略顶部时钟和大范围亮度突变，再选一个不超过 1.2 秒的窗口。脚本在单一分片内做选择，不跨越断点。运行 `python3 test_motion.py` 可以复现晚入画、快速离开和灯光变化。

运动只能帮助选帧，不能判断主体。要回答“往哪走”，先确认连续画面里是同一只猫，再比较猫框中心，遇到遮挡、跳变或镜头移动就停止。单猫家庭可以在明确授权的摄像头范围内把清晰猫形当作“很可能是它”，但要和有外观依据的确认分开记录。

### 运行示例

用 Node.js 24 运行 `node --test example.test.mjs`。改完代码后执行 `node build.mjs`，会用模板和两个本地模块重建离线页面。只分享 HTML 文件也可以。

- `presence.mjs` 保留聊天宿主使用的问句识别和答复函数。匹配不到返回空值，交回普通对话。函数只接受上游已经核验的事实。
- `example.mjs` 用两天的合成事件演示时间筛选。角色选择器只模拟授权，不能照搬成真实认证。实际项目应由宿主核验账号、发言者、会话、资源范围和授权版本，返回之前再检查一次。群聊和私聊分开。
- `media.py` 演示处理时间不足时如何在写入任务记录之前让出本轮，以及如何一次提取三帧。运行 `python3 test_media.py` 需要本地 FFmpeg，测试视频由滤镜临时生成。

## 接入自己的来源

1. 独立保存事件时间、实际画面时间和报告发表时间。只接收可验证的来源、绑定和报告版本，排除晚于提问的事实。示例使用固定时区的同格式时间串，真实系统应先解析时区并统一时间精度。
2. 将相机的宠物事件作为查找录像的线索。要回答「看到了谁」还需要身份依据。类别检测器只能判断画面是否像猫。遮挡、场景变化或证据冲突时保留未知。
3. 只有一次完整取片、解码、时间戳核对成功后才提交识别。预留时长应根据实际设备和网络测量。已发出但结果未知的付费请求先核回执，避免重复计费。
4. 用经过人工标注的多日样本分别评估取片覆盖、身份误报、漏报和回答是否有依据。两个模型互相同意也不能替代人工标签。

本示例不含米家登录、设备控制、实际模型、定时任务或家庭校准。它演示的是如何把零散影像证据转换成有边界的回答。


## English quick start

Run `python3 test_motion.py` to compare late entry and early exit on generated grayscale frames. The sampler prioritizes windows; it makes no claim about identity, destination, or absence.

The camera recorded a clip at 11:40. The last confirmed sighting was at 09:15. What should a chat assistant tell the family?

Download the ZIP, extract it and open **index.html** locally. The Chinese-language demo uses synthetic events. Try the five scenarios from left to right for later empty footage, a previous-day sighting, uncertain identity, a report published after the question, and missing footage. Switch the top-right selector to the second option to simulate a group without permission.

Run `node --test example.test.mjs` with Node 24 to test the answers. Run `python3 test_media.py` with FFmpeg and libx264 to compare nine frames from three synthetic videos against individual extraction. The 28-second admission threshold illustrates one measured setup. Benchmark your own hardware before using it.

The example contains no camera connection or real authentication. Bind the user, conversation, resource and report version on your trusted host. Recheck authorization before delivery. A cat detector alone cannot establish the identity of an individual pet.
