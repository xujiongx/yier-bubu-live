# 一二布布的小家

这是一个由 Three.js 和 Vite 驱动的可交互 3D 小家。角色、动作和表情都由纯 JavaScript 几何代码生成，不使用 GLB、gltf 或模型动画文件。

## 功能

- 一二和布布使用 src/characters/ 中的程序化几何和动作代码生成。
- 一二穿草莓背带裙，布布穿星星背带裤。服装在 src/characters/outfit.js 中生成，袖口随手臂弯曲。
- 支持打招呼、散步、喝茶、拥抱、跳舞、昼夜切换和表情动作。
- 房间与家具位于 src/scene/，交互控制位于 src/interactions/。
- public/reference-faces/ 保存参考表情素材，reference.html 是独立的本地图册。

## 声音

进入页面后，点一下画面或按钮即可开启声音。右上角的「声音」可以分别试听一二和布布，调整背景音乐、角色语音和互动音效，也可以一键静音。设置保存在当前浏览器中。切到其他标签页时暂停播放。

- 点击两位住客能听到各自的招呼。抱抱时一二先开口，布布回应。喝茶时布布先邀请，一二喝完再说感受。选择「一起」做表情时，两人轮流说话，循环表情只说一轮。
- 白天、夜晚和跳舞各有一首原创循环曲。舞曲每小节对应 2.4 秒的动作周期，停止跳舞后回到当前时段的配乐。说话时配乐会自动减弱。
- 脚步、心跳、喝茶、浇花、拍照等音效由 Web Audio 在本机合成。动作触发点在 `src/audio/cues.js` 中，时间单位为秒，起点为实际动作开始的时刻。

27 句语音由本机 `12bb` 录音棚使用一二和布布各自的自我介绍录音预先合成。台词见 [docs/voices.json](docs/voices.json)。如需替换，在录音棚选中对应角色，按原速导出 24 kHz 单声道 PCM16 WAV，使用台词表中的键作为文件名，替换 `public/voices/` 下的同名文件，再核对对白间隔。页面只按需加载成品音频，无需下载语音模型或调用在线语音服务。

语音合成使用 ZipVoice-Distill 与 Vocos。模型来源和使用说明见本机 `12bb/public/zipvoice/THIRD-PARTY.md`，其中列明了预训练权重的署名及非商业使用条件。

## 开发

安装依赖并启动开发服务器

    npm install
    npm run dev

运行回归测试，检查角色动作、语音文件、音效波形、音乐循环、播放中断和静音恢复

    npm test
    REDUCED=1 npm test

构建生产版本并查看构建结果

    npm run build
    npm run preview

根目录的 index.html 是 Vite 页面入口，src/main.js 负责启动 Three.js 场景。构建输出位于 dist/。

## 目录

    src/
      audio/         台词与音效触发、配乐合成、混音和声音设置
      characters/    纯代码角色、几何和动作
      interactions/  角色互动和 UI 动作绑定
      scene/         房间、家具、装饰和基础几何
      main.js        应用入口
    public/          静态参考图片和角色语音
    docs/            截图、形象参考图和台词表

角色形象参考了本机 12bb 项目的程序化实现。图片资料随附 REFERENCE-LICENSE.txt 中的许可文本，许可范围不代表对角色形象的额外授权或官方认可。
