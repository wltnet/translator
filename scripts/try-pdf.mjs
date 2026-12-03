import { writeFile } from "node:fs/promises";
import { markdownToPdf } from "../lib/pdf.ts";

const markdown = `
# 測試文件

這是一個段落，包含**粗體**文字。

- 第一項
- 第二項

| 名稱 | 價格 |
| --- | --- |
| 咖啡 | 30 |

<script>document.body.innerHTML = "This must not appear"</script>
`;

await writeFile("test.pdf", await markdownToPdf(markdown, "zh-Hant"));
console.log("Saved test.pdf");
