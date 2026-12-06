<div align="center">
  <img src="assets/images/icon.png" width="112" alt="光之来路项目图标">
  <h1>光之来路 · SKY-Campus</h1>
  <p><strong>循光而行，走进长春理工大学的校史。</strong></p>
  <p>1958—2026</p>
  <p><a href="https://lovesky514514-cmd.github.io/SKY-Campus/">在线体验（Pages 启用后）</a> · <a href="NOTICE.md">史料与许可</a> · <a href="https://github.com/lovesky514514-cmd/SKY-Campus/issues">反馈与版权联系</a></p>
  <p><img src="https://img.shields.io/badge/version-v1.0.0-283D36" alt="Version"> <img src="https://img.shields.io/badge/platform-Web-C0AB80" alt="Platform"> <img src="https://img.shields.io/badge/code%20license-Apache--2.0-283D36" alt="Code license"></p>
</div>

## 项目介绍

《光之来路》是一座面向公众的非营利性数字校史展馆。通过历史影像、360° 全景漫游、小光互动导览和可翻阅的校史电子书，呈现长春理工大学自1958年以来的办学历程。

| 展览内容 | 功能 |
| --- | --- |
| 动态胶卷首页 | 历史照片墙与展览题字 |
| 全景展厅 | 11 个展厅、22 个参观位置 |
| 小光导览 | 33 件重点展品讲解，自由探索 |
| 历史档案 | 82 项图文档案、120 条编年事件、74 项参考文献 |
| 校史电子书 | 51 页书稿，真实翻页、全文检索、章节定位、阅读书签 |

## 本地运行

纯静态 HTML、CSS、JavaScript，使用 WebGL / Canvas 与 StPageFlip，无需后端或模型 API。

```bash
python -m http.server 8000 --bind 127.0.0.1
```

在仓库根目录执行后，访问 `http://127.0.0.1:8000/`。GitHub Pages 选择 `main` 分支的根目录（`/ (root)`）部署，保留 `.nojekyll`。

## 版权与史料

《光之来路》为学生自主开发的非营利性数字校史文化展示项目，旨在传播校史文化、传承学校历史与精神。本项目不代表学校官方立场。

项目所使用的历史照片、文献及相关史料均已尽可能标注来源，相关权利归原权利人所有。本项目的 [Apache-2.0](LICENSE) 许可证仅适用于自主开发的软件代码，不构成对第三方史料的再授权。34 幅照片公开授权状态仍为 pending；公开使用依据尚需逐项确认。首页题字与项目图标为 ChatGPT Image 生成。StPageFlip 采用其 [MIT 许可证](vendor/LICENSE.page-flip)。

详细来源见展馆内「光圈 → 档案 → 史料来源与版权」及 [NOTICE.md](NOTICE.md)。如相关权利人对史料使用存在异议，请通过 GitHub Issues 联系项目维护者，我们将及时核查并妥善处理。
