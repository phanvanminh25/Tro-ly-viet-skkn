/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Exports markdown text to formatted Word (.doc) that preserves
 * proper educational styling (Times New Roman, justifications, line heights).
 */
export function exportToDoc(title: string, markdownContent: string) {
  // Simple custom markdown-to-HTML parser suited for educational files
  let html = markdownContent;

  // Convert tables
  html = parseMarkdownTables(html);

  // Convert headings and basic elements
  html = html
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/^\- (.*$)/gim, '<li>$1</li>')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');

  // Wrap loose list items in ul tags
  html = html.replace(/(<li>.*?<\/li>)+/gs, (match) => `<ul>${match}</ul>`);

  // Ensure paragraphs are valid
  html = `<p>${html}</p>`.replace(/<p>\s*<\/p>/g, '');

  const docHtml = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        body {
          font-family: 'Times New Roman', Times, serif;
          line-height: 1.5;
          font-size: 14pt;
          padding: 2cm;
          color: #000000;
        }
        h1 {
          font-size: 16pt;
          text-align: center;
          text-transform: uppercase;
          font-weight: bold;
          margin-top: 24px;
          margin-bottom: 12px;
        }
         h2 {
          font-size: 14pt;
          font-weight: bold;
          text-transform: uppercase;
          margin-top: 20px;
          margin-bottom: 10px;
        }
        h3 {
          font-size: 14pt;
          font-weight: bold;
          margin-top: 15px;
          margin-bottom: 5px;
        }
        p {
          margin-bottom: 12px;
          text-align: justify;
          text-indent: 1.25cm;
        }
        ul, ol {
          margin-top: 6px;
          margin-bottom: 12px;
          padding-left: 20px;
        }
        li {
          text-align: justify;
          margin-bottom: 4px;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 18px 0;
        }
        th, td {
          border: 1px solid black;
          padding: 8px;
          text-align: left;
          font-size: 12pt;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <div style="text-align: center; margin-bottom: 40px;">
        <span style="font-size: 13pt; font-weight: bold; text-transform: uppercase;">SỞ GIÁO DỤC VÀ ĐÀO TẠO</span><br>
        <span style="font-size: 14pt; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid black; padding-bottom: 5px;">BÁO CÁO SÁNG KIẾN KINH NGHIỆM</span>
      </div>
      <div>
        ${html}
      </div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff' + docHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[\s\W]+/g, '_')}_SKKN.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates an educational PDF printable page structure 
 * and summons the native browser print workflow.
 */
export function exportToPdf(title: string, markdownContent: string) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Không thể mở cửa sổ in. Vui lòng cho phép mở popup trong trình duyệt.');
    return;
  }

  let htmlBody = markdownContent;
  htmlBody = parseMarkdownTables(htmlBody);
  htmlBody = htmlBody
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/^\- (.*$)/gim, '<li>$1</li>')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');

  htmlBody = htmlBody.replace(/(<li>.*?<\/li>)+/gs, (match) => `<ul>${match}</ul>`);
  htmlBody = `<p>${htmlBody}</p>`.replace(/<p>\s*<\/p>/g, '');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title} - Xuất bản PDF</title>
      <style>
        @page {
          size: A4;
          margin: 20mm 15mm 20mm 25mm; /* standard MOET margins for SKKN: top, right, bottom, left */
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          line-height: 1.5;
          font-size: 14pt;
          color: #000;
          margin: 0;
          padding: 0;
        }
        .header-section {
          text-align: center;
          margin-bottom: 40px;
          font-weight: bold;
        }
        h1 {
          font-size: 16pt;
          text-align: center;
          text-transform: uppercase;
          font-weight: bold;
          margin-top: 30px;
          margin-bottom: 15px;
          page-break-after: avoid;
        }
        h2 {
          font-size: 14pt;
          font-weight: bold;
          text-transform: uppercase;
          margin-top: 25px;
          margin-bottom: 10px;
          page-break-after: avoid;
        }
        h3 {
          font-size: 14pt;
          font-weight: bold;
          margin-top: 20px;
          margin-bottom: 8px;
          page-break-after: avoid;
        }
        p {
          margin-bottom: 12px;
          text-align: justify;
          text-indent: 1.25cm;
        }
        ul, ol {
          margin-top: 5px;
          margin-bottom: 12px;
          padding-left: 20px;
        }
        li {
          text-align: justify;
          margin-bottom: 4px;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin: 20px 0;
          page-break-inside: avoid;
        }
        th, td {
          border: 1px solid black;
          padding: 8px;
          text-align: left;
          font-size: 12pt;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
          text-align: center;
        }
        .no-print-btn {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 10px 20px;
          background-color: #1e40af;
          color: #fff;
          border: none;
          font-family: sans-serif;
          font-size: 14px;
          border-radius: 4px;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        @media print {
          .no-print-btn { display: none; }
        }
      </style>
    </head>
    <body>
      <button class="no-print-btn" onclick="window.print()">In / Lưu PDF</button>

      <div class="header-section">
        <div>BÁO CÁO SÁNG KIẾN KINH NGHIỆM GIÁO DỤC</div>
        <div style="font-weight: normal; font-size: 12pt; margin-top: 5px;">HỘI ĐỒNG THẨM ĐỊNH KHOA HỌC GIÁO DỤC</div>
      </div>

      <div class="content-body">
        ${htmlBody}
      </div>

      <div style="margin-top: 50px; text-align: right; page-break-inside: avoid;">
        <p style="text-indent: 0; text-align: right; font-style: italic;">Ngày ..... tháng ..... năm 2026</p>
        <p style="text-indent: 0; text-align: right; font-weight: bold; margin-right: 50px;">Tác giả sáng kiến</p>
        <br><br><br>
        <p style="text-indent: 0; text-align: right; font-style: italic; margin-right: 40px;">(Ký và ghi rõ họ tên)</p>
      </div>

      <script>
        // Trigger automated printing dialog
        window.addEventListener('DOMContentLoaded', () => {
          setTimeout(() => {
            window.print();
          }, 500);
        });
      </script>
    </body>
    </html>
  `);

  printWindow.document.close();
}

/**
 * Utility to parse markdown tables into elegant styled HTML tables
 */
function parseMarkdownTables(content: string): string {
  const tableRegex = /\|(.+)\|[\r\n]+\|([-:\s|]+)\|[\r\n]+((?:\|.+|[\r\n]+)*)/g;
  return content.replace(tableRegex, (match, headerRow, separatorRow, bodyRows) => {
    const headers = headerRow.split('|').map((h: string) => h.trim()).filter((h: string) => h !== '');
    const headerHtml = `<tr>${headers.map((h: string) => `<th>${h}</th>`).join('')}</tr>`;

    const rows = bodyRows.split('\n')
      .map((row: string) => row.trim())
      .filter((row: string) => row.startsWith('|'))
      .map((row: string) => {
        const cols = row.split('|').map((c: string) => c.trim()).filter((c: string, idx: number, arr: string[]) => idx > 0 && idx < arr.length - 1);
        return `<tr>${cols.map((c: string) => `<td>${c}</td>`).join('')}</tr>`;
      })
      .join('');

    return `<table><thead>${headerHtml}</thead><tbody>${rows}</tbody></table>`;
  });
}
