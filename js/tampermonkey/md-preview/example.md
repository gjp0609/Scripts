# Markdown 预览综合示例

> 本文件用于验收 `md-preview` 脚本的渲染能力，覆盖常见 Markdown / GFM 语法、代码高亮、KaTeX 公式与 Mermaid 图表。
> 测试方式：把本文件放到任意以 `text/plain` 返回 `.md` 的服务上（例如 mac 的 `http://100.96.0.31:8080/`），用浏览器打开即可。
> 注意：本机 `localhost/r/` 的 nginx 对 `.md` 返回 `application/octet-stream`（会下载），不能直接用于预览测试。

## 1. 标题与段落

# 一级标题
## 二级标题
### 三级标题
#### 四级标题
##### 五级标题
###### 六级标题

这是一个普通段落。段落之间用空行分隔。
同一段落内的单换行默认不会变成 `<br>`（`breaks: false`）。

行尾两个空格强制换行：
第一行
第二行

## 2. 强调与行内样式

*斜体*、_斜体_、**粗体**、__粗体__、***粗斜体***、~~删除线~~、`行内代码`。

组合：**粗体中的 *斜体* 与 `代码`**，~~删除线中的 **粗体**~~。

转义字符：\*不是斜体\*、\# 不是标题、\[不是链接\]。

Emoji（直接 Unicode）：✅ ⚠️ 🚀 📦 🔧

## 3. 链接与图片

- 外部链接：[GitHub](https://github.com)
- 自动链接：<https://example.com>
- 带标题链接：[Example](https://example.com "示例站点")
- 相对链接：[返回上级](../)
- 锚点链接：[跳到公式](#7-数学公式katex)
- 引用式链接：[引用式][ref]

[ref]: https://example.com "引用式定义"

图片（外部）：

![GitHub Logo](https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png "GitHub")

## 4. 列表

无序列表：

- 项目 A
- 项目 B
  - 嵌套 B1
  - 嵌套 B2
    - 更深一层
- 项目 C

有序列表：

1. 第一步
2. 第二步
   1. 子步骤 2.1
   2. 子步骤 2.2
3. 第三步

任务列表（GFM）：

- [x] 已完成项
- [ ] 待办项
- [ ] 另一个待办
  - [x] 嵌套已完成

## 5. 表格（GFM）

| 左对齐 | 居中 | 右对齐 |
| :--- | :---: | ---: |
| a | b | c |
| 较长内容 | 居中内容 | 12345 |
| `代码` | **粗体** | [链接](https://example.com) |

## 6. 引用与分隔线

> 单层引用。
>
> > 嵌套引用。
> >
> > 引用内也可以有 **粗体**、`代码` 和 [链接](https://example.com)。

---

***

## 7. 数学公式（KaTeX）

行内公式：质能方程 $E = mc^2$，勾股定理 $a^2 + b^2 = c^2$。

块级公式：

$$
\int_0^\infty e^{-x^2} \, dx = \frac{\sqrt{\pi}}{2}
$$

$$
\sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
$$

矩阵与希腊字母：

$$
A = \begin{pmatrix} \alpha & \beta \\ \gamma & \delta \end{pmatrix}, \quad
\vec{F} = m \vec{a}
$$

分段函数：

$$
f(x) = \begin{cases} x^2 & x \ge 0 \\ -x & x < 0 \end{cases}
$$

## 8. 代码高亮

行内：`const x = 1;`、`npm install`。

JavaScript：

```js
const greet = (name) => `Hello, ${name}!`;
console.log(greet('world'));
```

TypeScript：

```ts
interface User {
    id: number;
    name: string;
}
const u: User = { id: 1, name: 'noif' };
```

Python：

```python
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
```

Go：

```go
func main() {
    fmt.Println("hello")
}
```

Bash：

```bash
#!/usr/bin/env bash
set -euo pipefail
echo "deploy"
```

JSON：

```json
{ "name": "md-preview", "version": "1.0", "ok": true }
```

YAML：

```yaml
name: md-preview
enabled: true
items:
  - a
  - b
```

SQL：

```sql
SELECT id, name FROM users WHERE id = 1 ORDER BY name;
```

CSS：

```css
.markdown-body { line-height: 1.6; }
```

HTML：

```html
<div class="box"><span>text</span></div>
```

Rust：

```rust
fn main() {
    println!("hello");
}
```

未指定语言（不高亮，原样等宽）：

```
plain text block
no highlighting
```

## 9. Mermaid 图表

流程图：

```mermaid
graph TD
  A[开始] --> B{判断}
  B -->|是| C[执行]
  B -->|否| D[结束]
  C --> D
```

时序图：

```mermaid
sequenceDiagram
  用户->>脚本: 打开 .md
  脚本->>渲染: markdown-it
  渲染-->>用户: 预览
```

类图：

```mermaid
classDiagram
  class Animal {
    +String name
    +speak()
  }
  class Dog {
    +fetch()
  }
  Animal <|-- Dog
```

状态图：

```mermaid
stateDiagram-v2
  [*] --> 待办
  待办 --> 进行中: 开始
  进行中 --> 已完成: 结束
  已完成 --> [*]
```

甘特图：

```mermaid
gantt
  title 计划
  dateFormat YYYY-MM-DD
  section 阶段
  需求 :a1, 2026-11-01, 7d
  开发 :after a1, 14d
```

饼图：

```mermaid
pie title 占比
  "A" : 40
  "B" : 35
  "C" : 25
```

## 10. 原始 HTML 与安全

脚本关闭了原始 HTML（`html: false`）并经 DOMPurify 消毒，因此下面的标签会被**转义为文本**而非渲染：

<b>这段不会变粗</b> <script>alert('xss')</script>

链接中的 `javascript:` 协议会被消毒拦截。

## 11. 长内容滚动

> 本节用于验证长文档下工具栏吸顶、TOC sticky 与正文滚动是否正常。

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.

Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.

Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.

Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.

---

_示例结束。_