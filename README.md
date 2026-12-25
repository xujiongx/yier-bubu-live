# 一二布布的小家

这是一个由 Three.js 和 Vite 驱动的可交互 3D 小家。角色、动作和表情都由纯 JavaScript 几何代码生成，不使用 GLB、gltf 或模型动画文件。

## 功能

- 一二和布布使用 src/characters/ 中的程序化几何和动作代码生成。
- 一二穿草莓背带裙，布布穿星星背带裤。服装在 src/characters/outfit.js 中生成，袖口随手臂弯曲。
- 支持打招呼、散步、喝茶、拥抱、跳舞、昼夜切换和表情动作。
- 房间与家具位于 src/scene/，交互控制位于 src/interactions/。
- public/reference-faces/ 保存参考表情素材，reference.html 是独立的本地图册。

## 开发

安装依赖并启动开发服务器

    npm install
    npm run dev

运行角色动作回归测试，检查拥抱间距、握杯位置、动作中断和表情切换

    npm test
    REDUCED=1 npm test

构建生产版本并查看构建结果

    npm run build
    npm run preview

根目录的 index.html 是 Vite 页面入口，src/main.js 负责启动 Three.js 场景。构建输出位于 dist/。

## 目录

    src/
      characters/    纯代码角色、几何和动作
      interactions/  角色互动和 UI 动作绑定
      scene/         房间、家具、装饰和基础几何
      main.js        应用入口
    public/          静态参考图片
    docs/            截图和形象参考图

角色形象参考了本机 12bb 项目的程序化实现。图片资料随附 REFERENCE-LICENSE.txt 中的许可文本，许可范围不代表对角色形象的额外授权或官方认可。
