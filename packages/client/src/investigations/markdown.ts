// Transcribed tags and editorial brackets must remain visible as text in Markdown.
// Apply this only to draft content so that original source URLs stay intact.
export function markdownText(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
