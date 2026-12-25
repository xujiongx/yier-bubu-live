# 一二布布的小家

纯 HTML 与 Three.js 制作的可交互 3D 小家。打开 `index.html` 即可体验，不需要安装 Blender，也不需要联网加载 Three.js。

## 体验内容

- 一二和布布的程序化造型，分别导出为 `models/yier.glb` 与 `models/bubu.glb`。模型按 `12bb` 项目中的曲面脸、短身和坐姿骨架重建。
- 每个角色内置 12 段动作，可在房间里打招呼、散步、喝茶、拥抱和跳舞。
- 可旋转缩放视角、切换昼夜、浇花并下载角色模型。
- 支持导入自己的 GLB、带贴图的 glTF 压缩包或角色图片，也可在当前浏览器保存角色选择。
- `reference.html` 是根据参考仓库素材整理的本地图册。

## 打开方式

双击 `index.html`。若浏览器限制本地文件存储，房间本身和交互仍可体验，记住外部角色的功能可能不可用。

## 来源说明

角色模型源码保存在 `character-source/`，来自本机 `12bb` 项目的 `js/geometry.js`、`js/bears.js` 与 `js/motion.js`。项目还参考了 [RedIce007/YIERBUBU](https://github.com/RedIce007/YIERBUBU) 仓库的图片资料，随附 `REFERENCE-LICENSE.txt` 保留该仓库的 MIT 许可文本。许可范围不代表对一二布布角色形象的额外授权，也不表示本页面获得官方认可。

房间由本项目代码程序化制作。`npm run build` 会按 `character-source/` 重新生成带 12 个动作的 GLB，再生成独立页面 `index.html`。该目录中的动作姿态会映射到小家当前使用的 12 个动作名称。`index.html` 可独立运行，其他源码和 GLB 文件便于修改与单独使用。
