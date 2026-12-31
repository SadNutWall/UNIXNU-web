# UniXNU 虚拟大学

[官网首页](https://sadnutwall.github.io/UNIXNU-web/) · [2027 年本科入学模拟考试](https://sadnutwall.github.io/UNIXNU-web/exam/)

本站使用静态 HTML、CSS 和原生 JavaScript，无需安装依赖或构建。学校、新闻、统计数据和招生信息均为虚构设定。

## 预览与部署

可直接打开 `index.html` 或 `exam/index.html`。测试进度恢复和多标签页同步时，建议在仓库根目录运行以下命令，然后访问 <http://127.0.0.1:8000/>。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

静态托管时保留 `index.html`、`assets/`、`exam/` 的相对位置。英文首页使用 `?lang=en`，考试内容为中文。

## 内容维护

| 内容 | 文件 |
| --- | --- |
| 首页栏目、导航、卡片及英文文案 | `index.html` |
| 新闻、专题和活动详情 | `assets/js/articles.js` |
| 搜索、轮播、导航和弹窗 | `assets/js/site.js` |
| 两个页面的样式 | `assets/css/style.css`、`assets/css/exam.css` |
| 试题、选项、答案和范文 | `assets/js/exam-data.js` |
| 试卷表格、答题控件、计时、保存及解析 | `assets/js/exam.js` |
| 评分规则 | `assets/js/exam-score.js` |
| 打印版试题与评分细则 | `exam/paper.pdf`、`exam/guide.pdf` |

新增新闻时，卡片的 `data-news` 必须与中英文详情的键一致。卡片英文文案写在叶子元素的 `data-en` 属性中。首页搜索会自动索引这些内容。

## 模拟考试

首次作答开始计时，离开页面仍计时。关闭页面后超过 120 分钟，再次打开时会自动交卷。成绩由客观题 57 分和开放题估分 43 分组成。开放题按关键词和结构估分，建议结合评分细则复核。

考生信息、当前答卷和最近 15 次交卷记录保存在当前浏览器的本地存储中。请避免在多个窗口同时填写同一份试卷。切换域名、端口或浏览器不会同步数据。清除站点数据会删除记录。答案和判分逻辑随静态网页一同提供，仅适合练习。

历史成绩根据保存的答案和当前规则重新计算。更换整套试题时请同步更新题库、页面、评分规则、PDF 和测试，并使用新的本地存储前缀，避免旧答案套用新题。

## 评分测试

如已安装 Node.js，可在仓库根目录运行内置测试。网站运行和部署不依赖 Node.js。

```sh
node --test tests/exam-score.test.cjs
```
